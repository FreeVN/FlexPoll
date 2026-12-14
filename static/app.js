/* SPDX-License-Identifier: AGPL-3.0-only — Copyright 2026 Free van Nieuwenhove */
/* FlexPoll — frontend */
(() => {
  "use strict";

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ICONS = {
    relay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h3M7 15h3"/><circle cx="16.5" cy="9" r="1.6"/><circle cx="16.5" cy="15" r="1.6"/><path d="M10 9h3.2M10 15h3.2"/></svg>`,
    input: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M8 8v8M16 8v8M8 12h3M13 12h3"/><circle cx="12" cy="12" r="1.3"/></svg>`,
    universal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 8v8M12 8v8M17 8v8"/><circle cx="7" cy="12" r="1.1"/><path d="M11 10.5c2 3 2-3 4 0"/><path d="M16 12h2"/></svg>`,
    vav: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h7v14H3z"/><path d="M10 12h11"/><path d="M14 8l4 4-4 4"/><path d="M6 8v2M6 14v2"/></svg>`,
    pump: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="12" r="6.5"/><path d="M11 12l3.5-3.5"/><path d="M17.5 12H21M11 5.5V3M5 8.5 3 7.4"/><path d="M8 19.5 7 21.4"/></svg>`,
    wilo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 5v3M12 16v3M5 12h3M16 12h3"/><path d="M9 15c1.5-4 4.5-4 6 0"/></svg>`,
    heatpump: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="12" r="2.2"/><path d="M8 9.8V12l1.8 1"/><path d="M13 9h5M13 12h5M13 15h3"/></svg>`,
    valve_ev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v8l7-4z"/><path d="M21 8v8l-7-4z"/><path d="M12 4v3M12 17v3"/><path d="M9 4h6"/></svg>`,
    valve2: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9v6l6-3z"/><path d="M21 9v6l-6-3z"/><path d="M12 4v4M12 18v2"/><rect x="9.5" y="2.5" width="5" height="2.5" rx=".6"/></svg>`,
    valve6: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l4 3v12l-4 3-4-3V6z"/><path d="M6 8h-.5M18 8h.5M6 16h-.5M18 16h.5"/><path d="M9 12h6"/></svg>`,
    generic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h4M7 14h7"/><circle cx="17" cy="10" r="1.2"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>`,
    grip: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>`,
  };

  let TYPES = {}, SIGNAL = {}, OVERRIDE = {}, GMODES = {}, GCMODES = {}, BAUD = [];
  let activeTab = localStorage.getItem("ml-tab") || "rtu";

  const isTcp = (m) => m.transport === "tcp";
  const isDual = (t) => Array.isArray(t.transports) && t.transports.length > 1;
  const tabAllows = (key, t) => {
    if (activeTab === "bacnet" || activeTab === "mstp") return false;
    if (activeTab === "tcp") return t.transport === "tcp" || key === "generic" || isDual(t);
    return t.transport !== "tcp" || isDual(t);
  };
  const tabAllowsModule = (m) => {
    if (activeTab === "bacnet" || activeTab === "mstp") return false;
    if (isDual(TYPES[m.type] || {})) return true;
    return activeTab === "tcp" ? isTcp(m) : !isTcp(m);
  };
  let WCONTROL = {}, LGMODES = {};
  let state = null;
  let topologySig = "";
  let paletteBound = false;
  let skew = 0;
  let portsSig = "";
  let newIds = new Set();

  // ------------------------------------------------------------------ API
  async function api(path, opts = {}) {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...opts,
    });
    let data = null;
    try { data = await res.json(); } catch (_) { /* leeg */ }
    if (!res.ok) {
      throw new Error((data && data.error) || `HTTP ${res.status}`);
    }
    return data;
  }

  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    $("#toasts").appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; }, 3400);
    setTimeout(() => el.remove(), 3800);
  }

  // ------------------------------------------------------------------ boot
  async function boot() {
    try {
      const t = await api("/api/types");
      TYPES = t.types; SIGNAL = t.signal_types; OVERRIDE = t.belimo_override;
      GMODES = t.grundfos_modes; GCMODES = t.grundfos_control_modes || {};
      WCONTROL = t.wilo_control || {}; LGMODES = t.lg_modes || {}; BAUD = t.baud_choices;
      renderPalette();
      applyTab();
      fillBaud();
      const s = await api("/api/state");
      applyState(s);
      $("#loghead").addEventListener("click", (e) => {
        if (e.target.closest(".dbg") || e.target.closest("#btn-clear-log")) return;
        $("#logwrap").classList.toggle("open");
        renderLog();
      });
      $("#trace-toggle").addEventListener("change", async () => {
        await saveConfig();
        if (state) state.bus.debug = $("#trace-toggle").checked;
        refresh();
      });
      $("#btn-clear-log").addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await api("/api/clear-log", { method: "POST", body: "{}" });
          if (state) state.log = [];
          renderLog();
        } catch (err) { toast(err.message, "err"); }
      });
      bindControls();
      bindMstp();
      setInterval(refresh, 3000);
      setInterval(tick, 1000);
    } catch (err) {
      toast("Kon de UI niet laden: " + err.message, "err");
    }
  }

  async function refresh() {
    try {
      const s = await api("/api/state");
      applyState(s);
    } catch (_) { /* stille retry */ }
  }

  function applyState(s) {
    state = s;
    if (s.version) {
      const v = $("#appver");
      if (v) v.textContent = "v" + s.version;
    }
    renderBus(s.bus);
    renderTopology(s.modules);
    updateModules(s.modules);
    renderStatus(s);
    renderLog();
    if (typeof s.now === "number") skew = Date.now() / 1000 - s.now;
    syncPollMode();
  }

  // ------------------------------------------------------------------ palette
  function renderPalette() {
    const host = $("#palette-tiles");
    const ORDER = ["Siemens", "Belimo", "Gruner", "Metz", "Pompen", "Warmtepomp"];
    const groups = new Map();
    for (const [key, t] of Object.entries(TYPES)) {
      if (!tabAllows(key, t)) continue;
      const g = t.group || "Modules";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push([key, t]);
    }
    const names = [...groups.keys()].sort((a, b) => {
      const ia = ORDER.includes(a) ? ORDER.indexOf(a) : 99;
      const ib = ORDER.includes(b) ? ORDER.indexOf(b) : 99;
      return ia - ib;
    });
    let html = "";
    for (const g of names) {
      html += `<div class="pgroup">${esc(g)}</div><div class="pgroup-items">`;
      for (const [key, t] of groups.get(g)) {
        html += `
      <div class="tile" draggable="true" data-type="${key}"
           style="--tile-accent:${t.accent};--tile-bg:${t.accent}14">
        <span class="ic">${ICONS[t.icon] || ""}</span>
        <div class="txt"><b>${esc(t.name)}</b><span>${esc(t.sub)}</span></div>
        <span class="plus">+</span>
      </div>`;
      }
      html += `</div>`;
    }
    host.innerHTML = html;
    if (paletteBound) return;
    paletteBound = true;

    host.addEventListener("dragstart", (e) => {
      const tile = e.target.closest(".tile");
      if (!tile) return;
      e.dataTransfer.setData("text/x-module", tile.dataset.type);
      e.dataTransfer.effectAllowed = "copy";
      tile.style.opacity = ".55";
      setTimeout(() => (tile.style.opacity = ""), 300);
    });
    host.addEventListener("click", (e) => {
      const tile = e.target.closest(".tile");
      if (tile) addModule(tile.dataset.type, null);
    });
  }

  // ------------------------------------------------------------------ bus
  function fillBaud() {
    $("#baud").innerHTML = BAUD.map((b) => `<option value="${b}">${b} bps</option>`).join("");
  }

  function renderBus(bus) {
    const sel = $("#port");
    const sig = (bus.ports || []).map((p) => p.path).join("|") + "§" + bus.port;
    const havePorts = (bus.ports || []).length > 0;
    if (sig !== portsSig) {
      portsSig = sig;
      if (!havePorts) {
        // Geen adapter = geen lijst. Zeg het, anders lijkt de select stuk.
        sel.innerHTML = `<option value="" disabled selected>geen adapter gevonden</option>`;
      } else {
        sel.innerHTML = (bus.ports || []).map((p) =>
          `<option value="${esc(p.path)}">${esc(p.label)} — ${esc(p.real)}${p.present ? "" : " (weg)"}</option>`
        ).join("");
        if (bus.port && !(bus.ports || []).some((p) => p.path === bus.port)) {
          sel.insertAdjacentHTML("beforeend", `<option value="${esc(bus.port)}">${esc(bus.port)}</option>`);
        }
      }
    }
    const hint = $("#port-hint");
    if (hint) {
      hint.textContent = havePorts ? ""
        : "geen USB-RS485 gevonden — steek de adapter in en klik op ↻";
    }
    sel.value = bus.port;
    $("#trace-toggle").checked = !!bus.debug;
    $("#baud").value = bus.baud;
    $("#parity").value = bus.parity;
    $("#stopbits").value = String(bus.stopbits);
  }

  function renderStatus(s) {
    const bus = s.bus;
    const mods = (s.modules || []).filter(tabAllowsModule);
    const anyOk = mods.some((m) => m.state && m.state.ok);
    const pill = $("#buspill");
    let txt = "Bus offline", cls = "err";
    if (activeTab === "bacnet") {
      txt = "BACnet/IP"; cls = "";
    } else if (activeTab === "tcp") {
      if (!mods.length) { txt = "Geen TCP-toestel"; cls = ""; }
      else if (anyOk) { txt = "TCP/IP online"; cls = "ok"; }
      else { txt = "TCP/IP offline"; cls = "err"; }
    } else if (bus.open && anyOk) { txt = "Bus online"; cls = "ok"; }
    else if (bus.open && mods.length === 0) { txt = "Bus open"; cls = ""; }
    else if (bus.open) { txt = "Geen antwoord"; cls = "err"; }
    else if (bus.error) { txt = "Poortfout"; cls = "err"; }
    pill.className = `pill ${cls}`;
    $("#buspill-txt").textContent = txt;
    $("#hostinfo").textContent = activeTab === "mstp" ? "MS/TP"
      : activeTab === "bacnet" ? "UDP 47808"
      : activeTab === "tcp"
      ? (mods.length ? `${mods.filter((m) => m.ip).length}/${mods.length} met IP` : "TCP/IP")
      : (bus.port ? bus.port.split("/").pop() : "geen poort");
    $("#modcount").textContent = `${mods.length} module${mods.length === 1 ? "" : "s"}`;
    $("#empty").style.display = mods.length ? "none" : "grid";
    if (activeTab === "rtu" && s.scanning && s.scan_progress) {
      const bar = $("#scanbar");
      bar.className = "scanbar show";
      bar.innerHTML = `<span class="lbl">Scannen</span><span class="scanhit">adres ${s.scan_progress.current} van ${s.scan_progress.end}…${s.scan_progress.framing ? ` <span class="chip blue">${esc(s.scan_progress.framing)}</span>` : ""}</span>`;
    }
  }

  function tick() {
    const el = $("#cd-last");
    if (!state || !state.last_poll) {
      el.textContent = state && state.bus && state.bus.mode === "stop" ? "polling gestopt" : "wachten op meting…";
      el.classList.remove("stale");
      return;
    }
    const mode = (state.bus && state.bus.mode) || "run";
    if (mode !== "run") { el.textContent = mode === "pause" ? "gepauzeerd" : "polling gestopt"; return; }
    const age = Math.max(0, Math.round(Date.now() / 1000 - skew - state.last_poll));
    const interval = (state.bus && state.bus.interval) || 10;
    el.textContent = age <= 1 ? "net gemeten" : `meting ${age} s geleden`;
    el.classList.toggle("stale", age > interval * 1.8 + 2);
  }

  // Welke van de drie knoppen licht op, en klopt het intervalveld?
  function syncPollMode() {
    const mode = (state && state.bus && state.bus.mode) || "run";
    for (const [id, m] of [["poll-play", "run"], ["poll-pause", "pause"], ["poll-stop", "stop"]]) {
      const b = $(`#${id}`);
      if (b) b.classList.toggle("on", m === mode);
    }
    const sec = $("#poll-sec");
    if (sec && document.activeElement !== sec && state && state.bus) sec.value = state.bus.interval;
  }

  // ------------------------------------------------------------------ topology
  function renderTopology(all) {
    const mods = (all || []).filter(tabAllowsModule);
    const sig = activeTab + "|" + mods.map((m) => `${m.id}:${m.type}:${m.release ? "r" : ""}`).join(",");
    if (sig === topologySig) return;
    topologySig = sig;
    newIds = new Set(mods.map((m) => m.id));
    const host = $("#modules");
    host.innerHTML = mods.map(cardHTML).join("");
    $("#empty").style.display = mods.length ? "none" : "grid";
  }

  function cardHTML(m) {
    const t = m.type_meta || {};
    const accent = t.accent || "#E4002B";
    return `
      <article class="card" data-id="${m.id}"
               style="--card-accent:${accent};--card-bg:${accent}12">
        <div class="card-head">
          <span class="ic">${ICONS[t.icon] || ""}</span>
          <div class="tt">
            <h3>${esc(t.name || m.type)}</h3>
            <p>${esc(t.sub || "")}</p>
          </div>
          <div class="tools">
            <span class="iconbtn grip" draggable="true" data-drag="1" title="Versleep">${ICONS.grip}</span>
            <button class="iconbtn danger" data-act="del" title="Verwijderen">${ICONS.trash}</button>
          </div>
        </div>
        <div class="card-meta">
          ${isDual(t) ? `
          <div class="addr"><label>Bus</label>
            <select data-role="transport">
              <option value="rtu"${m.transport === "tcp" ? "" : " selected"}>RS-485</option>
              <option value="tcp"${m.transport === "tcp" ? " selected" : ""}>TCP/IP</option>
            </select>
          </div>` : ""}
          ${m.transport === "tcp" ? `
          <div class="addr"><label>IP</label>
            <input type="text" inputmode="decimal" value="${esc(m.ip || "")}" placeholder="192.168.1.50" data-role="ip">
          </div>
          <div class="addr"><label>Unit</label>
            <input type="number" min="1" max="254" value="${m.address}" data-role="address">
          </div>` : `
          <div class="addr"><label>Adres</label>
            <input type="number" min="1" max="247" value="${m.address}" data-role="address">
          </div>`}
          <span class="dot" data-role="dot"></span>
          <span class="serial" data-role="serial">SN —</span>
        </div>
        <div class="card-body">${bodyHTML(m)}</div>
        <div class="card-foot"><span data-role="stamp">wachten op eerste meting…</span></div>
      </article>`;
  }

  function belimoVariantBody(m) {
    const t = TYPES[m.type] || {};
    const ov = t.overrides || OVERRIDE;
    const isEV = m.type === "belimo_ev";
    const is6 = m.type === "belimo_epiv6";
    return `
      <div class="chips">
        <span class="chip" data-role="ovchip">—</span>
        <span class="chip" data-role="cmchip">—</span>
        ${is6 ? '<span class="chip" data-role="seqchip">—</span>' : ""}
        <span class="chip" data-role="fwchip">—</span>
      </div>
      <div class="bigval"><span class="n" data-role="flow">—</span><span class="u">m³/h</span></div>
      <div class="subval" data-role="flowsub">—</div>
      <div class="bar"><i data-role="posbar" style="width:0%"></i></div>
      ${isEV ? `<div style="margin-top:8px">
        <div class="kv"><span>Aanvoer T1</span><b><span data-role="t1">—</span> °C</b></div>
        <div class="kv"><span>Retour T2</span><b><span data-role="t2">—</span> °C</b></div>
        <div class="kv"><span>ΔT</span><b><span data-role="dt">—</span> K</b></div>
        <div class="kv"><span>Vermogen</span><b><span data-role="power">—</span> kW</b></div>
      </div>` : ""}
      <div class="ctrl-row" style="margin-top:10px">
        <label>Override</label>
        <select data-role="override">${Object.entries(ov).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
      </div>
      <div class="ctrl-row">
        <label>Setpunt</label>
        <input type="number" min="0" max="100" step="1" data-role="setpoint" placeholder="%">
        <button class="btn small primary" type="button" data-act="setsp">Zet</button>
      </div>
      ${flowLimits(m)}
      ${isEV ? `<div class="kv" style="margin-top:7px"><span>Vnom (naamplaat)</span><b><span data-role="vnom">—</span> m³/h</b></div>` : ""}`;
  }

  function flowLimits(m) {
    if (m.type === "belimo_epiv6") {
      return `<div class="limrow">
        <label>V'max 1</label><input type="number" min="0" max="97.2" step="0.1" data-role="vmax1" title="Maximaal debiet sequentie 1 (register 209)">
        <span>l/s</span>
        <label>V'max 2</label><input type="number" min="0" max="97.2" step="0.1" data-role="vmax2" title="Maximaal debiet sequentie 2 (register 214)">
        <span>l/s</span>
        <button class="btn tiny primary" type="button" data-act="setvmax">Zet</button>
      </div>`;
    }
    if (m.type === "belimo") {
      // In debietsturing geven we absolute waarden in m³/h; de tool rekent terug
      // naar % van Vnom (register 106/107 blijven procenten).
      return `<div class="limrow">
        <label>Vmin</label><input type="number" min="0" step="1" data-role="vmin" title="Minimum debiet (register 106, % van Vnom — de tool rekent om)">
        <span data-role="vminunit">m³/h</span>
        <label>Vmax</label><input type="number" min="0" step="1" data-role="vmax" title="Maximum debiet (register 107, % van Vnom — de tool rekent om)">
        <span data-role="vmaxunit">m³/h</span>
        <button class="btn tiny primary" type="button" data-act="setvlim">Zet</button>
      </div>
      <div class="sp-hint" data-role="limhint">—</div>`;
    }
    return `<div class="limrow">
      <label>Vmin</label><input type="number" min="0" max="100" step="0.5" data-role="vmin" title="Minimaal debiet in % van Vnom (register 106)">
      <span>%</span>
      <label>Vmax</label><input type="number" min="0" max="100" step="0.5" data-role="vmax" title="Maximaal debiet in % van Vnom (register 107)">
      <span>%</span>
      <button class="btn tiny primary" type="button" data-act="setvlim">Zet</button>
    </div>`;
  }

  // Het setpunt van een VAV (reg 1) is geen absolute waarde: het toestel schaalt
  // het percentage tussen Vmin (106) en Vmax (107). 0 % = Vmin, 100 % = Vmax.
  function spTarget(v, pct) {
    const lo = isNum(v?.vmin) ? v.vmin : 0;
    const hi = isNum(v?.vmax) ? v.vmax : 100;
    if (!(hi > lo)) return pct;
    return lo + (pct / 100) * (hi - lo);
  }

  // Vmin/Vmax in de eenheid die bij de regelmodus past: m³/h bij debietsturing,
  // % bij positiesturing (daar zijn het klepstand-grenzen, geen debieten).
  function renderLimits(card, v) {
    const flow = v.control_mode === 1 && isNum(v.qnom) && v.qnom > 0;
    for (const [role, flowKey, pctKey] of [["vmin", "vmin_flow", "vmin"], ["vmax", "vmax_flow", "vmax"]]) {
      const el = card.querySelector(`[data-role="${role}"]`);
      if (!el) continue;
      const unit = card.querySelector(`[data-role="${role}unit"]`);
      el.step = flow ? "1" : "0.5";
      el.max = flow ? String(Math.round(v.qnom)) : "100";
      el.classList.toggle("wide", flow);
      if (unit) unit.textContent = flow ? "m³/h" : "%";
      if (document.activeElement === el) continue;
      const val = flow ? v[flowKey] : v[pctKey];
      el.value = isNum(val) ? String(val) : "";
    }
    const hint = card.querySelector('[data-role="limhint"]');
    if (hint) {
      hint.textContent = flow
        ? `Vmin ${num(v.vmin, 2)} % · Vmax ${num(v.vmax, 2)} % van Vnom — qnom ${num(v.qnom, 0)} m³/h`
        : (v.control_mode === 0 ? "Positiesturing: de grenzen zijn klepstand in %" : "—");
    }
  }

  function renderSpHint(card, v, pctOverride) {
    const el = card.querySelector('[data-role="sphint"]');
    if (!el) return;
    const pct = isNum(pctOverride) ? pctOverride : v?.setpoint;
    if (!isNum(pct)) { el.textContent = "—"; return; }
    const tgt = spTarget(v, pct);
    if (v.control_mode === 0) {
      el.innerHTML = `setpunt ${num(pct, 1)} % → klepstand <b>${num(tgt, 1)} %</b>`;
      return;
    }
    const flow = isNum(v.qnom) ? (v.qnom * tgt) / 100 : null;
    el.innerHTML = `setpunt ${num(pct, 1)} % → <b>${num(tgt, 1)} %</b> van Vnom`
      + (flow != null ? ` ≈ <b>${num(flow, 0)} m³/h</b>` : "")
      + (v.control_mode === 1 ? " · debietsturing" : "");
  }

  function lrRow() {
    return `<div class="lr">
      <span class="lbl">Aansturing</span>
      <button class="lrbtn" type="button" data-act="local" title="Lokaal: sturing via pompdisplay of digitale ingang">Local</button>
      <button class="lrbtn" type="button" data-act="remote" title="Remote: sturing via Modbus">Remote</button>
    </div>`;
  }

  function releasedBanner() {
    return `<div class="released">
      <b>Framing vrijgegeven</b>
      <span>Module wordt niet gepolld — het eerste frame zet de framing weer vast.</span>
      <button class="btn tiny ghost" type="button" data-act="resume">Weer pollen</button>
    </div>`;
  }

  function siemensTools() {
    return `<div class="em-tools">
      <span class="comm" data-role="comm">framing onbekend</span>
      <button class="btn tiny ghost" type="button" data-act="baudauto"
              title="4x0310/4x0311 terug op Auto + herstart — signaaltypes blijven bewaard">Baud → auto</button>
      <button class="btn tiny danger" type="button" data-act="factory"
              title="Factory reset (4x0320 = 0xCAFE): wist alle terminalconfiguratie">Reset</button>
    </div>`;
  }

  function bodyHTML(m) {
    switch (m.type) {
      case "em18r":
        return (m.release ? releasedBanner() : "") + `<div class="io-grid">${Array.from({ length: 8 }, (_, i) => `
          <button class="io" type="button" data-ch="${i + 1}" data-role="do">
            <span class="led"></span><b>DO${i + 1}</b><small>—</small>
          </button>`).join("")}</div>` + siemensTools();

      case "em18d":
        return (m.release ? releasedBanner() : "") + `<div class="io-grid">${Array.from({ length: 8 }, (_, i) => `
          <div class="io" data-ch="${i + 1}" data-role="di">
            <span class="led"></span><b>DI${i + 1}</b><small>—</small>
          </div>`).join("")}</div>` + siemensTools();

      case "em18u":
        return (m.release ? releasedBanner() : "") + `<div class="uio-grid">${Array.from({ length: 8 }, (_, i) => {
          const ch = i + 1;
          const opts = Object.entries(SIGNAL)
            .map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join("");
          return `<div class="uio" data-ch="${ch}">
            <div class="uio-top"><b>X${ch}</b>
              <span class="val" data-role="val">—</span>
              <span class="rel" data-role="rel"></span>
            </div>
            <div class="uio-bot"><select data-role="stype">${opts}</select></div>
            <div class="ao">
              <input type="number" min="0" max="10" step="0.1" data-role="aoval" title="Uitgangsspanning">
              <button type="button" data-act="setao">Zet</button>
            </div>
          </div>`;
        }).join("")}</div>` + siemensTools();

      case "belimo":
        return `
          <div class="chips">
            <span class="chip" data-role="ovchip">—</span>
            <span class="chip" data-role="fwchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="flow">—</span><span class="u">m³/h</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div class="bar"><i data-role="posbar" style="width:0%"></i></div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Override</label>
            <select data-role="override">${Object.entries(OVERRIDE).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="0" max="100" step="0.5" data-role="setpoint" placeholder="%"
                   title="0 % = Vmin, 100 % = Vmax. Het toestel schaalt dit tussen beide grenzen.">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>
          <div class="sp-hint" data-role="sphint">—</div>
          ${flowLimits(m)}
          <div class="limrow">
            <label>Vmid</label>
            <span class="vmid" data-role="vmid">geparametreerd</span>
            <span class="muted" data-role="vmidnote">enkel via ZTH EU / PC-Tool</span>
          </div>`;

      case "gruner_vav": {
        const t = TYPES[m.type] || {};
        const ov = t.overrides || {};
        const bf = t.busfail || {};
        const cmd = t.commands || {};
        return `
          <div class="chips">
            <span class="chip" data-role="ovchip">—</span>
            <span class="chip" data-role="statuschip">—</span>
            <span class="chip" data-role="fwchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="flow">—</span><span class="u" data-role="flowunit">m³/h</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div class="bar"><i data-role="posbar" style="width:0%"></i></div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Override</label>
            <select data-role="override">${Object.entries(ov).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="0" max="100" step="0.5" data-role="setpoint" placeholder="%"
                   title="0 % = Vmin, 100 % = Vmax (register 0, enkel bij setpuntbron 1 of 2).">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>
          <div class="sp-hint" data-role="sphint">—</div>
          <div class="limrow">
            <label>Vmin</label><input type="number" min="0" step="1" class="wide" data-role="gvmin">
            <span data-role="gunit">m³/h</span>
            <label>Vmax</label><input type="number" min="0" step="1" class="wide" data-role="gvmax">
            <span data-role="gunit2">m³/h</span>
            <button class="btn tiny primary" type="button" data-act="setglim">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Bus-fail</label>
            <select data-role="busfail">${Object.entries(bf).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Commando</label>
            <select data-role="gcmd">${Object.entries(cmd).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
            <button class="btn tiny" type="button" data-act="gcmdsend">Stuur</button>
          </div>`;
      }

      case "metz_si4":
        return `
          <div class="chips">
            <span class="chip" data-role="inchip">—</span>
            <span class="chip" data-role="cfgchip">—</span>
          </div>
          <div class="mzlist">
            ${[1, 2, 3, 4].map((ch) => `
            <div class="mzrow" data-ch="${ch}">
              <span class="led"></span><b>IN${ch}</b>
              <span class="val" data-role="bz">—</span>
              <span class="muted" data-role="iz">—</span>
              <input type="number" min="0" step="1" data-role="az" placeholder="beginstand" title="AZ — beginstand van de teller (register ${11 + 2 * ch})">
              <button class="btn tiny" type="button" data-act="setaz">Zet</button>
            </div>`).join("")}
          </div>
          <div class="kv" style="margin-top:7px"><span>Pulsen / eenheid</span><b data-role="ie">—</b></div>
          <div class="kv"><span>Factoren</span><b data-role="fac">—</b></div>
          <div class="sp-hint" data-role="mzhint">—</div>`;

      case "wilo_stratos":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="cmchip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="flow">—</span><span class="u">m³/h</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Opvoerhoogte</span><b><span data-role="head">—</span> m</b></div>
            <div class="kv"><span>Toerental</span><b><span data-role="speed">—</span> rpm</b></div>
            <div class="kv"><span>Vermogen</span><b><span data-role="power">—</span> W</b></div>
            <div class="kv"><span>Medium</span><b><span data-role="temp">—</span> °C</b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
          </div>
          ${lrRow()}
          <div class="ctrl-row">
            <label>Regelfunctie</label>
            <select data-role="controlmode" style="flex:1">${Object.entries(WCONTROL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="0" max="100" step="1" data-role="setpoint" placeholder="%">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>`;

      case "lg_ub40":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="compchip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="tout">—</span><span class="u">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Retour</span><b><span data-role="tin">—</span> °C</b></div>
            <div class="kv"><span>Buiten</span><b><span data-role="toutdoor">—</span> °C</b></div>
            <div class="kv"><span>DHW</span><b><span data-role="tdhw">—</span> °C</b></div>
            <div class="kv"><span>Debiet</span><b><span data-role="flowrate">—</span> l/min</b></div>
            <div class="kv"><span>Waterdruk</span><b><span data-role="pressure">—</span> bar</b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
          </div>
          <div class="ctrl-row">
            <label>Modus</label>
            <select data-role="lgmode" style="flex:1">${Object.entries(LGMODES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Aanvoer</label>
            <input type="number" min="5" max="65" step="0.5" data-role="setpoint" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>DHW</label>
            <input type="number" min="30" max="80" step="0.5" data-role="dhw" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setdhw">Zet</button>
          </div>`;

      case "belimo_ev":
      case "belimo_epiv2":
      case "belimo_epiv6":
        return belimoVariantBody(m);

      case "generic":
        return `
          <div class="chips">
            <span class="chip" data-role="pcount">0 punten</span>
          </div>
          <div class="plist" data-role="plist"><div class="pempty">Nog geen punten.</div></div>
          <button class="btn small ghost" type="button" data-act="addpoint" style="margin-top:8px;width:100%">+ punt toevoegen</button>`;

      case "carrier_sms":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="lwt">—</span><span class="u">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Ingang water</span><b><span data-role="ewt">—</span> °C</b></div>
            <div class="kv"><span>Buiten</span><b><span data-role="oat">—</span> °C</b></div>
            <div class="kv"><span>Buffervat</span><b><span data-role="buffer">—</span> °C</b></div>
            <div class="kv"><span>DHW-vat</span><b><span data-role="dhwtank">—</span> °C</b></div>
            <div class="kv"><span>Actieve pompen</span><b><span data-role="running">—</span></b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
          </div>
          <div class="ctrl-row">
            <label>Regeling</label>
            <select data-role="cmode" style="flex:1">
              <option value="1">Koelen</option><option value="2">Verwarmen</option><option value="3">Automatisch</option>
            </select>
          </div>
          <div class="ctrl-row">
            <label>DHW</label>
            <input type="number" min="25" max="75" step="0.5" data-role="dhw" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setdhw">Zet</button>
          </div>`;

      case "carrier_61aq":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
            <span class="chip" title="Nog niet op een echt toestel getest">⚠ ongetest</span>
          </div>
          <div class="bigval"><span class="n" data-role="lwt">—</span><span class="u" data-role="unit">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Ingang water</span><b><span data-role="ewt">—</span> <span data-role="unit2">°C</span></b></div>
            <div class="kv"><span>Buiten</span><b><span data-role="oat">—</span> <span data-role="unit3">°C</span></b></div>
            <div class="kv"><span>Actief setpunt</span><b><span data-role="act_sp">—</span> <span data-role="unit4">°C</span></b></div>
            <div class="kv"><span>DHW-vat</span><b><span data-role="dhw_t">—</span> <span data-role="unit5">°C</span></b></div>
            <div class="kv"><span>Capaciteit</span><b><span data-role="cap_t">—</span> %</b></div>
            <div class="kv"><span>Vermogen</span><b><span data-role="kw">—</span> kW</b></div>
            <div class="kv"><span>Pompen</span><b><span data-role="pumps">—</span></b></div>
            <div class="kv"><span>Waterdruk in / uit</span><b><span data-role="ewp">—</span> / <span data-role="lwp">—</span> bar</b></div>
            <div class="kv"><span>Bedrijfsuren</span><b><span data-role="hours">—</span> h</b></div>
            <div class="kv"><span>Alarmcodes</span><b><span data-role="alarms">—</span></b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
          </div>
          <div class="ctrl-row">
            <label>Bezet</label>
            <label class="switch"><input type="checkbox" data-role="occ"><i></i></label>
          </div>
          <div class="ctrl-row">
            <label>Koel/verwarm</label>
            <input type="number" min="0" max="3" step="1" data-role="hc" placeholder="code 0-3">
            <button class="btn small primary" type="button" data-act="sethc">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Setpuntkeuze</label>
            <input type="number" min="0" max="2" step="1" data-role="spsel" placeholder="code 0-2">
            <button class="btn small primary" type="button" data-act="setspsel">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Vraagbeperking</label>
            <input type="number" min="0" max="100" step="1" data-role="demand" placeholder="%">
            <button class="btn small primary" type="button" data-act="setdemand">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Regelpunt</label>
            <input type="number" step="0.1" data-role="ctrlpnt" placeholder="—">
            <button class="btn small primary" type="button" data-act="setctrl">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Setpunt csp1</label>
            <input type="number" step="0.1" data-role="csp1" placeholder="—">
            <button class="btn small primary" type="button" data-act="setcsp1">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>Setpunt hsp1</label>
            <input type="number" step="0.1" data-role="hsp1" placeholder="—">
            <button class="btn small primary" type="button" data-act="sethsp1">Zet</button>
          </div>
          <div class="ctrl-row">
            <label title="PIC6: swap_b 0 = AB (big endian), 1 = BA (little endian)">Woordvolgorde BA</label>
            <label class="switch"><input type="checkbox" data-role="swap"><i></i></label>
          </div>`;

      case "clivet":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="two">—</span><span class="u">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Ingang water</span><b><span data-role="twi">—</span> °C</b></div>
            <div class="kv"><span>Water</span><b><span data-role="tw">—</span> °C</b></div>
            <div class="kv"><span>Buiten</span><b><span data-role="t4">—</span> °C</b></div>
            <div class="kv"><span>Compressor</span><b><span data-role="hz">—</span> Hz</b></div>
            <div class="kv"><span>Stroom</span><b><span data-role="amp">—</span> A</b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Modus</label>
            <select data-role="cmode" style="flex:1">
              <option value="1">Koelen</option><option value="2">Verwarmen</option>
              <option value="4">DHW</option><option value="8">UIT</option>
            </select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="5" max="65" step="0.5" data-role="setpoint" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>
          <div class="ctrl-row">
            <label>DHW</label>
            <input type="number" min="20" max="60" step="0.5" data-role="dhw" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setdhw">Zet</button>
          </div>
          <div class="em-tools">
            <span class="comm" data-role="errchip">foutcode —</span>
            <button class="btn tiny ghost" type="button" data-act="clearerr" title="Lock-errors wissen (register 6)">Fouten wissen</button>
          </div>`;

      case "clivet_slave":
        return `
          <div class="chips">
            <span class="chip" data-role="unitchip">unit —</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="two">—</span><span class="u">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Ingang water</span><b><span data-role="twi">—</span> °C</b></div>
            <div class="kv"><span>Water</span><b><span data-role="tw">—</span> °C</b></div>
            <div class="kv"><span>Buiten</span><b><span data-role="t4">—</span> °C</b></div>
            <div class="kv"><span>Compressor</span><b><span data-role="hz">—</span> Hz</b></div>
            <div class="kv"><span>Stroom</span><b><span data-role="amp">—</span> A</b></div>
            <div class="kv"><span>Ventilator</span><b><span data-role="fan">—</span> rpm</b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Slave</label>
            <select data-role="unit" style="flex:1" title="Intern adres op de masterbus: registers verschuiven met 100 per unit">
              ${[1,2,3,4,5,6,7,8].map((n) => `<option value="${n}">Unit ${n}</option>`).join("")}
            </select>
          </div>
          <div class="em-tools">
            <span class="comm" data-role="errchip">enkel lezen — vrijgave via master</span>
          </div>`;

      case "daikin":
        return `
          <div class="chips">
            <span class="chip" data-role="statuschip">—</span>
            <span class="chip" data-role="modechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="lwt">—</span><span class="u">°C</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Verdamper in</span><b><span data-role="ewt">—</span> °C</b></div>
            <div class="kv"><span>Actief setpunt</span><b><span data-role="asp">—</span> °C</b></div>
            <div class="kv"><span>Capaciteit</span><b><span data-role="cap">—</span> %</b></div>
            <div class="kv"><span>Verdamperpomp</span><b><span data-role="pump">—</span></b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
          </div>
          <div class="ctrl-row">
            <label>Regeling</label>
            <select data-role="dmode" style="flex:1">
              <option value="0">Koelen</option><option value="1">Verwarmen</option>
            </select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="-15" max="60" step="0.5" data-role="setpoint" placeholder="°C">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>
          <div class="em-tools">
            <span class="comm" data-role="faultchip">storing —</span>
            <button class="btn tiny ghost" type="button" data-act="clearalarm" title="Alarmen wissen (4x0010)">Alarmen wissen</button>
          </div>`;

      case "grundfos":
        return `
          <div class="chips">
            <span class="chip" data-role="onchip">—</span>
            <span class="chip" data-role="remotechip">—</span>
            <span class="chip" data-role="alarmchip">—</span>
          </div>
          <div class="bigval"><span class="n" data-role="flow">—</span><span class="u">m³/h</span></div>
          <div class="subval" data-role="flowsub">—</div>
          <div style="margin-top:8px">
            <div class="kv"><span>Opvoerhoogte</span><b><span data-role="head">—</span> bar</b></div>
            <div class="kv"><span>Toerental</span><b><span data-role="rpm">—</span> rpm</b></div>
            <div class="kv"><span>Frequentie</span><b><span data-role="freq">—</span> Hz</b></div>
            <div class="kv"><span>Motorstroom</span><b><span data-role="amp">—</span> A</b></div>
            <div class="kv"><span>Temperatuur</span><b><span data-role="temp">—</span> °C</b></div>
          </div>
          <div class="ctrl-row" style="margin-top:10px">
            <label>Aan / uit</label>
            <label class="switch"><input type="checkbox" data-role="onoff"><i></i></label>
            <label style="margin-left:auto">Modus</label>
            <select data-role="mode" style="flex:0 0 108px">${Object.entries(GMODES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          ${lrRow()}
          <div class="ctrl-row">
            <label>Regelmethode</label>
            <select data-role="controlmode" style="flex:1">${Object.entries(GCMODES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
          </div>
          <div class="ctrl-row">
            <label>Setpunt</label>
            <input type="number" min="0" max="100" step="1" data-role="setpoint" placeholder="%">
            <button class="btn small primary" type="button" data-act="setsp">Zet</button>
          </div>`;
    }
    return "";
  }

  // ------------------------------------------------------------------ values
  const isNum = (v) => typeof v === "number" && isFinite(v);
  const num = (v, d = 1) => (isNum(v) ? v.toFixed(d).replace(".", ",") : "—");
  const clock = (ts) => ts ? new Date(ts * 1000).toLocaleTimeString("nl-BE", { hour12: false }) : "—";

  function setText(card, role, txt) {
    const el = card.querySelector(`[data-role="${role}"]`);
    if (el && el.textContent !== txt) el.textContent = txt;
  }

  function renderGenericPoints(card, m, values) {
    const pts = m.points || [];
    setText(card, "pcount", `${pts.length} punt${pts.length === 1 ? "" : "en"}`);
    const list = card.querySelector('[data-role="plist"]');
    if (!list) return;
    const byId = new Map((values || []).map((p) => [String(p.id), p]));
    const sig = pts.map((p) => p.id).join(",") + "|" +
      pts.map((p) => {
        const s = byId.get(String(p.id)) || {};
        return s.ok ? s.value : (s.error ? "E" : "-");
      }).join(",");
    if (list.dataset.sig === sig || list.contains(document.activeElement)) return;
    list.dataset.sig = sig;
    list.innerHTML = pts.length ? pts.map((p) => {
      const st = byId.get(String(p.id)) || {};
      const shown = st.ok ? (typeof st.value === "number" && !Number.isInteger(st.value) ? num(st.value, 2) : String(st.value)) : "";
      const val = st.ok ? `${shown}${p.unit ? " " + p.unit : ""}` : (st.error ? "fout" : "—");
      let ctl = "";
      if (p.rw) {
        ctl = p.ctrl === "button"
          ? `<button class="btn tiny" data-act="pwrite" data-pid="${p.id}" data-val="1">AAN</button><button class="btn tiny ghost" data-act="pwrite" data-pid="${p.id}" data-val="0">UIT</button>`
          : `<input class="pin" type="number" step="any" data-pin="${p.id}" placeholder="${st.ok ? st.value : ""}"><button class="btn tiny primary" data-act="pwrite" data-pid="${p.id}">Zet</button>`;
      }
      return `<div class="prow"><span class="pn">${esc(p.name || `FC${p.fc} ${p.addr}`)}</span><span class="pv ${st.ok ? "" : "bad"}">${esc(String(val))}</span>${ctl}<button class="btn tiny ghost" data-act="pdel" data-pid="${p.id}" title="verwijderen">×</button></div>`;
    }).join("") : `<div class="pempty">Nog geen punten.</div>`;
  }

  function updateModules(mods) {
    for (const m of mods) {
      const card = $(`.card[data-id="${m.id}"]`);
      if (!card) continue;
      const st = m.state || {};
      const ok = !!st.ok;
      card.classList.toggle("offline", !ok);
      const dot = card.querySelector('[data-role="dot"]');
      if (dot) dot.className = "dot " + (ok ? "ok" : "err");

      const addrInput = card.querySelector('[data-role="address"]');
      if (addrInput && document.activeElement !== addrInput) addrInput.value = m.address;

      if (m.type === "clivet_slave") {
        const us = card.querySelector('[data-role="unit"]');
        if (us && document.activeElement !== us) us.value = String(m.unit || 1);
        const uc = card.querySelector('[data-role="unitchip"]');
        if (uc && !ok) uc.textContent = `unit ${m.unit || 1}`;
      }

      const serial = card.querySelector('[data-role="serial"]');
      if (serial) {
        if (st.serial) serial.innerHTML = `SN <b>${esc(st.serial)}</b>`;
        else serial.innerHTML = `SN <b>—</b>`;
      }

      const stamp = card.querySelector('[data-role="stamp"]');
      if (stamp) {
        stamp.innerHTML = ok
          ? `${clock(st.ts)} · ${st.ms > 0 ? st.ms + " ms" : "<1 ms"}`
          : `<span class="err">${esc(st.error || "geen antwoord")}</span>`;
      }

      if (!ok || !st.values) {
        // offline: bij de algemene deelnemer blijven de punten zichtbaar (met streepjes)
        if (m.type === "generic") renderGenericPoints(card, m, (st.values || {}).points || []);
        continue;
      }
      const v = st.values;

      if (m.type === "belimo") {
        renderLimits(card, v);
      }
      if (m.type === "belimo_ev") {
        for (const [role, key] of [["vmin", "vmin"], ["vmax", "vmax"]]) {
          const el = card.querySelector(`[data-role="${role}"]`);
          if (el && document.activeElement !== el) el.value = isNum(v[key]) ? String(v[key]) : "";
        }
        setText(card, "vnom", isNum(v.vnom) ? num(v.vnom, 2) : "—");
      }
      if (m.type === "belimo_epiv6") {
        for (const [role, key] of [["vmax1", "vmax1_ls"], ["vmax2", "vmax2_ls"]]) {
          const el = card.querySelector(`[data-role="${role}"]`);
          if (el && document.activeElement !== el) el.value = isNum(v[key]) ? String(v[key]) : "";
        }
      }
      if (m.type === "generic") renderGenericPoints(card, m, v.points || []);
      if (m.type === "carrier_sms") {
        setText(card, "lwt", num(v.lwt, 1));
        setText(card, "ewt", num(v.ewt, 1));
        setText(card, "oat", num(v.oat, 1));
        setText(card, "buffer", num(v.buffer, 1));
        setText(card, "dhwtank", num(v.dhw_tank, 1));
        setText(card, "running", v.running != null ? `${v.running}/4` : "—");
        setText(card, "flowsub", `${v.prod_mode_txt || "—"} · HP1 ${v.hp1_unit_txt || "—"}`);
        const oc = card.querySelector('[data-role="onchip"]');
        if (oc) { oc.textContent = v.on_txt || "—"; oc.className = "chip " + (v.on ? "ok" : ""); }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = v.mode_cmd_txt || "—"; mc.className = "chip blue"; }
        const ac = card.querySelector('[data-role="alarmchip"]');
        if (ac) { ac.textContent = v.hp1_alarm_txt || "—"; ac.className = "chip " + (v.hp1_alarm === 1 ? "ok" : "err"); }
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw) sw.checked = !!v.on;
        const cs = card.querySelector('[data-role="cmode"]');
        if (cs && document.activeElement !== cs) cs.value = String(v.mode_cmd);
      }
      if (m.type === "carrier_61aq") {
        const un = v.unit || "°C";
        for (const role of ["unit", "unit2", "unit3", "unit4", "unit5"]) setText(card, role, un);
        setText(card, "lwt", num(v.lwt, 1));
        setText(card, "ewt", num(v.ewt, 1));
        setText(card, "oat", num(v.oat, 1));
        setText(card, "act_sp", num(v.act_sp, 1));
        setText(card, "dhw_t", v.dhw_t != null ? num(v.dhw_t, 1) : "—");
        setText(card, "cap_t", v.cap_t != null ? String(v.cap_t) : "—");
        setText(card, "kw", num(v.kw, 1));
        setText(card, "pumps", `${v.pump1 ? "1" : "–"} / ${v.pump2 ? "2" : "–"}`);
        setText(card, "ewp", num(v.ewp, 1));
        setText(card, "lwp", num(v.lwp, 1));
        setText(card, "hours", v.hours != null ? num(v.hours, 0) : "—");
        setText(card, "alarms", (v.alarm1 || v.alarm2) ? `${v.alarm1 ?? 0} · ${v.alarm2 ?? 0}` : "geen");
        setText(card, "flowsub", `status ${v.status ?? "—"} · bediening ${v.ctrl_typ ?? "—"}`);
        const oc = card.querySelector('[data-role="onchip"]');
        if (oc) { oc.textContent = v.set_on ? "AAN" : "UIT"; oc.className = "chip " + (v.set_on ? "ok" : ""); }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = `koel/verw ${v.hc_sel ?? "—"}`; mc.className = "chip blue"; }
        const ac = card.querySelector('[data-role="alarmchip"]');
        if (ac) { ac.textContent = (v.alarm1 || v.alarm2) ? "ALARM" : "geen fout"; ac.className = "chip " + ((v.alarm1 || v.alarm2) ? "err" : "ok"); }
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw) sw.checked = !!v.set_on;
        const ob = card.querySelector('[data-role="occ"]');
        if (ob) ob.checked = !!v.set_occ;
        const wb = card.querySelector('[data-role="swap"]');
        if (wb) wb.checked = !!m.swap;
        for (const [role, key] of [["csp1", "csp1"], ["hsp1", "hsp1"], ["ctrlpnt", "set_ctrl"]]) {
          const el = card.querySelector(`[data-role="${role}"]`);
          if (el && document.activeElement !== el) el.placeholder = isNum(v[key]) ? `${num(v[key], 1)} ${un}` : "—";
        }
        const dm = card.querySelector('[data-role="demand"]');
        if (dm && document.activeElement !== dm) dm.placeholder = v.set_dem != null ? `${v.set_dem} %` : "%";
        const hc = card.querySelector('[data-role="hc"]');
        if (hc && document.activeElement !== hc) hc.placeholder = `code ${v.hc_sel ?? 0}`;
        const ss = card.querySelector('[data-role="spsel"]');
        if (ss && document.activeElement !== ss) ss.placeholder = `code ${v.sp_sel ?? 0}`;
      }
      if (m.type === "clivet") {
        setText(card, "two", num(v.two, 1));
        setText(card, "twi", num(v.twi, 1));
        setText(card, "tw", num(v.tw, 1));
        setText(card, "t4", num(v.t4, 1));
        setText(card, "hz", v.comp_hz != null ? String(v.comp_hz) : "—");
        setText(card, "amp", num(v.comp_a, 1));
        setText(card, "flowsub", `${v.odu_txt || "—"} · setpunt ${num(v.setpoint, 0)} °C`);
        const oc = card.querySelector('[data-role="onchip"]');
        if (oc) { oc.textContent = v.on ? "AAN" : "UIT"; oc.className = "chip " + (v.on ? "ok" : ""); }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = v.mode_txt || "—"; mc.className = "chip blue"; }
        const ac = card.querySelector('[data-role="alarmchip"]');
        if (ac) { ac.textContent = v.error ? `E${v.error}` : "geen fout"; ac.className = "chip " + (v.error ? "err" : "ok"); }
        const ec = card.querySelector('[data-role="errchip"]');
        if (ec) ec.textContent = v.error ? `foutcode ${v.error}` : "geen foutcode";
        const cs = card.querySelector('[data-role="cmode"]');
        if (cs && document.activeElement !== cs) cs.value = String(v.mode);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 0)} °C`;
      }
      if (m.type === "clivet_slave") {
        setText(card, "two", num(v.two, 1));
        setText(card, "twi", num(v.twi, 1));
        setText(card, "tw", num(v.tw, 1));
        setText(card, "t4", num(v.t4, 1));
        setText(card, "hz", v.comp_hz != null ? String(v.comp_hz) : "—");
        setText(card, "amp", num(v.comp_a, 1));
        setText(card, "fan", v.fan1 != null ? String(v.fan1) : "—");
        setText(card, "flowsub", `unit ${v.unit ?? m.unit} · ${v.odu_txt || "—"}${v.t5s != null ? ` · vat ${num(v.t5s, 0)} °C` : ""}`);
        const uc = card.querySelector('[data-role="unitchip"]');
        if (uc) { uc.textContent = `unit ${v.unit ?? m.unit}`; uc.className = "chip blue"; }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = v.odu_txt || "—"; mc.className = "chip"; }
        const ac = card.querySelector('[data-role="alarmchip"]');
        if (ac) {
          ac.textContent = v.error == null ? "geen foutcode" : (v.error ? `E${v.error}` : "geen fout");
          ac.className = "chip " + (v.error ? "err" : "ok");
        }
        const ec = card.querySelector('[data-role="errchip"]');
        if (ec) ec.textContent = "enkel lezen — vrijgave via master";
      }
      if (m.type === "daikin") {
        setText(card, "lwt", num(v.lwt, 1));
        setText(card, "ewt", num(v.ewt, 1));
        setText(card, "asp", num(v.active_sp, 1));
        setText(card, "cap", v.capacity != null ? String(v.capacity) : "—");
        setText(card, "pump", v.pump ? "aan" : "uit");
        setText(card, "flowsub", `${v.source_txt || "—"} · ${v.status_txt || "—"} · capaciteit ${v.capacity ?? "—"} %`);
        const sc = card.querySelector('[data-role="statuschip"]');
        if (sc) { sc.textContent = v.status_txt || "—"; sc.className = "chip " + (v.status === 3 ? "ok" : ""); }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = v.mode_txt || "—"; mc.className = "chip blue"; }
        const ac = card.querySelector('[data-role="alarmchip"]');
        if (ac) { ac.textContent = v.alarm ? "ALARM" : "normaal"; ac.className = "chip " + (v.alarm ? "err" : "ok"); }
        const fc = card.querySelector('[data-role="faultchip"]');
        if (fc) fc.textContent = v.fault || v.problem ? `storing ${v.fault || v.problem}` : "geen storing";
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw) sw.checked = !!v.on;
        const dm = card.querySelector('[data-role="dmode"]');
        if (dm && document.activeElement !== dm) dm.value = String(v.mode === 3 ? 1 : 0);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.active_sp, 1)} °C`;
      }

      if (m.type === "grundfos" || m.type === "wilo_stratos") {
        let lrmode = null;
        if (m.type === "grundfos") lrmode = (v.remote_req ?? v.remote) ? "remote" : "local";
        else if (v.bus_cmd === 1) lrmode = "remote";
        else if (v.bus_cmd === 4 || v.bus_cmd === 5) lrmode = "local";
        card.querySelectorAll(".lrbtn").forEach((b) => {
          b.classList.toggle("on", b.dataset.act === lrmode);
          b.disabled = lrmode === null;
        });
      }

      if (m.type === "em18r" || m.type === "em18d" || m.type === "em18u") {
        const comm = card.querySelector('[data-role="comm"]');
        if (comm) {
          comm.textContent = v.comm_text || "framing onbekend";
          comm.classList.toggle("fixed", !!(v.comm_baud_reg));
        }
      }

      if (m.type === "em18r") {
        (v.do || []).forEach((val, i) => {
          const el = card.querySelector(`.io[data-ch="${i + 1}"]`);
          if (!el) return;
          el.classList.toggle("on", !!val);
          el.classList.toggle("off", !val);
          el.querySelector("small").textContent = val ? "AAN" : "UIT";
        });
      }

      if (m.type === "em18d") {
        (v.di || []).forEach((val, i) => {
          const el = card.querySelector(`.io[data-ch="${i + 1}"]`);
          if (!el) return;
          el.classList.toggle("on", !!val);
          el.classList.toggle("off", !val);
          el.querySelector("small").textContent = val ? "NC" : "NO";
        });
      }

      if (m.type === "em18u") {
        (v.channels || []).forEach((c) => {
          const el = card.querySelector(`.uio[data-ch="${c.ch}"]`);
          if (!el) return;
          el.classList.toggle("ao-on", c.type === 10);
          const valEl = el.querySelector('[data-role="val"]');
          let txt = "—";
          if (c.type === 6) txt = c.value == null ? "—" : (c.value ? "1" : "0");
          else if (c.value != null && c.type !== 0) txt = `${num(c.value, c.type === 4 ? 0 : 1)}${c.unit ? " " + c.unit : ""}`;
          if (valEl.innerHTML !== txt) valEl.innerHTML = esc(txt);

          const rel = el.querySelector('[data-role="rel"]');
          const bad = c.rel !== 0 && c.rel !== 32762;
          rel.className = "rel" + (bad ? " bad" : "");
          rel.textContent = c.rel === 0 ? "OK" : c.rel_txt;

          const sel = el.querySelector('[data-role="stype"]');
          if (sel && document.activeElement !== sel) sel.value = String(c.type);

          const ao = el.querySelector('[data-role="aoval"]');
          if (ao && document.activeElement !== ao && c.type === 10) ao.value = num(c.value, 1).replace(",", ".");
        });
      }

      if (m.type === "belimo") {
        setText(card, "flow", num(v.flow, 1));
        const q = v.qnom ? ` · ${num(v.flow_rel, 0)} % van qnom ${num(v.qnom, 0)}` : "";
        setText(card, "flowsub", `klep ${num(v.position, 0)} % open${q}`);
        const bar = card.querySelector('[data-role="posbar"]');
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, v.position || 0))}%`;
        const ov = card.querySelector('[data-role="ovchip"]');
        if (ov) {
          ov.textContent = v.override_txt || "Auto";
          ov.className = "chip " + (v.override ? "blue" : "ok");
        }
        const fw = card.querySelector('[data-role="fwchip"]');
        if (fw) fw.textContent = v.firmware ? `FW ${v.firmware}` : "";
        const sel = card.querySelector('[data-role="override"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.override);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 1)} %`;
        renderSpHint(card, v);
        const vm = card.querySelector('[data-role="vmid"]');
        if (vm) vm.textContent = v.vmid || "geparametreerd";
      }

      if (m.type === "gruner_vav") {
        const unit = v.unit_txt || "";
        setText(card, "flow", num(v.flow, 0));
        const fu = card.querySelector('[data-role="flowunit"]');
        if (fu) fu.textContent = unit;
        setText(card, "flowsub", `klep ${num(v.position, 0)} % · ${num(v.angle, 1)}° · ${num(v.flow_rel, 0)} % van Vnom`);
        const bar = card.querySelector('[data-role="posbar"]');
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, v.position || 0))}%`;
        const ov = card.querySelector('[data-role="ovchip"]');
        if (ov) {
          ov.textContent = v.override_txt || "Auto";
          ov.className = "chip " + (v.override ? "blue" : "ok");
        }
        const sc = card.querySelector('[data-role="statuschip"]');
        if (sc) {
          const first = (v.status_txt || "").split(", ")[0];
          sc.textContent = v.status == null ? "—" : (v.status === 0 ? "status ok" : (first || `status ${v.status}`));
          sc.className = "chip " + (v.status === 0 ? "ok" : "err");
          sc.title = v.status_txt || "";
        }
        const fc = card.querySelector('[data-role="fwchip"]');
        if (fc) fc.textContent = v.firmware != null ? `SW ${v.firmware}` : "";
        const sel = card.querySelector('[data-role="override"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.override);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 1)} %`;
        const hint = card.querySelector('[data-role="sphint"]');
        if (hint) {
          const pct = isNum(v.setpoint) ? v.setpoint : 0;
          const abs = (isNum(v.vmin_abs) && isNum(v.vmax_abs))
            ? v.vmin_abs + (pct / 100) * (v.vmax_abs - v.vmin_abs) : null;
          hint.innerHTML = (v.sp_source === 0 || v.sp_source === 3)
            ? `setpuntbron <b>analoog</b> (reg 122 = ${v.sp_source}) — reg 0 is dan read-only`
            : `setpunt ${num(pct, 1)} % → <b>${abs != null ? num(abs, 0) : "—"}</b> ${esc(unit)}`
              + (v.sp_source != null ? ` · ${esc(v.sp_source_txt || "")}` : "");
        }
        for (const [role, key] of [["gvmin", "vmin_abs"], ["gvmax", "vmax_abs"]]) {
          const el = card.querySelector(`[data-role="${role}"]`);
          if (el && document.activeElement !== el) el.value = isNum(v[key]) ? String(v[key]) : "";
        }
        for (const role of ["gunit", "gunit2"]) {
          const el = card.querySelector(`[data-role="${role}"]`);
          if (el) el.textContent = unit;
        }
        const bf = card.querySelector('[data-role="busfail"]');
        if (bf && document.activeElement !== bf && v.bus_fail != null) bf.value = String(v.bus_fail);
        const bfrow = bf && bf.closest(".ctrl-row");
        if (bfrow && v.bus_fail_txt) bfrow.title = `nu: ${v.bus_fail_txt}`;
      }

      if (m.type === "metz_si4") {
        const chs = v.channels || [];
        const ic = card.querySelector('[data-role="inchip"]');
        if (ic) {
          ic.textContent = `${v.inputs ?? 0}/4 gesloten`;
          ic.className = "chip " + ((v.inputs ?? 0) > 0 ? "blue" : "");
        }
        const cc = card.querySelector('[data-role="cfgchip"]');
        if (cc) {
          const d = chs[0] ? `${chs[0].digits} cijfers · ${chs[0].decimals} dec` : "";
          cc.textContent = d ? `ZS ${d}` : "—";
        }
        for (const c of chs) {
          const row = card.querySelector(`.mzrow[data-ch="${c.ch}"]`);
          if (!row) continue;
          row.classList.toggle("closed", !!c.closed);
          row.classList.toggle("open", c.closed === false);
          const bz = row.querySelector('[data-role="bz"]');
          if (bz) bz.textContent = c.bz_txt != null ? String(c.bz_txt).replace(".", ",") : "—";
          const iz = row.querySelector('[data-role="iz"]');
          if (iz) iz.textContent = isNum(c.iz) ? `IZ ${num(c.iz, 0)}` : "";
          const az = row.querySelector('[data-role="az"]');
          if (az) {
            az.placeholder = isNum(c.az) ? `nu ${num(c.az, 0)}` : "beginstand";
            if (document.activeElement !== az && az.value === "" && isNum(c.az)) az.value = String(c.az);
          }
        }
        setText(card, "ie", chs.map((c) => num(c.ie, 0)).join(" · "));
        setText(card, "fac", chs.length
          ? `WI ${num(chs[0].wi, 0)} · WU ${num(chs[0].wu, 0)} · WP ${chs[0].wp}`
          : "—");
        const hint = card.querySelector('[data-role="mzhint"]');
        if (hint && chs.length) {
          const openKeys = chs.filter((c) => c.key).length;
          hint.innerHTML = `${esc(chs[0].wp_txt || "")}`
            + ` · toets ${openKeys === 4 ? "vrij" : openKeys === 0 ? "geblokkeerd" : `${openKeys}/4 vrij`}`
            + ` · EZ ${chs.map((c) => num(c.ez, 0)).join(" / ")}`;
        }
      }

      if (m.type === "grundfos") {
        setText(card, "flow", num(v.flow, 2));
        setText(card, "flowsub", `${num(v.rel_perf, 0)} % van max · ${v.mode_txt || ""} · ${v.controlmode_txt || ""}`);
        setText(card, "head", num(v.head, 2));
        setText(card, "rpm", num(v.rpm, 0));
        setText(card, "freq", num(v.freq, 1));
        setText(card, "amp", num(v.current, 1));
        setText(card, "temp", num(v.temp_liquid, 1));
        const on = card.querySelector('[data-role="onchip"]');
        if (on) { on.textContent = v.on ? "AAN" : "UIT"; on.className = "chip " + (v.on ? "ok" : ""); }
        const rem = card.querySelector('[data-role="remotechip"]');
        if (rem) { rem.textContent = v.remote ? "Remote" : "Lokaal"; rem.className = "chip " + (v.remote ? "blue" : ""); }
        const al = card.querySelector('[data-role="alarmchip"]');
        if (al) {
          al.textContent = v.alarm ? `Alarm ${v.alarm_code}` : (v.warning ? `Waarschuwing ${v.warning_code}` : "Geen alarm");
          al.className = "chip " + (v.alarm ? "err" : "ok");
        }
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw && document.activeElement !== sw) sw.checked = !!v.on;
        const sel = card.querySelector('[data-role="mode"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.mode);
        const cm = card.querySelector('[data-role="controlmode"]');
        if (cm && document.activeElement !== cm) cm.value = String(v.controlmode_actual ?? v.controlmode);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 0)} %`;
      }

      if (m.type === "wilo_stratos") {
        setText(card, "flow", num(v.flow, 2));
        setText(card, "flowsub", `${num(v.head, 2)} m opvoerhoogte · ${num(v.power, 0)} W`);
        setText(card, "head", num(v.head, 2));
        setText(card, "speed", num(v.speed, 0));
        setText(card, "power", num(v.power, 0));
        setText(card, "temp", num(v.temp, 1));
        const on = card.querySelector('[data-role="onchip"]');
        if (on) { on.textContent = v.on ? "AAN" : "UIT"; on.className = "chip " + (v.on ? "ok" : ""); }
        const cm = card.querySelector('[data-role="cmchip"]');
        if (cm) cm.textContent = v.controlmode_txt || "—";
        const al = card.querySelector('[data-role="alarmchip"]');
        if (al) {
          al.textContent = v.error ? `Fout ${v.error}` : "Geen fout";
          al.className = "chip " + (v.error ? "err" : "ok");
        }
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw && document.activeElement !== sw) sw.checked = !!v.on;
        const sel = card.querySelector('[data-role="controlmode"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.controlmode);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 1)} %`;
      }

      if (m.type === "lg_ub40") {
        setText(card, "tout", num(v.t_out, 1));
        setText(card, "flowsub", `buiten ${num(v.t_outdoor, 1)} °C · ${v.mode_txt || ""} · ${num(v.flow, 1)} l/min`);
        setText(card, "tin", num(v.t_in, 1));
        setText(card, "toutdoor", num(v.t_outdoor, 1));
        setText(card, "tdhw", num(v.t_dhw, 1));
        setText(card, "flowrate", num(v.flow, 1));
        setText(card, "pressure", num(v.pressure, 2));
        const on = card.querySelector('[data-role="onchip"]');
        if (on) { on.textContent = v.on ? "AAN" : "UIT"; on.className = "chip " + (v.on ? "ok" : ""); }
        const mc = card.querySelector('[data-role="modechip"]');
        if (mc) { mc.textContent = v.mode_txt || "—"; mc.className = "chip blue"; }
        const cc = card.querySelector('[data-role="compchip"]');
        if (cc) { cc.textContent = v.compressor ? "Compressor" : "Compressor uit"; cc.className = "chip " + (v.compressor ? "ok" : ""); }
        const al = card.querySelector('[data-role="alarmchip"]');
        if (al) {
          al.textContent = v.error ? `Fout ${v.error}` : (v.defrost ? "Ontdooien" : "Geen alarm");
          al.className = "chip " + (v.error ? "err" : "ok");
        }
        const sw = card.querySelector('[data-role="onoff"]');
        if (sw && document.activeElement !== sw) sw.checked = !!v.on;
        const sel = card.querySelector('[data-role="lgmode"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.mode);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.target, 1)} °C`;
        const dhw = card.querySelector('[data-role="dhw"]');
        if (dhw && document.activeElement !== dhw) dhw.placeholder = `${num(v.dhw_target, 1)} °C`;
      }

      if (m.type === "belimo_ev" || m.type === "belimo_epiv2" || m.type === "belimo_epiv6") {
        setText(card, "flow", num(v.flow, 2));
        let sub = `klep ${num(v.position, 0)} % open`;
        if (m.type === "belimo_ev") sub = `${num(v.power, 2)} kW · ΔT ${num(v.dt, 1)} K · klep ${num(v.position, 0)} %`;
        else if (m.type === "belimo_epiv2") sub += ` · setpunt ${num(v.setpoint, 0)} %`;
        else if (m.type === "belimo_epiv6") sub += ` · Vmax ${num(v.vmax1, 0)} / ${num(v.vmax2, 0)} m³/h`;
        setText(card, "flowsub", sub);
        const bar = card.querySelector('[data-role="posbar"]');
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, v.position || 0))}%`;
        const ov = card.querySelector('[data-role="ovchip"]');
        if (ov) { ov.textContent = v.override_txt || "Auto"; ov.className = "chip " + (v.override ? "blue" : "ok"); }
        const cm = card.querySelector('[data-role="cmchip"]');
        if (cm) cm.textContent = v.controlmode_txt || "—";
        const fw = card.querySelector('[data-role="fwchip"]');
        if (fw) fw.textContent = v.firmware ? `FW ${v.firmware}` : "";
        const seq = card.querySelector('[data-role="seqchip"]');
        if (seq) seq.textContent = v.sequence ? `Seq ${v.sequence}` : "—";
        const sel = card.querySelector('[data-role="override"]');
        if (sel && document.activeElement !== sel) sel.value = String(v.override);
        const sp = card.querySelector('[data-role="setpoint"]');
        if (sp && document.activeElement !== sp) sp.placeholder = `${num(v.setpoint, 0)} %`;
        if (m.type === "belimo_ev") {
          setText(card, "t1", num(v.t1, 1));
          setText(card, "t2", num(v.t2, 1));
          setText(card, "dt", num(v.dt, 1));
          setText(card, "power", num(v.power, 2));
        }
      }
    }
  }

  // ------------------------------------------------------------------ config
  function payload() {
    return {
      bus: {
        port: $("#port").value,
        baud: Number($("#baud").value),
        parity: $("#parity").value,
        stopbits: Number($("#stopbits").value),
        interval: state ? state.bus.interval : 10,
        timeout: state ? state.bus.timeout : 0.5,
        debug: $("#trace-toggle").checked,
      },
      modules: (state ? state.modules : []).map((m) => ({
        id: m.id, type: m.type, address: m.address, label: m.label || "",
        transport: m.transport || "rtu", ip: m.ip || "", port: m.port || 502,
        points: m.points || [],
        unit: m.type === "clivet_slave" ? m.unit : undefined,
        swap: m.type === "carrier_61aq" ? !!m.swap : undefined,
      })),
      // Zonder dit blok wist elke gewone save de BBMD-instelling en de
      // handmatig toegevoegde toestellen (die staan niet in `modules`).
      bacnet: {
        bbmd: $("#bn-bbmd") ? $("#bn-bbmd").value.trim() : "",
        bbmd_port: $("#bn-bbmd-port") ? Number($("#bn-bbmd-port").value) || 47808 : 47808,
        ttl: $("#bn-bbmd-ttl") ? Number($("#bn-bbmd-ttl").value) || 60 : 60,
        devices: (state && state.bacnet && state.bacnet.devices) || [],
      },
    };
  }

  async function saveConfig() {
    try {
      const s = await api("/api/config", { method: "POST", body: JSON.stringify(payload()) });
      applyState(s);
    } catch (err) {
      toast("Opslaan mislukt: " + err.message, "err");
    }
  }

  async function doAction(id, op, extra = {}) {
    try {
      const res = await api("/api/action", {
        method: "POST",
        body: JSON.stringify({ id, op, ...extra }),
      });
      if (state) {
        const mod = state.modules.find((m) => m.id === id);
        if (mod) mod.state = res.state;
        updateModules(state.modules);
      }
    } catch (err) {
      toast(err.message, "err");
    }
  }

  // ------------------------------------------------------------------ reeks
  function seriesPreview() {
    const from = Math.max(1, Math.min(247, parseInt($("#series-from").value, 10) || 1));
    const count = Math.max(1, Math.min(32, parseInt($("#series-count").value, 10) || 1));
    const to = Math.min(247, from + count - 1);
    $("#series-note").textContent = `${count} module${count === 1 ? "" : "s"} op adres ${from}${count > 1 ? "–" + to : ""}.`;
  }

  function openSeries() {
    const sel = $("#series-type");
    sel.innerHTML = Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join("");
    sel.value = "em18u";
    $("#series-from").value = nextAddress();
    $("#series-count").value = 13;
    seriesPreview();
    $("#series-modal").classList.add("show");
    $("#series-from").focus();
  }

  function closeSeries() { $("#series-modal").classList.remove("show"); }

  // ------------------------------------------------------------------ algemene deelnemer
  let pointTarget = null;

  function openPointModal(id) {
    pointTarget = id;
    ["pt-name", "pt-unit"].forEach((f) => ($("#" + f).value = ""));
    $("#pt-addr").value = 0;
    $("#pt-scale").value = 1;
    $("#pt-offset").value = 0;
    $("#pt-fc").value = "3";
    $("#pt-type").value = "u16";
    $("#pt-order").value = "AB";
    $("#pt-ctrl").value = "input";
    $("#pt-swap").checked = false;
    $("#pt-rw").checked = false;
    $("#point-modal").classList.add("show");
  }

  function closePointModal() { $("#point-modal").classList.remove("show"); pointTarget = null; }

  function addPoint() {
    const mod = state && state.modules.find((m) => m.id === pointTarget);
    if (!mod) { closePointModal(); return; }
    const fc = Number($("#pt-fc").value);
    const pt = {
      id: Math.random().toString(16).slice(2, 8),
      name: $("#pt-name").value.trim(),
      fc,
      addr: Number($("#pt-addr").value) || 0,
      type: $("#pt-type").value,
      order: $("#pt-order").value,
      swap: $("#pt-swap").checked,
      scale: Number($("#pt-scale").value) || 1,
      offset: Number($("#pt-offset").value) || 0,
      unit: $("#pt-unit").value.trim(),
      rw: $("#pt-rw").checked,
      ctrl: $("#pt-ctrl").value,
    };
    if (fc === 1 || fc === 2) pt.type = "bit";
    mod.points = [...(mod.points || []), pt];
    closePointModal();
    topologySig = null;
    renderTopology(state.modules);
    saveConfig();
    toast("Punt toegevoegd", "ok");
  }

  // ------------------------------------------------------------------ BACnet/IP
  const BN_WRITABLE = new Set([1, 2, 4, 5, 14, 19]);
  const BN_BINARY = new Set([3, 4, 8]);
  // Paginagrootte voor de puntenlijst: één verzoek van 330+ punten duurde op de
  // bank minuten, en de server kapte er stilzwijgend op 80 af. De lijst groeit nu
  // per 100 aan; de teller toont het totaal van het toestel, niet wat geladen is.
  const BN_PAGE = 100;
  let bnDevices = [];
  let bnCurrent = null;
  let bnPointsAll = [];
  let bnPointsTotal = 0;
  let bnPointsComplete = true;
  let bnPointsWarning = "";
  // Generatie-token: wie tijdens het laden van toestel wisselt, mag geen pagina
  // van het vorige toestel in de nieuwe lijst krijgen (late antwoorden negeren).
  let bnGen = 0;

  function bnSaved() {
    return (state && state.bacnet && state.bacnet.devices) || [];
  }

  // Opgeslagen toestellen (uit config.json) en scanresultaten in één lijst.
  // Zonder deze samenvoeging verdwijnt een handmatig toegevoegd toestel zodra
  // je één keer scant — en dat is precies het toestel achter de router.
  function bnMerge(scanned) {
    const saved = bnSaved();
    const key = (d) => `${d.ip}|${d.device}`;
    const out = [];
    for (const d of scanned || []) {
      if (!out.some((x) => key(x) === key(d))) {
        out.push({ ...d, saved: saved.some((s) => key(s) === key(d)) });
      }
    }
    for (const d of saved) {
      if (!out.some((x) => key(x) === key(d))) {
        out.push({ ...d, vendor: 0, model: "", saved: true });
      }
    }
    return out.sort((a, b) => a.device - b.device);
  }

  function bnFdStatus(fd) {
    const el = $("#bn-bbmd-status");
    if (!el) return;
    el.textContent = fd
      ? `aangemeld bij ${fd.bbmd}:${fd.port} · nog ${fd.remaining}s`
      : "";
  }

  function bnValueText(p) {
    if (!p.ok) return "—";
    if (typeof p.value === "boolean") return p.value ? "AAN" : "UIT";
    if (typeof p.value === "number") return Number.isInteger(p.value) ? String(p.value) : num(p.value, 2);
    return String(p.value ?? "—");
  }

  async function bnInit() {
    try {
      const res = await api("/api/bacnet/subnets");
      const nets = res.broadcasts || [];
      if (!$("#bn-subnet").value && nets.length) $("#bn-subnet").value = nets[0];
      $("#bn-hint").textContent = nets.length
        ? `deze machine: ${nets.join(", ")}`
        : "geen IPv4-interface gevonden — vul het broadcastadres zelf in (bv. 192.168.1.255)";
    } catch (err) {
      $("#bn-hint").textContent = "";
    }
    const cfg = (state && state.bacnet) || {};
    if (!$("#bn-bbmd").value) $("#bn-bbmd").value = cfg.bbmd || "";
    $("#bn-bbmd-port").value = cfg.bbmd_port || 47808;
    $("#bn-bbmd-ttl").value = cfg.ttl ?? 60;
    bnFdStatus(cfg.fd);
    bnDevices = bnMerge(bnDevices);
    bnRenderDevices();
  }

  async function bnScan() {
    const subnet = $("#bn-subnet").value.trim();
    $("#bn-status").textContent = "bezig met zoeken…";
    $("#bn-scan").disabled = true;
    try {
      const res = await api(`/api/bacnet/whois?subnet=${encodeURIComponent(subnet)}`);
      if (res.state) applyState(res.state);
      bnDevices = bnMerge(res.devices || []);
      $("#bn-status").textContent = bnDevices.length ? `${bnDevices.length} toestel(len)` : "geen toestel gevonden";
      if (!(res.devices || []).length && bnSaved().length) {
        $("#bn-status").textContent = `${bnSaved().length} opgeslagen toestel(len) — broadcast bereikt ze niet`;
      }
    } catch (err) {
      bnDevices = bnMerge([]);
      $("#bn-status").textContent = "fout: " + err.message;
    } finally {
      $("#bn-scan").disabled = false;
      bnRenderDevices();
    }
  }

  // Toestel toevoegen op IP (device-id leeg = unicast Who-Is naar dat adres).
  async function bnAddDevice() {
    const ip = $("#bn-ip").value.trim();
    const dev = $("#bn-dev").value.trim();
    if (!ip) { toast("Vul een IP-adres in", "err"); return; }
    $("#bn-add").disabled = true;
    $("#bn-status").textContent = "toestel opzoeken…";
    try {
      const res = await api("/api/bacnet/device", {
        method: "POST",
        body: JSON.stringify({ ip, device: dev ? Number(dev) : 0 }),
      });
      if (res.state) applyState(res.state);
      bnDevices = bnMerge([res.device, ...bnDevices]);
      bnRenderDevices();
      $("#bn-ip").value = "";
      $("#bn-dev").value = "";
      $("#bn-status").textContent = `device ${res.device.device} toegevoegd`;
      toast(`Device ${res.device.device} toegevoegd`, "ok");
    } catch (err) {
      $("#bn-status").textContent = "fout: " + err.message;
      toast("toevoegen mislukt: " + err.message, "err");
    } finally {
      $("#bn-add").disabled = false;
    }
  }

  async function bnForget(key) {
    const [ip, dev] = key.split("|");
    try {
      const res = await api("/api/bacnet/device/remove", {
        method: "POST",
        body: JSON.stringify({ ip, device: Number(dev) }),
      });
      if (res.state) applyState(res.state);
      bnDevices = bnMerge(bnDevices.filter((d) => !(d.ip === ip && d.device === Number(dev))));
      bnRenderDevices();
      toast("toestel verwijderd", "ok");
    } catch (err) {
      toast("verwijderen mislukt: " + err.message, "err");
    }
  }

  async function bnBbmd() {
    const ip = $("#bn-bbmd").value.trim();
    const port = Number($("#bn-bbmd-port").value) || 47808;
    const ttl = Number($("#bn-bbmd-ttl").value) || 60;
    $("#bn-bbmd-status").textContent = ip ? "aanmelden…" : "afmelden…";
    $("#bn-bbmd-apply").disabled = true;
    try {
      const res = await api("/api/bacnet/bbmd", {
        method: "POST",
        body: JSON.stringify({ ip, port, ttl }),
      });
      if (res.state) applyState(res.state);
      bnFdStatus(res.state && res.state.bacnet && res.state.bacnet.fd);
      toast(ip ? `aangemeld bij ${ip}` : "BBMD uitgeschakeld", "ok");
    } catch (err) {
      $("#bn-bbmd-status").textContent = "fout: " + err.message;
      toast("BBMD: " + err.message, "err");
    } finally {
      $("#bn-bbmd-apply").disabled = false;
    }
  }

  function bnRenderDevices() {
    const host = $("#bn-devices");
    if (!bnDevices.length) { host.innerHTML = ""; return; }
    host.innerHTML = bnDevices.map((d, i) => `
      <div class="bndev" data-i="${i}" role="button" tabindex="0">
        <span class="bndev-id">${d.device}</span>
        <span class="bndev-main"><b>${esc(d.name || "(naamloos)")}</b>
          <i>${esc(d.ip)} · vendor ${d.vendor}${d.model ? " · " + esc(d.model) : ""}</i></span>
        ${d.saved ? `<span class="bndev-saved">opgeslagen</span>` : ""}
        ${d.saved ? `<button class="bndev-x" data-bndel="${esc(d.ip)}|${d.device}" title="Verwijderen" aria-label="Verwijderen">×</button>` : ""}
        <span class="bndev-go">punten →</span>
      </div>`).join("");
  }

  function bnEdeHref() {
    if (!bnCurrent) return;
    const project = $("#bn-project").value.trim() || `Device${bnCurrent.device}`;
    $("#bn-ede").href = `/api/bacnet/ede.zip?ip=${encodeURIComponent(bnCurrent.ip)}`
      + `&device=${bnCurrent.device}&project=${encodeURIComponent(project)}`;
  }

  async function bnLoadPoints(dev) {
    bnCurrent = dev;
    bnGen += 1;
    const gen = bnGen;
    bnPointsAll = [];
    bnPointsTotal = 0;
    bnPointsComplete = true;
    bnPointsWarning = "";
    $("#bn-detail").hidden = false;
    $("#bn-title").textContent = `Device ${dev.device} — ${dev.name || "(naamloos)"} · ${dev.ip}`;
    const project = dev.name || `Device${dev.device}`;
    $("#bn-project").value = project;
    bnEdeHref();
    $("#bn-points").innerHTML = `<div class="pempty">punten ophalen…</div>`;
    try {
      await bnLoadPage(dev, 0, gen);
      toast(`${bnPointsTotal} punten`, "ok");
    } catch (err) {
      if (gen !== bnGen) return;
      $("#bn-points").innerHTML = `<div class="pempty">fout: ${esc(err.message)}</div>`;
    }
  }

  // Eén pagina van BN_PAGE punten; offset 0 begint een nieuwe lijst.
  async function bnLoadPage(dev, offset, gen) {
    const res = await api("/api/bacnet/points", {
      method: "POST",
      body: JSON.stringify({ ip: dev.ip, device: dev.device, limit: BN_PAGE, offset }),
    });
    if (gen !== bnGen) return;              // toestel gewisseld: dit antwoord is van het vorige
    const rows = res.points || [];
    if (offset === 0) bnPointsAll = [];
    bnPointsAll = bnPointsAll.concat(rows);
    if (typeof res.total === "number" && (res.total > 0 || offset === 0)) {
      bnPointsTotal = res.total;
    } else {
      bnPointsTotal = Math.max(bnPointsTotal, bnPointsAll.length);
    }
    if (res.complete === false) bnPointsComplete = false;
    if (res.warning) bnPointsWarning = res.warning;
    if (res.partial) {
      bnPointsComplete = false;
      bnPointsWarning = res.warning || "tijdsbudget bereikt — niet alle punten geladen";
    }
    bnRenderPoints(bnPointsAll);
  }

  async function bnLoadMore() {
    if (!bnCurrent) return;
    const gen = bnGen;
    const btn = document.querySelector("#bn-points [data-bnmore]");
    if (btn) { btn.disabled = true; btn.textContent = "laden…"; }
    try {
      await bnLoadPage(bnCurrent, bnPointsAll.length, gen);
    } catch (err) {
      if (gen !== bnGen) return;
      toast("meer laden mislukt: " + err.message, "err");
      if (btn) { btn.disabled = false; btn.textContent = "meer laden"; }
    }
  }

  function bnRenderPoints(points) {
    if (!points.length) { $("#bn-points").innerHTML = `<div class="pempty">geen objecten</div>`; return; }
    const rest = Math.max(0, bnPointsTotal - points.length);
    const tel = bnPointsTotal ? `${points.length} van ${bnPointsTotal} punten` : `${points.length} punten`;
    const status = `<div style="grid-column:1/-1;font-size:10px;color:#9aa5b3;padding:4px 0 6px">${esc(tel)}</div>`;
    const warn = bnPointsComplete ? ""
      : `<div style="grid-column:1/-1;font-size:10px;color:#b45309;padding:0 0 6px">let op: ${esc(bnPointsWarning || "de lijst is niet compleet")}</div>`;
    const more = rest > 0
      ? `<div style="grid-column:1/-1;padding:8px 0"><button class="btn tiny" data-bnmore="1">meer laden (${rest})</button></div>`
      : "";
    $("#bn-points").innerHTML = status + warn + `
      <div class="bnh">Type</div><div class="bnh">Object</div><div class="bnh">Waarde</div><div class="bnh">Actie</div>` +
      points.map((p) => {
        const writable = BN_WRITABLE.has(p.type);
        let actie = "";
        if (writable && BN_BINARY.has(p.type)) {
          actie = `<button class="btn tiny" data-bnw="on" data-t="${p.type}" data-i="${p.inst}">AAN</button>
                   <button class="btn tiny ghost" data-bnw="off" data-t="${p.type}" data-i="${p.inst}">UIT</button>`;
        } else if (writable) {
          actie = `<input class="pin" type="number" step="any" data-bnin="${p.type}-${p.inst}">
                   <button class="btn tiny primary" data-bnw="set" data-t="${p.type}" data-i="${p.inst}">Zet</button>`;
        } else {
          actie = `<span class="bnro">lezen</span>`;
        }
        return `<div class="bnr">
            <span class="bnt">${esc(p.abbr)}</span>
            <span class="bnn">${esc(p.name || `instance ${p.inst}`)}<i>${p.abbr},${p.inst}</i></span>
            <span class="bnv ${p.ok ? "" : "bad"}">${esc(bnValueText(p))}${p.unit ? " " + esc(p.unit) : ""}</span>
            <span class="bna">${actie}</span>
          </div>`;
      }).join("") + more;
  }

  async function bnWrite(type, inst, value) {
    if (!bnCurrent) return;
    try {
      const res = await api("/api/bacnet/write", { method: "POST", body: JSON.stringify({ ip: bnCurrent.ip, type, inst, value }) });
      toast(`geschreven → ${res.value}`, "ok");
      bnLoadPoints(bnCurrent);
    } catch (err) {
      toast("schrijven mislukt: " + err.message, "err");
    }
  }

  // ------------------------------------------------------------------ BACnet MS/TP
  let mstpDevices = [];
  let mstpCurrent = null;

  async function mstpInit(cfgGiven, forcePorts) {
    try {
      const [st, ports] = await Promise.all([
        api("/api/mstp"),
        api("/api/ports" + (forcePorts ? "?force=1" : "")),
      ]);
      const sel = $("#mstp-port");
      const list = ports.ports || ports || [];
      if (!list.length) {
        // Lege lijst is geen UI-fout: er hangt geen USB-serieel adapter aan.
        // Zeg dat met zoveel woorden, anders lijkt de dropdown stuk.
        sel.innerHTML = `<option value="" disabled selected>geen adapter gevonden</option>`;
        $("#mstp-status").textContent = "";
        $("#mstp-hint").textContent =
          "geen USB-RS485 gevonden — steek de adapter in en klik op ↻";
      } else {
        sel.innerHTML = list.map((p) =>
          `<option value="${esc(p.path)}">${esc(p.label || p.path)}</option>`).join("");
        const cfg = cfgGiven || st.config || {};
        if (cfg.port && list.some((p) => p.path === cfg.port)) sel.value = cfg.port;
      }
      const cfg = st.config || {};
      $("#mstp-baud").value = String(cfg.baud || 19200);
      $("#mstp-mac").value = cfg.mac ?? 0;
      if (list.length) {
        $("#mstp-status").textContent = st.open ? "verbonden" : "niet verbonden";
        $("#mstp-hint").textContent = cfg.port
          ? `${cfg.port} · ${cfg.baud} 8N1 · MAC ${cfg.mac}`
          : "kies een poort en verbind";
      }
    } catch (err) {
      $("#mstp-status").textContent = "fout: " + err.message;
    }
  }

  async function mstpConnect() {
    const body = {
      port: $("#mstp-port").value,
      baud: parseInt($("#mstp-baud").value, 10),
      mac: parseInt($("#mstp-mac").value, 10) || 0,
    };
    if (!body.port) {
      toast("geen USB-serieel adapter gevonden — steek hem in en klik op ↻", "err");
      return;
    }
    $("#mstp-status").textContent = "verbinden…";
    try {
      await api("/api/mstp/open", { method: "POST", body: JSON.stringify(body) });
      $("#mstp-status").textContent = "verbonden";
      $("#mstp-hint").textContent = `${body.port} · ${body.baud} 8N1 · MAC ${body.mac}`;
      toast("MS/TP verbonden — Modbus is op pauze gezet", "ok");
    } catch (err) {
      $("#mstp-status").textContent = "";
      toast(err.message, "err");
    }
  }

  async function mstpScan() {
    $("#mstp-status").textContent = "zoeken…";
    try {
      const res = await api("/api/mstp/whois", { method: "POST", body: "{}" });
      mstpDevices = res.devices || [];
      $("#mstp-status").textContent = mstpDevices.length
        ? `${mstpDevices.length} toestel(len)` : "geen toestel gevonden";
      mstpRenderDevices();
    } catch (err) {
      mstpDevices = [];
      $("#mstp-status").textContent = "fout: " + err.message;
      mstpRenderDevices();
    }
  }

  function mstpRenderDevices() {
    const host = $("#mstp-devices");
    host.innerHTML = mstpDevices.map((d) => `
      <button class="bndev" data-mac="${d.mac}" data-dev="${d.device}">
        <span class="bndev-id">${d.device}</span>
        <span class="bndev-name">${esc(d.name || "(naamloos)")}
          <i>MAC ${d.mac} · vendor ${d.vendor}${d.model ? " · " + esc(d.model) : ""}</i></span>
      </button>`).join("");
    host.querySelectorAll(".bndev").forEach((el) => el.addEventListener("click", () => {
      mstpLoadPoints(parseInt(el.dataset.mac, 10), parseInt(el.dataset.dev, 10));
    }));
  }

  async function mstpLoadPoints(mac, device) {
    mstpCurrent = { mac, device };
    $("#mstp-title").textContent = `Device ${device} · MAC ${mac}`;
    $("#mstp-detail").hidden = false;
    $("#mstp-points").innerHTML = `<p class="bn-empty">punten lezen…</p>`;
    try {
      const res = await api("/api/mstp/points", {
        method: "POST", body: JSON.stringify({ mac, device, limit: 60 }),
      });
      const rows = (res.points || []).map((p) => {
        const writable = [1, 2, 4, 5, 14, 19].includes(p.type);
        const value = p.ok ? (typeof p.value === "boolean" ? (p.value ? "AAN" : "UIT")
          : (typeof p.value === "number" ? num(p.value, 2) : String(p.value ?? "—"))) : "—";
        return `<tr>
          <td class="bntype">${esc(p.abbr)}</td>
          <td>${p.inst}</td>
          <td>${esc(p.name || "")}</td>
          <td class="bnval">${esc(value)}${p.unit ? " " + esc(p.unit) : ""}</td>
          <td>${writable ? `<input class="bnwrite" data-type="${p.type}" data-inst="${p.inst}"
                 placeholder="nieuwe waarde"> <button class="btn small" data-write="${p.type}:${p.inst}">Zet</button>`
               : ""}</td>
        </tr>`;
      }).join("");
      $("#mstp-points").innerHTML = `<table class="bntable">
        <thead><tr><th>Type</th><th>Inst</th><th>Naam</th><th>Waarde</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table>`;
      $("#mstp-points").querySelectorAll("[data-write]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const [type, inst] = btn.dataset.write.split(":").map(Number);
          const input = btn.parentElement.querySelector(".bnwrite");
          let raw = input.value.trim();
          if (!raw) return;
          let value = raw;
          if (/^-?\d+([.,]\d+)?$/.test(raw)) value = parseFloat(raw.replace(",", "."));
          try {
            await api("/api/mstp/write", { method: "POST", body: JSON.stringify({
              mac: mstpCurrent.mac, type, inst, value }) });
            toast("geschreven", "ok");
            mstpLoadPoints(mstpCurrent.mac, mstpCurrent.device);
          } catch (err) { toast("schrijven mislukt: " + err.message, "err"); }
        });
      });
    } catch (err) {
      $("#mstp-points").innerHTML = `<p class="bn-empty">fout: ${esc(err.message)}</p>`;
    }
  }

  function bindMstp() {
    const on = (id, fn) => { const el = $(`#${id}`); if (el) el.addEventListener("click", fn); };
    on("mstp-connect", mstpConnect);
    on("mstp-disconnect", async () => {
      try { await api("/api/mstp/close", { method: "POST", body: "{}" }); } catch (_) {}
      $("#mstp-status").textContent = "niet verbonden";
      toast("MS/TP losgekoppeld — Modbus kan weer starten", "ok");
    });
    on("mstp-ports-refresh", async () => {
      $("#mstp-hint").textContent = "poorten zoeken…";
      await mstpInit(undefined, true);
    });
    on("mstp-scan", mstpScan);
    on("mstp-refresh", () => { if (mstpCurrent) mstpLoadPoints(mstpCurrent.mac, mstpCurrent.device); });
  }

  function applyTab() {
    localStorage.setItem("ml-tab", activeTab);
    document.querySelectorAll("#tabs .tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === activeTab));
    const isBn = activeTab === "bacnet";
    const isMstp = activeTab === "mstp";
    if (isBn) bnInit();
    if (isMstp) mstpInit();
    // De busbar én de scanresultaten horen bij de RS-485-lijn: op de TCP- en
    // BACnet-tab is een "gevonden op adres 5" of een framingscan over RS-485
    // ronduit misleidend. Het scanbereik zit in de busbar, de resultaten in
    // #scanbar — die moet dus mee verborgen worden.
    const rtuTab = activeTab === "rtu";
    $("#busbar").style.display = rtuTab ? "" : "none";
    $("#scanbar").style.display = rtuTab ? "" : "none";
    $("#bacnet-panel").hidden = !isBn;
    $("#bacnet-panel").style.display = isBn ? "" : "none";
    $("#mstp-panel").hidden = !isMstp;
    $("#mstp-panel").style.display = isMstp ? "" : "none";
    const hideCanvas = isBn || isMstp;
    document.querySelector(".canvas-panel").style.display = hideCanvas ? "none" : "";
    document.querySelector(".palette").style.display = hideCanvas ? "none" : "";
    const isTcpTab = activeTab === "tcp";
    document.querySelector(".canvas-head h2").textContent = isTcpTab ? "Modbus TCP/IP" : "Modbus-lijn";
    document.querySelector(".canvas-head .hint").textContent = isTcpTab
      ? "TCP · elk toestel zijn eigen IP" : "RS-485 · 2-draads";
    document.querySelector(".trunk").style.display = isTcpTab ? "none" : "";
    document.querySelector(".trunk-label").style.display = isTcpTab ? "none" : "";
    $("#tab-note").textContent = {
      rtu: "RS-485 · één framing per lijn",
      tcp: "Modbus TCP · elk toestel zijn eigen IP",
      bacnet: "BACnet/IP · UDP 47808",
      mstp: "BACnet MS/TP · serieel, wij zijn master",
    }[activeTab];
    topologySig = null;
    renderPalette();
    if (state) {
      renderTopology(state.modules);
      updateModules(state.modules);
      renderStatus(state);
    }
  }

  async function addSeries() {
    const type = $("#series-type").value;
    const from = Math.max(1, Math.min(247, parseInt($("#series-from").value, 10) || 1));
    const count = Math.max(1, Math.min(32, parseInt($("#series-count").value, 10) || 1));
    if (from + count - 1 > 247) { toast("Reeks loopt voorbij adres 247", "err"); return; }
    const used = new Set(state.modules.map((m) => m.address));
    for (let i = 0; i < count; i++) {
      if (used.has(from + i)) { toast(`Adres ${from + i} is al bezet`, "err"); return; }
    }
    const mods = [...state.modules];
    for (let i = 0; i < count; i++) {
      mods.push({
        id: Math.random().toString(16).slice(2, 10),
        type, address: from + i, label: "",
        type_meta: TYPES[type], state: { ok: false, error: "nog niet gelezen" },
      });
    }
    state.modules = mods;
    topologySig = null;
    renderTopology(mods);
    updateModules(mods);
    closeSeries();
    await saveConfig();
    toast(`${count} × ${TYPES[type].name} toegevoegd (${from}–${from + count - 1})`, "ok");
  }

  // ------------------------------------------------------------------ modules
  function nextAddress() {
    const used = new Set((state ? state.modules : []).map((m) => m.address));
    for (let a = 1; a <= 247; a++) if (!used.has(a)) return a;
    return 1;
  }

  async function addModule(type, index) {
    if (!state) return;
    const id = Math.random().toString(16).slice(2, 10);
    const mod = { id, type, address: nextAddress(), label: "", type_meta: TYPES[type], state: { ok: false, error: "nog niet gelezen" } };
    if (TYPES[type].transport === "tcp" || activeTab === "tcp") { mod.transport = "tcp"; mod.ip = ""; mod.port = 502; }
    if (type === "generic") mod.points = [];
    if (type === "clivet_slave") {
      const master = state.modules.find((m) => m.type === "clivet");
      if (master) mod.address = master.address;
      mod.unit = 1;
    }
    const mods = [...state.modules];
    mods.splice(index == null ? mods.length : index, 0, mod);
    state.modules = mods;
    topologySig = null;
    renderTopology(mods);
    updateModules(mods);
    await saveConfig();
    toast(`${TYPES[type].name} toegevoegd op adres ${mod.address}`, "ok");
  }

  async function moveModule(id, index) {
    if (!state) return;
    const mods = [...state.modules];
    const from = mods.findIndex((m) => m.id === id);
    if (from < 0) return;
    const [m] = mods.splice(from, 1);
    if (index > from) index -= 1;
    mods.splice(Math.max(0, Math.min(mods.length, index)), 0, m);
    state.modules = mods;
    topologySig = null;
    renderTopology(mods);
    updateModules(mods);
    await saveConfig();
  }

  // ------------------------------------------------------------------ events
  function bindControls() {
    // --- poorten verversen (zelfde uitleg als op de MS/TP-tab) --------------
    const portRefresh = $("#ports-refresh");
    if (portRefresh) portRefresh.addEventListener("click", async () => {
      portRefresh.disabled = true;
      try {
        const res = await api("/api/ports?force=1");
        if (state && state.bus) {
          portsSig = "";                       // forceer opnieuw opbouwen
          renderBus({ ...state.bus, ports: res.ports || [] });
        }
      } catch (err) {
        toast(err.message, "err");
      } finally {
        portRefresh.disabled = false;
      }
    });

    // --- polling: interval + play/pause/stop -------------------------------
    const sec = $("#poll-sec");
    let intervalTimer = null;
    async function postPoll(payload) {
      try {
        const res = await api("/api/poll", { method: "POST", body: JSON.stringify(payload) });
        if (res && res.bus) { state = res; renderBus(res.bus); }
        syncPollMode();
      } catch (err) { toast(err.message, "err"); }
    }
    if (sec) {
      const commit = () => {
        const v = Math.min(60, Math.max(1, parseInt(sec.value, 10) || 10));
        sec.value = v;
        postPoll({ interval: v });
      };
      sec.addEventListener("change", commit);
      sec.addEventListener("keydown", (e) => { if (e.key === "Enter") { sec.blur(); commit(); } });
      sec.addEventListener("input", () => { clearTimeout(intervalTimer); intervalTimer = setTimeout(commit, 700); });
    }
    for (const [id, mode] of [["poll-play", "run"], ["poll-pause", "pause"], ["poll-stop", "stop"]]) {
      const btn = $(`#${id}`);
      if (btn) btn.addEventListener("click", () => postPoll({ mode }));
    }

    // --- footer: updatecheck ---------------------------------------------
    const upd = $("#btn-update");
    if (upd) upd.addEventListener("click", async () => {
      const note = $("#update-note");
      upd.disabled = true;
      note.className = "";
      note.textContent = "kijken…";
      try {
        const r = await api("/api/update");
        if (!r.ok) {
          note.className = "err";
          note.textContent = "geen verbinding met GitHub";
        } else if (r.newer) {
          note.className = "new";
          note.innerHTML = `nieuwe versie ${esc(r.latest)} — <a href="${esc(r.url)}" target="_blank" rel="noopener">downloaden</a>`;
        } else {
          note.className = "ok";
          note.textContent = `up to date (${esc(r.current)})`;
        }
      } catch (err) {
        note.className = "err";
        note.textContent = err.message;
      } finally {
        upd.disabled = false;
      }
    });

    const field = $("#linefield");
    const line = $("#insertline");

    field.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      field.classList.add("dragover");
      const idx = dropIndex(e.clientX);
      const cards = $$(".card", $("#modules"));
      const scroller = $("#linescroll");
      const fr = scroller.getBoundingClientRect();
      let x;
      if (cards.length === 0) x = 18;
      else if (idx < cards.length) x = cards[idx].getBoundingClientRect().left - fr.left + scroller.scrollLeft - 9;
      else x = cards[cards.length - 1].getBoundingClientRect().right - fr.left + scroller.scrollLeft + 6;
      line.style.display = "block";
      line.style.left = `${x}px`;
    });
    field.addEventListener("dragleave", (e) => {
      if (e.relatedTarget && field.contains(e.relatedTarget)) return;
      field.classList.remove("dragover");
      line.style.display = "none";
    });
    field.addEventListener("drop", (e) => {
      e.preventDefault();
      field.classList.remove("dragover");
      line.style.display = "none";
      const idx = dropIndex(e.clientX);
      const type = e.dataTransfer.getData("text/x-module");
      const mid = e.dataTransfer.getData("text/x-module-id");
      if (type && TYPES[type]) addModule(type, idx);
      else if (mid) moveModule(mid, idx);
    });

    $("#modules").addEventListener("dragstart", (e) => {
      const grip = e.target.closest("[data-drag]");
      if (!grip) { e.preventDefault(); return; }
      const card = grip.closest(".card");
      e.dataTransfer.setData("text/x-module-id", card.dataset.id);
      e.dataTransfer.effectAllowed = "move";
      card.style.opacity = ".5";
      setTimeout(() => (card.style.opacity = ""), 400);
    });

    $("#modules").addEventListener("click", (e) => {
      const card = e.target.closest(".card");
      if (!card) return;
      const id = card.dataset.id;
      const mod = state.modules.find((m) => m.id === id);
      if (!mod) return;

      if (e.target.closest('[data-act="addpoint"]')) {
        openPointModal(id);
        return;
      }
      if (e.target.closest('[data-act="pdel"]')) {
        const btn = e.target.closest('[data-act="pdel"]');
        const pts = (mod.points || []).filter((p) => String(p.id) !== String(btn.dataset.pid));
        mod.points = pts;
        topologySig = null;
        renderTopology(state.modules);
        saveConfig();
        return;
      }
      if (e.target.closest('[data-act="pwrite"]')) {
        const btn = e.target.closest('[data-act="pwrite"]');
        const pid = btn.dataset.pid;
        let val = btn.dataset.val;
        if (val == null) {
          const inp = btn.closest(".prow").querySelector('[data-pin]');
          val = inp ? inp.value : "";
          if (val === "") { toast("Vul een waarde in", "err"); return; }
        }
        doAction(id, "write_point", { pid, value: Number(val) });
        return;
      }
      if (e.target.closest('[data-act="clearerr"]')) {
        doAction(id, "clear_errors", {});
        return;
      }
      if (e.target.closest('[data-act="clearalarm"]')) {
        if (confirm(`Alarmen van adres ${mod.address} wissen?`)) doAction(id, "clear_alarms", {});
        return;
      }
      if (e.target.closest('[data-act="resume"]')) {
        doAction(id, "resume", {});
        return;
      }
      if (e.target.closest('[data-act="local"]') || e.target.closest('[data-act="remote"]')) {
        const remote = !!e.target.closest('[data-act="remote"]');
        doAction(id, "set_remote", { value: remote ? 1 : 0 });
        return;
      }
      if (e.target.closest('[data-act="setvlim"]')) {
        const c = e.target.closest(".card");
        const vmin = parseFloat(c.querySelector('[data-role="vmin"]').value);
        const vmax = parseFloat(c.querySelector('[data-role="vmax"]').value);
        if (!isFinite(vmin) || !isFinite(vmax)) { toast("Vul Vmin en Vmax in", "err"); return; }
        if (vmin > vmax) { toast("Vmin mag niet groter zijn dan Vmax", "err"); return; }
        const unit = c.querySelector('[data-role="vminunit"]');
        if (unit && unit.textContent.includes("m³/h")) {
          // absolute grenzen: de server rekent met qnom terug naar % van Vnom
          doAction(id, "set_vminmax", { vmin_flow: vmin, vmax_flow: vmax });
        } else {
          doAction(id, "set_vminmax", { vmin, vmax });
        }
        return;
      }
      if (e.target.closest('[data-act="setaz"]')) {
        const row = e.target.closest(".mzrow");
        const inp = row.querySelector('[data-role="az"]');
        const val = Math.round(Number(inp.value));
        if (!isFinite(val) || val < 0) { toast("Vul een beginstand in", "err"); return; }
        if (confirm(`Beginstand (AZ) van IN${row.dataset.ch} naar ${val} zetten?\n\nDit verschuift de berekende tellerstand BZ.`)) {
          doAction(id, "set_az", { ch: Number(row.dataset.ch), value: val });
        }
        return;
      }
      if (e.target.closest('[data-act="setglim"]')) {
        const c = e.target.closest(".card");
        const vmin = parseFloat(c.querySelector('[data-role="gvmin"]').value);
        const vmax = parseFloat(c.querySelector('[data-role="gvmax"]').value);
        if (!isFinite(vmin) || !isFinite(vmax)) { toast("Vul Vmin en Vmax in", "err"); return; }
        if (vmin > vmax) { toast("Vmin mag niet groter zijn dan Vmax", "err"); return; }
        doAction(id, "set_vminmax", { vmin, vmax });
        return;
      }
      if (e.target.closest('[data-act="gcmdsend"]')) {
        const c = e.target.closest(".card");
        const val = Number(c.querySelector('[data-role="gcmd"]').value);
        if (val === 0) { toast("Kies eerst een commando", "err"); return; }
        const txt = (TYPES.gruner_vav?.commands || {})[val] || val;
        if (confirm(`Commando "${txt}" naar adres ${mod.address} sturen?\n\nEen adaption/reference drive beweegt de klep.`)) {
          doAction(id, "command", { value: val });
        }
        return;
      }
      if (e.target.closest('[data-act="setvmax"]')) {
        const c = e.target.closest(".card");
        const seq1 = parseFloat(c.querySelector('[data-role="vmax1"]').value);
        const seq2 = parseFloat(c.querySelector('[data-role="vmax2"]').value);
        if (!isFinite(seq1) || !isFinite(seq2)) { toast("Vul beide V'max-waarden in", "err"); return; }
        doAction(id, "set_vmax_seq", { seq1, seq2 });
        return;
      }
      if (e.target.closest('[data-act="baudauto"]')) {
        if (confirm(`Adres ${mod.address}: framing terug op Auto zetten?\n\nDe module herstart (~6 s) en detecteert daarna zelf opnieuw. De signaaltypes blijven bewaard, dus de volgende integrator kan met elke baudrate werken.`)) {
          doAction(id, "baud_auto", {});
        }
        return;
      }
      if (e.target.closest('[data-act="factory"]')) {
        if (confirm(`FACTORY RESET van adres ${mod.address}?\n\nAlle terminalconfiguratie (signaaltypes) wordt gewist en de module herstart (~6 s). Alleen doen als de module toch leeg de kast uit gaat.`)) {
          doAction(id, "factory_reset", {});
        }
        return;
      }
      if (e.target.closest('[data-act="del"]')) {
        state.modules = state.modules.filter((m) => m.id !== id);
        topologySig = null;
        renderTopology(state.modules);
        updateModules(state.modules);
        saveConfig();
        return;
      }
      if (e.target.closest('[data-act="setsp"]')) {
        const input = card.querySelector('[data-role="setpoint"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een setpunt in", "err"); return; }
        doAction(id, "set_setpoint", { value: val });
        return;
      }
      if (e.target.closest('[data-act="sethc"]')) {
        const input = card.querySelector('[data-role="hc"]');
        const val = parseInt(input.value, 10);
        if (!Number.isFinite(val)) { toast("Vul een code 0-3 in", "err"); return; }
        doAction(id, "set_hc", { value: val });
        return;
      }
      if (e.target.closest('[data-act="setspsel"]')) {
        const input = card.querySelector('[data-role="spsel"]');
        const val = parseInt(input.value, 10);
        if (!Number.isFinite(val)) { toast("Vul een code 0-2 in", "err"); return; }
        doAction(id, "set_spsel", { value: val });
        return;
      }
      if (e.target.closest('[data-act="setdemand"]')) {
        const input = card.querySelector('[data-role="demand"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een percentage in", "err"); return; }
        doAction(id, "set_demand", { value: val });
        return;
      }
      if (e.target.closest('[data-act="setctrl"]')) {
        const input = card.querySelector('[data-role="ctrlpnt"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een regelpunt in", "err"); return; }
        doAction(id, "set_ctrl", { value: val });
        return;
      }
      if (e.target.closest('[data-act="setcsp1"]')) {
        const input = card.querySelector('[data-role="csp1"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een csp1-setpunt in", "err"); return; }
        doAction(id, "set_setpoint", { value: val, which: "csp1" });
        return;
      }
      if (e.target.closest('[data-act="sethsp1"]')) {
        const input = card.querySelector('[data-role="hsp1"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een hsp1-setpunt in", "err"); return; }
        doAction(id, "set_setpoint", { value: val, which: "hsp1" });
        return;
      }
      if (e.target.closest('[data-act="setdhw"]')) {
        const input = card.querySelector('[data-role="dhw"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een DHW-setpunt in", "err"); return; }
        doAction(id, "set_dhw", { value: val });
        return;
      }
      if (e.target.closest('[data-act="setao"]')) {
        const uio = e.target.closest(".uio");
        const input = uio.querySelector('[data-role="aoval"]');
        const val = parseFloat(input.value);
        if (!isFinite(val)) { toast("Vul een uitgangsspanning in", "err"); return; }
        doAction(id, "set_ao", { ch: Number(uio.dataset.ch), value: val });
        return;
      }
      const io = e.target.closest(".io[data-role='do']");
      if (io && mod.state && mod.state.ok) {
        const ch = Number(io.dataset.ch);
        const now = io.classList.contains("on") ? 1 : 0;
        doAction(id, "toggle_do", { ch, value: now ? 0 : 1 });
      }
    });

    // meetypen in het setpuntveld: meteen tonen wat het toestel ervan maakt
    $("#modules").addEventListener("input", (e) => {
      if (e.target.dataset.role !== "setpoint") return;
      const card = e.target.closest(".card");
      if (!card) return;
      const mod = state.modules.find((m) => m.id === card.dataset.id);
      const v = (mod && mod.state && mod.state.values) || {};
      const pct = parseFloat(e.target.value);
      renderSpHint(card, v, isFinite(pct) ? pct : null);
    });

    $("#modules").addEventListener("change", (e) => {
      const card = e.target.closest(".card");
      if (!card) return;
      const id = card.dataset.id;
      const role = e.target.dataset.role;
      const mod = state.modules.find((m) => m.id === id);

      if (role === "address") {
        let v = parseInt(e.target.value, 10);
        if (!isFinite(v)) v = 1;
        v = Math.max(1, Math.min(247, v));
        e.target.value = v;
        if (mod) mod.address = v;
        saveConfig();
        return;
      }
      if (role === "stype") {
        const ch = Number(e.target.closest(".uio").dataset.ch);
        doAction(id, "set_type", { ch, value: Number(e.target.value) });
        return;
      }
      if (role === "busfail") {
        doAction(id, "set_busfail", { value: Number(e.target.value) });
        return;
      }
      if (role === "override") {
        doAction(id, "set_override", { value: Number(e.target.value) });
        return;
      }
      if (role === "transport") {
        if (mod) {
          mod.transport = e.target.value === "tcp" ? "tcp" : "rtu";
          if (mod.transport === "tcp") { mod.port = mod.port || 502; }
        }
        topologySig = null;
        saveConfig();
        renderTopology(state.modules);
        toast(`Transport → ${mod && mod.transport === "tcp" ? "TCP/IP" : "RS-485"}`, "ok");
        return;
      }
      if (role === "swap" && mod?.type === "carrier_61aq") {
        mod.swap = e.target.checked;
        saveConfig();
        toast(`32-bit woordvolgorde → ${mod.swap ? "BA (little endian)" : "AB (big endian)"}`, "ok");
        return;
      }
      if (role === "ip") {
        if (mod) mod.ip = e.target.value.trim();
        saveConfig();
        return;
      }
      if (role === "unit" && mod?.type === "clivet_slave") {
        mod.unit = Math.max(1, Math.min(8, Number(e.target.value) || 1));
        e.target.value = mod.unit;
        saveConfig();
        toast(`Slave-tegel leest nu unit ${mod.unit}`, "ok");
        return;
      }
      if (role === "onoff" && ["carrier_sms", "clivet", "daikin"].includes(mod?.type)) {
        doAction(id, "set_onoff", { value: e.target.checked ? 1 : 0 });
        return;
      }
      if (role === "occ" && mod?.type === "carrier_61aq") {
        doAction(id, "set_occ", { value: e.target.checked ? 1 : 0 });
        return;
      }
      if (role === "cmode" && ["carrier_sms", "clivet"].includes(mod?.type)) {
        doAction(id, "set_mode", { value: Number(e.target.value) });
        return;
      }
      if (role === "dmode" && mod?.type === "daikin") {
        doAction(id, "set_mode", { value: Number(e.target.value) });
        return;
      }
      if (role === "mode") {
        doAction(id, "set_mode", { value: Number(e.target.value) });
        return;
      }
      if (role === "controlmode") {
        doAction(id, "set_controlmode", { value: Number(e.target.value) });
        return;
      }
      if (role === "lgmode") {
        doAction(id, "set_mode", { value: Number(e.target.value) });
        return;
      }
      if (role === "onoff") {
        doAction(id, "set_onoff", { value: e.target.checked ? 1 : 0 });
      }
    });

    $("#modules").addEventListener("keydown", (e) => {
      if (e.target.dataset.role === "address" && e.key === "Enter") e.target.blur();
    });

    for (const id of ["#port", "#baud", "#parity", "#stopbits"]) {
      $(id).addEventListener("change", saveConfig);
    }

    $("#btn-series").addEventListener("click", openSeries);
    $("#series-cancel").addEventListener("click", closeSeries);
    $("#series-ok").addEventListener("click", addSeries);
    $("#tabs").addEventListener("click", (e) => {
      const tab = e.target.closest(".tab");
      if (!tab || tab.dataset.tab === activeTab) return;
      activeTab = tab.dataset.tab;
      applyTab();
    });
    $("#bn-scan").addEventListener("click", bnScan);
    $("#bn-add").addEventListener("click", bnAddDevice);
    $("#bn-bbmd-apply").addEventListener("click", bnBbmd);
    $("#bn-devices").addEventListener("click", (e) => {
      const del = e.target.closest("[data-bndel]");
      if (del) { e.stopPropagation(); bnForget(del.dataset.bndel); return; }
      const btn = e.target.closest(".bndev");
      if (btn) bnLoadPoints(bnDevices[Number(btn.dataset.i)]);
    });
    $("#bn-refresh").addEventListener("click", () => { if (bnCurrent) bnLoadPoints(bnCurrent); });
    $("#bn-project").addEventListener("input", bnEdeHref);
    $("#bn-points").addEventListener("click", (e) => {
      if (e.target.closest("[data-bnmore]")) { bnLoadMore(); return; }
      const btn = e.target.closest("[data-bnw]");
      if (!btn) return;
      const type = Number(btn.dataset.t);
      const inst = Number(btn.dataset.i);
      if (btn.dataset.bnw === "on") return bnWrite(type, inst, 1);
      if (btn.dataset.bnw === "off") return bnWrite(type, inst, 0);
      const inp = $("#bn-points").querySelector(`[data-bnin="${type}-${inst}"]`);
      if (!inp || inp.value === "") { toast("Vul een waarde in", "err"); return; }
      bnWrite(type, inst, Number(inp.value));
    });
    $("#point-modal").addEventListener("click", (e) => { if (e.target.id === "point-modal") closePointModal(); });
    $("#pt-cancel").addEventListener("click", closePointModal);
    $("#pt-ok").addEventListener("click", addPoint);
    $("#pt-fc").addEventListener("change", () => {
      const fc = Number($("#pt-fc").value);
      $("#pt-type").value = (fc === 1 || fc === 2) ? "bit" : "u16";
      $("#pt-rw").checked = fc === 1 || fc === 3;
    });
    $("#series-modal").addEventListener("click", (e) => { if (e.target.id === "series-modal") closeSeries(); });
    for (const sel of ["#series-from", "#series-count"]) $(sel).addEventListener("input", seriesPreview);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("#series-modal").classList.contains("show")) closeSeries();
    });

    $("#btn-reconnect").addEventListener("click", async () => {
      const btn = $("#btn-reconnect");
      btn.disabled = true;
      try {
        await saveConfig();
        const s = await api("/api/reconnect", { method: "POST", body: "{}" });
        applyState(s);
        toast("Poort heropend", "ok");
      } catch (err) {
        toast("Verbinding mislukt: " + err.message, "err");
      } finally {
        btn.disabled = false;
      }
    });

    $("#btn-framing").addEventListener("click", async () => {
      const btn = $("#btn-framing");
      const addr = Math.max(1, Math.min(247, parseInt($("#scan-from").value, 10) || 1));
      btn.disabled = true;
      btn.textContent = "Zoeken…";
      try {
        const res = await api("/api/framing", { method: "POST", body: JSON.stringify({ address: addr }) });
        if (res.state) applyState(res.state);
        if (res.applied) {
          toast(`Adres ${addr} antwoordt op ${res.applied.baud} 8${res.applied.parity}${res.applied.stopbits}`, "ok");
        } else {
          toast(`Geen framing gevonden op adres ${addr}`, "err");
        }
      } catch (err) {
        toast("Framing-zoektocht mislukt: " + err.message, "err");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M4 12h16M4 17h7"/><circle cx="18" cy="7" r="2"/><circle cx="14" cy="17" r="2"/></svg> Framing`;
      }
    });

    $("#btn-scan").addEventListener("click", async () => {
      const btn = $("#btn-scan");
      const sweep = $("#scan-sweep").checked;
      const from = Math.max(1, Math.min(247, parseInt($("#scan-from").value, 10) || 1));
      const to = Math.max(from, Math.min(247, parseInt($("#scan-to").value, 10) || from));
      $("#scan-from").value = from;
      $("#scan-to").value = to;
      if (sweep && to - from + 1 > 64 &&
          !confirm(`Alle framings over ${to - from + 1} adressen duurt lang (${Math.ceil((to - from + 1) * 10 * 0.35 / 60)} min). Doorgaan?`)) return;
      btn.disabled = true;
      $("#scan-sweep").disabled = true;
      btn.textContent = "Scannen…";
      try {
        const res = await api("/api/scan", { method: "POST", body: JSON.stringify({ start: from, end: to, sweep }) });
        renderScan(res.found, from, to, sweep);
      } catch (err) {
        toast("Scan mislukt: " + err.message, "err");
      } finally {
        btn.disabled = false;
        $("#scan-sweep").disabled = false;
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg> Scan adressen`;
      }
    });
  }

  function dropIndex(clientX) {
    const cards = $$(".card", $("#modules"));
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect();
      if (clientX < r.left + r.width / 2) return i;
    }
    return cards.length;
  }

  function renderScan(found, from = 1, to = 32, sweep = false) {
    const bar = $("#scanbar");
    if (!found || !found.length) {
      bar.className = "scanbar show";
      bar.innerHTML = `<span class="lbl">Scan ${from}–${to}${sweep ? " · alle framings" : ""}</span><span class="scanhit">Geen enkele deelnemer antwoordde — check bedrading, baudrate en pariteit.</span>`;
      return;
    }
    bar.className = "scanbar show";
    bar.innerHTML = `<span class="lbl">Scan ${from}–${to}${sweep ? " · alle framings" : ""} · gevonden</span>` + found.map((h) => {
      const conf = Number(h.confidence ?? 0);
      const cls = conf >= 90 ? "high" : conf >= 70 ? "mid" : "low";
      const id = h.ident ? [h.ident.vendor, h.ident.product, h.ident.revision]
        .filter(Boolean).join(" ") : "";
      return `
      <span class="scanhit"><b>${h.address}</b> ${esc(h.name)}
        ${id ? `<span class="muted">· ${esc(id)}</span>` : ""}
        ${h.framing ? `<span class="chip blue">${esc(h.framing)}</span>` : ""}
        ${h.type === "generic" ? '<span class="chip blue">ontdekt</span>' : ""}
        <span class="conf ${cls}" title="${esc(h.reason || "")}">${conf}%</span>
        <button data-addr="${h.address}" data-mtype="${h.type}" data-framing="${esc(h.framing || "")}">+ toevoegen</button>
      </span>`;
    }).join("");
    bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", async () => {
      // Een sweep-hit kan op een ándere framing antwoorden dan de bus nu staat.
      // Zonder die framing over te nemen zou de nieuwe tegel meteen offline zijn.
      const frag = b.dataset.framing || "";
      const m = frag.match(/^(\d+)\s+8([NEO])(\d)$/);
      if (m && !(Number(m[1]) === Number($("#baud").value) &&
                 m[2] === $("#parity").value && Number(m[3]) === Number($("#stopbits").value))) {
        if (!confirm(`Dit toestel antwoordde op ${frag}, de bus staat anders.\n\nBusinstelling naar ${frag} zetten?`)) return;
        $("#baud").value = m[1];
        $("#parity").value = m[2];
        $("#stopbits").value = m[3];
        await saveConfig();
      }
      await addModule(b.dataset.mtype, null);
      const mods = state.modules;
      const last = mods[mods.length - 1];
      last.address = Number(b.dataset.addr);
      await saveConfig();
      b.closest(".scanhit").remove();
    }));
  }

  // ------------------------------------------------------------------ log
  function renderLog() {
    const wrap = $("#logwrap");
    const body = $("#logbody");
    $("#logcount").textContent = state ? `${state.log.length}` : "";
    if (!wrap.classList.contains("open") || !state) return;
    body.innerHTML = state.log.map((l) => `
      <div class="logline ${esc(l.level)}">
        <time>${clock(l.ts)}</time>
        <span class="lvl">${esc(l.level.toUpperCase())}</span>
        <span class="msg">${esc(l.msg)}</span>
      </div>`).join("") || `<div class="logline"><span class="msg">Nog geen gebeurtenissen.</span></div>`;
  }

  boot();
})();
