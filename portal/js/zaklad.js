/* ============================================================
   PORTÁL – ZÁKLAD: stav, komunikácia so serverom, formátovanie,
   výpočty z dát, grafy (vlastné SVG), dialógy a upozornenia.
   Skripty sú klasické (nie moduly) a zdieľajú globálny scope – poradie v index.html.
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r2 = x => Math.round(x * 100) / 100;

/* ---------- stav portálu ---------- */
const P = { ja: null, g: null, f: {}, feed: [], zivo: false };
// sekcie: VIEWS[názov] = {t: nadpis, h(param) → HTML, po(param) → po vykreslení}; akcie tlačidiel: AKC[data-a](prvok)
const VIEWS = {}, AKC = {};
const avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0, sum = L => L.reduce((a, b) => a + (b || 0), 0);
// hlavička sekcie: nadpis, podnadpis a tlačidlá vpravo
const hlava = (n, sub, akcie = "") => `<div class="ph"><div><h1>${n}</h1>${sub ? `<p class="mu">${sub}</p>` : ""}</div><div class="pa">${akcie}</div></div>`;
const tlac = (t, a, o = {}) => `<button class="btn ${o.cls || ""}" ${a.startsWith("#") ? `data-go="${a.slice(1)}"` : `data-a="${a}"`} ${o.id ? `data-id="${esc(o.id)}"` : ""} ${o.title ? `title="${esc(o.title)}"` : ""}>${o.ic ? IKO[o.ic] : ""}${t}</button>`;
const TAB = Math.random().toString(36).slice(2); // id tohto okna – vlastné zmeny zo servera ignorujeme

/* ---------- formátovanie (slovenské) ---------- */
const NF = new Intl.NumberFormat("sk-SK"), NF1 = new Intl.NumberFormat("sk-SK", { maximumFractionDigits: 1 }), NF2 = new Intl.NumberFormat("sk-SK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// cena jednej návštevy v centoch, napr. „2,7 centu“ (predplatné NEXUS sa platí podľa návštevnosti)
const centy = e => new Intl.NumberFormat("sk-SK", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format((e || 0) * 100) + " centu";
const eur = (n, d = 0) => new Intl.NumberFormat("sk-SK", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d }).format(n || 0);
const eur2 = n => eur(n, 2), cis = n => NF.format(Math.round(n || 0)), cis1 = n => NF1.format(n || 0);
const pct = n => NF1.format(r2(n || 0)) + " %";
const dmy = d => d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("sk-SK") : "–";
const hm = t => new Date(t).toLocaleTimeString("sk-SK", { hour: "2-digit", minute: "2-digit" });
const DNI = ["Pondelok", "Utorok", "Streda", "Štvrtok", "Piatok", "Sobota", "Nedeľa"], DN = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
const MES = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];
const MESK = ["jan", "feb", "mar", "apr", "máj", "jún", "júl", "aug", "sep", "okt", "nov", "dec"];
const mesN = m => MES[+m.slice(5) - 1] + " " + m.slice(0, 4), mesK = m => MESK[+m.slice(5) - 1];
const iso = (t = Date.now()) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
const plusDni = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x) };
const rozdiel = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5); // dni z a do b
const wd = d => (new Date(d + "T12:00:00").getDay() + 6) % 7; // 0 = pondelok
// posledných n mesiacov "RRRR-MM" (najstarší prvý)
const mesiace = (n, od = P.dnes) => Array.from({ length: n }, (_, i) => { const d = new Date(od.slice(0, 7) + "-15T12:00:00"); d.setMonth(d.getMonth() - (n - 1 - i)); return iso(d).slice(0, 7) });
const tvar = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c; // 1 člen, 2 členovia, 5 členov
const inic = m => m.split(/\s+/).map(x => x[0]).join("").slice(0, 2).toUpperCase();
const AVC = ["#0799a5", "#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#9085e9", "#e66767"];
const av = (m, s = 34) => `<span class="av" style="--s:${s}px;background:${AVC[[...m].reduce((a, c) => a + c.charCodeAt(0), 0) % 8]}">${esc(inic(m))}</span>`;

/* ---------- komunikácia so serverom ---------- */
async function api(url, body) {
  const r = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json", "X-Tab": TAB }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && P.g && !/prihlasenie|heslo/.test(url + JSON.stringify(body || ""))) { P.g = null; obrazovkaPrihlasenia(); throw new Error("Prihlásenie vypršalo – prihlás sa znova") }
  if (!r.ok) throw new Error(j.error || "Server neodpovedá");
  return j;
}
// akcia na serveri (uloženie, predaj…) → po úspechu načíta nové dáta a prekreslí
async function akcia(a, d = {}, ticho) {
  try { const r = await api("/api/portal/akcia", { a, d }); if (!ticho) toast(r.text, "ok"); await nacitaj(); render(); return true } // vlastnú zmenu server cez SSE nevráti – prekreslíme hneď
  catch (e) { toast(e.message, "bad"); return false }
}
async function nacitaj(cast) {
  if (cast === "zivo") { const z = await api("/api/portal/data?cast=zivo"); P.g.agg = z.agg } else P.g = await api("/api/portal/data");
  odvod(); return P.g;
}
const smie = s => P.ja?.prava.includes(s);

/* ---------- výpočty z dát (raz po načítaní, potom ich používajú všetky sekcie) ---------- */
function stavC(c) {
  if (c.zmraz && c.zmraz.do >= P.dnes) return "zmrazeny";
  if (!c.do) return "bez";
  if (c.do < P.dnes || c.vstupyZost === 0) return "expirovany";
  return c.do <= plusDni(P.dnes, 7) ? "konci" : "aktivny";
}
const STAV = { aktivny: ["Aktívna", "ok"], konci: ["Končí čoskoro", "wa"], expirovany: ["Expirovaná", "no"], zmrazeny: ["Zmrazená", "in"], bez: ["Bez permanentky", "mu"] };
const pill = s => `<span class="pill ${STAV[s][1]}">${STAV[s][0]}</span>`;
const aktivny = c => c._s === "aktivny" || c._s === "konci";
/* riziko odchodu 0–100: dlho nebol, chodí menej ako zvykol, permanentka končí */
function riziko(c) {
  if (!aktivny(c)) return { s: 0, d: [] };
  const d = [], dni = c._posl ? Math.floor((P.g.agg.teraz - c._posl) / 864e5) : 999; let s = 0;
  if (dni > 30) { s += 70; d.push(dni > 900 ? "ešte nebol vo fitku" : `nebol tu ${dni} dní`) } else if (dni > 14) { s += 45; d.push(`nebol tu ${dni} dní`) } else if (dni > 7) { s += 20; d.push(`posledná návšteva pred ${dni} dňami`) }
  const priem = c._n / 5; // priemer za mesiac (5 mesiacov histórie)
  if (priem >= 3 && c._n30 < priem * .5) { s += 15; d.push("chodí o polovicu menej ako zvykol") }
  if (c._s === "konci") { s += 15; d.push("permanentka končí do 7 dní") }
  return { s: Math.min(100, s), d };
}
const rizPill = r => r.s >= 60 ? `<span class="pill no" title="${esc(r.d.join(", "))}">Vysoké</span>` : r.s >= 30 ? `<span class="pill wa" title="${esc(r.d.join(", "))}">Stredné</span>` : `<span class="pill ok">Nízke</span>`;
function odvod() {
  const g = P.g; P.dnes = g.agg.dnes;
  P.pl = new Map((g.plany || []).map(p => [p.id, p])); P.zm = new Map(g.zam.map(z => [z.id, z]));
  if (g.clenovia) {
    P.cl = new Map(g.clenovia.map(c => [c.id, c]));
    for (const c of g.clenovia) { const a = g.agg.clen[c.id]; c._s = stavC(c); c._n30 = a?.n30 || 0; c._n = a?.n || 0; c._posl = a?.posl || 0; c._r = riziko(c) }
    const A = g.clenovia.filter(aktivny);
    P.aktivni = A.length;
    // MRR = opakovaný mesačný príjem: cena permanentky prepočítaná na 30 dní
    P.mrr = A.reduce((s, c) => { const p = P.pl.get(c.planId); return s + (p ? p.cena * 30 / Math.max(30, p.dni) : 0) }, 0);
  }
  if (g.tx) { // mesačné súhrny príjmov a výdavkov
    const M = {};
    for (const t of g.tx) {
      const m = t.d.slice(0, 7), x = M[m] || (M[m] = { P: 0, V: 0, kat: {}, kanal: {}, platba: {}, dniP: {} });
      x[t.typ] += t.suma; x.kat[t.kat] = (x.kat[t.kat] || 0) + t.suma;
      if (t.typ === "P") { x.dniP[t.d] = (x.dniP[t.d] || 0) + t.suma; if (t.platba) x.platba[t.platba] = (x.platba[t.platba] || 0) + t.suma }
      if (t.typ === "P" && t.kat === "Permanentky" && t.clen) x.kanal[t.kanal] = (x.kanal[t.kanal] || 0) + t.suma;
    }
    P.mes = M;
  }
}
const mes = m => P.mes?.[m] || { P: 0, V: 0, kat: {}, kanal: {}, platba: {}, dniP: {} };
// súčet pohybov mesiaca m do dnešného dňa v mesiaci – „tento mesiac“ porovnávame s rovnakým obdobím minulého
const doDna = (m, typ, kat) => { const d = +P.dnes.slice(8); return sum(P.g.tx.filter(t => t.typ === typ && t.d.startsWith(m) && +t.d.slice(8) <= d && (!kat || t.kat === kat)).map(t => t.suma)) };
// bod zvratu: priemerné mesačné náklady (3 uzavreté mesiace) mínus ostatné príjmy, delené príjmom na člena
function bodZvratu() {
  const M = mesiace(4).slice(0, 3), nakl = avg(M.map(z => mes(z).V)), ine = avg(M.map(z => mes(z).P - (mes(z).kat.Permanentky || 0))), arpu = P.aktivni ? P.mrr / P.aktivni : 0, kryt = Math.max(0, nakl - ine);
  return { nakl, ine, arpu, bz: arpu ? Math.ceil(kryt / arpu) : 0, minCena: P.aktivni ? kryt / P.aktivni : 0 };
}

/* ============================================================
   GRAFY – vlastné SVG (bez knižníc). Graf sa vykreslí až po vložení do stránky,
   keď poznáme jeho skutočnú šírku → ostré písmo pri každej veľkosti okna.
   graf({typ:"ciara"|"stlpce", labels, series:[{n, v, c}], fmt, h, ref}) → HTML zástupca
   ============================================================ */
let GRAFY = [];
const graf = s => { GRAFY.push(s); return `<div class="graf" data-gi="${GRAFY.length - 1}" style="height:${s.h || 220}px"></div>` + (s.series.length > 1 ? legenda(s.series) : "") };
const legenda = S => `<div class="leg">${S.map(x => `<span><i style="background:${x.c}${x.dash ? ";height:2px" : ""}"></i>${esc(x.n)}</span>`).join("")}</div>`;
function kresliGrafy() { for (const el of $$(".graf[data-gi]")) { const s = GRAFY[+el.dataset.gi]; if (s) el.innerHTML = (s.typ === "stlpce" ? svgStlpce : svgCiara)(el.clientWidth || 600, s) } }
let tRes; addEventListener("resize", () => { clearTimeout(tRes); tRes = setTimeout(kresliGrafy, 120) });
// „pekné“ hodnoty osi (0, 500, 1 000…)
function os(min, max, n = 4) {
  if (max === min) max = min + 1;
  const raw = (max - min) / n, mag = 10 ** Math.floor(Math.log10(raw)), k = raw / mag, step = (k < 1.5 ? 1 : k < 3 ? 2 : k < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, T = [];
  for (let v = lo; v <= hi + step / 2; v += step) T.push(r2(v));
  return T;
}
const kratko = v => Math.abs(v) >= 1e6 ? NF1.format(v / 1e6) + " mil." : Math.abs(v) >= 1e4 ? NF1.format(v / 1e3) + " tis." : NF.format(v);
function osY(T, Y, x0, x1, fmt) {
  return T.map(v => `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="gl${v === 0 ? " g0" : ""}"/><text x="${x0 - 8}" y="${Y(v) + 4}" text-anchor="end" class="gt">${esc((fmt.os || kratko)(v))}</text>`).join("");
}
function osX(labels, X, y, w) {
  const k = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor(w / 58)))); // aby sa popisy neprekrývali
  return labels.map((l, i) => i % k && i !== labels.length - 1 ? "" : `<text x="${X(i)}" y="${y}" text-anchor="middle" class="gt">${esc(l)}</text>`).join("");
}
function svgCiara(W, s) {
  const H = s.h || 220, pl = 52, pr = 14, pt = 10, pb = 26, w = W - pl - pr, h = H - pt - pb, n = s.labels.length, fmt = s.fmt || {};
  const vals = s.series.flatMap(x => x.v).filter(v => v != null).concat(s.ref ? [s.ref.v] : []);
  const T = os(Math.min(0, ...vals), Math.max(...vals, 1)), lo = T[0], hi = T.at(-1);
  const X = i => pl + (n === 1 ? w / 2 : i * w / (n - 1)), Y = v => pt + h - (v - lo) / (hi - lo) * h;
  let o = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(s.aria || "Graf")}">` + osY(T, Y, pl, W - pr, fmt) + osX(s.labels, X, H - 6, w);
  if (s.ref) o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(s.ref.v)}" y2="${Y(s.ref.v)}" class="gref"/><text x="${W - pr}" y="${Y(s.ref.v) - 6}" text-anchor="end" class="gt">${esc(s.ref.n)}</text>`;
  s.series.forEach((x, si) => {
    const pts = x.v.map((v, i) => v == null ? null : [X(i), Y(v)]), seg = []; let cur = [];
    pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { seg.push(cur); cur = [] } }); if (cur.length) seg.push(cur);
    for (const L of seg) {
      const d = "M" + L.map(p => p.map(r2).join(",")).join("L");
      if (s.area && si === 0) o += `<path d="${d}L${r2(L.at(-1)[0])},${Y(Math.max(lo, 0))}L${r2(L[0][0])},${Y(Math.max(lo, 0))}Z" style="fill:${x.c};opacity:.13"/>`;
      o += `<path d="${d}" class="gline" style="stroke:${x.c}${x.dash ? ";stroke-dasharray:5 4" : ""}"/>`;
    }
    if (n <= 40 && !x.dash) pts.forEach((p, i) => p && i === n - 1 && (o += `<circle cx="${p[0]}" cy="${p[1]}" r="4" style="fill:${x.c}" class="gdot0"/>`));
  });
  // neviditeľné stĺpce pre tooltip: zvislá čiara + body všetkých sérií v danom bode
  const bw = n > 1 ? w / (n - 1) : w;
  for (let i = 0; i < n; i++) {
    const tt = `<b>${esc(s.tips?.[i] || s.labels[i])}</b>` + s.series.map(x => x.v[i] == null ? "" : `<div><i style="background:${x.c}"></i>${esc(x.n)}: <b>${esc((fmt.tt || fmt.os || cis)(x.v[i]))}</b></div>`).join("");
    o += `<g class="hx" data-tt="${esc(tt)}"><rect x="${X(i) - bw / 2}" y="${pt}" width="${bw}" height="${h}" fill="transparent"/><line x1="${X(i)}" x2="${X(i)}" y1="${pt}" y2="${pt + h}" class="gguide"/>${s.series.map(x => x.v[i] == null ? "" : `<circle cx="${X(i)}" cy="${Y(x.v[i])}" r="4.5" style="fill:${x.c}" class="gdot"/>`).join("")}</g>`;
  }
  return o + "</svg>";
}
// stĺpcový graf: viac sérií vedľa seba, stack = na sebe; zaoblený len vrch (dáta „rastú“ od osi)
function svgStlpce(W, s) {
  const H = s.h || 220, pl = 52, pr = 10, pt = 10, pb = 26, w = W - pl - pr, h = H - pt - pb, n = s.labels.length, m = s.series.length, fmt = s.fmt || {};
  const sums = s.labels.map((_, i) => s.stack ? s.series.reduce((a, x) => a + Math.max(0, x.v[i] || 0), 0) : Math.max(...s.series.map(x => x.v[i] || 0)));
  const mins = s.labels.map((_, i) => Math.min(0, ...s.series.map(x => x.v[i] || 0)));
  const T = os(Math.min(0, ...mins), Math.max(1, ...sums, s.ref ? s.ref.v : 0)), lo = T[0], hi = T.at(-1);
  const Y = v => pt + h - (v - lo) / (hi - lo) * h, gw = w / n, bw = Math.max(3, Math.min(34, (gw * .72 - (m - 1) * 2) / (s.stack ? 1 : m)));
  const X = i => pl + gw * i + gw / 2;
  let o = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(s.aria || "Graf")}">` + osY(T, Y, pl, W - pr, fmt) + osX(s.labels, X, H - 6, w);
  const bar = (x, v0, v1, c, round, op) => { // obdĺžnik od v0 po v1, zaoblený na vonkajšom konci
    const ya = Y(Math.max(v0, v1)), yb = Y(Math.min(v0, v1)), hh = yb - ya; if (hh <= .5) return "";
    const r = Math.min(4, bw / 2, hh), up = v1 >= v0, st = `style="fill:${c}${op ? ";opacity:" + op : ""}"`;
    if (!round) return `<rect x="${x}" y="${ya}" width="${bw}" height="${hh}" ${st}/>`;
    return up ? `<path d="M${x},${yb}V${ya + r}Q${x},${ya} ${x + r},${ya}H${x + bw - r}Q${x + bw},${ya} ${x + bw},${ya + r}V${yb}Z" ${st}/>`
      : `<path d="M${x},${ya}V${yb - r}Q${x},${yb} ${x + r},${yb}H${x + bw - r}Q${x + bw},${yb} ${x + bw},${yb - r}V${ya}Z" ${st}/>`;
  };
  for (let i = 0; i < n; i++) {
    let acc = 0; const x0 = X(i) - (s.stack ? bw : bw * m + (m - 1) * 2) / 2;
    s.series.forEach((x, si) => {
      const v = x.v[i] || 0, c = typeof x.c === "function" ? x.c(v, i) : x.c, op = s.hl != null && s.hl !== i ? .55 : 0;
      if (s.stack) { const top = si === m - 1 || s.series.slice(si + 1).every(y => !(y.v[i] > 0)); o += bar(x0, acc, acc + v, c, top, op); acc += v + (v > 0 ? (hi - lo) * 2 / h : 0) }
      else o += bar(x0 + si * (bw + 2), 0, v, c, true, op);
    });
    const tt = `<b>${esc(s.tips?.[i] || s.labels[i])}</b>` + s.series.map(x => `<div><i style="background:${typeof x.c === "function" ? x.c(x.v[i] || 0, i) : x.c}"></i>${esc(x.n)}: <b>${esc((fmt.tt || fmt.os || cis)(x.v[i] || 0))}</b></div>`).join("") + (s.extraTip ? s.extraTip(i) : "");
    o += `<rect class="hb" x="${X(i) - gw / 2}" y="${pt}" width="${gw}" height="${h}" data-tt="${esc(tt)}"/>`;
  }
  if (s.ref) o += `<line x1="${pl}" x2="${W - pr}" y1="${Y(s.ref.v)}" y2="${Y(s.ref.v)}" class="gref"/><text x="${W - pr}" y="${Y(s.ref.v) - 6}" text-anchor="end" class="gt">${esc(s.ref.n)}</text>`;
  return o + "</svg>";
}
// koláč (donut) s legendou a hodnotami – 2 px medzery medzi dielikmi
function donut(parts, { fmt = eur, stred = "", sub = "" } = {}) {
  const L = parts.filter(p => p.v > 0), S = L.reduce((a, p) => a + p.v, 0) || 1, R = 54, C = 2 * Math.PI * R; let off = 0;
  const arcs = L.map(p => { const len = p.v / S * C, gap = L.length > 1 ? Math.min(2, len / 2) : 0, a = `<circle r="${R}" cx="70" cy="70" fill="none" style="stroke:${p.c}" stroke-width="16" stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" data-tt="${esc(`<b>${p.n}</b><div>${fmt(p.v)} · ${NF1.format(p.v / S * 100)} %</div>`)}"/>`; off += len; return a }).join("");
  return `<div class="donut"><svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Rozdelenie"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--line)" stroke-width="16" opacity=".4"/>${arcs}<text x="70" y="${sub ? 68 : 75}" text-anchor="middle" class="dv">${esc(stred)}</text>${sub ? `<text x="70" y="86" text-anchor="middle" class="gt">${esc(sub)}</text>` : ""}</svg>
   <div class="dleg">${L.map(p => `<div><i style="background:${p.c}"></i><span>${esc(p.n)}</span><b>${fmt(p.v)}</b><em>${NF1.format(p.v / S * 100)} %</em></div>`).join("") || '<div class="mu">Zatiaľ žiadne údaje</div>'}</div></div>`;
}
// mini krivka do tabuľky / dlaždice
function spark(v, c = "var(--ac)", w = 110, h = 30) {
  if (!v.length) return ""; const mx = Math.max(...v, 1), mn = Math.min(...v, 0), X = i => r2(i * w / Math.max(1, v.length - 1)), Y = x => r2(h - 3 - (x - mn) / (mx - mn || 1) * (h - 6));
  return `<svg width="${w}" height="${h}" class="spark" aria-hidden="true"><path d="M${v.map((x, i) => X(i) + "," + Y(x)).join("L")}" style="stroke:${c}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
// teplotná mapa (deň × hodina) – jeden odtieň, svetlá = málo, sýta = veľa
function heatmapa(M, od = 5, doH = 23) {
  const mx = Math.max(1, ...M.flat());
  return `<div class="heat" style="grid-template-columns:34px repeat(${doH - od},minmax(0,1fr))"><span></span>${Array.from({ length: doH - od }, (_, i) => `<span class="hh">${(od + i) % 2 ? "" : od + i}</span>`).join("")}
   ${M.map((r, d) => `<span class="hd">${DN[d]}</span>` + r.slice(od, doH).map((v, i) => `<span class="hc" style="--p:${Math.round(v / mx * 100)}%" data-tt="${esc(`<b>${DNI[d]} ${od + i}:00–${od + i + 1}:00</b><div>priemerne ${NF1.format(v)} príchodov</div>`)}"></span>`).join("")).join("")}</div>
   <div class="hleg"><span>menej</span><i></i><span>viac príchodov</span></div>`;
}
const bar = (p, cls = "") => `<div class="bar ${cls}"><b style="width:${Math.max(0, Math.min(100, p))}%"></b></div>`;

/* ---------- tooltip pri grafoch (prvky s data-tt) ---------- */
const TT = () => $("#tt");
document.addEventListener("mousemove", e => {
  const t = e.target.closest?.("[data-tt]"), tt = TT(); if (!tt) return;
  if (!t) { tt.classList.remove("on"); return }
  if (tt._t !== t) { tt.innerHTML = t.dataset.tt; tt._t = t }
  const x = Math.min(innerWidth - tt.offsetWidth - 10, e.clientX + 14), y = e.clientY - tt.offsetHeight - 12;
  tt.style.transform = `translate(${x}px,${y < 8 ? e.clientY + 18 : y}px)`; tt.classList.add("on");
});

/* ---------- upozornenia (toast) ---------- */
function toast(text, typ = "") {
  const t = document.createElement("div"); t.className = "toast " + typ; t.textContent = text; t.setAttribute("role", "status");
  $("#toasty").append(t); setTimeout(() => t.classList.add("von"), typ === "live" ? 6000 : 3800); setTimeout(() => t.remove(), typ === "live" ? 6400 : 4200);
}

/* ============================================================
   DIALÓGY – formulár z popisu polí, potvrdenie akcie
   pole: {k: kľúč, l: popis, t: typ (text|number|select|date|time|textarea|check|email|password),
          v: hodnota, o: možnosti [[hodnota, text]], req, min, max, step, ph, pol: polovičná šírka, pomoc}
   ============================================================ */
function formular(nadpis, polia, ulozit, o = {}) {
  const d = $("#dlg");
  const pole = p => {
    const id = "f_" + p.k, a = `id="${id}" name="${p.k}" ${p.req ? "required" : ""} ${p.min != null ? `min="${p.min}"` : ""} ${p.max != null ? `max="${p.max}"` : ""} ${p.step ? `step="${p.step}"` : ""} ${p.ph ? `placeholder="${esc(p.ph)}"` : ""} ${p.ac ? `autocomplete="${p.ac}"` : ""}`;
    const inp = p.t === "select" ? `<select ${a}>${p.o.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(p.v ?? "") ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`
      : p.t === "textarea" ? `<textarea ${a} rows="3">${esc(p.v ?? "")}</textarea>`
      : p.t === "check" ? `<label class="chk"><input type="checkbox" ${a} ${p.v ? "checked" : ""}><span>${esc(p.l)}</span></label>`
      : `<input type="${p.t || "text"}" ${a} value="${esc(p.v ?? "")}" ${p.t === "number" ? 'inputmode="decimal"' : ""}>`;
    return `<div class="fp ${p.pol ? "pol" : ""}">${p.t === "check" ? "" : `<label for="${id}">${esc(p.l)}</label>`}${inp}${p.pomoc ? `<small class="mu">${p.pomoc}</small>` : ""}</div>`;
  };
  d.innerHTML = `<form method="dialog" class="dlgf"><div class="dhd"><h3>${esc(nadpis)}</h3><button type="button" class="x" data-zavri aria-label="Zavrieť">✕</button></div>
   ${o.uvod ? `<div class="duv">${o.uvod}</div>` : ""}<div class="fg">${polia.map(pole).join("")}</div><div class="fchyba" role="alert"></div>
   <div class="dft">${o.zmaz ? `<button type="button" class="btn g dng" data-zmaz>${esc(o.zmazT || "Zmazať")}</button>` : ""}<span style="flex:1"></span><button type="button" class="btn g" data-zavri>${esc(o.spat || "Zrušiť")}</button><button class="btn" type="submit">${esc(o.ok || "Uložiť")}</button></div></form>`;
  const f = $("form", d);
  f.onsubmit = async e => {
    e.preventDefault(); const v = {};
    for (const p of polia) { const el = f.elements[p.k]; v[p.k] = p.t === "check" ? el.checked : el.value.trim() }
    const b = $("[type=submit]", f); b.disabled = true;
    try { const r = await ulozit(v); if (r !== false) d.close() } catch (err) { $(".fchyba", f).textContent = err.message } finally { b.disabled = false }
  };
  $$("[data-zavri]", d).forEach(b => b.onclick = () => d.close());
  if (o.zmaz) $("[data-zmaz]", d).onclick = async () => { if (await potvrd(o.zmazOtazka || "Naozaj zmazať?")) { d.close(); o.zmaz() } };
  if (o.po) o.po(f);
  d.showModal(); setTimeout(() => f.querySelector("input:not([type=checkbox]),select,textarea")?.focus(), 30);
  return f;
}
// formulár → akcia na serveri (chyba zo servera sa ukáže priamo vo formulári)
const formAkcia = (a, extra = {}) => async v => { const r = await api("/api/portal/akcia", { a, d: { ...extra, ...v } }); toast(r.text, "ok"); await nacitaj(); render() };
function potvrd(text, ok = "Potvrdiť") {
  return new Promise(res => {
    const d = $("#dlg2"); d.innerHTML = `<div class="dlgf"><p style="margin:0 0 18px;font-size:16px">${esc(text)}</p><div class="dft"><span style="flex:1"></span><button class="btn g" data-n>Zrušiť</button><button class="btn" data-y>${esc(ok)}</button></div></div>`;
    $("[data-n]", d).onclick = () => { d.close(); res(false) }; $("[data-y]", d).onclick = () => { d.close(); res(true) };
    d.onclose = () => res(false); d.showModal();
  });
}

/* ---------- drobné stavebné prvky ---------- */
const kpi = (l, v, sub = "", o = {}) => `<div class="card kpi ${o.cls || ""}" ${o.go ? `data-go="${o.go}" role="link" tabindex="0"` : ""}><div class="kl">${o.ic ? IKO[o.ic] : ""}${esc(l)}</div><div class="kv">${v}</div>${sub ? `<div class="ks">${sub}</div>` : ""}${o.extra || ""}</div>`;
const trend = (a, b, opacne) => { if (!b) return ""; const p = (a - b) / Math.abs(b) * 100, dobre = opacne ? p <= 0 : p >= 0; return `<span class="tr ${dobre ? "up" : "dn"}">${p >= 0 ? "▲" : "▼"} ${NF1.format(Math.abs(p))} %</span>` };
const karta = (nadpis, obsah, o = {}) => `<section class="card ${o.cls || ""}" ${o.id ? `id="${o.id}"` : ""}><div class="ch"><h3>${nadpis}</h3>${o.r || ""}</div>${o.sub ? `<p class="mu sm ch2">${o.sub}</p>` : ""}${obsah}</section>`;
const prazdne = (t, ic = "📭") => `<div class="empty"><div>${ic}</div>${t}</div>`;
const chips = (key, L, akt) => `<div class="chips" role="tablist">${L.map(([v, t, n]) => `<button class="chip ${akt === v ? "on" : ""}" data-chip="${key}" data-v="${esc(v)}" role="tab" aria-selected="${akt === v}">${esc(t)}${n != null ? ` <em>${n}</em>` : ""}</button>`).join("")}</div>`;
const tabulka = (hl, riadky, o = {}) => `<div class="tw"><table class="${o.cls || ""}"><thead><tr>${hl.map(h => `<th${/^[€#]|^Suma|^Hodnota|^Cena|€$/.test(h) ? ' class="r"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${riadky.join("") || `<tr><td colspan="${hl.length}" class="mu" style="text-align:center;padding:26px">${o.prazdne || "Žiadne záznamy"}</td></tr>`}</tbody>${o.foot || ""}</table></div>`;
// ikony (vlastné jednoduché ťahy, rovnaký štýl ako v appke)
const ik = p => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IKO = {
  prehlad: ik('<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'),
  recepcia: ik('<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/><circle cx="12" cy="10" r="1.2"/>'),
  clenovia: ik('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.5-6 6.5-6s5.7 2 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.6-.3 4.8 1.4 5.5 4.8"/>'),
  cennik: ik('<path d="M3 8a2 2 0 0 0 0 8v3h18v-3a2 2 0 0 1 0-8V5H3z"/><path d="M14 5v14" stroke-dasharray="2 2"/>'),
  rezervacie: ik('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8.5 15.5l2.2 2.2 4.8-4.8"/>'),
  rozvrh: ik('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h3M13.5 14h3M7.5 17.5h3"/>'),
  stroje: ik('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'),
  shop: ik('<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  zamestnanci: ik('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/>'),
  vyplaty: ik('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>'),
  financie: ik('<path d="M4 19V5M4 19h16"/><path d="M7.5 15l3.5-4 3 2.5 5-6.5"/>'),
  rozpocet: ik('<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/>'),
  analytika: ik('<path d="M5 20V11M10 20V5M15 20v-7M20 20V9"/>'),
  marketing: ik('<path d="M3 10v4l11 5V5z"/><path d="M14 8.5a4 4 0 0 1 0 7M7 15.5l1.5 4.5h3L10 16.5"/>'),
  oznamy: ik('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),
  hudba: ik('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  pravne: ik('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
  import: ik('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  predplatne: ik('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),
  ai: ik('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
  nastavenia: ik('<circle cx="12" cy="12" r="3"/><path d="M12 2.5l1.6 2.3 2.7-.7.6 2.7 2.7.6-.7 2.7 2.3 1.6-2.3 1.6.7 2.7-2.7.6-.6 2.7-2.7-.7L12 21.5l-1.6-2.3-2.7.7-.6-2.7-2.7-.6.7-2.7L2.5 12l2.3-1.6-.7-2.7 2.7-.6.6-2.7 2.7.7z"/>'),
  live: ik('<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>'),
  plus: ik('<path d="M12 5v14M5 12h14"/>'), dl: ik('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'), app: ik('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
  luna: ik('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'), slnko: ik('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>'),
  von: ik('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/>'), menu: ik('<path d="M4 7h16M4 12h16M4 17h16"/>'), hladaj: ik('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  ziarovka: ik('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'), pozor: ik('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/>')
};
