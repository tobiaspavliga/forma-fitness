/* ============================================================
   TURNIKETY A VSTUP (QR + NFC) – nastavenie vstupu do fitka (server/vstup.js)
   • turniket = ovládač ESP32 pri turnikete (hardware/turniket-esp32) – má vlastný kľúč
   • QR na tablet: #/turnikety/qr.<id> – celá obrazovka, kód sa mení každých 30 s (člen ho naskenuje appkou)
   • vytlačený QR: nemení sa (lacnejšie, ale dá sa odfotiť) – len ak to majiteľ povolí
   • NFC nálepky: NTAG 424 DNA (bezpečné – každé priloženie iný podpis) alebo obyčajná NTAG213
   Recepcia tu vidí stav turniketov a vie ich otvoriť, nastavenia mení len majiteľ.
   ============================================================ */
IKO.turnikety = ik('<path d="M4 21V4h4v17M8 9h12M8 13h9"/><circle cx="18" cy="5" r="2"/>');
// QR kód ako SVG (rovnaká knižnica ako v appke – ../src/vendor/qrcode.js)
function qrSvg(text, px = 260) {
  const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(), N = n + 8; let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${N} ${N}" width="${px}" height="${px}" shape-rendering="crispEdges" style="background:#fff;border-radius:12px" role="img" aria-label="QR kód vstupu"><path fill="#000" d="${d}"/></svg>`;
}
const tlink = (g, n) => `${g.appUrl}?vstup=${g.kod}.${n.id}` + (n.typ === "424" ? "&e=00000000000000000000000000000000&c=0000000000000000" : `&t=${n.kluc || "…"}`);
const kedy = t => t ? `${dmy(iso(t))} ${hm(t)}` : "zatiaľ nikdy";
// jednoduché okno s textom (bez formulára)
function info(nadpis, html) {
  const d = $("#dlg");
  d.innerHTML = `<div class="dlgf"><div class="dhd"><h3>${esc(nadpis)}</h3><button type="button" class="x" data-zavri aria-label="Zavrieť">✕</button></div><div class="duv" style="max-height:70vh;overflow:auto">${html}</div><div class="dft"><span style="flex:1"></span><button class="btn" data-zavri>Hotovo</button></div></div>`;
  $$("[data-zavri]", d).forEach(b => b.onclick = () => d.close()); d.showModal();
}

VIEWS.turnikety = {
  t: "Turnikety a vstup",
  h(prm) {
    const g = P.g, T = g.turnikety || [], N = g.nfc || [], nast = smie("nastavenia");
    if (prm?.startsWith("qr.")) { // režim tabletu pri pulte
      const t = T.find(t => t.id === prm.slice(3));
      return `<div class="tabqr"><h1>${esc(g.nazov)}</h1><p>Naskenuj appkou FORMA – <b>📷 QR pri vstupe</b></p><div id="tqr">${t ? "Načítavam…" : "Turniket neexistuje"}</div><p class="mu" id="tqrt">${t ? esc(t.n) + " · kód sa mení každých 30 sekúnd" : ""}</p><button class="btn g" data-go="turnikety">Zavrieť</button></div>`;
    }
    const tn = id => T.find(t => t.id === id)?.n || "–";
    return hlava("Turnikety a vstup", "Vstup cez QR kód a NFC – telefón člena sa preukáže podpísaným kódom, server overí permanentku a pošle turniketu príkaz „otvor“.",
      nast ? tlac("Pridať turniket", "turUpr", { cls: "g" }) + tlac("Pridať NFC nálepku", "nfcUpr") : "")
      + `<div class="g3">${karta("A) QR z appky → čítačka", `<p class="mu sm">Člen ukáže QR kód z appky čítačke na turnikete. Kód sa mení každých 30 s a je podpísaný – screenshot u kamaráta nefunguje. Ide aj bez internetu v telefóne.</p>`)}
         ${karta("B) QR pri pulte → appka", `<p class="mu sm">Na tablete pri pulte (alebo pri turnikete) svieti QR fitka, člen ho naskenuje v appke tlačidlom „QR pri vstupe“. Netreba čítačku – stačí tablet.</p>`)}
         ${karta("C) NFC nálepka", `<p class="mu sm">Člen priloží telefón k nálepke pri turnikete. Android otvorí appku sama, iPhone otvorí odkaz v Safari. Odporúčame nálepky NTAG 424 DNA – každé priloženie má iný podpis.</p>`)}</div>`
      + karta(`Turnikety <em class="cnt">${T.length}</em>`, tabulka(["Názov", "Ovládač", "QR pri pulte", ""], T.map(t => `<tr><td><b>${esc(t.n)}</b></td>
          <td>${t.online ? '<span class="pill ok">Online</span>' : `<span class="pill no">Offline</span> <small class="mu">naposledy ${kedy(t.posl)}</small>`}</td>
          <td>${t.tlac ? "tablet aj vytlačený" : "tablet (mení sa)"}</td>
          <td class="r nw">${tlac("QR na tablet", "#turnikety/qr." + t.id, { cls: "g sm2" })}${t.tlac && t.qrTlac ? tlac("Vytlačiť QR", "turTlac", { id: t.id, cls: "g sm2" }) : ""}${tlac("Otvoriť", "turOtvor", { id: t.id, cls: "sm2", title: "Otvorí turniket na diaľku (napr. pre návštevu)" })}${nast ? tlac("Ovládač", "turKluc", { id: t.id, cls: "g sm2" }) + tlac("Upraviť", "turUpr", { id: t.id, cls: "g sm2" }) : ""}</td></tr>`),
        { prazdne: nast ? "Zatiaľ žiadny turniket – pridaj prvý tlačidlom „Pridať turniket“." : "Majiteľ zatiaľ nepridal žiadny turniket." }), { sub: "Ovládač (ESP32 + relé) sa každých pár sekúnd pýta servera, či má otvoriť. Online = pripojený v poslednej minúte." })
      + karta(`NFC nálepky <em class="cnt">${N.length}</em>`, tabulka(["Názov", "Typ", "Turniket", "Posledné priloženie", ""], N.map(n => `<tr><td><b>${esc(n.n)}</b></td>
          <td>${n.typ === "424" ? '<span class="pill ok">NTAG 424 DNA</span>' : '<span class="pill wa">obyčajná</span>'}</td><td>${esc(tn(n.turniket))}</td>
          <td>${kedy(n.posl)}${n.ctr != null ? ` <small class="mu">· ${n.ctr}. priloženie</small>` : ""}</td>
          <td class="r nw">${nast ? tlac("Ako nahrať", "nfcNavod", { id: n.id, cls: "g sm2" }) + tlac("Upraviť", "nfcUpr", { id: n.id, cls: "g sm2" }) : ""}</td></tr>`),
        { prazdne: "Zatiaľ žiadna NFC nálepka." }), { sub: "Nálepka obsahuje odkaz na appku FORMA. Obyčajnú nálepku (NTAG213) sa dá skopírovať – na turniket použi NTAG 424 DNA." });
  },
  po(prm) {
    clearInterval(P.tqr);
    if (!prm?.startsWith("qr.")) return;
    const id = prm.slice(3), obnov = async () => {
      if (!$("#tqr")) return clearInterval(P.tqr);
      try { const r = await api("/api/portal/turniket-qr?id=" + encodeURIComponent(id)); $("#tqr").innerHTML = qrSvg(r.qr, Math.min(innerWidth * .8, innerHeight * .55, 520)) }
      catch (e) { $("#tqr").textContent = e.message }
    };
    obnov(); P.tqr = setInterval(obnov, 10000); // podpis platí ±90 s, obnovujeme každých 10 s
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
};

Object.assign(AKC, {
  turUpr: el => { const t = (P.g.turnikety || []).find(t => t.id === el.dataset.id) || {};
    formular(t.id ? "Upraviť turniket" : "Nový turniket", [
      { k: "n", l: "Názov", v: t.n || "", req: true, ph: "Hlavný vchod" },
      { k: "tlac", t: "check", l: "Povoliť aj vytlačený QR kód (nemení sa – dá sa odfotiť, odporúčame radšej tablet)", v: t.tlac }],
      formAkcia("turniket.ulozit", { id: t.id }), t.id ? { zmaz: () => akcia("turniket.zmazat", { id: t.id }).then(render), zmazOtazka: "Zmazať turniket? Ovládač prestane fungovať." } : {}) },
  turOtvor: async el => { if (await akcia("turniket.otvorit", { id: el.dataset.id })) render() },
  turTlac: el => { const t = P.g.turnikety.find(t => t.id === el.dataset.id), w = open("", "_blank");
    if (!w) return toast("Prehliadač zablokoval nové okno", "bad");
    w.document.write(`<!doctype html><meta charset="utf-8"><title>QR vstup</title><body style="font-family:system-ui;text-align:center;padding:40px"><h1>${esc(P.g.nazov)}</h1><p style="font-size:22px">Vstup: naskenuj appkou <b>FORMA</b> → 📷 QR pri vstupe</p>${qrSvg(t.qrTlac, 420)}<p>${esc(t.n)}</p><script>print()<\/script>`); w.document.close() },
  turKluc: el => { const t = P.g.turnikety.find(t => t.id === el.dataset.id), srv = location.origin;
    info("Ovládač turniketu – " + t.n, `<p>Tieto údaje nahraj do ovládača (súbor <code>hardware/turniket-esp32/turniket-esp32.ino</code>):</p>
      <pre class="kod" style="white-space:pre-wrap;user-select:all">SERVER = "${esc(srv)}"\nKLUC   = "${esc(t.kluc)}"</pre>
      <p class="mu sm">Kľúč nikomu neposielaj – kto ho má, vie otvárať turniket. Ak unikne, vygeneruj nový (starý prestane platiť).</p>
      <p><b>Zapojenie:</b> ESP32 → relé → vstup „otvoriť“ (suchý kontakt) na riadiacej doske turniketu. Čítačka QR (napr. GM861S) na UART2 (RX 16, TX 17).</p>
      <p><b>Bez hardvéru:</b> simulátor v počítači <code>node scripts/turniket-sim.js ${esc(srv)} ${esc(t.kluc)}</code> – vypisuje „OTVOR“ a dá sa doň vložiť QR člena.</p>
      <p>${tlac("Vygenerovať nový kľúč", "turNovy", { id: t.id, cls: "g dng" })}</p>`) },
  turNovy: async el => { if (await potvrd("Vygenerovať nový kľúč? Ovládač treba potom nahrať znova.")) { $("#dlg").close(); await akcia("turniket.kluc", { id: el.dataset.id }); render() } },
  nfcUpr: el => { const n = (P.g.nfc || []).find(n => n.id === el.dataset.id) || {}, T = P.g.turnikety || [];
    if (!T.length) return toast("Najprv pridaj turniket", "bad");
    formular(n.id ? "Upraviť NFC nálepku" : "Nová NFC nálepka", [
      { k: "n", l: "Názov", v: n.n || "", req: true, ph: "Turniket – vľavo" },
      { k: "typ", l: "Typ nálepky", t: "select", v: n.typ || "424", o: [["424", "NTAG 424 DNA (bezpečná – odporúčame)"], ["url", "Obyčajná NTAG213/215 (dá sa skopírovať)"]] },
      { k: "turniket", l: "Otvorí turniket", t: "select", v: n.turniket || T[0].id, o: T.map(t => [t.id, t.n]) }],
      async v => { await formAkcia("nfc.ulozit", { id: n.id })(v) }, n.id ? { zmaz: () => akcia("nfc.zmazat", { id: n.id }).then(render) } : {}) },
  nfcNavod: el => { const n = P.g.nfc.find(n => n.id === el.dataset.id), u = tlink(P.g, n);
    info("Ako nahrať nálepku – " + n.n, n.typ === "424"
      ? `<ol><li>Stiahni appku <b>NXP TagWriter</b> (Android) alebo program <b>NXP TagXplorer</b> (počítač + USB čítačka).</li>
          <li>Zapíš na nálepku odkaz (NDEF – URL):<pre class="kod" style="white-space:pre-wrap;user-select:all">${esc(u)}</pre></li>
          <li>Zapni <b>SDM / SUN</b> (Secure Dynamic Messaging): zrkadlenie <b>zašifrovaných PICC dát</b> (UID + počítadlo) na miesto 32 núl za <code>e=</code> a <b>SDM MAC</b> na miesto 16 núl za <code>c=</code> (MAC zo začiatku po c=, teda prázdny vstup – SDMMACInputOffset = SDMMACOffset).</li>
          <li>Ako kľúč pre SDM Meta Read aj SDM File Read zvoľ <b>kľúč č. 1</b> a nastav ho na:<pre class="kod" style="user-select:all">${esc(n.kluc)}</pre>Hlavný kľúč č. 0 zmeň na vlastný tajný – inak by nálepku mohol ktokoľvek prepísať.</li>
          <li>Prilož telefón s appkou FORMA – v portáli uvidíš „1. priloženie“. Nálepka sa tým naučí aj svoje UID.</li></ol>`
      : `<ol><li>V appke <b>NXP TagWriter</b> (alebo inej) zapíš na nálepku odkaz (NDEF – URL):<pre class="kod" style="white-space:pre-wrap;user-select:all">${esc(u)}</pre></li><li>Nálepku zamkni proti prepisu (Lock).</li></ol><p class="bad sm">Obyčajná nálepka má stále rovnaký odkaz – kto si ho skopíruje, môže ho použiť znova. Turniket pustí len člena s platnou permanentkou a podpisom z appky, ale na bezpečný vstup použi NTAG 424 DNA.</p>`) }
});
