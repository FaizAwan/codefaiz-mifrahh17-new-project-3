/* ==========================================================
   ui.js: shared helpers: escaping, forms, tables with search,
   sort, filter and pagination, modals, toasts, confirm, print.
   Screens never write raw HTML from user input: always use esc().
   ========================================================== */
(function (global) {
  "use strict";

  function esc(v) {
    return String(v === undefined || v === null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function $(sel, root) { return (root || document).querySelector(sel); }

  function toast(msg, type) {
    var box = $("#toasts");
    if (!box) return;
    var t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.setAttribute("role", type === "error" ? "alert" : "status");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3800);
  }

  function badge(status) {
    var s = String(status || "");
    var cls = "";
    if (/Paid|Completed|Active|Checked In/.test(s)) cls = "ok";
    else if (/Unpaid|Booked|Pending/.test(s)) cls = "warn";
    else if (/Cancel|Reverse|No Show|Suspended/.test(s)) cls = "danger";
    else if (/Trial/.test(s)) cls = "info";
    return '<span class="badge ' + cls + '">' + esc(s) + "</span>";
  }

  function money(n) {
    var s = Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 });
    return "PKR " + s;
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(String(iso).length === 10 ? iso + "T00:00:00" : iso);
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  /* ---------- Modal ---------- */
  function openModal(title, bodyHtml, onMount) {
    closeModal();
    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.id = "modal-wrap";
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head"><h2 id="modal-title">' + esc(title) + '</h2>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-close aria-label="Close dialog">Close</button></div>' +
      '<div id="modal-body">' + bodyHtml + "</div></div>";
    document.body.appendChild(wrap);
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.hasAttribute("data-close")) closeModal();
    });
    document.addEventListener("keydown", escClose);
    var first = wrap.querySelector("input,select,textarea,button:not([data-close])") || wrap.querySelector("[data-close]");
    if (first) first.focus();
    if (onMount) onMount(wrap.querySelector("#modal-body"));
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }
  function closeModal() {
    var w = document.getElementById("modal-wrap");
    if (w) w.remove();
    document.removeEventListener("keydown", escClose);
  }

  function confirmBox(message, onYes, opts) {
    opts = opts || {};
    var html =
      '<p>' + esc(message) + '</p>' +
      (opts.reason ? '<div class="field"><label for="cf-reason">Reason (required, at least 5 characters)</label>' +
        '<textarea id="cf-reason" required minlength="5" aria-describedby="cf-reason-err"></textarea>' +
        '<div class="error" id="cf-reason-err"></div></div>' : "") +
      '<div class="form-actions"><button class="btn btn-outline" type="button" data-close>Go back</button>' +
      '<button class="btn ' + (opts.danger ? "btn-danger" : "") + '" type="button" id="cf-yes">' + esc(opts.yes || "Confirm") + "</button></div>";
    openModal(opts.title || "Please confirm", html, function (body) {
      body.querySelector("#cf-yes").addEventListener("click", function () {
        var reason = "";
        if (opts.reason) {
          reason = body.querySelector("#cf-reason").value.trim();
          var err = body.querySelector("#cf-reason-err");
          if (reason.length < 5) { err.textContent = "Please write a reason of at least 5 characters."; body.querySelector("#cf-reason").setAttribute("aria-invalid", "true"); return; }
        }
        closeModal();
        onYes(reason);
      });
    });
  }

  /* ---------- Form builder: generates labelled inputs from module field definitions ---------- */
  function buildForm(fields, values, refOptions) {
    values = values || {};
    return fields.map(function (f) {
      if (f.autoGen) return "";
      var id = "f-" + f.name;
      var v = values[f.name] !== undefined ? values[f.name] : "";
      var req = f.required ? " required" : "";
      var hint = f.hint ? '<span class="hint">' + esc(f.hint) + "</span>" : "";
      var input = "";
      if (f.type === "select") {
        input = '<select id="' + id + '" name="' + f.name + '"' + req + ">" +
          (f.options || []).map(function (o) {
            return '<option value="' + esc(o) + '"' + (String(v) === String(o) ? " selected" : "") + ">" + esc(o || "Select...") + "</option>";
          }).join("") + "</select>";
      } else if (f.type === "ref") {
        var opts = (refOptions && refOptions[f.ref]) || [];
        input = '<select id="' + id + '" name="' + f.name + '"' + req + ">" +
          '<option value="">Select...</option>' +
          opts.map(function (o) {
            return '<option value="' + esc(o.id) + '"' + (v === o.id ? " selected" : "") + ">" + esc(o.label) + "</option>";
          }).join("") + "</select>";
      } else if (f.type === "textarea") {
        input = '<textarea id="' + id + '" name="' + f.name + '"' + (f.max ? ' maxlength="' + f.max + '"' : "") + req + ">" + esc(v) + "</textarea>";
      } else {
        input = '<input id="' + id + '" name="' + f.name + '" type="' + f.type + '" value="' + esc(v) + '"' +
          (f.min !== undefined && f.type !== "number" ? ' minlength="' + f.min + '"' : "") +
          (f.max !== undefined && f.type !== "number" ? ' maxlength="' + f.max + '"' : "") +
          (f.type === "number" ? ' min="' + (f.min || 0) + '" step="1"' : "") +
          (f.type === "time" ? ' step="' + (f.step || 60) + '"' : "") +
          req + ">";
      }
      var span = (f.type === "textarea" || f.wide) ? " span-2" : "";
      return '<div class="field' + span + '"><label for="' + id + '">' + esc(f.label) + (f.required ? " *" : "") + "</label>" +
        input + hint + '<div class="error" id="' + id + '-err" aria-live="polite"></div></div>';
    }).join("");
  }

  function readForm(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      data[el.name] = el.value;
    });
    return data;
  }

  // Shows field errors under inputs and sets aria-invalid for screen readers.
  function showFieldErrors(form, errors) {
    form.querySelectorAll(".error").forEach(function (e) { e.textContent = ""; });
    form.querySelectorAll("[aria-invalid]").forEach(function (e) { e.removeAttribute("aria-invalid"); });
    Object.keys(errors || {}).forEach(function (name) {
      var el = form.querySelector('[name="' + name + '"]');
      var err = form.querySelector("#f-" + name + "-err");
      if (err) err.textContent = errors[name];
      if (el) { el.setAttribute("aria-invalid", "true"); }
    });
    var first = form.querySelector('[aria-invalid="true"]');
    if (first) first.focus();
  }

  /* ---------- Table engine: search, filter, sort, pagination ---------- */
  function tableState(defaults) {
    return Object.assign({ q: "", filters: {}, sort: "", dir: "asc", page: 1, perPage: 8 }, defaults || {});
  }

  function applyTable(rows, cfg, st) {
    var out = rows.slice();
    if (st.q) {
      var q = st.q.toLowerCase();
      out = out.filter(function (r) {
        return cfg.searchFields.some(function (f) { return String(cfg.resolve ? cfg.resolve(r, f) : (r[f] || "")).toLowerCase().indexOf(q) > -1; });
      });
    }
    Object.keys(st.filters).forEach(function (k) {
      if (st.filters[k]) out = out.filter(function (r) { return String(r[k]) === st.filters[k]; });
    });
    if (st.sort) {
      out.sort(function (a, b) {
        var x = cfg.resolve ? cfg.resolve(a, st.sort) : a[st.sort];
        var y = cfg.resolve ? cfg.resolve(b, st.sort) : b[st.sort];
        x = x === undefined ? "" : x; y = y === undefined ? "" : y;
        if (typeof x === "number" && typeof y === "number") return st.dir === "asc" ? x - y : y - x;
        return st.dir === "asc" ? String(x).localeCompare(String(y)) : String(y).localeCompare(String(x));
      });
    }
    var total = out.length;
    var pages = Math.max(1, Math.ceil(total / st.perPage));
    if (st.page > pages) st.page = pages;
    var start = (st.page - 1) * st.perPage;
    return { rows: out.slice(start, start + st.perPage), total: total, pages: pages, page: st.page };
  }

  function pagerHtml(res, scope) {
    if (res.total === 0) return "";
    return '<nav class="pager" aria-label="Pagination">' +
      '<span>Page ' + res.page + " of " + res.pages + " (" + res.total + " records)</span>" +
      '<button class="btn btn-outline btn-sm" data-page="' + (res.page - 1) + '" data-scope="' + scope + '"' + (res.page <= 1 ? " disabled" : "") + ">Previous</button>" +
      '<button class="btn btn-outline btn-sm" data-page="' + (res.page + 1) + '" data-scope="' + scope + '"' + (res.page >= res.pages ? " disabled" : "") + ">Next</button></nav>";
  }

  function sortHeader(label, key, st) {
    var arrow = st.sort === key ? (st.dir === "asc" ? " ▲" : " ▼") : "";
    var aria = st.sort === key ? (st.dir === "asc" ? "ascending" : "descending") : "none";
    return '<th scope="col" aria-sort="' + aria + '"><button class="sort" data-sort="' + key + '">' + esc(label) + arrow + "</button></th>";
  }

  function emptyState(title, text, actionHtml) {
    return '<div class="empty"><h3>' + esc(title) + "</h3><p>" + esc(text) + "</p>" + (actionHtml || "") + "</div>";
  }

  /* ---------- Print a plain HTML report in a new window ---------- */
  function printReport(title, bodyHtml) {
    var w = window.open("", "_blank", "width=900,height=700");
    if (!w) { toast("Allow pop-ups to print the report.", "error"); return; }
    w.document.write(
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + "</title>" +
      '<style>body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;padding:24px}h1{font-size:20px}' +
      'table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}' +
      'th{background:#f1f5f9}.meta{color:#475569;font-size:12px;margin-bottom:12px}</style></head><body>' +
      "<h1>" + esc(title) + '</h1><div class="meta">Printed ' + new Date().toLocaleString() + "</div>" + bodyHtml +
      "<script>window.onload=function(){window.print();}<\/script></body></html>"
    );
    w.document.close();
  }

  /* ---------- Download a text file (used for export) ---------- */
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  global.UI = {
    esc: esc, $: $, toast: toast, badge: badge, money: money, fmtDate: fmtDate,
    openModal: openModal, closeModal: closeModal, confirmBox: confirmBox,
    buildForm: buildForm, readForm: readForm, showFieldErrors: showFieldErrors,
    tableState: tableState, applyTable: applyTable, pagerHtml: pagerHtml,
    sortHeader: sortHeader, emptyState: emptyState, printReport: printReport, download: download
  };
})(window);