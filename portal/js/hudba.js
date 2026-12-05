/* ============================================================
   HUDBA VO FITKU – aby fitko púšťalo dobrú hudbu
   - odporúčané playlisty Spotify podľa zóny a času (id overené cez Spotify oEmbed 5. 12. 2026)
   - vlastná knižnica fitka (odkaz zo Spotify), plán hudby počas dňa → „Teraz hrá“
   - prehrávač Spotify (embed) sa načíta až so súhlasom (cookie lišta) – Spotify môže nastaviť cookies
   - LICENCIE: verejné prehrávanie v prevádzke potrebuje licencie SOZA a SLOVGRAM; Spotify je podľa
     svojich podmienok na osobné použitie → portál to pripomína a stráži platnosť licencií
   ============================================================ */
const ZONY = { hlavna: "Celý deň", rano: "Ráno", spicka: "Špička", sila: "Silová zóna", kardio: "Kardio", lekcie: "Skupinové lekcie", joga: "Jóga a strečing", recepcia: "Recepcia a bar", vecer: "Večer" };
const SP_TIP = [["37i9dQZF1DXdxcBWuJkbcy", "Gym Hits", "hlavna", "Mix hitov, ktoré poznajú všetci"], ["37i9dQZF1DX76Wlfdnj7AP", "Beast Mode", "sila", "Hip-hop a rap na ťažké série"],
  ["37i9dQZF1DWUVpAXiEPK8P", "Power Workout", "spicka", "EDM a pop s energiou do špičky"], ["37i9dQZF1DWSJHnPb1f0X3", "Cardio", "kardio", "Rýchle tempo na pásy a bicykle"],
  ["37i9dQZF1DX70RN3TfWWJh", "Workout", "rano", "Pozitívna energia na ráno"], ["37i9dQZF1DX4eRPd9frC1m", "Hype", "vecer", "Hip-hop na večer"],
  ["37i9dQZF1DX5gQonLbZD9s", "Pumped Pop", "lekcie", "Pop na skupinové lekcie"], ["37i9dQZF1DXaXB8fQg7xif", "Dance Party", "lekcie", "Tanečné lekcie a zumba"],
  ["37i9dQZF1DWXRqgorJj26U", "Rock Classics", "sila", "Rock do posilňovne"], ["37i9dQZF1DX9uKNf5jGX6m", "Yoga & Meditation", "joga", "Pokojná hudba na jógu a strečing"],
  ["37i9dQZF1DX1s9knjP51Oa", "calm vibes", "recepcia", "Pokojná hudba na recepciu a bar"]];
const spOdkaz = p => `https://open.spotify.com/${p.typ || "playlist"}/${p.sid}`;
// prehrávač Spotify – len so súhlasom; bez neho tlačidlo, ktoré súhlas udelí
const spPrehravac = p => suhlas("spotify")
  ? `<iframe class="spf" title="Spotify – ${esc(p.n)}" src="https://open.spotify.com/embed/${p.typ || "playlist"}/${p.sid}?theme=0" height="352" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`
  : `<div class="spn"><b>🎵 ${esc(p.n)}</b><p class="mu sm">Prehrávač Spotify sa načíta až s vaším súhlasom – Spotify môže nastaviť vlastné cookies.</p><div class="pa"><button class="btn" data-a="povolit" data-v="spotify">Povoliť prehrávač Spotify</button><a class="btn g" href="${spOdkaz(p)}" target="_blank" rel="noopener">Otvoriť v Spotify</a></div></div>`;
// čo má hrať teraz podľa plánu (inak prvý playlist v knižnici)
function terazHra() {
  const H = P.g.hudba || { playlisty: [], plan: [] }, t = new Date().toTimeString().slice(0, 5);
  const b = H.plan.find(x => x.od <= t && x.do > t), id = P.hudbaHra || b?.p;
  return { p: H.playlisty.find(x => x.id === id) || H.playlisty[0], blok: b };
}
const licStav = l => !l?.cislo ? ["Chýba", "no"] : l.do && l.do < P.dnes ? ["Neplatná", "no"] : l.do && l.do <= plusDni(P.dnes, 30) ? ["Končí do 30 dní", "wa"] : ["Platná", "ok"];
AKC.hudPridat = el => akcia("hudba.pridat", { url: "https://open.spotify.com/playlist/" + el.dataset.sid, n: el.dataset.n, zona: el.dataset.z });
AKC.hudVlastny = () => formular("Pridať playlist zo Spotify", [{ k: "url", l: "Odkaz na playlist", req: true, ph: "https://open.spotify.com/playlist/…", pomoc: "V Spotify: Zdieľať → Kopírovať odkaz na playlist." }, { k: "n", l: "Názov", ph: "napr. Ranný mix", pol: 1 }, { k: "zona", l: "Kde a kedy hrá", t: "select", o: Object.entries(ZONY), pol: 1 }], formAkcia("hudba.pridat"));
AKC.hudZmaz = async el => { if (await potvrd("Odobrať playlist z knižnice fitka?", "Odobrať")) akcia("hudba.zmazat", { id: el.dataset.id }) };
AKC.hudHraj = el => { P.hudbaHra = el.dataset.id; render(); scrollTo({ top: 0, behavior: "smooth" }) };
AKC.hudPlan = () => {
  const H = P.g.hudba, L = H.playlisty; if (!L.length) return toast("Najprv pridajte do knižnice aspoň jeden playlist", "bad");
  const riadky = (H.plan.length ? H.plan : []).concat(Array(Math.max(0, 6 - H.plan.length)).fill({ od: "", do: "", p: "" })).slice(0, 6);
  const d = $("#dlg");
  d.innerHTML = `<form class="dlgf" id="hpF"><div class="dhd"><h3>Plán hudby počas dňa</h3><button type="button" class="x" data-zavri aria-label="Zavrieť">✕</button></div><p class="mu sm">V ktorom čase hrá ktorý playlist. Prázdne riadky sa neuložia.</p>
    ${riadky.map((r, i) => `<div class="hpr"><input type="time" value="${r.od}" data-hp="od" aria-label="Od"><input type="time" value="${r.do}" data-hp="do" aria-label="Do"><select data-hp="p" aria-label="Playlist"><option value="">– nič –</option>${L.map(p => `<option value="${p.id}" ${p.id === r.p ? "selected" : ""}>${esc(p.n)}</option>`).join("")}</select></div>`).join("")}
    <div class="fchyba" role="alert"></div><div class="dft"><button type="button" class="btn g" id="hpN">Navrhnúť podľa zón</button><span style="flex:1"></span><button type="button" class="btn g" data-zavri>Zrušiť</button><button class="btn">Uložiť plán</button></div></form>`;
  $$("[data-zavri]", d).forEach(b => b.onclick = () => d.close());
  $("#hpN").onclick = () => { // návrh: ráno, cez deň, špička, večer podľa zón playlistov v knižnici
    // každý blok skúša zóny v poradí a radšej playlist, ktorý ešte nehrá – aby plán nebol celý deň rovnaký
    const pouz = new Set(), z = (...zony) => { const p = zony.map(k => L.find(p => p.zona === k && !pouz.has(p.id))).find(Boolean) || L.find(p => !pouz.has(p.id)) || zony.map(k => L.find(p => p.zona === k)).find(Boolean) || L[0]; pouz.add(p.id); return p.id };
    const N = [["06:00", "09:00", z("rano", "kardio", "hlavna")], ["09:00", "16:00", z("hlavna", "rano", "sila")], ["16:00", "20:00", z("spicka", "sila", "kardio", "hlavna")], ["20:00", "22:00", z("vecer", "sila", "hlavna")]];
    $$(".hpr", d).forEach((r, i) => { const n = N[i] || ["", "", ""]; $("[data-hp=od]", r).value = n[0]; $("[data-hp=do]", r).value = n[1]; $("[data-hp=p]", r).value = n[2] });
  };
  $("#hpF").onsubmit = async e => { e.preventDefault(); const plan = $$(".hpr", d).map(r => ({ od: $("[data-hp=od]", r).value, do: $("[data-hp=do]", r).value, p: $("[data-hp=p]", r).value })).filter(x => x.od && x.do && x.p);
    try { await formAkcia("hudba.plan")({ plan }); d.close() } catch (err) { $(".fchyba", d).textContent = err.message } };
  d.showModal();
};
AKC.hudLic = () => { const l = P.g.hudba.licencie || {}; formular("Licencie na hudbu", [{ k: "soza", l: "SOZA – číslo licenčnej zmluvy", v: l.soza?.cislo, pol: 1 }, { k: "sozaDo", l: "Platí do", t: "date", v: l.soza?.do, pol: 1 }, { k: "slovgram", l: "SLOVGRAM – číslo zmluvy", v: l.slovgram?.cislo, pol: 1 }, { k: "slovgramDo", l: "Platí do", t: "date", v: l.slovgram?.do, pol: 1 }, { k: "sluzba", l: "Hudobná služba pre firmy (ak ju používate)", v: l.sluzba, ph: "napr. názov služby a číslo zmluvy" }],
  formAkcia("hudba.licencie"), { uvod: "SOZA chráni autorov hudby, SLOVGRAM výkonných umelcov a výrobcov nahrávok. Na verejné prehrávanie vo fitku treba licencie od oboch – poplatok závisí od plochy a typu prevádzky." }) };
VIEWS.hudba = {
  t: "Hudba",
  h() {
    const H = P.g.hudba || { playlisty: [], plan: [], licencie: {} }, { p, blok } = terazHra(), lic = H.licencie || {}, [s1, c1] = licStav(lic.soza), [s2, c2] = licStav(lic.slovgram), maL = c1 !== "no" && c2 !== "no";
    const vKniznici = new Set(H.playlisty.map(x => x.sid));
    return hlava("Hudba vo fitku", "Dobrá hudba = lepší tréning. Vyberte playlisty zo Spotify, naplánujte ich na časť dňa a majte v poriadku licencie.", tlac("Plán počas dňa", "hudPlan", { cls: "g" }) + tlac("Pridať playlist", "hudVlastny", { ic: "plus" }))
      + (maL ? "" : `<div class="card banner no">${IKO.pozor}<div><b>Licencie na verejné prehrávanie hudby</b><p class="mu sm">Púšťať hudbu vo fitku môžete len s licenciou SOZA a SLOVGRAM. Spotify je podľa svojich podmienok len na osobné použitie – v prevádzke použite hudobnú službu, ktorej podmienky dovoľujú prehrávanie pre zákazníkov (overte, či licencia pokrýva Slovensko).</p></div>${tlac("Doplniť licencie", "hudLic")}</div>`)
      + `<div class="g21">${karta(`🎧 Teraz hrá${blok ? ` <span class="pill in">${blok.od}–${blok.do}</span>` : ""}`, p ? spPrehravac(p) + `<p class="mu sm">${esc(ZONY[p.zona] || "")}${blok ? " · podľa plánu" : " · plán na túto hodinu nie je"} · <a href="${spOdkaz(p)}" target="_blank" rel="noopener">Otvoriť v Spotify</a></p>` : prazdne("Knižnica je prázdna. Pridajte odporúčaný playlist nižšie.", "🎵"))}
        <div>${karta("Licencie", `<ul class="lst"><li><span>SOZA (autori)<small class="mu">${esc(lic.soza?.cislo || "nevyplnené")}${lic.soza?.do ? " · do " + dmy(lic.soza.do) : ""}</small></span><span class="pill ${c1}">${s1}</span></li><li><span>SLOVGRAM (umelci a nahrávky)<small class="mu">${esc(lic.slovgram?.cislo || "nevyplnené")}${lic.slovgram?.do ? " · do " + dmy(lic.slovgram.do) : ""}</small></span><span class="pill ${c2}">${s2}</span></li>${lic.sluzba ? `<li><span>Hudobná služba<small class="mu">${esc(lic.sluzba)}</small></span></li>` : ""}</ul>`, { r: tlac("Upraviť", "hudLic", { cls: "g sm2" }), sub: "Asistent vás upozorní 30 dní pred koncom platnosti." })}
         ${karta("Plán počas dňa", H.plan.length ? `<ul class="lst">${H.plan.map(x => `<li><span>${x.od} – ${x.do}<small class="mu">${esc(H.playlisty.find(p => p.id === x.p)?.n || "?")}</small></span></li>`).join("")}</ul>` : '<p class="mu sm">Zatiaľ bez plánu – nastavte, kedy hrá ktorý playlist (ráno pokojnejšie, v špičke energia).</p>', { r: tlac("Upraviť", "hudPlan", { cls: "g sm2" }) })}</div></div>`
      + karta(`Knižnica fitka <em class="cnt">${H.playlisty.length}</em>`, H.playlisty.length ? `<div class="spl">${H.playlisty.map(x => `<div class="card spk ${p?.id === x.id ? "on" : ""}"><b>${esc(x.n)}</b><span class="mu sm">${esc(ZONY[x.zona] || "")}</span><div class="pa"><button class="btn sm2" data-a="hudHraj" data-id="${x.id}">▶ Prehrať</button><a class="btn g sm2" href="${spOdkaz(x)}" target="_blank" rel="noopener">Spotify</a><button class="xb" data-a="hudZmaz" data-id="${x.id}" aria-label="Odobrať">✕</button></div></div>`).join("")}</div>` : prazdne("Zatiaľ prázdna.", "📚"))
      + karta("Odporúčané playlisty", `<div class="spl">${SP_TIP.map(([sid, n, z, popis]) => `<div class="card spk"><b>${esc(n)}</b><span class="pill in">${ZONY[z]}</span><span class="mu sm">${esc(popis)}</span><div class="pa">${vKniznici.has(sid) ? '<span class="pill ok">V knižnici</span>' : `<button class="btn g sm2" data-a="hudPridat" data-sid="${sid}" data-n="${esc(n)}" data-z="${z}">${IKO.plus}Pridať</button>`}<a class="btn g sm2" href="https://open.spotify.com/playlist/${sid}" target="_blank" rel="noopener">Vypočuť</a></div></div>`).join("")}</div>`, { sub: "Oficiálne playlisty Spotify, ktoré fitká púšťajú najčastejšie. Pridajte ich do knižnice a naplánujte." })
      + karta("Tipy na dobrú hudbu", `<ul class="lst calc">${[["Tempo", "Kardio 120–140 BPM, silový tréning hip-hop alebo rock, jóga a strečing pod 90 BPM."], ["Čas dňa", "Ráno pozitívna energia, v špičke (16–20 h) najviac energie, večer hip-hop alebo chill."], ["Hlasitosť", "Hudba nesmie prekričať trénera ani recepciu. Zamestnanci sú tam celú smenu – pri 80 dB a viac treba riešiť ochranu sluchu (nariadenie vlády č. 115/2006 Z. z.)."], ["Bez explicitných textov", "Na lekcie s deťmi a ráno vyberajte „clean“ verzie piesní."]].map(([a, b]) => `<li><span>${a}<small class="mu">${b}</small></span></li>`).join("")}</ul>`);
  }
};
document.addEventListener("forma-suhlas", () => { if (P.g && (trasa()[0] || "") === "hudba") render() }); // po súhlase hneď ukáž prehrávač
