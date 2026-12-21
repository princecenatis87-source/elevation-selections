/* Elevation Home Services — Selections & Quantities v1 */
(function () {
  "use strict";

  var PRODUCTS = window.ELEVATION_PRODUCTS || [];
  var CATEGORIES = window.ELEVATION_CATEGORIES || [];
  var BY_ID = {};
  PRODUCTS.forEach(function (p) { BY_ID[p.id] = p; });

  var ROOMS = ["Whole Home", "Living Room", "Kitchen", "Primary Bedroom", "Bedroom 2", "Bedroom 3",
    "Primary Bath", "Guest Bath", "Dining Room", "Hallway", "Office", "Laundry / Mudroom", "Other (type custom)"];
  var OTHER = "Other (type custom)";

  var UNITS = {
    flooring: { list: ["sq ft", "boxes"], def: "sq ft" },
    baseboards: { list: ["linear ft", "pieces"], def: "linear ft" },
    casings: { list: ["linear ft", "pieces"], def: "linear ft" },
    shoe: { list: ["linear ft", "pieces"], def: "linear ft" },
    doors: { list: ["doors"], def: "doors" }
  };
  var CAT_LABEL = { flooring: "Flooring", baseboards: "Baseboards", casings: "Casings", shoe: "Shoe & Trim", doors: "Doors" };
  var STORE_KEY = "elevation_selections_v1";
  var CONTACT_KEY = "elevation_contact_v1";

  var state = {
    category: "all",
    query: "",
    lines: [],          // {lid, pid, room, qty, unit, core, size, bifold, notes}
    sheetPid: null,
    sheetCore: "",
    who: "Customer"
  };

  var el = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtNum(n) {
    var r = Math.round(n * 100) / 100;
    return r.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  function unitShort(u, q) {
    if (u === "sq ft") return "sq ft";
    if (u === "linear ft") return "lf";
    if (u === "boxes") return q === 1 ? "box" : "boxes";
    if (u === "pieces") return q === 1 ? "piece" : "pieces";
    if (u === "doors") return q === 1 ? "door" : "doors";
    return u;
  }

  /* ---------- storage ---------- */
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.lines)); } catch (e) { /* private mode */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) state.lines = arr.filter(function (l) { return l && BY_ID[l.pid]; });
    } catch (e) { state.lines = []; }
  }
  function saveContact() {
    try {
      localStorage.setItem(CONTACT_KEY, JSON.stringify({
        who: state.who, rep: el("c-rep").value, name: el("c-name").value, phone: el("c-phone").value,
        email: el("c-email").value, address: el("c-address").value, notes: el("c-notes").value
      }));
    } catch (e) { /* ignore */ }
  }
  function loadContact() {
    try {
      var c = JSON.parse(localStorage.getItem(CONTACT_KEY) || "null");
      if (!c) return;
      state.who = c.who === "Sales Rep" ? "Sales Rep" : "Customer";
      el("c-rep").value = c.rep || ""; el("c-name").value = c.name || ""; el("c-phone").value = c.phone || "";
      el("c-email").value = c.email || ""; el("c-address").value = c.address || ""; el("c-notes").value = c.notes || "";
    } catch (e) { /* ignore */ }
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = el("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ---------- tabs + catalog ---------- */
  function countIn(cat) {
    return cat === "all" ? PRODUCTS.length : PRODUCTS.filter(function (p) { return p.category === cat; }).length;
  }
  function renderTabs() {
    el("tabs").innerHTML = CATEGORIES.map(function (c) {
      var active = state.category === c.id;
      return '<button type="button" class="tab' + (active ? " active" : "") + '" data-cat="' + c.id + '" aria-pressed="' + active + '">' +
        esc(c.label) + ' <span class="n">(' + countIn(c.id) + ")</span></button>";
    }).join("");
  }

  function matches(p, q) {
    if (!q) return true;
    var hay = (p.name + " " + p.code + " " + p.badge + " " + p.spec + " " + p.group + " " + (p.search || "") + " " + CAT_LABEL[p.category]).toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function lineCountFor(pid) {
    return state.lines.filter(function (l) { return l.pid === pid; }).length;
  }

  function cardHtml(p) {
    var n = lineCountFor(p.id);
    var btn = n > 0
      ? '<button type="button" class="btn-add added" data-add="' + p.id + '"><span class="chk" aria-hidden="true">✓</span> Added (' + n + ')</button>'
      : '<button type="button" class="btn-add" data-add="' + p.id + '">+ Add</button>';
    var codeLine = p.category === "flooring" ? '<p class="card-code">' + esc(p.code) + "</p>" : "";
    return '<article class="card" data-pid="' + p.id + '">' +
      '<div class="card-img ' + p.fit + '">' +
        '<img src="' + p.image + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
        (p.tag ? '<span class="card-tag">' + esc(p.tag) + "</span>" : "") +
      "</div>" +
      '<div class="card-body">' +
        '<h3 class="card-name">' + esc(p.name) + "</h3>" + codeLine +
        '<span class="card-badge">' + esc(p.badge) + "</span>" +
        btn +
      "</div></article>";
  }

  function renderCatalog() {
    var q = state.query.trim().toLowerCase();
    var html = "";
    var shown = 0;
    CATEGORIES.filter(function (c) { return c.id !== "all"; }).forEach(function (c) {
      if (state.category !== "all" && state.category !== c.id) return;
      var list = PRODUCTS.filter(function (p) { return p.category === c.id && matches(p, q); });
      if (!list.length) return;
      shown += list.length;
      html += '<section class="section" data-section="' + c.id + '"><div class="section-head"><h2>' + esc(c.title) +
        '</h2><span class="sub">' + esc(c.sub) + "</span></div>";
      var groups = [];
      list.forEach(function (p) { if (groups.indexOf(p.group) === -1) groups.push(p.group); });
      var showGroups = groups.length > 1;
      groups.forEach(function (g) {
        if (showGroups) html += '<p class="group-head">' + esc(g) + "</p>";
        html += '<div class="grid">' + list.filter(function (p) { return p.group === g; }).map(cardHtml).join("") + "</div>";
      });
      html += "</section>";
    });
    el("sections").innerHTML = html;
    el("no-results").hidden = shown > 0;
  }

  function refreshCards() {
    document.querySelectorAll(".card").forEach(function (card) {
      var pid = card.getAttribute("data-pid");
      var n = lineCountFor(pid);
      var btn = card.querySelector(".btn-add");
      if (n > 0) {
        btn.className = "btn-add added";
        btn.innerHTML = '<span class="chk" aria-hidden="true">✓</span> Added (' + n + ")";
      } else {
        btn.className = "btn-add";
        btn.textContent = "+ Add";
      }
    });
  }

  /* ---------- totals ---------- */
  function totalsText() {
    var order = ["sq ft", "boxes", "linear ft", "pieces", "doors"];
    var sums = {};
    state.lines.forEach(function (l) { sums[l.unit] = (sums[l.unit] || 0) + Number(l.qty || 0); });
    return order.filter(function (u) { return sums[u]; }).map(function (u) {
      return fmtNum(sums[u]) + " " + unitShort(u, sums[u]);
    }).join(" + ");
  }
  function renderBottom() {
    var n = state.lines.length;
    el("bc-main").textContent = n + (n === 1 ? " selection" : " selections");
    el("bc-sub").textContent = n ? totalsText() : "Tap + Add to start your list";
  }

  /* ---------- sheet ---------- */
  function fillRooms() {
    el("f-room").innerHTML = ROOMS.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + "</option>"; }).join("");
  }
  function openSheet(pid, preset) {
    var p = BY_ID[pid];
    if (!p) return;
    state.sheetPid = pid;
    state.sheetCore = (preset && preset.core) || "";
    el("sheet-title").textContent = preset && preset.editLid ? "Edit Selection" : "Add Selection";
    el("sheet-cat").textContent = p.group;
    el("sheet-name").textContent = p.name;
    el("sheet-spec").textContent = (p.category === "flooring" ? p.code + " · " : "") + p.spec;
    var img = el("sheet-img");
    img.src = p.image; img.alt = p.name;
    el("sheet-img-wrap").className = "sheet-img " + p.fit;
    var sw = el("sheet-swatch");
    if (p.swatch) { sw.src = p.swatch; sw.alt = p.name + " color swatch"; sw.hidden = false; } else { sw.hidden = true; }

    var u = UNITS[p.category];
    el("f-unit").innerHTML = u.list.map(function (x) { return '<option value="' + x + '">' + x + "</option>"; }).join("");
    el("f-unit").value = (preset && preset.unit) || u.def;
    el("f-unit").disabled = u.list.length === 1;

    var room = (preset && preset.room) || "Whole Home";
    if (ROOMS.indexOf(room) === -1) {
      el("f-room").value = OTHER; el("f-room-custom").hidden = false; el("f-room-custom").value = room;
    } else {
      el("f-room").value = room; el("f-room-custom").hidden = true; el("f-room-custom").value = "";
    }
    el("f-qty").value = preset && preset.qty ? String(preset.qty) : (p.category === "doors" ? "1" : "");
    el("f-notes").value = (preset && preset.notes) || "";
    el("f-size").value = (preset && preset.size) || "";
    el("f-bifold").checked = !!(preset && preset.bifold);

    var isDoor = p.category === "doors";
    el("door-opts").hidden = !isDoor;
    el("bifold-wrap").hidden = !(isDoor && p.bifold);
    setCore(state.sheetCore);
    el("qty-hint").textContent = p.category === "flooring"
      ? "Enter the floor area for this room (sq ft), or the number of boxes."
      : (isDoor ? "Enter how many doors of this style you need for this room." : "Enter the length of trim for this room in linear ft, or the number of pieces.");

    el("sheet-error").hidden = true;
    el("sheet-add").textContent = preset && preset.editLid ? "Save Changes" : "Add to My Selections";
    el("sheet-form").setAttribute("data-edit", preset && preset.editLid ? preset.editLid : "");
    el("sheet-another").hidden = true;

    el("sheet-overlay").hidden = false;
    el("sheet").hidden = false;
    document.body.classList.add("locked");
    el("sheet").querySelector(".sheet-body").scrollTop = 0;
  }
  function closeSheet() {
    el("sheet").hidden = true;
    el("sheet-overlay").hidden = true;
    if (el("review").hidden) document.body.classList.remove("locked");
    state.sheetPid = null;
  }
  function setCore(core) {
    state.sheetCore = core || "";
    document.querySelectorAll("#core-seg .seg-btn").forEach(function (b) {
      var on = (b.getAttribute("data-core") || "") === state.sheetCore;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }
  function readQty() {
    var v = parseFloat(String(el("f-qty").value).replace(/,/g, ""));
    return isFinite(v) ? v : NaN;
  }
  function stepQty(dir) {
    var p = BY_ID[state.sheetPid];
    var unit = el("f-unit").value;
    var step = (unit === "sq ft" || unit === "linear ft") ? 10 : 1;
    if (p && p.category === "doors") step = 1;
    var v = readQty();
    if (!isFinite(v)) v = 0;
    v = Math.max(0, Math.round((v + dir * step) * 100) / 100);
    el("f-qty").value = v ? String(v) : "";
  }
  function submitSheet(e) {
    e.preventDefault();
    var p = BY_ID[state.sheetPid];
    if (!p) return;
    var err = el("sheet-error");
    var room = el("f-room").value;
    if (room === OTHER) {
      room = el("f-room-custom").value.trim();
      if (!room) { err.textContent = "Please type the room name."; err.hidden = false; el("f-room-custom").focus(); return; }
    }
    var qty = readQty();
    if (!isFinite(qty) || qty <= 0) { err.textContent = "Please enter a quantity greater than 0."; err.hidden = false; el("f-qty").focus(); return; }
    err.hidden = true;

    var line = {
      lid: "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      pid: p.id, room: room, qty: qty, unit: el("f-unit").value,
      core: p.category === "doors" ? state.sheetCore : "",
      size: p.category === "doors" ? el("f-size").value.trim() : "",
      bifold: p.category === "doors" && p.bifold ? el("f-bifold").checked : false,
      notes: el("f-notes").value.trim()
    };
    var editLid = el("sheet-form").getAttribute("data-edit");
    if (editLid) {
      var idx = state.lines.findIndex(function (l) { return l.lid === editLid; });
      if (idx !== -1) { line.lid = editLid; state.lines[idx] = line; }
      save(); refreshCards(); renderBottom();
      closeSheet();
      if (!el("review").hidden) renderReview();
      toast("Selection updated");
      return;
    }
    state.lines.push(line);
    save(); refreshCards(); renderBottom();
    closeSheet();
    if (!el("review").hidden) renderReview();
    toast(p.name + " added · " + room);
  }

  /* ---------- review ---------- */
  function optsText(l) {
    var o = [];
    if (l.core) o.push(l.core);
    if (l.size) o.push(l.size);
    if (l.bifold) o.push("Bifold Door");
    return o.join(" · ");
  }
  function renderReview() {
    var n = state.lines.length;
    el("review-summary").textContent = n
      ? n + (n === 1 ? " selection" : " selections") + " · " + totalsText()
      : "Your list is empty.";
    if (!n) {
      el("review-list").innerHTML = '<div class="empty">No selections yet. Go back and tap <strong>+ Add</strong> on the items you like.</div>';
    } else {
      var html = "";
      ["flooring", "baseboards", "casings", "shoe", "doors"].forEach(function (cat) {
        var ls = state.lines.filter(function (l) { return BY_ID[l.pid].category === cat; });
        if (!ls.length) return;
        html += '<p class="review-group">' + esc(CAT_LABEL[cat]) + "</p>";
        ls.forEach(function (l) {
          var p = BY_ID[l.pid];
          var meta = p.category === "flooring" ? p.code + " · " + p.group : p.spec;
          var opts = optsText(l);
          html += '<div class="line" data-lid="' + l.lid + '">' +
            '<div class="line-img ' + p.fit + '"><img src="' + p.image + '" alt=""></div>' +
            '<div class="line-main">' +
              '<p class="line-name">' + esc(p.name) + "</p>" +
              '<p class="line-meta">' + esc(meta) + "</p>" +
              '<p class="line-room"><strong>' + esc(l.room) + "</strong> · " + fmtNum(l.qty) + " " + esc(l.unit) + "</p>" +
              (opts ? '<p class="line-opts">' + esc(opts) + "</p>" : "") +
              (l.notes ? '<p class="line-notes">Note: ' + esc(l.notes) + "</p>" : "") +
            "</div>" +
            '<div class="line-actions">' +
              '<button type="button" class="mini" data-edit="' + l.lid + '">Edit</button>' +
              '<button type="button" class="mini remove" data-remove="' + l.lid + '">Remove</button>' +
            "</div></div>";
        });
      });
      el("review-list").innerHTML = html;
    }
    setWho(state.who);
    el("done").hidden = true;
    el("contact-form").hidden = false;
  }
  function openReview() {
    renderReview();
    el("review").hidden = false;
    document.body.classList.add("locked");
    el("review").querySelector(".review-body").scrollTop = 0;
  }
  function closeReview() {
    el("review").hidden = true;
    document.body.classList.remove("locked");
  }
  function setWho(who) {
    state.who = who === "Sales Rep" ? "Sales Rep" : "Customer";
    document.querySelectorAll("#who-seg .seg-btn").forEach(function (b) {
      var on = b.getAttribute("data-who") === state.who;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    el("rep-wrap").hidden = state.who !== "Sales Rep";
    saveContact();
  }

  /* ---------- submit ---------- */
  function buildPayload() {
    return {
      form: "Elevation Selections & Quantities",
      version: "v1",
      submittedAt: new Date().toISOString(),
      submittedBy: state.who,
      repName: state.who === "Sales Rep" ? el("c-rep").value.trim() : "",
      customerJobName: el("c-name").value.trim(),
      phone: el("c-phone").value.trim(),
      email: el("c-email").value.trim(),
      projectAddress: el("c-address").value.trim(),
      generalNotes: el("c-notes").value.trim(),
      totals: totalsText(),
      selections: state.lines.map(function (l, i) {
        var p = BY_ID[l.pid];
        return {
          n: i + 1, category: CAT_LABEL[p.category], item: p.name, code: p.code, details: p.spec,
          room: l.room, quantity: l.qty, unit: l.unit,
          core: l.core || "", sizeSwing: l.size || "", bifold: !!l.bifold, notes: l.notes || ""
        };
      })
    };
  }
  function buildSummary(pl) {
    var out = [];
    out.push("Elevation Home Services — Selections & Quantities");
    out.push("");
    out.push("Submitted by: " + pl.submittedBy + (pl.repName ? " (" + pl.repName + ")" : ""));
    out.push("Customer / Job Name: " + pl.customerJobName);
    out.push("Phone: " + pl.phone);
    out.push("Email: " + pl.email);
    out.push("Project Address: " + pl.projectAddress);
    if (pl.generalNotes) out.push("General Notes: " + pl.generalNotes);
    out.push("");
    out.push("Selections (" + pl.selections.length + "): " + pl.totals);
    pl.selections.forEach(function (s) {
      var extra = [s.core, s.sizeSwing, s.bifold ? "Bifold Door" : ""].filter(Boolean).join(", ");
      out.push(s.n + ". [" + s.category + "] " + s.item + (s.category === "Flooring" ? " (" + s.code + ")" : "") +
        " — " + s.room + " — " + fmtNum(s.quantity) + " " + s.unit + (extra ? " — " + extra : "") +
        (s.notes ? " — Note: " + s.notes : ""));
    });
    out.push("");
    out.push("Showroom: 223 Taylor St, Punta Gorda, FL 33950, Suite 122");
    return out.join("\n");
  }
  function validateContact() {
    var err = el("contact-error");
    var msg = "";
    if (!state.lines.length) msg = "Please add at least one selection first.";
    else if (state.who === "Sales Rep" && !el("c-rep").value.trim()) msg = "Please enter the sales rep name.";
    else if (!el("c-name").value.trim()) msg = "Please enter the customer or job name.";
    else if (!el("c-phone").value.trim() && !el("c-email").value.trim()) msg = "Please enter a phone number or an email so Elevation can reach you.";
    else if (el("c-email").value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+/.test(el("c-email").value.trim())) msg = "Please check the email address.";
    err.textContent = msg;
    err.hidden = !msg;
    return !msg;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function showDone(title, text, mailto) {
    el("contact-form").hidden = true;
    el("done").hidden = false;
    el("done-title").textContent = title;
    el("done-text").textContent = text;
    var a = el("done-mail");
    if (mailto) { a.href = mailto; a.hidden = false; } else { a.hidden = true; }
    el("review").querySelector(".review-body").scrollTop = el("done").offsetTop - 20;
  }
  function submitForm(e) {
    e.preventDefault();
    if (!validateContact()) return;
    saveContact();
    var pl = buildPayload();
    var summary = buildSummary(pl);
    var url = (window.ELEVATION_SUBMIT_URL || "").trim();
    var btn = el("btn-submit");
    if (url) {
      btn.disabled = true; btn.textContent = "Sending…";
      // text/plain keeps this a "simple" cross-origin request (no preflight), which Google Apps Script accepts.
      fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(pl) })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
        .then(function () {
          showDone("Thank you!", "Your selections were sent to Elevation Home Services. We will follow up with you soon.", null);
        })
        .catch(function () {
          emailFallback(pl, summary, "We could not reach Elevation automatically.");
        })
        .then(function () { btn.disabled = false; btn.textContent = "Submit Selections"; });
    } else {
      emailFallback(pl, summary, "");
    }
  }
  function emailFallback(pl, summary, prefix) {
    var subject = "Selections & Quantities — " + (pl.customerJobName || "New submission");
    var mailto = "mailto:prince@elevationhsfl.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(summary);
    showDone("Almost done", (prefix ? prefix + " " : "") +
      "Tap “Open email to send” to send your selections to prince@elevationhsfl.com from your email app, or use “Copy Summary” and paste it into a text or email.", mailto);
    try { window.location.href = mailto; } catch (e) { /* ignore */ }
  }

  /* ---------- events ---------- */
  function bind() {
    el("tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".tab");
      if (!b) return;
      state.category = b.getAttribute("data-cat");
      renderTabs(); renderCatalog();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    el("search").addEventListener("input", function (e) { state.query = e.target.value; renderCatalog(); });
    el("sections").addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]");
      if (b) openSheet(b.getAttribute("data-add"));
    });

    el("sheet-close").addEventListener("click", closeSheet);
    el("sheet-overlay").addEventListener("click", closeSheet);
    el("sheet-form").addEventListener("submit", submitSheet);
    el("f-room").addEventListener("change", function () {
      var other = el("f-room").value === OTHER;
      el("f-room-custom").hidden = !other;
      if (other) el("f-room-custom").focus();
    });
    el("qty-minus").addEventListener("click", function () { stepQty(-1); });
    el("qty-plus").addEventListener("click", function () { stepQty(1); });
    el("core-seg").addEventListener("click", function (e) {
      var b = e.target.closest(".seg-btn");
      if (b) setCore(b.getAttribute("data-core"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !el("sheet").hidden) closeSheet();
    });

    el("btn-review").addEventListener("click", openReview);
    el("review-back").addEventListener("click", closeReview);
    el("btn-add-more").addEventListener("click", closeReview);
    el("review-list").addEventListener("click", function (e) {
      var rm = e.target.closest("[data-remove]");
      var ed = e.target.closest("[data-edit]");
      if (rm) {
        var lid = rm.getAttribute("data-remove");
        state.lines = state.lines.filter(function (l) { return l.lid !== lid; });
        save(); refreshCards(); renderBottom(); renderReview();
        toast("Removed");
      } else if (ed) {
        var l = state.lines.filter(function (x) { return x.lid === ed.getAttribute("data-edit"); })[0];
        if (l) openSheet(l.pid, { editLid: l.lid, room: l.room, qty: l.qty, unit: l.unit, core: l.core, size: l.size, bifold: l.bifold, notes: l.notes });
      }
    });
    el("who-seg").addEventListener("click", function (e) {
      var b = e.target.closest(".seg-btn");
      if (b) setWho(b.getAttribute("data-who"));
    });
    ["c-rep", "c-name", "c-phone", "c-email", "c-address", "c-notes"].forEach(function (id) {
      el(id).addEventListener("input", saveContact);
    });
    el("contact-form").addEventListener("submit", submitForm);
    el("btn-copy").addEventListener("click", function () {
      if (!state.lines.length) { toast("Add a selection first"); return; }
      copyText(buildSummary(buildPayload())).then(function (ok) { toast(ok ? "Summary copied" : "Could not copy — please try again"); });
    });
    el("done-copy").addEventListener("click", function () {
      copyText(buildSummary(buildPayload())).then(function (ok) { toast(ok ? "Summary copied" : "Could not copy — please try again"); });
    });
    el("done-back").addEventListener("click", closeReview);
  }

  /* ---------- init ---------- */
  load();
  fillRooms();
  renderTabs();
  renderCatalog();
  renderBottom();
  loadContact();
  bind();

  // Small hook for automated preview checks / screenshots (local only).
  window.ELEVATION_APP = {
    products: PRODUCTS,
    state: state,
    openSheet: openSheet,
    openReview: openReview,
    addLine: function (l) { l.lid = l.lid || ("L" + Math.random().toString(36).slice(2, 8)); state.lines.push(l); save(); refreshCards(); renderBottom(); }
  };
})();
