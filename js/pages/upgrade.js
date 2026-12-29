/* ==========================================================
   upgrade.js: the "Do you want to make this DYNAMIC?" page.
   Explains local-only data and lists the upgrade steps.
   ========================================================== */
(function (global) {
  "use strict";
  var U = global.UI;

  function render(root) {
    root.innerHTML =
      '<h1>Make this DYNAMIC</h1>' +
      '<div class="card"><h2>Where your data lives today</h2>' +
      "<p>Everything you enter in this app is saved only in <strong>this browser</strong>, using localStorage. Another computer, another browser, or a cleared cache will not see it. Only one person can use the data at a time, and there are no real logins.</p>" +
      "<p>This is ideal for learning, design reviews and demos. For a real clinic, the next step is a server with a database.</p></div>" +
      '<div class="card"><h2>The next step: a live, multi-user system</h2>' +
      "<ul><li>Python (for example FastAPI or Flask) as the API server.</li><li>PostgreSQL as the database, with tables for patients, doctors, appointments, invoices and audit logs.</li><li>Real logins with hashed passwords, and roles for receptionist, doctor, patient and super admin.</li><li>Many users on many computers at the same time, with the same data.</li><li>A live server with HTTPS.</li></ul></div>" +
      '<div class="card"><h2>Upgrade steps</h2><ol>' +
      "<li><strong>Export your data</strong> from Data (Export JSON). Keep this file.</li>" +
      "<li><strong>Set up PostgreSQL</strong> and create a database called careflow.</li>" +
      "<li><strong>Create the tables</strong> one per module, using the same field names as the screens (see js/data.js MODULES).</li>" +
      "<li><strong>Build the API</strong> in Python: one route per module with list, get, create, update, remove, cancel and reverse. Validate on the server too.</li>" +
      "<li><strong>Replace the storage</strong>: change the bodies of the functions in js/data.js to call fetch() on your API. The screens do not change.</li>" +
      "<li><strong>Add authentication</strong> and check roles on every route.</li>" +
      "<li><strong>Import your JSON backup</strong> into the database with a small script.</li>" +
      "<li><strong>Deploy</strong> the API and database to a hosting service, then point the front end to it.</li></ol>" +
      '<p><a class="btn btn-outline" href="#/data">Back to Data</a> <a class="btn" href="#/">Back to dashboard</a></p></div>';
  }

  global.UpgradePage = { render: render };
})(window);