/* ==========================================================
   data.js: THE ONLY FILE THAT TOUCHES localStorage.
   Every screen calls these functions:
     list(module)            -> array of records (not cancelled ones are included too)
     get(module, id)         -> one record or null
     create(module, data)    -> saved record (validated)
     update(module, id, data)-> saved record (validated)
     remove(module, id)      -> deletes, ONLY for modules that allow hard delete
     cancelRecord(module, id, reason)  -> soft cancel with reason (financial modules)
     reverseRecord(module, id, reason) -> reversing entry with reason
   Later you can swap the bodies of these functions for fetch() calls to an API.
   ========================================================== */
(function (global) {
  "use strict";

  var STORE_KEY = "careflow_db_v1";
  var listeners = [];

  /* ---------- Module definitions: fields and rules ---------- */
  var MODULES = {
    patients: {
      label: "Patients", singular: "Patient", softDelete: false, auditable: true,
      fields: [
        { name: "name", label: "Full name", type: "text", required: true, min: 3, max: 80 },
        { name: "gender", label: "Gender", type: "select", required: true, options: ["Male", "Female", "Other"] },
        { name: "dob", label: "Date of birth", type: "date", required: true, pastOnly: true },
        { name: "phone", label: "Phone", type: "tel", required: true, pattern: /^[0-9+\- ]{7,20}$/, patternMsg: "Use digits, + , - or spaces (7-20 characters)." },
        { name: "email", label: "Email", type: "email", required: false, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternMsg: "Enter a valid email." },
        { name: "address", label: "Address", type: "textarea", required: false, max: 200 },
        { name: "bloodGroup", label: "Blood group", type: "select", required: false, options: ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] }
      ],
      columns: ["name", "gender", "phone", "dob"],
      searchFields: ["name", "phone", "email"],
      filters: [{ name: "gender", label: "Gender", options: ["Male", "Female", "Other"] }]
    },
    doctors: {
      label: "Doctors", singular: "Doctor", softDelete: false, auditable: true,
      fields: [
        { name: "name", label: "Full name", type: "text", required: true, min: 3, max: 80 },
        { name: "specialty", label: "Specialty", type: "select", required: true, options: ["General Physician", "Cardiology", "Dermatology", "Paediatrics", "Orthopaedics", "Gynaecology"] },
        { name: "phone", label: "Phone", type: "tel", required: true, pattern: /^[0-9+\- ]{7,20}$/, patternMsg: "Use digits, + , - or spaces." },
        { name: "email", label: "Email", type: "email", required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternMsg: "Enter a valid email." },
        { name: "fee", label: "Consultation fee (PKR)", type: "number", required: true, min: 0, max: 1000000 },
        { name: "branchId", label: "Branch", type: "ref", ref: "branches", required: true }
      ],
      columns: ["name", "specialty", "phone", "fee"],
      searchFields: ["name", "specialty"],
      filters: [{ name: "specialty", label: "Specialty", options: ["General Physician", "Cardiology", "Dermatology", "Paediatrics", "Orthopaedics", "Gynaecology"] }]
    },
    branches: {
      label: "Branches", singular: "Branch", softDelete: false, auditable: true,
      fields: [
        { name: "name", label: "Branch name", type: "text", required: true, min: 3, max: 60 },
        { name: "city", label: "City", type: "text", required: true, min: 2, max: 40 },
        { name: "phone", label: "Phone", type: "tel", required: true, pattern: /^[0-9+\- ]{7,20}$/, patternMsg: "Use digits, + , - or spaces." }
      ],
      columns: ["name", "city", "phone"],
      searchFields: ["name", "city"],
      filters: []
    },
    appointments: {
      label: "Appointments", singular: "Appointment", softDelete: false, auditable: true,
      fields: [
        { name: "patientId", label: "Patient", type: "ref", ref: "patients", required: true },
        { name: "doctorId", label: "Doctor", type: "ref", ref: "doctors", required: true },
        { name: "date", label: "Date", type: "date", required: true, pastOnly: false },
        { name: "time", label: "Time slot", type: "time", required: true, step: 1800 },
        { name: "status", label: "Status", type: "select", required: true, options: ["Booked", "Checked In", "Completed", "No Show", "Cancelled"] },
        { name: "reason", label: "Reason for visit", type: "textarea", required: false, max: 200 }
      ],
      columns: ["date", "time", "patientId", "doctorId", "status"],
      searchFields: ["reason"],
      filters: [{ name: "status", label: "Status", options: ["Booked", "Checked In", "Completed", "No Show", "Cancelled"] }]
    },
    invoices: {
      label: "Invoices", singular: "Invoice", softDelete: true, auditable: true,
      fields: [
        { name: "number", label: "Invoice no.", type: "text", required: true, autoGen: "INV" },
        { name: "patientId", label: "Patient", type: "ref", ref: "patients", required: true },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "amount", label: "Amount (PKR)", type: "number", required: true, min: 0, max: 10000000 },
        { name: "status", label: "Status", type: "select", required: true, options: ["Unpaid", "Paid", "Cancelled", "Reversed"] },
        { name: "note", label: "Note", type: "textarea", required: false, max: 200 }
      ],
      columns: ["number", "date", "patientId", "amount", "status"],
      searchFields: ["number", "note"],
      filters: [{ name: "status", label: "Status", options: ["Unpaid", "Paid", "Cancelled", "Reversed"] }]
    },
    audit: {
      label: "Audit log", singular: "Audit entry", softDelete: false, readOnly: true, auditable: false,
      fields: [],
      columns: ["at", "action", "module", "recordId", "by"],
      searchFields: ["action", "module", "recordId", "by"],
      filters: [{ name: "action", label: "Action", options: ["create", "update", "cancel", "reverse", "delete"] }]
    }
  };

  /* ---------- Storage helpers ---------- */
  function uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function nowIso() { return new Date().toISOString(); }

  function emptyDb() {
    var db = { meta: { version: 1, createdAt: nowIso() }, users: [], settings: {} };
    Object.keys(MODULES).forEach(function (k) { db[k] = []; });
    return db;
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) { var s = emptyDb(); seed(s); save(s); return s; }
      return JSON.parse(raw);
    } catch (e) {
      console.error("Storage read failed", e);
      return emptyDb();
    }
  }
  function save(db) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
    catch (e) { throw new Error("Could not save: browser storage is full or disabled."); }
    listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function onChange(fn) { listeners.push(fn); }

  /* ---------- Audit (automatic, read only for users) ---------- */
  function audit(db, module, action, recordId, detail) {
    db.audit.unshift({
      id: uid("aud"), at: nowIso(), action: action, module: module,
      recordId: recordId || "-", by: currentUserName(db), detail: detail || ""
    });
    if (db.audit.length > 2000) db.audit.length = 2000;
  }
  function currentUserName(db) {
    var s = sessionGet();
    return (s && s.name) ? s.name : "system";
  }
  function sessionGet() {
    try { return JSON.parse(localStorage.getItem("careflow_session") || "null"); } catch (e) { return null; }
  }

  /* ---------- Validation ---------- */
  function validate(moduleName, data, db, editingId) {
    var mod = MODULES[moduleName];
    var errors = {};
    mod.fields.forEach(function (f) {
      var v = data[f.name];
      if (f.autoGen) return;
      var empty = v === undefined || v === null || String(v).trim() === "";
      if (f.required && empty) { errors[f.name] = f.label + " is required."; return; }
      if (empty) return;
      var s = String(v).trim();
      if (f.min !== undefined && f.type !== "number" && s.length < f.min) errors[f.name] = f.label + " needs at least " + f.min + " characters.";
      if (f.max !== undefined && f.type !== "number" && s.length > f.max) errors[f.name] = f.label + " can be at most " + f.max + " characters.";
      if (f.type === "number") {
        var n = Number(s);
        if (isNaN(n)) errors[f.name] = f.label + " must be a number.";
        else if (f.min !== undefined && n < f.min) errors[f.name] = f.label + " must be at least " + f.min + ".";
        else if (f.max !== undefined && n > f.max) errors[f.name] = f.label + " must be at most " + f.max + ".";
      }
      if (f.pattern && !f.pattern.test(s)) errors[f.name] = f.patternMsg || "Invalid value.";
      if (f.type === "date" && f.pastOnly && s > today()) errors[f.name] = "Date cannot be in the future.";
      if (f.type === "date" && isNaN(Date.parse(s))) errors[f.name] = "Enter a valid date.";
    });

    if (moduleName === "appointments" && !errors.date && !errors.time && !errors.doctorId) {
      if (hasSlotConflict(db, data.doctorId, data.date, data.time, editingId)) {
        errors.time = "This doctor already has a booking at " + data.time + " on " + data.date + ". Choose another slot.";
      }
    }
    if (moduleName === "appointments" && data.status !== "Cancelled" && !errors.patientId && !errors.doctorId) {
      var doctor = findIn(db.doctors, data.doctorId);
      if (doctor && data.status === "Booked" && data.date && data.time) {
        // a doctor can only be booked inside a known working window
        var hour = parseInt(data.time.split(":")[0], 10);
        if (hour < 8 || hour >= 18) errors.time = "Clinic hours are 08:00 to 18:00.";
      }
    }
    return errors;
  }

  // Slot conflict: a doctor cannot have two active appointments at the same date and time.
  function hasSlotConflict(db, doctorId, date, time, exceptId) {
    return db.appointments.some(function (a) {
      return a.id !== exceptId && a.doctorId === doctorId && a.date === date && a.time === time && a.status !== "Cancelled" && a.status !== "No Show";
    });
  }

  function findIn(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------- Public CRUD API ---------- */
  function assertModule(m) { if (!MODULES[m]) throw new Error("Unknown module: " + m); }

  function list(moduleName) {
    assertModule(moduleName);
    return load()[moduleName].slice();
  }

  function get(moduleName, id) {
    assertModule(moduleName);
    return findIn(load()[moduleName], id);
  }

  function create(moduleName, data) {
    assertModule(moduleName);
    var mod = MODULES[moduleName];
    if (mod.readOnly) throw new Error("This module is read only.");
    var db = load();
    var errors = validate(moduleName, data, db, null);
    if (Object.keys(errors).length) { var e = new Error("Please fix the highlighted fields."); e.fieldErrors = errors; throw e; }
    var rec = { id: uid(moduleName.slice(0, 3)), createdAt: nowIso(), updatedAt: nowIso(), status: data.status || "Active" };
    mod.fields.forEach(function (f) {
      if (f.autoGen && !data[f.name]) data[f.name] = nextNumber(db, f.autoGen);
      rec[f.name] = typeof data[f.name] === "string" ? data[f.name].trim() : data[f.name];
    });
    if (moduleName === "invoices" && !rec.status) rec.status = "Unpaid";
    db[moduleName].unshift(rec);
    audit(db, moduleName, "create", rec.id, label(moduleName, rec));
    save(db);
    return rec;
  }

  function update(moduleName, id, data) {
    assertModule(moduleName);
    var mod = MODULES[moduleName];
    if (mod.readOnly) throw new Error("This module is read only.");
    var db = load();
    var rec = findIn(db[moduleName], id);
    if (!rec) throw new Error("Record not found.");
    if (isLocked(moduleName, rec)) throw new Error("This record is " + rec.status + " and cannot be edited. Use Reverse instead.");
    var merged = Object.assign({}, rec, data);
    var errors = validate(moduleName, merged, db, id);
    if (Object.keys(errors).length) { var e = new Error("Please fix the highlighted fields."); e.fieldErrors = errors; throw e; }
    mod.fields.forEach(function (f) {
      if (data[f.name] !== undefined) rec[f.name] = typeof data[f.name] === "string" ? data[f.name].trim() : data[f.name];
    });
    rec.updatedAt = nowIso();
    audit(db, moduleName, "update", id, label(moduleName, rec));
    save(db);
    return rec;
  }

  // Hard delete: only for normal records. Financial and subscription records use cancel/reverse.
  function remove(moduleName, id) {
    assertModule(moduleName);
    var mod = MODULES[moduleName];
    if (mod.readOnly || mod.softDelete) throw new Error("Records in this module cannot be deleted. Use Cancel or Reverse with a reason.");
    var db = load();
    var rec = findIn(db[moduleName], id);
    if (!rec) throw new Error("Record not found.");
    if (moduleName === "patients" && db.appointments.some(function (a) { return a.patientId === id && a.status === "Booked"; })) {
      throw new Error("This patient has booked appointments. Cancel them first.");
    }
    db[moduleName] = db[moduleName].filter(function (r) { return r.id !== id; });
    audit(db, moduleName, "delete", id, label(moduleName, rec));
    save(db);
    return true;
  }

  // Soft cancel with a reason (never erases the record).
  function cancelRecord(moduleName, id, reason) {
    assertModule(moduleName);
    if (!reason || reason.trim().length < 5) throw new Error("A reason of at least 5 characters is required.");
    var db = load();
    var rec = findIn(db[moduleName], id);
    if (!rec) throw new Error("Record not found.");
    if (rec.status === "Cancelled" || rec.status === "Reversed") throw new Error("Already " + rec.status.toLowerCase() + ".");
    rec.status = "Cancelled";
    rec.cancelReason = reason.trim();
    rec.cancelledAt = nowIso();
    rec.updatedAt = nowIso();
    audit(db, moduleName, "cancel", id, reason.trim());
    save(db);
    return rec;
  }

  // Reverse: marks the record as reversed (kept for accounting), with a reason.
  function reverseRecord(moduleName, id, reason) {
    assertModule(moduleName);
    if (!reason || reason.trim().length < 5) throw new Error("A reason of at least 5 characters is required.");
    var db = load();
    var rec = findIn(db[moduleName], id);
    if (!rec) throw new Error("Record not found.");
    if (rec.status === "Reversed") throw new Error("Already reversed.");
    rec.status = "Reversed";
    rec.reverseReason = reason.trim();
    rec.reversedAt = nowIso();
    rec.updatedAt = nowIso();
    audit(db, moduleName, "reverse", id, reason.trim());
    save(db);
    return rec;
  }

  function isLocked(moduleName, rec) {
    if (moduleName === "invoices") return rec.status === "Cancelled" || rec.status === "Reversed";
    return false;
  }

  function nextNumber(db, prefix) {
    var n = db[prefixToModule(prefix)] ? db[prefixToModule(prefix)].length : 0;
    return prefix + "-" + String(1000 + n + 1);
  }
  function prefixToModule(p) { return p === "INV" ? "invoices" : "meta"; }

  function label(moduleName, rec) {
    if (moduleName === "patients" || moduleName === "doctors" || moduleName === "branches") return rec.name;
    if (moduleName === "appointments") return "Appointment " + rec.date + " " + rec.time;
    if (moduleName === "invoices") return "Invoice " + rec.number;
    return rec.id;
  }

  /* ---------- Export / import / reset ---------- */
  function exportJson() {
    var db = load();
    return JSON.stringify(db, null, 2);
  }
  function importJson(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error("The file is not valid JSON."); }
    if (!obj || typeof obj !== "object" || !obj.meta) throw new Error("This file does not look like a CareFlow backup.");
    var clean = emptyDb();
    Object.keys(MODULES).forEach(function (k) { clean[k] = Array.isArray(obj[k]) ? obj[k] : []; });
    clean.users = Array.isArray(obj.users) ? obj.users : [];
    clean.settings = obj.settings || {};
    audit(clean, "system", "update", "import", "Data imported from file");
    save(clean);
    return true;
  }
  function resetToSample() {
    var db = emptyDb(); seed(db); save(db); return true;
  }

  function counts() {
    var db = load(), out = {};
    Object.keys(MODULES).forEach(function (k) { out[k] = db[k].length; });
    return out;
  }

  /* ---------- Sample data (realistic, fictional, no fake testimonials) ---------- */
  function seed(db) {
    var b1 = { id: "br_1", name: "Main Branch", city: "Lahore", phone: "042-111-000-111", createdAt: nowIso(), updatedAt: nowIso(), status: "Active" };
    var b2 = { id: "br_2", name: "Gulberg Branch", city: "Lahore", phone: "042-111-000-222", createdAt: nowIso(), updatedAt: nowIso(), status: "Active" };
    db.branches = [b1, b2];

    db.doctors = [
      { id: "doc_1", name: "Dr. Ayesha Khan", specialty: "General Physician", phone: "0300-1110001", email: "ayesha@careflow.demo", fee: 1500, branchId: "br_1" },
      { id: "doc_2", name: "Dr. Imran Sheikh", specialty: "Cardiology", phone: "0300-1110002", email: "imran@careflow.demo", fee: 3000, branchId: "br_1" },
      { id: "doc_3", name: "Dr. Sana Malik", specialty: "Dermatology", phone: "0300-1110003", email: "sana@careflow.demo", fee: 2000, branchId: "br_2" }
    ].map(stamp);

    db.patients = [
      { id: "pat_1", name: "Ali Raza", gender: "Male", dob: "1988-04-12", phone: "0321-5550101", email: "ali@example.com", address: "Johar Town, Lahore", bloodGroup: "B+" },
      { id: "pat_2", name: "Fatima Noor", gender: "Female", dob: "1995-09-30", phone: "0333-5550102", email: "", address: "DHA Phase 5, Lahore", bloodGroup: "O+" },
      { id: "pat_3", name: "Hamza Tariq", gender: "Male", dob: "2001-01-22", phone: "0345-5550103", email: "hamza@example.com", address: "Model Town, Lahore", bloodGroup: "A-" }
    ].map(stamp);

    db.appointments = [
      { id: "apt_1", patientId: "pat_1", doctorId: "doc_1", date: addDays(0), time: "09:00", status: "Completed", reason: "Fever and cough" },
      { id: "apt_2", patientId: "pat_2", doctorId: "doc_2", date: addDays(0), time: "10:30", status: "Checked In", reason: "Chest check-up" },
      { id: "apt_3", patientId: "pat_3", doctorId: "doc_1", date: addDays(1), time: "11:00", status: "Booked", reason: "Follow-up" }
    ].map(stamp);

    db.invoices = [
      { id: "inv_1", number: "INV-1001", patientId: "pat_1", date: addDays(0), amount: 1500, status: "Paid", note: "Consultation" },
      { id: "inv_2", number: "INV-1002", patientId: "pat_2", date: addDays(0), amount: 3000, status: "Unpaid", note: "Cardiology consult" }
    ].map(stamp);

    db.settings = { clinicName: "CareFlow Clinic", currency: "PKR", clinicPhone: "042-111-000-111", clinicAddress: "Main Boulevard, Lahore" };
    audit(db, "system", "create", "seed", "Sample data loaded");
  }

  function addDays(n) {
    var d = new Date(); d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function stamp(r) { r.createdAt = nowIso(); r.updatedAt = nowIso(); r.status = r.status || "Active"; return r; }

  global.CareFlowData = {
    MODULES: MODULES,
    list: list, get: get, create: create, update: update, remove: remove,
    cancelRecord: cancelRecord, reverseRecord: reverseRecord,
    exportJson: exportJson, importJson: importJson, resetToSample: resetToSample,
    counts: counts, onChange: onChange, today: today, addDays: addDays,
    hasSlotConflict: hasSlotConflict, STORE_KEY: STORE_KEY
  };
})(window);