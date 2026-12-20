// Shared by the public pages and the admin editor. Data is organised in CYCLES (Club World Cup 2025, 2029, ...), each fully separate.
const CONF = {
  UEFA:     { comp: "UEFA Champions League",      spots: 12, champ: true, split: true, win: 2,
              stages: ["League phase","Round of 16","Quarter-final","Semi-final","Final"], short: ["LP","R16","QF","SF","F"], stagePts: [4,5,1,1,1] },
  CONMEBOL: { comp: "Copa Libertadores",          spots: 6,  champ: true },
  CONCACAF: { comp: "CONCACAF Champions Cup",     spots: 4,  champ: true },
  AFC:      { comp: "AFC Champions League Elite", spots: 4,  champ: true, split: true },
  CAF:      { comp: "CAF Champions League",       spots: 4,  champ: true, split: true },
  OFC:      { comp: "OFC Champions League",       spots: 1,  champ: false }
};
const KEYS = Object.keys(CONF);
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[m]));
const sid = s => s.replace("/", "_");
const lc = t => (t || "").trim().toLowerCase();
const nk = c => lc(c.country) || ("#" + c.id);
const rnd = n => Math.round(n * 100) / 100;

// ---- scoring rules (defaults, overridable per cycle and confederation in Advanced settings) ----
const defRules = k => CONF[k].stages ? { win: CONF[k].win || 3, draw: 1, stage: [...CONF[k].stagePts] } : { win: 3, draw: 1, stage: 3 };
const rulesOf = (cy, k) => {
  const d = defRules(k), o = (cy && cy.rules && cy.rules[k]) || {};
  return { win: o.win != null ? +o.win : d.win, draw: o.draw != null ? +o.draw : d.draw,
           stage: CONF[k].stages ? d.stage.map((v, i) => (o.stage && o.stage[i] != null) ? +o.stage[i] : v) : (o.stage != null ? +o.stage : d.stage) };
};
// Points for one club-season. UEFA-style: stage bonuses are cumulative per stage reached. Others: points per stage progressed.
const pts = (r, k, cy) => {
  if (!r) return 0;
  const R = rulesOf(cy, k);
  let p = R.win * (+r.w || 0) + R.draw * (+r.d || 0) + (+r.adj || 0);
  if (CONF[k].stages) { const n = Math.min(+r.stage || 0, CONF[k].stages.length); for (let i = 0; i < n; i++) p += +R.stage[i] || 0; }
  else p += R.stage * (+r.s || 0);
  return rnd(p);
};
const tot = (c, k, cy) => rnd(cy.seasons[k].reduce((a, s) => a + pts(c.seasons[s], k, cy), 0));
const rulesText = (k, cy) => {
  const R = rulesOf(cy, k);
  if (!CONF[k].stages) return `Scoring: ${R.win} per win, ${R.draw} per draw, ${R.stage} for each stage progressed.`;
  const s = R.stage, same = s.every(v => v === s[0]);
  return `Scoring: ${R.win} per win, ${R.draw} per draw, 0 per loss. Bonus: ` + (same ? `${s[0]} for each stage reached (league phase, round of 16, quarter-final, semi-final, final).`
    : `${s[0]} for reaching the league phase, ${s[1]} for the round of 16, ${s[2]} for the quarter-final, ${s[3]} for the semi-final and ${s[4]} for the final.`);
};
const cellDetail = (r, k) => { const cf = CONF[k];
  const st = cf.stages ? (+r.stage ? " " + cf.short[Math.min(+r.stage, cf.stages.length) - 1] : "") : " " + (r.s || 0) + "S";
  return (r.w || 0) + "W " + (r.d || 0) + "D" + st + (r.adj ? " " + (r.adj > 0 ? "+" : "") + r.adj : ""); };

// ---- cycles ----
// A cycle for a Club World Cup in year Y counts four seasons ending the year before: Y-5/Y-4 ... Y-2/Y-1 (UEFA, AFC, CAF) and Y-4 ... Y-1 (others).
const blankHost = () => ({ country: "", auto: true, club: "", clubCountry: "", from: "" });
function seasonsFor(year) {
  const o = {};
  KEYS.forEach(k => { o[k] = [0, 1, 2, 3].map(i => CONF[k].split ? `${year - 5 + i}/${String((year - 4 + i) % 100).padStart(2, "0")}` : String(year - 4 + i)); });
  return o;
}
function newCycle(year) {
  const mk = f => Object.fromEntries(KEYS.map(k => [k, f(k)]));
  return { id: "cwc" + year, name: "Club World Cup " + year, year, seasons: seasonsFor(year), spots: mk(k => CONF[k].spots),
           clubs: mk(() => []), champions: mk(() => ({})), champion: { name: "", country: "" }, defender: false,
           hostCount: 1, hostMode: "adds", hosts: [blankHost()], dq: [], rules: {}, nationCap: { conf: {}, countries: [] }, updated: null };
}
const calYears = cy => [0, 1, 2, 3].map(i => cy.year - 4 + i);
const cyclesSorted = d => [...d.cycles].sort((a, b) => b.year - a.year);
const cycleOpts = (d, sel) => cyclesSorted(d).map(c => `<option value="${c.id}" ${c.id === sel ? "selected" : ""}>${esc(c.name)}${c.id === d.active ? " (current)" : ""}</option>`).join("");
const hostN = cy => Math.max(0, Math.min(8, parseInt(cy.hostCount) || 0));
// Total teams: confederation spots plus host spots. "adds": every host is an extra team. "takes": extra hosts use up confederation spots, so the total stays at one host spot.
const baseSlots = cy => KEYS.reduce((a, k) => a + (+cy.spots[k] || 0), 0) + (hostN(cy) === 0 ? 0 : cy.hostMode === "takes" ? 1 : hostN(cy));
const prevCycle = (d, cy) => d.cycles.filter(c => c.year < cy.year).sort((a, b) => b.year - a.year)[0] || null;
const isQ = st => st === "champ" || st === "rank" || st === "host" || st === "hostm" || st === "repl";
const isDQ = st => st === "dq" || st === "dqchamp";
// Nation cap for a club: a country exception wins, otherwise the confederation's cap, otherwise 2.
const capFor = (cy, k, c) => {
  const key = lc(c.country), ex = key && (cy.nationCap.countries || []).find(x => lc(x.country) === key && x.cap !== "" && x.cap != null);
  const v = ex ? ex.cap : cy.nationCap.conf[k];
  return v === undefined || v === "" || v === null || isNaN(+v) ? 2 : +v;
};

function normalize(d) {
  d = d || {};
  if (!d.cycles) { // old single-cycle file becomes CWC 2029, and an empty CWC 2025 cycle is added
    const c = newCycle(2029);
    ["clubs", "champions"].forEach(f => { if (d[f]) c[f] = d[f]; });
    if (d.host && String(d.host).trim()) c.hosts = [{ country: "", auto: false, club: String(d.host).trim(), clubCountry: "", from: "" }]; // a typed host club stays manual
    c.updated = d.updated || null;
    d = { cycles: [c, newCycle(2025)], active: c.id, updated: d.updated || null };
  }
  if (!d.cycles.length) d.cycles = [newCycle(2029)];
  d.cycles.forEach(cy => {
    const n = newCycle(cy.year);
    if (cy.hostAuto === undefined) cy.hostAuto = !(cy.host && String(cy.host).trim()); // an already typed host club stays manual
    cy.hostCount = cy.hostCount != null ? Math.max(0, Math.min(8, parseInt(cy.hostCount) || 0)) : 1; cy.hostMode = cy.hostMode === "takes" ? "takes" : "adds";
    if (!Array.isArray(cy.hosts)) cy.hosts = [{ country: cy.hostCountry || "", auto: cy.hostAuto !== false, club: cy.host || "", clubCountry: cy.hostClubCountry || "", from: "" }]; // single-host files upgrade here
    while (cy.hosts.length < Math.max(1, cy.hostCount)) cy.hosts.push(blankHost());
    cy.hosts.forEach(h => { h.country = h.country || ""; h.club = h.club || ""; h.clubCountry = h.clubCountry || ""; h.from = h.from || ""; h.auto = h.auto !== false ? true : false; });
    delete cy.hostCountry; delete cy.hostAuto; delete cy.hostClubCountry; delete cy.host;
    cy.defender = !!cy.defender; if (!cy.champion || typeof cy.champion !== "object") cy.champion = { name: "", country: "" };
    cy.dq = Array.isArray(cy.dq) ? cy.dq : []; cy.dq.forEach(e => { e.repl = e.repl || { mode: "auto", name: "", country: "" }; });
    cy.rules = cy.rules || {}; cy.nationCap = cy.nationCap || {}; cy.nationCap.conf = cy.nationCap.conf || {}; cy.nationCap.countries = cy.nationCap.countries || [];
    cy.name = (!cy.name || /^CWC \d{4}$/.test(cy.name)) ? n.name : cy.name;
    cy.seasons = Object.assign({}, n.seasons, cy.seasons); cy.spots = Object.assign({}, n.spots, cy.spots);
    cy.clubs = cy.clubs || {}; cy.champions = cy.champions || {};
    KEYS.forEach(k => {
      cy.clubs[k] = cy.clubs[k] || []; cy.champions[k] = cy.champions[k] || {};
      cy.clubs[k].forEach(c => { c.seasons = c.seasons || {};
        if (CONF[k].stages) Object.values(c.seasons).forEach(r => { if (r.stage == null) { r.stage = Math.min(+r.s || 0, 5); r.s = 0; } }); });
    });
  });
  if (!d.cycles.some(c => c.id === d.active)) d.active = d.cycles[0].id;
  return d;
}

// One ranking pass: champions first, then the best ranked clubs within the nation cap. skip = clubs left out, forcedIds = replacements holding a spot.
function rankClubs(cy, k, skip, forcedIds, reserved) {
  const cf = CONF[k], ss = cy.seasons[k], cw = cy.champions[k] || {}, won = {};
  if (cf.champ) ss.forEach(s => { if (cw[s]) (won[cw[s]] = won[cw[s]] || []).push(s); });
  const list = cy.clubs[k].map(c => ({ c, t: tot(c, k, cy), won: won[c.id] || [], ch: !!won[c.id], st: null }))
    .sort((a, b) => b.t - a.t || a.c.name.localeCompare(b.c.name));
  const live = list.filter(x => !skip.has(x.c.id)), nat = {};
  live.forEach(x => { if (x.ch) { x.st = "champ"; nat[nk(x.c)] = (nat[nk(x.c)] || 0) + 1; } });
  forcedIds.forEach(id => { const x = list.find(y => y.c.id === id); if (x) nat[nk(x.c)] = (nat[nk(x.c)] || 0) + 1; });
  let slots = spotsOf(cy, k) - live.filter(x => x.ch).length - reserved;
  live.forEach(x => {
    if (x.ch || slots <= 0) return;
    if ((nat[nk(x.c)] || 0) >= capFor(cy, k, x.c)) { x.st = "capped"; return; }
    x.st = "rank"; nat[nk(x.c)] = (nat[nk(x.c)] || 0) + 1; slots--;
  });
  return list;
}
// Rank one confederation, then apply disqualifications. A freed spot goes to the next club up, or to a replacement chosen by hand.
function calcBase(cy, k) {
  const cf = CONF[k], ss = cy.seasons[k], dqs = (cy.dq || []).filter(e => e.k === k && cy.clubs[k].some(c => c.id === e.id));
  const st0 = {}; rankClubs(cy, k, new Set(), [], 0).forEach(x => { st0[x.c.id] = x.st; }); // who would qualify with nobody disqualified
  const dqIds = new Set(dqs.map(e => e.id)), forced = [], outside = [], info = {}, seen = new Set(); let reserved = 0;
  dqs.forEach(e => {
    const was = st0[e.id], freed = was === "champ" || was === "rank", r = e.repl || {}; let repl = null;
    if (freed && r.mode === "manual" && (r.name || "").trim()) {
      const nm = lc(r.name), f = cy.clubs[k].find(c => lc(c.name) === nm);
      if (!(f && dqIds.has(f.id)) && !seen.has(nm)) {
        seen.add(nm); reserved++;
        repl = f ? { id: f.id, name: f.name, country: f.country || "" } : { id: null, name: r.name.trim(), country: (r.country || "").trim() };
        if (f) forced.push(f.id); else outside.push(repl);
      }
    }
    info[e.id] = { was, freed, repl, manualBlank: freed && r.mode === "manual" && !repl };
  });
  const list = rankClubs(cy, k, new Set([...dqIds, ...forced]), forced, reserved), gained = [];
  list.forEach(x => {
    if (dqIds.has(x.c.id)) x.st = st0[x.c.id] === "champ" ? "dqchamp" : "dq";
    else if (forced.includes(x.c.id)) x.st = "repl";
    else if ((x.st === "champ" || x.st === "rank") && st0[x.c.id] !== "champ" && st0[x.c.id] !== "rank") gained.push(x.c.name);
  });
  const q = list.filter(x => x.st === "champ" || x.st === "rank" || x.st === "repl");
  outside.forEach(o => q.push({ c: { id: null, name: o.name, country: o.country }, t: null, won: [], ch: false, st: "repl", outside: true }));
  return { list, last: -1, q, cf, spots: spotsOf(cy, k), ss, dqInfo: info, gained };
}
// The confederation an extra host takes its spot from: chosen by hand, else the confederation of the host club / best club of the host country.
function hostConf(cy, i) {
  const h = cy.hosts[i] || {};
  if (CONF[h.from]) return h.from;
  const all = []; KEYS.forEach(k => cy.clubs[k].forEach(c => all.push({ k, c, t: tot(c, k, cy) })));
  if (h.auto === false) { const m = all.find(x => lc(x.c.name) === lc(h.club)); return m ? m.k : null; }
  const hc = lc(h.country); if (!hc) return null;
  let best = null; all.filter(x => lc(x.c.country) === hc).forEach(x => { if (!best || x.t > best.t) best = x; });
  return best ? best.k : null;
}
function hostDeductions(cy) { // spots each confederation gives up when extra hosts take spots from the confederations
  const d = {}; if (cy.hostMode !== "takes") return d;
  for (let i = 1; i < hostN(cy); i++) { const k = hostConf(cy, i); if (k) d[k] = (d[k] || 0) + 1; }
  return d;
}
function spotsOf(cy, k) { return Math.max(0, (+cy.spots[k] || 0) - (hostDeductions(cy)[k] || 0)); }
// Host spots. Automatic: the top ranked club of the host country that has not qualified another way. Manual: the club typed in.
function hostPicks(cy) {
  const bases = {}; KEYS.forEach(k => { bases[k] = calcBase(cy, k); });
  const taken = new Set(), out = [];
  for (let i = 0; i < hostN(cy); i++) {
    const h = cy.hosts[i] || blankHost(); let pick = null;
    if (h.auto === false) {
      const nm = (h.club || "").trim();
      if (nm) { let f = null;
        KEYS.forEach(k => bases[k].list.forEach(x => { if (!f && lc(x.c.name) === lc(nm)) f = { x, k }; }));
        pick = { name: f ? f.x.c.name : nm, country: f ? (f.x.c.country || "") : (h.clubCountry || ""), id: f ? f.x.c.id : null, k: f ? f.k : null,
                 manual: true, already: !!(f && (isQ(f.x.st) || taken.has(f.x.c.id))) }; }
    } else if (lc(h.country)) {
      const hc = lc(h.country); let best = null;
      KEYS.forEach(k => bases[k].list.forEach(x => {
        if (lc(x.c.country) !== hc || isQ(x.st) || isDQ(x.st) || taken.has(x.c.id)) return;
        if (!best || x.t > best.x.t || (x.t === best.x.t && x.c.name.localeCompare(best.x.c.name) < 0)) best = { x, k };
      }));
      if (best) pick = { name: best.x.c.name, country: best.x.c.country || "", id: best.x.c.id, k: best.k, manual: false, already: false };
    }
    if (pick && pick.id) taken.add(pick.id);
    out.push(pick);
  }
  return out;
}
function calc(cy, k) {
  const r = calcBase(cy, k);
  hostPicks(cy).forEach(p => { if (p && p.id && p.k === k && !p.already) { const x = r.list.find(y => y.c.id === p.id); if (x && !isDQ(x.st)) x.st = p.manual ? "hostm" : "host"; } });
  r.last = r.list.reduce((m, x, i) => isQ(x.st) ? i : m, -1); // the red line sits under the lowest qualified club of any kind
  return r;
}
function badge(st) {
  return st === "champ" ? '<span class="badge c">Qualified · Champion</span>'
    : st === "rank" ? '<span class="badge r">Qualified · Ranking</span>'
    : st === "host" ? '<span class="badge h">Qualified · Host country</span>'
    : st === "hostm" ? '<span class="badge h">Qualified · Host club</span>'
    : st === "repl" ? '<span class="badge r">Qualified · Replacement</span>'
    : st === "dqchamp" ? '<span class="badge d">Disqualified · Champion</span>'
    : st === "dq" ? '<span class="badge d">Disqualified</span>'
    : st === "capped" ? '<span class="badge">Skipped · nation cap</span>'
    : '<span class="badge">Not qualified</span>';
}

// The previous cycle's champion, when this cycle lets defending champions in on top of the usual teams.
function defenderOf(d, cy) {
  if (!cy.defender) return null;
  const p = prevCycle(d, cy); if (!p || !p.champion || !p.champion.name) return null;
  const nm = lc(p.champion.name);
  const already = KEYS.some(k => calc(cy, k).list.some(x => isQ(x.st) && lc(x.c.name) === nm)); // already in through another route
  return { name: p.champion.name, country: p.champion.country || "", from: p.name, already };
}
const extraSlot = (d, cy) => { const x = defenderOf(d, cy); return x && !x.already ? 1 : 0; };
const totalSlots = (d, cy) => baseSlots(cy) + extraSlot(d, cy);
const qualifiedCount = (d, cy) => KEYS.reduce((a, k) => a + calc(cy, k).q.length, 0) + hostPicks(cy).filter(p => p && !p.already).length + extraSlot(d, cy);

function cwcHTML(cy, edit, d) {
  let h = "";
  KEYS.forEach(k => {
    const r = calc(cy, k), q = r.q, spots = r.spots, dq = r.list.filter(x => isDQ(x.st));
    h += `<div class="card cwc"><div class="sec"><h2>${k}</h2><span>${q.length} / ${spots}</span></div><table><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"></colgroup><tr class="hd"><th>#</th><th>Team</th><th>Country</th><th>Points</th><th>Status</th></tr>`;
    for (let i = 0; i < spots; i++) {
      const x = q[i];
      h += x ? `<tr><td>${i+1}</td><td><strong>${esc(x.c.name)}</strong></td><td>${ctry(x.c.country)}</td><td>${x.t == null ? "—" : x.t + " pts"}</td><td><span class="badge ${x.st==="champ"?"c":"r"}">${x.st==="champ"?"Champion "+esc(x.won.join(", ")):x.st==="repl"?"Qualified · Replacement":"Ranking"}</span></td></tr>`
             : `<tr><td>${i+1}</td><td colspan="4" style="color:var(--mut)">To be decided</td></tr>`;
    }
    h += "</table>" + (dq.length ? `<div class="note" style="color:var(--red)">Disqualified: ${dq.map(x => esc(x.c.name) + (x.st === "dqchamp" ? " (champion)" : "")).join(", ")}</div>` : "") + "</div>";
  });
  const picks = hostPicks(cy), N = hostN(cy), ded = hostDeductions(cy), dk = Object.keys(ded);
  let host = "";
  for (let i = 0; i < N; i++) {
    const hh = cy.hosts[i] || {}, hp = picks[i], country = (hh.auto === false ? (hp && hp.country) : hh.country) || "";
    host += `<div>${N > 1 ? "Host " + (i + 1) : "Host"} country: <strong>${country ? ctry(country) : "To be decided"}</strong>` +
      (hp ? (hp.already ? ` · <span class="note">${esc(hp.name)} has already qualified, so this host spot is not used</span>`
            : ` · host spot: <strong>${esc(hp.name)}</strong>${hp.country ? " (" + ctry(hp.country) + ")" : ""} <span class="badge h">${hp.manual ? "Host club" : "Host country"}</span>`)
          : (country || hh.club ? ` · <span class="note">no eligible club yet</span>` : "")) + "</div>";
  }
  if (!N) host = `<div class="note">No host spot in this cycle.</div>`;
  else if (N > 1) host += `<div class="note">${cy.hostMode === "takes" ? "Extra hosts take spots from the confederations" + (dk.length ? " (" + dk.map(k => k + " −" + ded[k]).join(", ") + ")" : "") + ", so the total stays at " + baseSlots(cy) + "." : "Each extra host adds a team to the total."}</div>`;
  const ch = cy.champion && cy.champion.name ? `<div>Champion: <strong>🏆 ${esc(cy.champion.name)}</strong>${cy.champion.country ? " (" + ctry(cy.champion.country) + ")" : ""}</div>` : `<div>Champion: <strong>To be decided</strong></div>`;
  let df = "";
  if (cy.defender) {
    const x = defenderOf(d, cy), p = prevCycle(d, cy);
    df = x ? (x.already ? `<div class="note">Defending champion ${esc(x.name)} has already qualified through the normal route, so no extra place is used.</div>`
                        : `<div>Defending champion (extra place on top of the ${baseSlots(cy)} teams): <strong>${esc(x.name)}</strong>${x.country ? " (" + ctry(x.country) + ")" : ""}, champion of ${esc(x.from)}</div>`)
              : `<div class="note">Defending champion place is on, but ${p ? esc(p.name) + " has no champion set yet" : "there is no earlier cycle"}.</div>`;
  }
  return `<div class="card cwc"><div class="sec"><h2>${esc(cy.name)}</h2><span id="cnt">${qualifiedCount(d, cy)} / ${totalSlots(d, cy)} teams</span></div>${ch}${host}${df}</div>` + h;
}
function ago(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + (m === 1 ? " minute ago" : " minutes ago");
  const h = Math.floor(m / 60);
  if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
  const d = Math.floor(h / 24);
  return d + (d === 1 ? " day ago" : " days ago");
}
const updHTML = ts => { if (!ts) return "Not updated yet"; const t = new Date(ts);
  return "Last updated: <strong>" + t.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) + "</strong> (" + ago(Date.now() - t) + ")"; };
if (typeof module !== "undefined") module.exports = { CONF, KEYS, calc, pts, tot, normalize, newCycle, seasonsFor, qualifiedCount, totalSlots, defenderOf, hostPicks, hostDeductions, spotsOf, isDQ, rulesOf, rulesText, capFor, isQ };