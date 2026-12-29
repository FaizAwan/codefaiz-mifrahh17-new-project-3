/* ==========================================================
   registry.js: the generic CRUD engine. Each module is a
   small config object; the same screen code renders list,
   search, filter, sort, pagination, detail, create, edit,
   delete (or cancel/reverse). Add a new module here.
   Routes: #/m/<module>
   ========================================================== */
(function (global) {
  "use strict";

  var D = global.CareFlowData;
  var U = global.UI;

  var MOD_FIELDS = D.MODULES;

  // Extra per-module display config
  var CONFIG = {
    patients: { icon: "P", group: "Clinic" },
    doctors: { icon: "D", group: "Clinic" },
    branches: { icon: "B", group: "Clinic" },
    appointments: { icon: "A", group: "Clinic" },
    invoices: { icon: "I", group: "Billing" },
    audit: { icon: "L", group: "Administration" }
  };

  // Render a cell value for a field of a module
  function cellValue(moduleName, rec, key) {
    if (key === "patientId") { var p = D.get("patients", rec.patientId); return p ? p.name : "-"; }
    if (key === "doctorId") { var d = D.get("doctors", rec.doctorId); return d ? d.name : "-"; }
    if (key === "branchId") { var b = D.get("branches", rec.branchId); return b ? b.name : "-"; }
    if (key === "status") return U.badge(rec.status);
    if (key === "amount" || key === "fee") return U.money(rec[key]);
    if (key === "dob" || key === "date") return U.fmtDate(rec[key]);
    if (key === "at") return U.fmtDate(rec.at) + " " + new Date(rec.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return U.esc(rec[key] === undefined ? "" : rec[key]);
  }

  // Build reference dropdown options (patients, doctors, branches)
  function refOptions() {
    var out = {};
    out.patients = D.list("patients").map(function (p) { return { id: p.id, label: p.name + " (" + p.phone + ")" }; });
    out.doctors = D.list("doctors").map(function (d) { return { id: d.id, label: d.name + " - " + d.specialty }; });
    out.branches = D.list("branches").map(function (b) { return { id: b.id, label: b.name + " - " + b.city }; });
    return out;
  }

  // Resolve sort/search values through the table engine
  function resolver(moduleName) {
    return function (rec, key) {
      if (key === "patientId") { var p = D.get("patients", rec.patientId); return p ? p.name : ""; }
      if (key === "doctorId") { var d = D.get("doctors", rec.doctorId); return d ? d.name : ""; }
      if (key === "branchId") { var b = D.get("branches", rec.branchId); return b ? b.name : ""; }
      return rec[key];
    };
  }

  // Module screen: list + toolbar + table
  function renderModule(root, moduleName, state) {
    var mod = MOD_FIELDS[moduleName];
    if (!mod) { root.innerHTML = U.emptyState("Module not found", "Choose a page from the sidebar."); return; }
    var cfgStore = state || {};
    var st = cfgStore.table || U.tableState();
    cfgStore.table = st;
    var rows = D.list(moduleName);
    var tcfg = { searchFields: mod.searchFields, resolve: resolver(moduleName) };
    var res = U.applyTable(rows, tcfg, st);

    var toolbar =
      '<div class="toolbar">' +
      '<div class="grow"><label class="sr-only" for="q">Search ' + U.esc(mod.label) + '</label>' +
      '<input id="q" type="search" placeholder="Search..." value="' + U.esc(st.q) + '"></div>' +
      (mod.filters || []).map(function (f) {
        var v = st.filters[f.name] || "";
        return '<label class="sr-only" for="flt-' + f.name + '">' + U.esc(f.label) + "</label>" +
          '<select id="flt-' + f.name + '" data-filter="' + f.name + '"><option value="">All ' + U.esc(f.label.toLowerCase()) + "s</option>" +
          f.options.map(function (o) { return '<option value="' + U.esc(o) + '"' + (v === o ? " selected" : "") + ">" + U.esc(o) + "</option>"; }).join("") +
          "</select>";
      }).join("") +
      (mod.readOnly ? "" : '<button class="btn" type="button" id="btn-new">+ New ' + U.esc(mod.singular) + "</button>") +
      '<button class="btn btn-outline" type="button" id="btn-print">Print</button>' +
      "</div>";

    var headers = mod.columns.map(function (c) {
      var label = (MOD_FIELDS[moduleName].fields.filter(function (f) { return f.name === c; })[0] || {}).label || cap(c);
      if (c === "at") label = "Time"; if (c === "by") label = "By";
      if (c === "recordId") label = "Record"; if (c === "module") label = "Module";
      if (c === "action") label = "Action"; if (c === "amount") label = "Amount";
      if (c === "time") label = "Time";
      return U.sortHeader(label, c, st);
    }).join("") + "<th scope='col'><span>Actions</span></th>";

    var body = res.rows.map(function (r) {
      var cells = mod.columns.map(function (c) { return "<td>" + cellValue(moduleName, r, c) + "</td>"; }).join("");
      var actions =
        '<button class="btn btn-outline btn-sm" data-act="view" data-id="' + r.id + '">View</button> ' +
        (mod.readOnly ? "" :
          (mod.softDelete || moduleName === "appointments" ?
            '<button class="btn btn-outline btn-sm" data-act="edit" data-id="' + r.id + '">Edit</button> ' : 
            '<button class="btn btn-outline btn-sm" data-act="edit" data-id="' + r.id + '">Edit</button> ') +
          (mod.softDelete ?
            '<button class="btn btn-warn btn-sm" data-act="cancel" data-id="' + r.id + '">Cancel</button> ' +
            '<button class="btn btn-danger btn-sm" data-act="reverse" data-id="' + r.id + '">Reverse</button>' :
            '<button class="btn btn-danger btn-sm" data-act="delete" data-id="' + r.id + '">Delete</button>'));
      return "<tr>" + cells + '<td class="actions">' + actions + "</td></tr>";
    }).join("");

    var table = res.total === 0
      ? U.emptyState(rows.length ? "No matches" : "No " + mod.label.toLowerCase() + " yet",
          rows.length ? "Try a different search or clear the filters." : "Create your first " + mod.singular.toLowerCase() + " to get started.",
          mod.readOnly ? "" : '<button class="btn" type="button" data-new="1">+ New ' + U.esc(mod.singular) + "</button>")
      : '<div class="table-wrap"><table><caption class="sr-only">' + U.esc(mod.label) + '</caption><thead><tr>' + headers + "</tr></thead><tbody>" + body + "</tbody></table></div>" + U.pagerHtml(res, moduleName);

    root.innerHTML =
      '<div class="card-head"><h1>' + U.esc(mod.label) + "</h1><span class='note'>" + rows.length + " total</span></div>" +
      '<div class="card">' + toolbar + table + "</div>";

    bindModule(root, moduleName, state, mod);
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1).replace(/([A-Z])/g, " $1"); }

  function bindModule(root, moduleName, state, mod) {
    var st = state.table;
    var rerender = function () { renderModule(root, moduleName, state); };

    var q = root.querySelector("#q");
    if (q) q.addEventListener("input", function () { st.q = q.value; st.page = 1; rerender(); keepFocus("q"); });

    root.querySelectorAll("[data-filter]").forEach(function (sel) {
      sel.addEventListener("change", function () { st.filters[sel.getAttribute("data-filter")] = sel.value; st.page = 1; rerender(); });
    });
    root.querySelectorAll("[data-sort]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-sort");
        if (st.sort === key) st.dir = st.dir === "asc" ? "desc" : "asc"; else { st.sort = key; st.dir = "asc"; }
        rerender();
      });
    });
    root.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () { st.page = Number(b.getAttribute("data-page")); rerender(); });
    });
    root.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function () { act(b.getAttribute("data-act"), b.getAttribute("data-id"), moduleName, rerender); });
    });
    var nb = root.querySelector("#btn-new");
    if (nb) nb.addEventListener("click", function () { openForm(moduleName, null, rerender); });
    var nb2 = root.querySelector("[data-new]");
    if (nb2) nb2.addEventListener("click", function () { openForm(moduleName, null, rerender); });
    var pb = root.querySelector("#btn-print");
    if (pb) pb.addEventListener("click", function () { printModule(moduleName); });
  }

  function keepFocus(id) {
    var el = document.getElementById(id);
    if (el) { el.focus(); var v = el.value; el.value = ""; el.value = v; }
  }

  function act(action, id, moduleName, rerender) {
    var rec = D.get(moduleName, id);
    if (!rec && action !== "view") { U.toast("Record not found.", "error"); return; }
    if (action === "view") return openDetail(moduleName, rec);
    if (action === "edit") return openForm(moduleName, rec, rerender);
    if (action === "delete") {
      return U.confirmBox("Delete this " + MOD_FIELDS[moduleName].singular.toLowerCase() + "? This cannot be undone.", function () {
        try { D.remove(moduleName, id); U.toast(MOD_FIELDS[moduleName].singular + " deleted.", "ok"); rerender(); }
        catch (e) { U.toast(e.message, "error"); }
      }, { title: "Delete record", yes: "Delete", danger: true });
    }
    if (action === "cancel") {
      return U.confirmBox("Cancel this record? It stays in the list for the record, marked as Cancelled.", function (reason) {
        try { D.cancelRecord(moduleName, id, reason); U.toast("Record cancelled.", "ok"); rerender(); }
        catch (e) { U.toast(e.message, "error"); }
      }, { title: "Cancel record", yes: "Cancel record", reason: true });
    }
    if (action === "reverse") {
      return U.confirmBox("Reverse this record? A reversal keeps the history for accounting.", function (reason) {
        try { D.reverseRecord(moduleName, id, reason); U.toast("Record reversed.", "ok"); rerender(); }
        catch (e) { U.toast(e.message, "error"); }
      }, { title: "Reverse record", yes: "Reverse", danger: true, reason: true });
    }
  }

  function openForm(moduleName, rec, rerender) {
    var mod = MOD_FIELDS[moduleName];
    var isEdit = !!rec;
    var ref = refOptions();
    var body =
      '<form id="rec-form" novalidate><div class="form-grid">' +
      U.buildForm(mod.fields, rec || {}, ref) +
      '</div><div class="form-actions">' +
      '<button class="btn btn-outline" type="button" data-close>Cancel</button>' +
      '<button class="btn" type="submit">' + (isEdit ? "Save changes" : "Create " + U.esc(mod.singular)) + "</button>" +
      '</div><div id="form-msg" aria-live="polite"></div></form>';
    U.openModal((isEdit ? "Edit " : "New ") + mod.singular, body, function (wrap) {
      var form = wrap.querySelector("#rec-form");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var data = U.readForm(form);
        if (moduleName === "invoices" && !isEdit) data.number = data.number || ("INV-" + (1000 + D.list("invoices").length + 1));
        try {
          if (isEdit) D.update(moduleName, rec.id, data); else D.create(moduleName, data);
          U.closeModal();
          U.toast(mod.singular + (isEdit ? " updated." : " created."), "ok");
          rerender();
        } catch (err) {
          if (err.fieldErrors) {
            U.showFieldErrors(form, err.fieldErrors);
            wrap.querySelector("#form-msg").innerHTML = '<div class="alert error">' + U.esc(err.message) + "</div>";
          } else {
            wrap.querySelector("#form-msg").innerHTML = '<div class="alert error">' + U.esc(err.message) + "</div>";
          }
        }
      });
    });
  }

  function openDetail(moduleName, rec) {
    var mod = MOD_FIELDS[moduleName];
    var rows = mod.fields.filter(function (f) { return !f.autoGen; }).map(function (f) {
      return "<dt>" + U.esc(f.label) + "</dt><dd>" + cellValue(moduleName, rec, f.name) + "</dd>";
    }).join("");
    var extra = "";
    if (rec.cancelReason) extra += "<dt>Cancel reason</dt><dd>" + U.esc(rec.cancelReason) + "</dd>";
    if (rec.reverseReason) extra += "<dt>Reverse reason</dt><dd>" + U.esc(rec.reverseReason) + "</dd>";
    var body =
      '<dl class="details">' + rows + extra +
      "<dt>Created</dt><dd>" + U.fmtDate(rec.createdAt) + "</dd>" +
      "<dt>Updated</dt><dd>" + U.fmtDate(rec.updatedAt) + "</dd></dl>" +
      '<div class="form-actions"><button class="btn btn-outline" type="button" data-close>Close</button></div>';
    U.openModal(mod.singular + " details", body);
  }

  function printModule(moduleName) {
    var mod = MOD_FIELDS[moduleName];
    var rows = D.list(moduleName);
    var res = U.applyTable(rows, { searchFields: mod.searchFields, resolve: resolver(moduleName) }, { q: "", filters: {}, sort: "", dir: "asc", page: 1, perPage: 100000 });
    var head = mod.columns.map(function (c) { return "<th>" + U.esc(cap(c)) + "</th>"; }).join("");
    var body = res.rows.map(function (r) {
      return "<tr>" + mod.columns.map(function (c) { return "<td>" + stripTags(cellValue(moduleName, r, c)) + "</td>"; }).join("") + "</tr>";
    }).join("");
    U.printReport(mod.label + " report", "<table><thead><tr>" + head + "</tr></thead><tbody>" + body + "</tbody></table>");
  }
  function stripTags(s) { var d = document.createElement("div"); d.innerHTML = s; return d.textContent; }

  // Expose
  global.Modules = {
    render: function (root, name, state) { renderModule(root, name, state); },
    names: Object.keys(MOD_FIELDS).filter(function (k) { return k !== "branches"; }),
    config: CONFIG,
    label: function (n) { return MOD_FIELDS[n] ? MOD_FIELDS[n].label : n; }
  };
})(window);