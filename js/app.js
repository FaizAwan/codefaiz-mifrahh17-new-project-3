/* ==========================================================
   app.js: the router and staff shell (sidebar, header,
   the DYNAMIC button, data screen, reports, settings).
   Public and SaaS pages are rendered without the staff shell.
   ========================================================== */
(function () {
  "use strict";
  var D = window.CareFlowData;
  var U = window.UI;
  var M = window.Modules;
  var PUB = window.PublicPages;
  var SAAS = window.SaasPages;
  var DASH = window.DashboardPage;
  var UPG = window.UpgradePage;

  var moduleState = {}; // keeps search/sort/page per module while navigating

  var NAV = [
    { group: "Overview", items: [["dashboard", "Dashboard", "#/dashboard"]] },
    { group: "Clinic", items: [["patients", "Patients", "#/m/patients"], ["doctors", "Doctors", "#/m/doctors"], ["branches", "Branches", "#/m/branches"], ["appointments", "Appointments", "#/m/appointments"]] },
    { group: "Billing", items: [["invoices", "Invoices", "#/m/invoices"]] },
    { group: "Administration", items: [["audit", "Audit log", "#/m/audit"], ["data", "Data (export/import)", "#/data"], ["reports", "Reports", "#/reports"], ["settings", "Settings", "#/settings"]] }
  ];

  var PUBLIC_ROUTES = { home: 1, about: 1, features: 1, services: 1, contact: 1, pricing: 1, signup: 1, login: 1 };

  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, "");
    return h || "home";
  }

  function isStaffRoute(r) {
    return r === "dashboard" || r === "reports" || r === "data" || r === "settings" || r === "upgrade" || r === "tenant" || r === "admin" || r === "app" || r.indexOf("m/") === 0;
  }

  function route() {
    var r = currentRoute();
    var app = document.getElementById("app");
    var name = r.split("/")[0];

    if (PUBLIC_ROUTES[name] || name === "pricing") {
      app.innerHTML = name === "pricing" ? SAAS.pricing() : (name === "signup" ? SAAS.signup() : name === "login" ? SAAS.login() : PUB[name]());
      window.scrollTo(0, 0);
      PUB.afterRender(name);
      SAAS.afterRender(name);
      return;
    }
    if (name === "tenant" || name === "admin") {
      app.innerHTML = name === "tenant" ? SAAS.tenant() : SAAS.admin();
      SAAS.afterRender(name);
      return;
    }

    // Staff shell
    if (name === "app") { location.hash = "#/dashboard"; return; }
    if (name === "" ) { location.hash = "#/home"; return; }
    renderShell(r);
  }

  function renderShell(r) {
    var app = document.getElementById("app");
    var sess = SAAS.session() || { name: "Staff", role: "receptionist" };
    var nav = NAV.map(function (g) {
      return '<div class="group"><p class="group-title">' + g.group + "</p>" +
        g.items.map(function (i) {
          var current = (i[2] === "#/" + r) || (r.indexOf("m/") === 0 && i[2] === "#/" + r);
          return '<a href="' + i[2] + '"' + (current ? ' aria-current="page"' : "") + ">" + U.esc(i[1]) + "</a>";
        }).join("") + "</div>";
    }).join("");

    app.innerHTML =
      '<a class="skip-link" href="#main-content">Skip to content</a>' +
      '<div class="app">' +
      '<aside class="sidebar" id="sidebar" aria-label="Staff navigation">' +
      '<a class="brand" href="#/dashboard">CareFlow</a>' + nav +
      '<div class="group"><a href="#/home">Back to public site</a><a href="#/login">Switch user</a></div></aside>' +
      '<div class="main">' +
      '<header class="topbar">' +
      '<button class="btn btn-outline menu-btn" type="button" id="menu-btn" aria-controls="sidebar" aria-expanded="false">Menu</button>' +
      '<strong>' + U.esc(D.list("branches").length ? (window.CareFlowData.list("branches")[0].name) : "CareFlow") + "</strong>" +
      '<span class="spacer"></span>' +
      '<a class="btn btn-sm" href="#/upgrade">Do you want to make this DYNAMIC?</a>' +
      '<span class="note">' + U.esc(sess.name) + " (" + U.esc(sess.role) + ")</span>" +
      "</header>" +
      '<main class="content" id="main-content" tabindex="-1"></main>' +
      "</div></div>";

    var main = document.getElementById("main-content");
    var menuBtn = document.getElementById("menu-btn");
    var sb = document.getElementById("sidebar");
    menuBtn.addEventListener("click", function () {
      var open = sb.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    if (r === "dashboard") DASH.render(main);
    else if (r === "upgrade") UPG.render(main);
    else if (r === "reports") renderReports(main);
    else if (r === "data") renderData(main);
    else if (r === "settings") renderSettings(main);
    else if (r.indexOf("m/") === 0) {
      var m = r.slice(2);
      moduleState[m] = moduleState[m] || {};
      M.render(main, m, moduleState[m]);
    } else {
      main.innerHTML = U.emptyState("Page not found", "Choose a page from the menu.");
    }
  }

  /* ---------- Reports ---------- */
  function renderReports(root) {
    var inv = D.list("invoices");
    var active = inv.filter(function (i) { return i.status !== "Cancelled" && i.status !== "Reversed"; });
    var rows = active.map(function (i) {
      var p = D.get("patients", i.patientId);
      return "<tr><td>" + U.esc(i.number) + "</td><td>" + U.fmtDate(i.date) + "</td><td>" + U.esc(p ? p.name : "-") + "</td><td>" + U.money(i.amount) + "</td><td>" + U.esc(i.status) + "</td></tr>";
    }).join("");
    var paid = active.filter(function (i) { return i.status === "Paid"; }).reduce(function (s, i) { return s + Number(i.amount); }, 0);
    var unpaid = active.filter(function (i) { return i.status === "Unpaid"; }).reduce(function (s, i) { return s + Number(i.amount); }, 0);
    root.innerHTML =
      '<h1>Reports</h1><div class="card">' +
      '<p>Printable reports use the current data. Use your browser\'s print dialog to save as PDF.</p>' +
      '<div class="form-actions" style="justify-content:flex-start">' +
      '<button class="btn" id="rep-billing" type="button">Print billing report</button>' +
      '<button class="btn btn-outline" id="rep-appts" type="button">Print appointments report</button>' +
      '<button class="btn btn-outline" id="rep-patients" type="button">Print patients report</button></div></div>' +
      '<div class="card"><h2>Billing summary</h2><div class="grid cols-3">' +
      '<div class="stat"><div class="label">Paid</div><div class="value">' + U.money(paid) + '</div></div>' +
      '<div class="stat"><div class="label">Unpaid</div><div class="value">' + U.money(unpaid) + '</div></div>' +
      '<div class="stat"><div class="label">Invoices (active)</div><div class="value">' + active.length + '</div></div></div></div>';
    document.getElementById("rep-billing").addEventListener("click", function () {
      U.printReport("Billing report", "<table><thead><tr><th>Invoice</th><th>Date</th><th>Patient</th><th>Amount</th><th>Status</th></tr></thead><tbody>" + rows + "</tbody></table><p><strong>Paid: " + U.money(paid) + " | Unpaid: " + U.money(unpaid) + "</strong></p>");
    });
    document.getElementById("rep-appts").addEventListener("click", function () {
      var a = D.list("appointments").map(function (x) {
        var p = D.get("patients", x.patientId), d = D.get("doctors", x.doctorId);
        return "<tr><td>" + U.fmtDate(x.date) + "</td><td>" + x.time + "</td><td>" + U.esc(p ? p.name : "-") + "</td><td>" + U.esc(d ? d.name : "-") + "</td><td>" + U.esc(x.status) + "</td></tr>";
      }).join("");
      U.printReport("Appointments report", "<table><thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Doctor</th><th>Status</th></tr></thead><tbody>" + a + "</tbody></table>");
    });
    document.getElementById("rep-patients").addEventListener("click", function () {
      var p = D.list("patients").map(function (x) {
        return "<tr><td>" + U.esc(x.name) + "</td><td>" + U.esc(x.gender) + "</td><td>" + U.esc(x.phone) + "</td><td>" + U.esc(x.bloodGroup || "") + "</td></tr>";
      }).join("");
      U.printReport("Patients report", "<table><thead><tr><th>Name</th><th>Gender</th><th>Phone</th><th>Blood</th></tr></thead><tbody>" + p + "</tbody></table>");
    });
  }

  /* ---------- Data: export / import / reset ---------- */
  function renderData(root) {
    root.innerHTML =
      '<h1>Data: export and import</h1>' +
      '<div class="card"><h2>Export</h2><p>Download all your clinic data as a JSON file. Keep it as a backup.</p>' +
      '<button class="btn" id="btn-export" type="button">Export JSON</button></div>' +
      '<div class="card"><h2>Import</h2><p>Replace all current data with a JSON backup. Export first if you need the current data.</p>' +
      '<div class="field"><label for="imp-file">Choose a CareFlow JSON file</label><input id="imp-file" type="file" accept="application/json,.json"><div class="error" id="imp-err" role="alert"></div></div>' +
      '<button class="btn btn-outline" id="btn-import" type="button">Import and replace</button></div>' +
      '<div class="card"><h2>Reset</h2><p>Restore the sample data. Your current data will be replaced.</p>' +
      '<button class="btn btn-danger" id="btn-reset" type="button">Reset to sample data</button></div>';

    document.getElementById("btn-export").addEventListener("click", function () {
      U.download("careflow-backup-" + D.today() + ".json", D.exportJson());
      U.toast("Backup downloaded.", "ok");
    });
    document.getElementById("btn-import").addEventListener("click", function () {
      var f = document.getElementById("imp-file").files[0];
      var err = document.getElementById("imp-err");
      err.textContent = "";
      if (!f) { err.textContent = "Choose a file first."; return; }
      var reader = new FileReader();
      reader.onload = function () {
        try { D.importJson(String(reader.result)); U.toast("Data imported.", "ok"); route(); }
        catch (e) { err.textContent = e.message; }
      };
      reader.readAsText(f);
    });
    document.getElementById("btn-reset").addEventListener("click", function () {
      U.confirmBox("Replace all data with the sample data?", function () {
        D.resetToSample(); U.toast("Sample data restored.", "ok"); route();
      }, { title: "Reset data", yes: "Reset", danger: true });
    });
  }

  /* ---------- Settings ---------- */
  function renderSettings(root) {
    var s = D.list("branches");
    var settings = JSON.parse(localStorage.getItem("careflow_settings_v1") || "null") || { clinicName: "CareFlow Clinic", currency: "PKR", clinicPhone: "042-111-000-111" };
    root.innerHTML =
      '<h1>Settings</h1><div class="card"><form id="set-form" novalidate>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="set-name">Clinic name *</label><input id="set-name" name="clinicName" required minlength="3" maxlength="60" value="' + U.esc(settings.clinicName) + '"><div class="error" id="set-name-err"></div></div>' +
      '<div class="field"><label for="set-phone">Clinic phone *</label><input id="set-phone" name="clinicPhone" required value="' + U.esc(settings.clinicPhone) + '"><div class="error" id="set-phone-err"></div></div>' +
      '<div class="field"><label for="set-cur">Currency</label><input id="set-cur" name="currency" value="' + U.esc(settings.currency) + '" readonly></div>' +
      "</div><button class='btn' type='submit'>Save settings</button><div id='set-msg' aria-live='polite'></div></form></div>";
    document.getElementById("set-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, errors = {};
      if (f.clinicName.value.trim().length < 3) errors.clinicName = "Name needs at least 3 characters.";
      if (!/^[0-9+\- ]{7,20}$/.test(f.clinicPhone.value.trim())) errors.clinicPhone = "Enter a valid phone number.";
      U.showFieldErrors(f, errors);
      if (Object.keys(errors).length) return;
      localStorage.setItem("careflow_settings_v1", JSON.stringify({ clinicName: f.clinicName.value.trim(), clinicPhone: f.clinicPhone.value.trim(), currency: "PKR" }));
      U.toast("Settings saved.", "ok");
    });
  }

  window.addEventListener("hashchange", route);
  D.onChange(function () { /* screens re-render on user action; no global refresh */ });
  if (!location.hash) location.hash = "#/home";
  route();
})();