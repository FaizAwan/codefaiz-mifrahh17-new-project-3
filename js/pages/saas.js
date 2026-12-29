/* ==========================================================
   saas.js: Pricing, Sign up, Login (role switcher), tenant
   dashboard and super admin panel. DEMO ONLY: no real passwords
   or card details are collected. Sessions live in localStorage.
   ========================================================== */
(function (global) {
  "use strict";
  var U = global.UI;
  var SESSION_KEY = "careflow_session";

  var PLAN_PRICE = 6000; // PKR per month (from the brief)

  function session() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function setSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
  function clearSession() { localStorage.removeItem(SESSION_KEY); }

  function pricing() {
    return '<header class="site-header"><div class="inner"><a href="#/home" style="font-family:var(--font-head);font-weight:700;color:var(--c-primary-dark);text-decoration:none">CareFlow</a><span class="spacer"></span><a class="btn btn-outline btn-sm" href="#/login">Log in</a></div></header>' +
      '<main id="main"><section class="section"><h1>Pricing</h1><p>One plan, simple to understand. This is a demo of how billing could look.</p>' +
      '<div class="grid cols-2"><div class="card"><h2>Clinic plan</h2>' +
      '<div class="price">PKR ' + PLAN_PRICE.toLocaleString("en-PK") + ' <span style="font-size:1rem;color:var(--c-muted)">/ month</span></div>' +
      "<ul><li>Multiple doctors and branches</li><li>Appointments, patients, billing</li><li>Printable reports and JSON backup</li><li>Audit trail</li></ul>" +
      '<a class="btn btn-block" href="#/signup">Start demo signup</a><p class="note" style="margin-top:.5rem">Demo only. No payment is taken.</p></div>' +
      '<div class="card"><h2>Need more?</h2><p>Talk to us about custom setup, data import help or a live server.</p><a class="btn btn-outline" href="#/contact">Contact Us</a></div>' +
      "</div></section></main>";
  }

  function signup() {
    return '<main id="main" class="auth-wrap"><div class="card auth-card"><h1>Create a demo clinic</h1>' +
      '<p class="note">Demo only. Enter a name and email. No password is needed or stored in this build.</p>' +
      '<form id="signup-form" novalidate>' +
      '<div class="field"><label for="s-clinic">Clinic name *</label><input id="s-clinic" name="clinic" required minlength="3" maxlength="60"><div class="error" id="s-clinic-err"></div></div>' +
      '<div class="field"><label for="s-owner">Owner name *</label><input id="s-owner" name="owner" required minlength="3" maxlength="60"><div class="error" id="s-owner-err"></div></div>' +
      '<div class="field"><label for="s-email">Email *</label><input id="s-email" name="email" type="email" required><div class="error" id="s-email-err"></div></div>' +
      '<div class="field"><label for="s-plan">Plan</label><select id="s-plan" name="plan"><option>Clinic plan (PKR 6,000 / month)</option></select></div>' +
      '<button class="btn btn-block" type="submit">Create demo tenant</button><div id="s-msg" aria-live="polite"></div></form>' +
      '<p style="margin-top:1rem">Already set up? <a href="#/login">Log in</a></p></div></main>';
  }

  function login() {
    return '<main id="main" class="auth-wrap"><div class="card auth-card"><h1>Log in (demo)</h1>' +
      '<p class="note">Choose a role. Demo only: no password is checked and nothing is sent to a server.</p>' +
      '<div class="field"><span class="field-label" style="font-weight:600">Role</span>' +
      '<div class="role-switch" role="group" aria-label="Choose role">' +
      '<button type="button" class="btn" data-role="receptionist" aria-pressed="true">Receptionist</button>' +
      '<button type="button" class="btn" data-role="doctor" aria-pressed="false">Doctor</button>' +
      '<button type="button" class="btn" data-role="patient" aria-pressed="false">Patient</button>' +
      '<button type="button" class="btn" data-role="admin" aria-pressed="false">Super admin</button></div></div>' +
      '<form id="login-form" novalidate>' +
      '<div class="field"><label for="l-email">Email *</label><input id="l-email" name="email" type="email" required value="reception@careflow.demo"><div class="error" id="l-email-err"></div></div>' +
      '<div class="field"><label for="l-pass">Password</label><input id="l-pass" name="pass" type="password" placeholder="Not checked in demo" autocomplete="off"><span class="hint">Leave empty. This demo does not store passwords.</span></div>' +
      '<input type="hidden" name="role" value="receptionist">' +
      '<button class="btn btn-block" type="submit">Continue</button><div id="l-msg" aria-live="polite"></div></form></div></main>';
  }

  function bindSignup() {
    var f = document.getElementById("signup-form");
    if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var errors = {};
      if (f.clinic.value.trim().length < 3) errors.clinic = "Clinic name needs at least 3 characters.";
      if (f.owner.value.trim().length < 3) errors.owner = "Owner name needs at least 3 characters.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) errors.email = "Enter a valid email.";
      U.showFieldErrors(f, errors);
      if (Object.keys(errors).length) return;
      setSession({ name: f.owner.value.trim(), email: f.email.value.trim(), role: "tenant", clinic: f.clinic.value.trim(), plan: "Clinic plan", tenantId: "t_" + Date.now() });
      location.hash = "#/tenant";
    });
  }

  function bindLogin() {
    var f = document.getElementById("login-form");
    if (!f) return;
    document.querySelectorAll("[data-role]").forEach(function (b) {
      b.addEventListener("click", function () {
        var role = b.getAttribute("data-role");
        f.role.value = role;
        document.querySelectorAll("[data-role]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        f.email.value = { receptionist: "reception@careflow.demo", doctor: "ayesha@careflow.demo", patient: "ali@example.com", admin: "owner@careflow.demo" }[role];
      });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { U.showFieldErrors(f, { email: "Enter a valid email." }); return; }
      var role = f.role.value;
      setSession({ name: email.split("@")[0], email: email, role: role, clinic: "CareFlow Clinic" });
      location.hash = role === "admin" ? "#/admin" : "#/tenant";
    });
  }

  function tenantDashboard() {
    var s = session() || { name: "Guest", role: "receptionist", clinic: "CareFlow Clinic" };
    var rows = [["Patients", global.CareFlowData.list("patients").length], ["Doctors", global.CareFlowData.list("doctors").length], ["Appointments", global.CareFlowData.list("appointments").length]];
    return '<header class="site-header"><div class="inner"><a href="#/home" style="font-family:var(--font-head);font-weight:700;color:var(--c-primary-dark);text-decoration:none">CareFlow</a><span class="spacer"></span>' +
      '<span class="note">' + U.esc(s.name) + " (" + U.esc(s.role) + ")</span> <a class='btn btn-outline btn-sm' href='#/home' data-logout>Log out</a></div></header>' +
      '<main id="main" class="content"><h1>' + U.esc(s.clinic || "Clinic") + " dashboard</h1>" +
      '<p class="note">Plan: Clinic plan, PKR 6,000 / month (demo). Open the clinic app to manage data.</p>' +
      '<div class="grid cols-3">' + rows.map(function (r) { return '<div class="card stat"><div class="label">' + r[0] + '</div><div class="value">' + r[1] + "</div></div>"; }).join("") + "</div>" +
      '<div class="card"><h2>Open the clinic app</h2><p>The full management screens are in the staff app.</p><a class="btn" href="#/app">Open clinic app</a></div></main>';
  }

  function adminPanel() {
    var s = session();
    if (!s || s.role !== "admin") {
      return '<main id="main" class="auth-wrap"><div class="card auth-card"><h1>Super admin only</h1><p>Log in with the Super admin role to see this panel.</p><a class="btn" href="#/login">Go to login</a></div></main>';
    }
    var tenants = [
      { name: "CareFlow Clinic (demo)", plan: "Clinic plan", status: "Active" },
      { name: "Sample Family Clinic (demo)", plan: "Clinic plan", status: "Trial" }
    ];
    var subs = [
      { tenant: "CareFlow Clinic (demo)", start: "2025-01-01", status: "Active", amount: 6000 }
    ];
    return '<header class="site-header"><div class="inner"><a href="#/home" style="font-family:var(--font-head);font-weight:700;color:var(--c-primary-dark);text-decoration:none">CareFlow</a><span class="spacer"></span><a class="btn btn-outline btn-sm" href="#/home" data-logout>Log out</a></div></header>' +
      '<main id="main" class="content"><h1>Super admin panel</h1>' +
      '<div class="card"><h2>Tenants</h2><div class="table-wrap"><table><thead><tr><th>Name</th><th>Plan</th><th>Status</th></tr></thead><tbody>' +
      tenants.map(function (t) { return "<tr><td>" + U.esc(t.name) + "</td><td>" + U.esc(t.plan) + "</td><td>" + U.badge(t.status) + "</td></tr>"; }).join("") +
      '</tbody></table></div></div><div class="card"><h2>Subscriptions</h2><div class="table-wrap"><table><thead><tr><th>Tenant</th><th>Since</th><th>Status</th><th>Amount</th></tr></thead><tbody>' +
      subs.map(function (t) { return "<tr><td>" + U.esc(t.tenant) + "</td><td>" + U.fmtDate(t.start) + "</td><td>" + U.badge(t.status) + "</td><td>" + U.money(t.amount) + "</td></tr>"; }).join("") +
      '</tbody></table></div><p class="note">Subscription records are never erased. Use Cancel or Reverse with a reason in production builds.</p></div>' +
      '<div class="card"><h2>Contact messages</h2>' + contactList() + "</div></main>";
  }

  function contactList() {
    var msgs = global.CareFlowLocal.listContacts();
    if (!msgs.length) return '<p class="note">No messages yet. Messages from the Contact Us page appear here.</p>';
    return '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Message</th><th>Date</th></tr></thead><tbody>' +
      msgs.map(function (m) { return "<tr><td>" + U.esc(m.name) + "</td><td>" + U.esc(m.email) + "</td><td>" + U.esc(m.message) + "</td><td>" + U.fmtDate(m.at) + "</td></tr>"; }).join("") +
      "</tbody></table></div>";
  }

  global.SaasPages = {
    pricing: pricing, signup: signup, login: login,
    tenant: tenantDashboard, admin: adminPanel,
    afterRender: function (name) {
      if (name === "signup") bindSignup();
      if (name === "login") bindLogin();
      if (name === "tenant" || name === "admin") {
        document.querySelectorAll("[data-logout]").forEach(function (a) { a.addEventListener("click", function () { clearSession(); }); });
      }
    },
    session: session, clearSession: clearSession
  };

  // Small local store for contact messages (kept separate from clinic data)
  global.CareFlowLocal = {
    listContacts: function () { try { return JSON.parse(localStorage.getItem("careflow_contacts") || "[]"); } catch (e) { return []; } },
    addContact: function (m) {
      var all = this.listContacts();
      all.unshift({ name: m.name, email: m.email, message: m.message, at: new Date().toISOString() });
      localStorage.setItem("careflow_contacts", JSON.stringify(all.slice(0, 200)));
      return all[0];
    }
  };
})(window);