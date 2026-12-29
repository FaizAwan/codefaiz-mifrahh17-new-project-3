/* ==========================================================
   dashboard.js: staff dashboard. Totals are calculated from
   data.js on every render. Shows the DYNAMIC banner.
   ========================================================== */
(function (global) {
  "use strict";
  var D = global.CareFlowData;
  var U = global.UI;

  function totals() {
    var inv = D.list("invoices");
    var active = inv.filter(function (i) { return i.status !== "Cancelled" && i.status !== "Reversed"; });
    var paid = active.filter(function (i) { return i.status === "Paid"; }).reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
    var unpaid = active.filter(function (i) { return i.status === "Unpaid"; }).reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
    var today = D.today();
    return {
      patients: D.list("patients").length,
      doctors: D.list("doctors").length,
      appointmentsToday: D.list("appointments").filter(function (a) { return a.date === today && a.status !== "Cancelled"; }).length,
      booked: D.list("appointments").filter(function (a) { return a.status === "Booked"; }).length,
      invoicesCount: active.length,
      paid: paid,
      unpaid: unpaid,
      revenue: paid
    };
  }

  function render(root) {
    var t = totals();
    var s = D.list("appointments").filter(function (a) { return a.date === D.today(); });
    var clinicName = (global.CareFlowData.list("branches")[0] || { name: "CareFlow" }).name;
    root.innerHTML =
      '<div class="banner" role="region" aria-label="Dynamic upgrade">' +
      '<div><strong>This is a demo that saves data only in this browser.</strong><p>Want real logins, many users and a live server?</p></div>' +
      '<a class="btn" href="#/upgrade">Do you want to make this DYNAMIC?</a></div>' +
      '<h1>Dashboard</h1>' +
      '<div class="grid cols-4">' +
      stat("Patients", t.patients) +
      stat("Doctors", t.doctors) +
      stat("Appointments today", t.appointmentsToday) +
      stat("Booked (upcoming)", t.booked) +
      stat("Paid revenue", U.money(t.paid)) +
      stat("Unpaid", U.money(t.unpaid)) +
      stat("Active invoices", t.invoicesCount) +
      stat("Branch", clinicName) +
      "</div>" +
      '<div class="grid cols-2" style="margin-top:1rem">' +
      '<div class="card"><div class="card-head"><h2>Today\'s appointments</h2><a href="#/m/appointments">All appointments</a></div>' +
      (s.length ? '<ul>' + s.map(function (a) {
        var p = D.get("patients", a.patientId), d = D.get("doctors", a.doctorId);
        return "<li><strong>" + a.time + "</strong> " + U.esc(p ? p.name : "-") + " with " + U.esc(d ? d.name : "-") + " " + U.badge(a.status) + "</li>";
      }).join("") + "</ul>" : U.emptyState("No appointments today", "Book one from the Appointments page.")) +
      '</div><div class="card"><div class="card-head"><h2>Quick actions</h2></div>' +
      '<p><a class="btn" href="#/m/patients">Add patient</a> <a class="btn btn-outline" href="#/m/appointments">Book appointment</a></p>' +
      '<p><a class="btn btn-outline" href="#/reports">Printable reports</a> <a class="btn btn-outline" href="#/data">Export / import data</a></p>' +
      "</div></div>";
  }

  function stat(label, value) {
    return '<div class="card stat"><div class="label">' + U.esc(label) + '</div><div class="value">' + U.esc(value) + "</div></div>";
  }

  global.DashboardPage = { render: render };
})(window);