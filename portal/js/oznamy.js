/* ============================================================
   OZNAMY PRE ČLENOV – čo tu zverejníte, uvidia členovia hneď v appke NEXUS
   (banner na Domove + príspevok fitka v Gym sociáli). Jednoduché: nadpis, text, typ, platnosť.
   Text môže napísať AI asistent podľa krátkeho zadania.
   ============================================================ */
const OTYP = { info: ["ℹ️", "Informácia"], akcia: ["🏷️", "Akcia / zľava"], hodiny: ["🕒", "Otváracie hodiny"], porucha: ["⚠️", "Porucha / obmedzenie"], udalost: ["📅", "Udalosť / novinka"] };
const ozPlatny = o => (!o.od || o.od <= P.dnes) && (!o.do || o.do >= P.dnes);
const ozStav = o => o.od > P.dnes ? ["Naplánovaný", "in"] : o.do && o.do < P.dnes ? ["Skončil", "mu"] : ["Zobrazuje sa", "ok"];
// náhľad, ako oznam vyzerá v appke (rovnaký banner ako na Domove)
const ozNahlad = (o = {}) => `<div class="ozapp"><div class="ozapp-h"><span class="mu sm">Appka NEXUS · Domov</span></div><div class="ozb ${o.dolezite ? "dol" : ""}">${(OTYP[o.typ] || OTYP.info)[0]} <b>${esc(o.nadpis || "Nadpis oznamu")}</b><span>${esc(o.text || "Text, ktorý uvidia členovia v appke.")}</span></div></div>`;
function formOznam(o = {}) {
  const f = formular(o.id ? "Upraviť oznam" : "Nový oznam", [
    { k: "nadpis", l: "Nadpis", v: o.nadpis, req: true, ph: "napr. Sviatočné otváracie hodiny" },
    { k: "text", l: "Text pre členov", t: "textarea", v: o.text, req: true, ph: "Krátko a jasne – čo sa deje, kedy a čo majú členovia urobiť." },
    { k: "typ", l: "Typ", t: "select", v: o.typ || "info", o: Object.entries(OTYP).map(([k, [i, n]]) => [k, `${i} ${n}`]), pol: 1 },
    { k: "od", l: "Zobraziť od", t: "date", v: o.od || P.dnes, pol: 1 }, { k: "do", l: "Zobraziť do (nepovinné)", t: "date", v: o.do ?? plusDni(P.dnes, 14), pol: 1 },
    { k: "dolezite", l: "Dôležitý – v appke navrchu a zvýraznený", t: "check", v: o.dolezite }, { k: "app", l: "Zobraziť v appke NEXUS", t: "check", v: o.id ? o.app : true }
  ], formAkcia("oznam.ulozit", { id: o.id }), {
    ok: o.id ? "Uložiť" : "Zverejniť", ...(o.id ? { zmaz: () => akcia("oznam.zmazat", { id: o.id }), zmazOtazka: "Zmazať oznam? Zmizne aj z appky." } : {}),
    uvod: `<div class="aiw"><input id="ozAi" placeholder="Nechajte AI napísať: napr. „v sobotu zatvorené kvôli oprave“" aria-label="Zadanie pre AI"><button type="button" class="btn g" id="ozAiB">${IKO.ai}Napísať s AI</button></div>`,
    po: f => {
      const nahlad = () => { const v = { nadpis: f.elements.nadpis.value, text: f.elements.text.value, typ: f.elements.typ.value, dolezite: f.elements.dolezite.checked }; $("#ozN").innerHTML = ozNahlad(v) };
      f.querySelector(".fg").insertAdjacentHTML("afterend", '<div id="ozN"></div>'); nahlad(); f.oninput = nahlad; f.onchange = nahlad;
      $("#ozAiB").onclick = async () => { // AI napíše nadpis a text podľa zadania
        const z = $("#ozAi").value.trim(); if (z.length < 3) return toast("Napíšte, o čom má oznam byť", "bad");
        const b = $("#ozAiB"); b.disabled = true; b.textContent = "Píšem…";
        try { const r = await api("/api/portal/ai", { uloha: "text", zadanie: z }); f.elements.nadpis.value = r.nadpis; f.elements.text.value = r.text; f.elements.typ.value = r.typ; nahlad(); toast(r.demo ? "Návrh zo šablóny – upravte ho podľa seba" : "AI napísala návrh – skontrolujte ho", "ok") }
        catch (e) { toast(e.message, "bad") } finally { b.disabled = false; b.innerHTML = IKO.ai + "Napísať s AI" }
      };
    }
  });
  return f;
}
AKC.oznam = el => formOznam((P.g.oznamy || []).find(o => o.id === el.dataset.id) || (el.dataset.nadpis ? { nadpis: el.dataset.nadpis, text: el.dataset.text } : {}));
AKC.ozKopia = el => { const o = P.g.oznamy.find(o => o.id === el.dataset.id); formOznam({ ...o, id: undefined, od: P.dnes, do: plusDni(P.dnes, 14) }) };
VIEWS.oznamy = {
  t: "Oznamy",
  h() {
    const L = (P.g.oznamy || []).slice().sort((a, b) => b.dolezite - a.dolezite || b.t - a.t), aktivne = L.filter(o => o.app && ozPlatny(o));
    const kar = o => { const [st, sc] = ozStav(o); return `<div class="card ozk ${o.dolezite ? "dol" : ""}"><div class="ozi">${(OTYP[o.typ] || OTYP.info)[0]}</div><div class="ozt"><div class="row"><b>${esc(o.nadpis)}</b><span class="pill ${sc}">${st}</span></div><p>${esc(o.text)}</p>
      <div class="mu sm">${(OTYP[o.typ] || OTYP.info)[1]} · ${o.od ? dmy(o.od) : ""}${o.do ? " – " + dmy(o.do) : " · bez konca"} · ${o.app ? "📱 v appke" : "len v portáli"}${o.dolezite ? " · ⭐ dôležitý" : ""} · ${esc(o.autor || "")}</div></div>
      <div class="pa"><button class="btn g sm2" data-a="oznam" data-id="${o.id}">Upraviť</button><button class="btn g sm2" data-a="ozKopia" data-id="${o.id}">Zopakovať</button></div></div>` };
    const sablony = [["Sviatočné otváracie hodiny", "24. 12. otvorené 8:00 – 12:00, 25. a 26. 12. zatvorené. Prajeme pokojné sviatky! 🎄"], ["Stroj mimo prevádzky", "Bežecký pás č. 3 je dočasne mimo prevádzky. Na oprave pracujeme."], ["Nová skupinová lekcia", "Od pondelka pridávame novú lekciu – prihlásiť sa môžete v appke NEXUS."]];
    return hlava("Oznamy pre členov", "Čo tu zverejníte, uvidia členovia hneď v appke NEXUS – na Domove aj v Gym sociáli.", tlac("Nový oznam", "oznam", { ic: "plus" }))
      + `<div class="kpis">${kpi("Práve v appke", cis(aktivne.length), aktivne.length ? esc(aktivne.slice(0, 2).map(o => o.nadpis).join(", ")) : "žiadny aktívny oznam")}${kpi("Naplánované", cis(L.filter(o => o.od > P.dnes).length))}${kpi("Spolu", cis(L.length))}</div>`
      + `<div class="g21"><div>${L.length ? L.map(kar).join("") : karta("Zatiaľ žiadne oznamy", prazdne("Prvý oznam vytvoríte tlačidlom „Nový oznam“ alebo zo šablóny vpravo.", "📣"))}</div>
        <div>${karta("Ako to vidia členovia", ozNahlad(aktivne[0] || { nadpis: "Vianočné otváracie hodiny", text: "24. 12. otvorené 8:00 – 12:00", typ: "hodiny" }), { sub: "Dôležité oznamy sú v appke navrchu a zvýraznené." })}
         ${karta("Rýchle šablóny", `<div class="sabl">${sablony.map(([n, t]) => `<button class="card" data-a="oznam" data-nadpis="${esc(n)}" data-text="${esc(t)}"><b>${esc(n)}</b><span class="mu sm">${esc(t)}</span></button>`).join("")}</div>`, { sub: "Kliknite, upravte a zverejnite." })}</div></div>`;
  }
};
