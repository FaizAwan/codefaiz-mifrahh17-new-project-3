/* ==========================================================
   public.js: Home, About, Features, Services, Contact Us.
   Contact form saves into the "contact messages" list locally.
   No invented testimonials or statistics.
   ========================================================== */
(function (global) {
  "use strict";
  var U = global.UI;

  function header(active) {
    var items = [["home", "Home"], ["about", "About"], ["features", "Features"], ["services", "Services"], ["pricing", "Pricing"], ["contact", "Contact Us"]];
    return '<header class="site-header"><div class="inner">' +
      '<a href="#/home" class="brand-link" style="font-family:var(--font-head);font-weight:700;color:var(--c-primary-dark);text-decoration:none;font-size:1.2rem">CareFlow</a>' +
      '<nav class="site-nav" aria-label="Main">' +
      items.map(function (i) { return '<a href="#/' + i[0] + '"' + (active === i[0] ? ' aria-current="page"' : "") + ">" + i[1] + "</a>"; }).join("") +
      "</nav><span class='spacer'></span>" +
      '<a class="btn btn-outline btn-sm" href="#/login">Log in</a> ' +
      '<a class="btn btn-sm" href="#/signup">Start demo</a></div></header>';
  }

  function footer() {
    return '<footer class="site-footer"><div class="inner"><div>' +
      "<strong>CareFlow</strong><p>Clinic management for appointments, patient files, prescriptions and bills. Demo build: data stays in this browser.</p></div>" +
      '<div><h2 style="color:#fff;font-size:1rem">Pages</h2><p><a href="#/about">About</a><br><a href="#/features">Features</a><br><a href="#/services">Services</a><br><a href="#/pricing">Pricing</a></p></div>' +
      '<div><h2 style="color:#fff;font-size:1rem">Contact</h2><p><a href="#/contact">Contact Us</a><br>Lahore, Pakistan</p></div>' +
      "</div></footer>";
  }

  function layout(active, inner) {
    return header(active) + '<main id="main">' + inner + "</main>" + footer();
  }

  function home() {
    return layout("home",
      '<section class="hero"><div class="hero-inner"><div>' +
      "<h1>Run your clinic from one calm, organised screen</h1>" +
      '<p class="lead">Appointments, patient files, prescriptions and bills, in one place. Built for receptionists, doctors and patients.</p>' +
      '<p><a class="btn" href="#/signup">Start the demo</a> <a class="btn btn-outline" href="#/features">See features</a></p>' +
      '</div><div class="card"><h2>Today at a glance</h2><p class="note">Live from your local demo data.</p>' +
      '<div id="home-stats"></div></div></div></section>' +
      '<section class="section"><h2>Built for daily clinic work</h2><div class="grid cols-3">' +
      card("Appointments", "Book by doctor and time slot. A slot can never be double booked.") +
      card("Patient files", "Keep contact details, blood group and history together.") +
      card("Billing", "Invoices, payments and reversals with a clear reason on every change.") +
      "</div></section>");
  }

  function card(t, d) { return '<div class="card"><div class="feature-icon" aria-hidden="true">' + t.charAt(0) + "</div><h3>" + t + "</h3><p>" + d + "</p></div>"; }

  function about() {
    return layout("about",
      '<section class="section"><h1>About CareFlow</h1>' +
      "<p>CareFlow is a clinic management system built to make everyday work in a small clinic simpler. It keeps appointments, patient records, prescriptions and billing together, so the front desk and the doctors see the same information.</p>" +
      "<p>This is a front-end demo. It runs entirely in your browser and saves data locally. A full version adds real logins, many users and a live server.</p>" +
      '<p><a class="btn btn-outline" href="#/contact">Ask us a question</a></p></section>');
  }

  function features() {
    var list = [
      ["Scheduling", "Doctor schedules and conflict-free appointment booking."],
      ["Patients", "Searchable patient files with contact and medical basics."],
      ["Billing", "Invoices, payments, expenses, and reversible transactions."],
      ["Reports", "Print any list and export or import your data as JSON."],
      ["Audit trail", "Every create, update, cancel and reverse is recorded."],
      ["Roles", "Receptionist, doctor and patient views (demo)."]
    ];
    return layout("features", '<section class="section"><h1>Features</h1><div class="grid cols-3">' +
      list.map(function (i) { return card(i[0], i[1]); }).join("") + "</div></section>");
  }

  function services() {
    return layout("services",
      '<section class="section"><h1>Services</h1><div class="grid cols-2">' +
      card("General consultation", "Walk-in and booked visits with a General Physician.") +
      card("Specialist clinics", "Cardiology, Dermatology, Paediatrics, Orthopaedics and Gynaecology.") +
      card("Lab requests", "Order tests and track results on the patient file.") +
      card("Certificates", "Fitness and medical certificates printed from the record.") +
      "</div><p class='note'>Fees are set per clinic in the Services and fees list.</p></section>");
  }

  function contact() {
    var html = layout("contact",
      '<section class="section"><h1>Contact Us</h1><div class="grid cols-2"><div class="card">' +
      '<form id="contact-form" novalidate>' +
      '<div class="field"><label for="c-name">Your name *</label><input id="c-name" name="name" required minlength="3" maxlength="60"><div class="error" id="c-name-err"></div></div>' +
      '<div class="field"><label for="c-email">Email *</label><input id="c-email" name="email" type="email" required><div class="error" id="c-email-err"></div></div>' +
      '<div class="field"><label for="c-msg">Message *</label><textarea id="c-msg" name="message" required minlength="10" maxlength="500"></textarea><div class="error" id="c-msg-err"></div></div>' +
      '<button class="btn" type="submit">Send message</button><div id="c-msg-box" aria-live="polite" style="margin-top:.75rem"></div></form></div>' +
      '<div class="card"><h2>Visit us</h2><p>Main Boulevard, Lahore</p><p>Phone: 042-111-000-111</p><p class="note">Messages are stored locally in this demo and appear in the admin panel.</p></div>' +
      "</div></section>");
    return html;
  }

  function bindContact() {
    var form = document.getElementById("contact-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.name.value.trim(), email = form.email.value.trim(), msg = form.message.value.trim();
      var errors = {};
      if (name.length < 3) errors.name = "Enter your name (at least 3 characters).";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email.";
      if (msg.length < 10) errors.message = "Write at least 10 characters.";
      U.showFieldErrors(form, errors);
      if (Object.keys(errors).length) return;
      var db = global.CareFlowLocal.addContact({ name: name, email: email, message: msg });
      form.reset();
      document.getElementById("c-msg-box").innerHTML = '<div class="alert ok">Thank you. Your message was saved (demo).</div>';
    });
  }

  global.PublicPages = {
    home: function () { return home(); },
    about: function () { return about(); },
    features: function () { return features(); },
    services: function () { return services(); },
    contact: function () { return contact(); },
    bindContact: bindContact,
    afterRender: function (name) {
      if (name === "home") {
        var s = document.getElementById("home-stats");
        if (s) {
          var t = global.CareFlowData.list("appointments").filter(function (a) { return a.date === global.CareFlowData.today(); });
          s.innerHTML = '<div class="grid cols-2"><div class="stat"><div class="label">Appointments today</div><div class="value">' + t.length +
            '</div></div><div class="stat"><div class="label">Patients on file</div><div class="value">' + global.CareFlowData.list("patients").length + "</div></div></div>";
        }
      }
      if (name === "contact") bindContact();
    }
  };
})(window);