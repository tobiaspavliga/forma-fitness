/* ============================================================
   SLUŽBY FITKA A REZERVÁCIE – API pre appku + akcie portálu majiteľa
   Doplnok k portal.js (dostane od neho pomocné funkcie, akcie sa pripoja cez ...SLUZBY.AKCIE).
   Logika (voľné termíny, kapacita, zrušenie) je v src/sluzby-jadro.js – rovnaká aj v ukážke M GYM.

   Appka:
     GET  /api/app/sluzby       → lekcie a služby na 7 dní (+ moje rezervácie, ak je požiadavka podpísaná)
     POST /api/app/rezervacia   → {op: "nova", typ, id, d, cas} alebo {op: "zrus", id}
   Člen sa preukáže rovnakým podpisom ako pri vstupe (HMAC kľúčom z appky, server/vstup.js) –
   nikto si nemôže rezervovať ani zrušiť termín za iného člena.
   Portál: sekcia „Rezervácie a služby“ (portal/js/rezervacie.js) – služby, zoznam rezervácií,
   prišiel / zaplatené (zapíše príjem do Financií), zrušenie, rezervácia na telefonát.
   ============================================================ */
const J = require("../src/sluzby-jadro.js");

module.exports = ({ chyba, txt, cislo, cas, novyId, r2, eur, iso, stav, najdi, zapis, vysielaj, uloz, citaj, json, appFitko, VSTUP }) => {
  const menoZ = g => id => (id && g.zam.find(z => z.id === id)?.meno) || ""; // id zamestnanca → meno
  const kedy = r => `${new Date(r.d + "T12:00:00").toLocaleDateString("sk-SK", { weekday: "short", day: "numeric", month: "numeric" })} ${r.cas}`;
  const platna = c => ["aktivny", "konci"].includes(stav(c));

  /* ---------- API pre appku ---------- */
  async function handle(req, res, url) {
    const p = url.pathname;
    if (p === "/api/app/sluzby") {
      const q = url.searchParams, g = J.zoznamy(appFitko(q.get("gym"), q.get("fit")));
      let c = null; // rozvrh vidí každý, „moje rezervácie“ len podpísaný člen
      if (q.get("sig")) try { c = VSTUP.overClena(g, q.get("kod"), q.get("t"), q.get("sig"), true) } catch (e) {}
      return json(res, 200, { ...J.ponuka(g, c?.id, menoZ(g)), clen: !!c, perm: !!c && platna(c) }), true;
    }
    if (p === "/api/app/rezervacia" && req.method === "POST") {
      const b = await citaj(req, 4e3), g = J.zoznamy(appFitko(b.gym, b.fit));
      const c = VSTUP.overClena(g, b.kod, b.t, b.sig, true); // podpis člena (kód sa pri tom nespotrebuje)
      if (b.op === "zrus") {
        const r = J.zrus(g, c, txt(b.id, 20));
        zapis(g, null, `Zrušená rezervácia v appke: ${c.meno} – ${r.n} ${kedy(r)}`); uloz();
        vysielaj(g, { typ: "rezervacia", text: `${c.meno} zrušil(a) rezerváciu: ${r.n} (${kedy(r)})`, clen: c.id });
        return json(res, 200, { ok: true }), true;
      }
      const r = J.rezervuj(g, c, { typ: b.typ === "lekcia" ? "lekcia" : "sluzba", id: txt(b.id, 20), d: txt(b.d, 10), cas: txt(b.cas, 5) },
        { menoZ: menoZ(g), novyId, platnaPerm: platna(c), kto: "app" });
      zapis(g, null, `Rezervácia v appke: ${c.meno} – ${r.n} ${kedy(r)}`); uloz();
      vysielaj(g, { typ: "rezervacia", text: `📅 ${c.meno} si v appke rezervoval(a) ${r.n} (${kedy(r)}${r.tr ? " · " + r.tr : ""})`, clen: c.id });
      return json(res, 200, { ok: true, id: r.id, n: r.n, d: r.d, cas: r.cas, cena: r.cena }), true;
    }
    return false;
  }

  /* ---------- akcie portálu (sekcia „rezervacie“; práva v PRAVA v portal.js) ---------- */
  const rez = (g, id) => najdi(J.zoznamy(g).rezervacie, id, "Rezervácia");
  const AKCIE = {
    "sluzba.ulozit": { s: "rezervacie", f(g, d) {
      J.zoznamy(g); const n = txt(d.n, 50); if (n.length < 2) throw chyba("Zadaj názov služby (napr. Osobný tréning 60 min)");
      const dni = (Array.isArray(d.dni) ? d.dni : String(d.dni ?? "").split(",")).map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6);
      if (!dni.length) throw chyba("Vyber aspoň jeden deň, kedy sa služba dá rezervovať");
      const od = cas(d.od), dok = cas(d.do); if (J.min(dok) - J.min(od) < 15) throw chyba("Čas „do“ musí byť neskôr ako „od“");
      if (d.z && !g.zam.some(z => z.id === d.z)) throw chyba("Vyber zamestnanca zo zoznamu");
      const x = d.id ? najdi(g.sluzby, d.id, "Služba") : (g.sluzby.push({ id: novyId() }), g.sluzby.at(-1));
      Object.assign(x, { typ: ["trener", "masaz", "ine"].includes(d.typ) ? d.typ : "ine", n, popis: txt(d.popis, 160), min: Math.round(cislo(d.min, 15, 240, "Dĺžka (min)")),
        cena: r2(cislo(d.cena || 0, 0, 1000, "Cena (€)")), z: txt(d.z, 20), dni: [...new Set(dni)].sort(), od, do: dok, aktivna: d.aktivna !== false && d.aktivna !== "false" });
      return "Služba: " + n;
    } },
    "sluzba.zmazat": { s: "rezervacie", f(g, d) {
      const s = najdi(J.zoznamy(g).sluzby, d.id, "Služba"), bud = J.platne(g).some(r => r.ref === s.id && J.kedy(r.d, r.cas) > Date.now());
      if (bud) { s.aktivna = false; return `Služba skrytá (má budúce rezervácie – tie ostávajú): ${s.n}` }
      g.sluzby.splice(g.sluzby.indexOf(s), 1); return "Zmazaná služba: " + s.n;
    } },
    // recepcia zapíše rezerváciu za člena (telefonát, osobne pri pulte) – rovnaké pravidlá ako v appke, okrem permanentky
    "rezervacia.nova": { s: "rezervacie", f(g, d) {
      const kod = txt(d.kod, 24).toUpperCase(), c = g.clenovia.find(c => c.kod === kod || c.id === d.clen);
      if (!c) throw chyba("Člena s týmto kódom sme nenašli (kód je v appke člena alebo v jeho detaile)", 404);
      const [typ, id] = String(d.co || "").split(":");
      const r = J.rezervuj(g, c, { typ, id, d: txt(d.d, 10), cas: txt(d.cas, 5) }, { menoZ: menoZ(g), novyId, platnaPerm: true, kto: "recepcia" });
      return `Rezervácia (recepcia): ${c.meno} – ${r.n} ${kedy(r)}`;
    } },
    "rezervacia.zrusit": { s: "rezervacie", f(g, d) { const r = J.zrus(g, null, txt(d.id, 20), { recepcia: true }); return `Zrušená rezervácia: ${r.meno} – ${r.n} ${kedy(r)}` } },
    "rezervacia.prisiel": { s: "rezervacie", f(g, d) { const r = rez(g, d.id); r.prisiel = !r.prisiel; return `${r.meno} ${r.prisiel ? "prišiel(a)" : "neprišiel(a)"} – ${r.n} ${kedy(r)}` } },
    // zaplatené na recepcii → príjem vo Financiách (osobný tréner = „Osobné tréningy“, ostatné „Iné“)
    "rezervacia.zaplatit": { s: "rezervacie", f(g, d) {
      const r = rez(g, d.id); if (r.zapl) throw chyba("Rezervácia už je zaplatená", 409); if (!r.cena) throw chyba("Táto rezervácia je zadarmo");
      r.zapl = true; r.prisiel = true;
      g.tx.push({ id: novyId(), d: iso(), t: Date.now(), typ: "P", kat: r.styp === "trener" ? "Osobné tréningy" : "Iné", suma: r.cena, popis: `${r.n} – ${r.meno}${r.tr ? " (" + r.tr + ")" : ""}`, clen: r.c, kanal: "recepcia", platba: d.platba === "hotovost" ? "hotovost" : "karta" });
      return `Zaplatené ${eur(r.cena)}: ${r.meno} – ${r.n}`;
    } },
    "nast.storno": { s: "nastavenia", f(g, d) { J.zoznamy(g).nast.storno = Math.round(cislo(d.h, 0, 72, "Počet hodín")); return `Rezervácie sa v appke dajú zrušiť najneskôr ${g.nast.storno} h pred začiatkom` } }
  };
  return { handle, AKCIE, zoznamy: J.zoznamy };
};
