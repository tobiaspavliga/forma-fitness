/* ============================================================
   IMPORT STAREJ DATABÁZY – prechod z iného systému za pár minút
   1) čo nahrávate  2) súbor Excel (.xlsx) alebo CSV  3) priradenie stĺpcov (automaticky)  4) import
   Excel čítame priamo v prehliadači bez knižníc: .xlsx je ZIP s XML súbormi →
   rozbalíme ho (DecompressionStream) a prečítame prvý hárok. CSV: UTF-8 aj Windows-1250, oddeľovač ; , alebo tab.
   Dáta idú na server po 500 riadkov; duplicitných členov (kód / e-mail) server len doplní.
   ============================================================ */
const IMP = {
  clenovia: { n: "Členovia a permanentky", ic: "clenovia", p: [["meno", "Meno a priezvisko", ["meno a priezvisko", "cele meno", "celé meno", "meno", "name", "full name", "clen", "zakaznik", "customer"]], ["krstne", "Krstné meno", ["krstne meno", "first name", "firstname", "krstne"]], ["priezvisko", "Priezvisko", ["priezvisko", "last name", "lastname", "surname"]],
    ["email", "E-mail", ["email", "e-mail", "mail"]], ["tel", "Telefón", ["telefon", "tel", "mobil", "phone", "telefonne cislo", "tel. cislo"]], ["kod", "Kód člena", ["kod", "kod clena", "id clena", "member id", "barcode", "qr", "cislo clena"]], ["karta", "Číslo karty (systém fitka)", ["cislo karty", "karta", "cip", "rfid", "card number"]],
    ["plan", "Permanentka", ["permanentka", "clenstvo", "typ permanentky", "produkt", "membership", "plan", "tarif", "typ clenstva"]], ["cena", "Cena permanentky", ["cena", "price", "cena permanentky"]], ["do", "Platí do", ["platnost do", "plati do", "platnost", "koniec", "expiracia", "do", "valid to", "expiry", "end date", "konci"]],
    ["od", "Člen od", ["clen od", "registracia", "datum registracie", "od", "since", "created", "zaciatok", "datum vytvorenia"]], ["vstupy", "Zostávajúce vstupy", ["zostatok vstupov", "vstupy", "zostava vstupov", "entries left", "pocet vstupov"]],
    ["nar", "Rok / dátum narodenia", ["rok narodenia", "datum narodenia", "narodenie", "narodeny", "birth", "dob", "birthday"]], ["poh", "Pohlavie", ["pohlavie", "gender", "sex"]], ["pozn", "Poznámka", ["poznamka", "note", "notes", "pozn"]], ["tagy", "Štítky", ["stitky", "tagy", "tags", "skupina", "group"]]],
    vzor: [["Meno a priezvisko", "E-mail", "Telefón", "Kód", "Číslo karty", "Permanentka", "Cena", "Platí do", "Člen od", "Rok narodenia", "Pohlavie", "Poznámka"], ["Ján Novák", "jan.novak@example.com", "+421 900 123 456", "NXS-10001-JN", "1234567", "Mesačná Basic", "29", "31.12.2026", "15.3.2024", "1995", "M", ""]] },
  platby: { n: "Platby a pohyby", ic: "financie", p: [["d", "Dátum", ["datum", "date", "den", "datum platby"]], ["suma", "Suma", ["suma", "castka", "amount", "cena", "total", "spolu"]], ["popis", "Popis / položka", ["popis", "polozka", "produkt", "description", "item", "text"]], ["typ", "Typ (príjem/výdavok)", ["typ", "type", "prijem/vydavok", "druh"]],
    ["kat", "Kategória", ["kategoria", "category"]], ["clen", "Člen (meno)", ["clen", "zakaznik", "meno", "customer", "name", "platitel"]], ["email", "E-mail člena", ["email", "e-mail"]], ["kod", "Kód člena", ["kod", "cislo karty", "member id"]], ["platba", "Spôsob platby", ["platba", "sposob platby", "payment", "metoda"]]],
    vzor: [["Dátum", "Suma", "Popis", "Typ", "Kategória", "Člen", "Spôsob platby"], ["1.11.2026", "29", "Mesačná Basic", "príjem", "Permanentky", "Ján Novák", "karta"], ["5.11.2026", "2900", "Nájom november", "výdavok", "Nájom", "", "prevod"]] },
  zamestnanci: { n: "Zamestnanci", ic: "zamestnanci", p: [["meno", "Meno a priezvisko", ["meno a priezvisko", "meno", "name", "zamestnanec"]], ["poz", "Pozícia", ["pozicia", "funkcia", "position", "role", "pracovna pozicia"]], ["uvazok", "Úväzok", ["uvazok", "typ zmluvy", "pomer", "contract", "zmluva"]],
    ["sadzba", "Mzda / sadzba", ["mzda", "plat", "sadzba", "hodinova sadzba", "salary", "wage", "hruba mzda"]], ["typ", "Typ mzdy (mes/hod)", ["typ mzdy", "odmena"]], ["tel", "Telefón", ["telefon", "tel", "mobil", "phone"]], ["email", "E-mail", ["email", "e-mail"]], ["od", "Nástup", ["nastup", "od", "datum nastupu", "start"]]],
    vzor: [["Meno a priezvisko", "Pozícia", "Úväzok", "Mzda", "Telefón", "E-mail", "Nástup"], ["Jana Kováčová", "Recepčná", "TPP", "1050", "+421 900 111 222", "jana@example.com", "1.2.2025"]] },
  stroje: { n: "Stroje a vybavenie", ic: "stroje", p: [["n", "Názov", ["nazov", "stroj", "zariadenie", "name", "equipment", "vybavenie"]], ["kat", "Kategória", ["kategoria", "typ", "category"]], ["ks", "Počet kusov", ["pocet", "ks", "kusy", "mnozstvo", "quantity", "qty"]], ["znacka", "Značka", ["znacka", "vyrobca", "brand"]],
    ["kupa", "Dátum nákupu", ["datum nakupu", "kupa", "zakupene", "purchase", "nakup"]], ["cena", "Cena za kus", ["cena", "obstaravacia cena", "price"]], ["interval", "Servis každých (dní)", ["servisny interval", "interval"]], ["servis", "Posledný servis", ["posledny servis", "servis", "last service"]], ["stav", "Stav", ["stav", "status"]], ["pozn", "Poznámka", ["poznamka", "note"]]],
    vzor: [["Názov", "Kategória", "Počet", "Značka", "Dátum nákupu", "Cena", "Posledný servis"], ["Bežecký pás", "Kardio", "4", "Technogym", "1.6.2023", "6500", "1.9.2026"]] }
};
const DATUMY = ["do", "od", "d", "kupa", "servis"];

/* ---------- čítanie súborov ---------- */
async function citajXlsx(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf); let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; // koniec ZIP adresára
  if (e < 0) throw new Error("Súbor nie je platný Excel (.xlsx). Starý formát .xls uložte v Exceli ako .xlsx alebo CSV.");
  const F = {}; let p = dv.getUint32(e + 16, true);
  for (let i = 0, n = dv.getUint16(e + 10, true); i < n; i++) { // položky ZIP archívu
    const nl = dv.getUint16(p + 28, true), meno = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    F[meno] = { m: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  const subor = async m => { const f = F[m]; if (!f) return null; const z = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), d = u8.subarray(z, z + f.size);
    return f.m === 0 ? new TextDecoder().decode(d) : new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() };
  const xml = t => new DOMParser().parseFromString(t, "application/xml");
  const ss = await subor("xl/sharedStrings.xml"), S = ss ? [...xml(ss).getElementsByTagName("si")].map(si => [...si.getElementsByTagName("t")].map(t => t.textContent).join("")) : [];
  const harok = Object.keys(F).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  if (!harok) throw new Error("V Exceli som nenašiel žiadny hárok");
  const stlpec = r => [...r.replace(/\d/g, "")].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1; // "C5" → 2
  const R = [];
  for (const r of xml(await subor(harok)).getElementsByTagName("row")) {
    const row = [];
    for (const c of r.getElementsByTagName("c")) { const t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0]?.textContent ?? ""; row[stlpec(c.getAttribute("r"))] = t === "s" ? S[+v] : t === "inlineStr" ? c.getElementsByTagName("t")[0]?.textContent : t === "b" ? (v === "1" ? "áno" : "nie") : v }
    R.push(Array.from(row, x => x ?? ""));
  }
  return R;
}
function citajCsv(buf) {
  let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf) } catch (e) { t = new TextDecoder("windows-1250").decode(buf) } // Excel na Windows ukladá CSV v 1250
  t = t.replace(/^﻿/, ""); const l1 = t.split(/\r?\n/)[0], sep = [";", "\t", ","].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  const R = []; let row = [], pole = "", uv = false;
  for (let i = 0; i < t.length; i++) { // CSV s úvodzovkami ("a;b" je jedno pole, "" = úvodzovka)
    const c = t[i];
    if (uv) { if (c === '"') { if (t[i + 1] === '"') { pole += '"'; i++ } else uv = false } else pole += c }
    else if (c === '"') uv = true; else if (c === sep) { row.push(pole); pole = "" }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(pole); R.push(row); row = []; pole = "" } else pole += c;
  }
  if (pole || row.length) { row.push(pole); R.push(row) }
  return R.filter(r => r.some(x => String(x).trim()));
}
// dátum v akomkoľvek bežnom tvare → RRRR-MM-DD (Excel číslo, 31.12.2026, 31/12/26, 2026-12-31)
function normDatum(v) {
  v = String(v ?? "").trim(); if (!v) return "";
  if (/^\d{4,5}(\.\d+)?$/.test(v) && +v > 20000 && +v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5).toISOString().slice(0, 10);
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = v.match(/^(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{2,4})/); if (m) { const r = m[3].length === 2 ? (+m[3] < 50 ? "20" : "19") + m[3] : m[3]; if (+m[2] <= 12 && +m[1] <= 31) return `${r}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` }
  return "";
}
// automatické priradenie: hlavička súboru ↔ pole portálu (najprv presná zhoda, potom „obsahuje“)
function automapa(typ, hl) {
  const H = hl.map(h => bezD(String(h || ""))), mapa = {}, pouzite = new Set();
  for (const pres of [true, false]) for (const [k, , syn] of IMP[typ].p) {
    if (mapa[k] != null) continue;
    const i = H.findIndex((h, j) => !pouzite.has(j) && h && syn.some(s => pres ? h === s : h.includes(s) && s.length > 3));
    if (i >= 0) { mapa[k] = i; pouzite.add(i) }
  }
  if (typ === "clenovia" && mapa.priezvisko != null && mapa.meno != null && mapa.krstne == null) { mapa.krstne = mapa.meno; delete mapa.meno } // „Meno“ + „Priezvisko“ = krstné meno
  return mapa;
}
const riadokObj = (typ, r) => { const o = {}; for (const [k] of IMP[typ].p) { const i = P.imp.mapa[k]; if (i == null || i === "") continue; let v = String(r[i] ?? "").trim(); if (DATUMY.includes(k)) v = normDatum(v); if (k === "nar" && v) v = (normDatum(v) || v).slice(0, 4); o[k] = v } return o };

/* ---------- akcie sprievodcu ---------- */
AKC.impTyp = el => { P.imp = { typ: el.dataset.v, krok: 2 }; render() };
AKC.impReset = () => { P.imp = null; render() };
AKC.impVzor = () => { // stiahne vzorový CSV súbor (otvorí sa v Exceli)
  const V = IMP[P.imp.typ].vzor, csv = "﻿" + V.map(r => r.map(x => /[;"]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x).join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `nexus-vzor-${P.imp.typ}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
async function impSubor(file) {
  if (!file) return; if (file.size > 25e6) return toast("Súbor je väčší ako 25 MB – rozdeľte ho", "bad");
  try {
    const buf = await file.arrayBuffer(), R = /\.xlsx$/i.test(file.name) ? await citajXlsx(buf) : citajCsv(buf);
    // hlavička = prvý riadok s aspoň 2 vyplnenými bunkami (niektoré exporty majú nad tabuľkou nadpis)
    const hi = Math.max(0, R.findIndex(r => r.filter(x => String(x).trim()).length >= 2)), hl = R[hi] || [], riadky = R.slice(hi + 1).filter(r => r.some(x => String(x).trim()));
    if (!riadky.length) throw new Error("V súbore nie sú žiadne riadky s dátami");
    Object.assign(P.imp, { hi, subor: file.name, hl: hl.map(h => String(h).trim()), riadky, mapa: automapa(P.imp.typ, hl), krok: 3 }); render();
  } catch (e) { toast(e.message, "bad") }
}
AKC.impSpusti = async () => {
  const I = P.imp, D = I.riadky.map(r => riadokObj(I.typ, r)), V = { pridane: 0, upravene: 0, preskocene: 0, chyby: [], chybyN: 0 };
  I.krok = 4; I.prog = 0; render();
  for (let o = 0; o < D.length; o += 500) {
    try { const r = await api("/api/portal/akcia", { a: "import." + I.typ, d: { rows: D.slice(o, o + 500), od: o + (I.hi || 0) } }); for (const k of ["pridane", "upravene", "preskocene", "chybyN"]) V[k] += r[k] || 0; V.chyby.push(...(r.chyby || [])) }
    catch (e) { V.chyby.push(`Riadky ${o + 2}–${Math.min(D.length, o + 500) + 1}: ${e.message}`); V.chybyN += Math.min(500, D.length - o) }
    I.prog = Math.min(100, Math.round((o + 500) / D.length * 100)); const b = $("#impP"); if (b) b.style.width = I.prog + "%";
  }
  I.vysledok = V; I.krok = 5; await nacitaj(); render(); toast(`Import hotový: ${V.pridane} nových, ${V.upravene} aktualizovaných`, "ok");
};

/* ---------- sekcia Import dát ---------- */
VIEWS.import = {
  t: "Import dát",
  h() {
    const I = P.imp, T = I && IMP[I.typ];
    let telo;
    if (!I) telo = karta("1 · Čo chcete nahrať?", `<div class="imt">${Object.entries(IMP).map(([k, x]) => `<button class="card" data-a="impTyp" data-v="${k}">${IKO[x.ic]}<b>${x.n}</b><span class="mu sm">${x.p.slice(0, 4).map(p => p[1]).join(", ")}…</span></button>`).join("")}</div>`);
    else if (I.krok === 2) telo = karta(`2 · Súbor – ${T.n}`, `<label class="drop" id="drop"><input type="file" id="impF" accept=".xlsx,.csv,.txt" hidden>${IKO.import}<b>Pretiahnite sem súbor alebo kliknite</b><span class="mu sm">Excel (.xlsx) alebo CSV · stĺpce môžu mať ľubovoľné poradie a názvy</span></label>
      <div class="pa" style="margin-top:12px">${tlac("Stiahnuť vzorový súbor", "impVzor", { cls: "g", ic: "dl" })}${tlac("‹ Späť", "impReset", { cls: "g" })}</div>`);
    else if (I.krok === 3) {
      const ukazka = I.riadky.slice(0, 5).map(r => riadokObj(I.typ, r)), nm = T.p.filter(([k]) => I.mapa[k] != null).length;
      const povinne = I.typ === "clenovia" ? (I.mapa.meno != null || I.mapa.krstne != null) : I.typ === "platby" ? I.mapa.d != null && I.mapa.suma != null : I.typ === "stroje" ? I.mapa.n != null : I.mapa.meno != null;
      telo = karta(`3 · Priradenie stĺpcov – ${esc(I.subor)}`, `<p class="mu sm">Našiel som <b>${cis(I.riadky.length)}</b> riadkov a ${I.hl.length} stĺpcov. Automaticky som priradil ${nm} z ${T.p.length} polí – skontrolujte to.</p>
        <div class="tw"><table class="mapa"><thead><tr><th>Pole v portáli</th><th>Stĺpec v súbore</th><th>Ukážka (prvé riadky)</th></tr></thead><tbody>${T.p.map(([k, l]) => `<tr><td><b>${l}</b></td><td><select data-map="${k}" aria-label="Stĺpec pre ${l}"><option value="">– nenahrávať –</option>${I.hl.map((h, i) => `<option value="${i}" ${I.mapa[k] === i ? "selected" : ""}>${esc(h || "stĺpec " + (i + 1))}</option>`).join("")}</select></td><td class="mu sm">${esc(ukazka.map(o => o[k]).filter(Boolean).slice(0, 3).join(" · ") || "–")}</td></tr>`).join("")}</tbody></table></div>
        ${povinne ? "" : `<p class="bad sm">⚠ Priraďte povinné pole: ${I.typ === "platby" ? "Dátum a Suma" : I.typ === "stroje" ? "Názov" : "Meno"}.</p>`}
        <div class="pa" style="margin-top:12px"><button class="btn" data-a="impSpusti" ${povinne ? "" : "disabled"}>Importovať ${cis(I.riadky.length)} riadkov</button>${tlac("Iný súbor", "impTyp", { cls: "g" }).replace('data-a="impTyp"', `data-a="impTyp" data-v="${I.typ}"`)}${tlac("Zrušiť", "impReset", { cls: "g" })}</div>`, { sub: "Dátumy (31.12.2026, Excel dátum…) a meno z dvoch stĺpcov sa upravia samé. Rovnakého člena (kód alebo e-mail) portál nevytvorí dvakrát." });
    }
    else if (I.krok === 4) telo = karta("Importujem…", `<div class="bar" style="height:12px"><b id="impP" style="width:${I.prog}%"></b></div><p class="mu sm">Nezatvárajte okno – posielam dáta po 500 riadkov.</p>`);
    else { const V = I.vysledok; telo = karta("Hotovo ✓", `<div class="kpis">${kpi("Nové záznamy", cis(V.pridane))}${kpi("Aktualizované", cis(V.upravene), "už existovali – doplnené")}${V.preskocene ? kpi("Preskočené", cis(V.preskocene), "už boli v portáli") : ""}${kpi("Chyby", cis(V.chybyN), "", { cls: V.chybyN ? "warn" : "" })}</div>
      ${V.chyby.length ? `<details class="card"><summary>Zobraziť chyby (${V.chybyN})</summary><ul class="lst">${V.chyby.map(c => `<li>${esc(c)}</li>`).join("")}</ul></details>` : ""}
      <div class="pa">${tlac("Importovať ďalší súbor", "impReset")}${tlac("Pozrieť " + (I.typ === "platby" ? "financie" : I.typ === "stroje" ? "stroje" : I.typ === "zamestnanci" ? "zamestnancov" : "členov"), "#" + (I.typ === "platby" ? "financie" : I.typ), { cls: "g" })}</div>`) }
    return hlava("Import dát", "Prejdite zo starého systému za pár minút – nahrajte Excel alebo CSV, portál si stĺpce priradí sám.")
      + `<ol class="steps small">${["Čo nahrávate", "Súbor", "Stĺpce", "Import"].map((t, i) => { const k = !I ? 1 : Math.min(4, I.krok); return `<li class="${i + 1 === k ? "on" : i + 1 < k ? "done" : ""}"><span>${i + 1 < k ? "✓" : i + 1}</span>${t}</li>` }).join("")}</ol>`
      + `<div class="g21"><div>${telo}</div>${karta("Ako dostať dáta zo starého systému", `<ul class="lst calc">${["V starom programe nájdite Export (často v Nastaveniach alebo pri zozname členov) a uložte do Excelu alebo CSV.", "Ak máte tabuľku v Exceli, stačí ju sem nahrať – na názvoch a poradí stĺpcov nezáleží.", "Najprv nahrajte členov (s permanentkami), potom platby – priradia sa k členom podľa mena, e-mailu alebo kódu.", "Neznáme permanentky sa vytvoria v cenníku (bez predaja v appke) – cenu upravíte v Permanentky a cenník.", "Import môžete spustiť znova – existujúci členovia sa len aktualizujú."].map(t => `<li><span>${t}</span></li>`).join("")}</ul>`)}</div>`;
  },
  po() {
    const f = $("#impF"), d = $("#drop");
    if (f) { f.onchange = () => impSubor(f.files[0]); d.ondragover = e => { e.preventDefault(); d.classList.add("on") }; d.ondragleave = () => d.classList.remove("on"); d.ondrop = e => { e.preventDefault(); d.classList.remove("on"); impSubor(e.dataTransfer.files[0]) } }
    $$("[data-map]").forEach(s => s.onchange = () => { P.imp.mapa[s.dataset.map] = s.value === "" ? null : +s.value; render() });
  }
};
