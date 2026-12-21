/* ============================================================
   GYM SOCIÁL – JADRO (spoločné pre server aj ukážku v prehliadači)
   Čisté funkcie bez súborov a siete: dostanú dáta D = {users, posts, dm} a požiadavku b.
   • server/social.js ich volá s dátami zo súboru server/data/social.json
   • ukážka (ukazka.html, src/ukazka-api.js) s dátami v pamäti prehliadača
   ============================================================ */
(function () {
const VO_FITKU = 2 * 36e5;                                     // „vo fitku“ ešte 2 hodiny po vstupe turniketom
const s = (x, n) => String(x ?? "").trim().slice(0, n);       // orezaný text
const chyba = (msg, code) => Object.assign(new Error(msg), { code });
const kluc = (a, b) => [a, b].sort().join("|");              // konverzácia dvoch ľudí
// obrázok: len zmenšená fotka z appky (JPEG do 1,5 MB) alebo https odkaz (profilovka z Google/Supabase)
const obr = x => typeof x == "string" && (/^data:image\/jpeg;base64,[\w+/=]+$/.test(x) && x.length < 2e6 || /^https:\/\/\S+$/.test(x) && x.length < 600) ? x : "";


/* --- súkromie a správy ---
   priv = súkromný účet (predvolene áno): split, tréningy, príspevky, zoznam sledovaných a „vo fitku“ vidia len ľudia,
   s ktorými sa sledujem navzájom; pri verejnom účte každý v appke.
   Písať môže každý každému. Kým príjemca neodpíše alebo odosielateľa nesleduje, dostane od neho najviac ZIAD správ (žiadosť o správu). */
const ZIAD = 3;
const je = (d, id) => Object.prototype.hasOwnProperty.call(d.users, id);
const sleduje = (d, a, b) => je(d, a) && d.users[a].fol.includes(b);
const blok = (d, a, b) => je(d, a) && (d.users[a].blok || []).includes(b);          // a zablokoval b
const vidi = (d, me, id) => { const u = je(d, id) && d.users[id]; // smie me vidieť obsah profilu id?
  return !!u && (id == me || !!u.fitko || !blok(d, id, me) && !blok(d, me, id) && (u.priv === false || sleduje(d, me, id) && sleduje(d, id, me))); };
const prijal = (d, me, od, L) => sleduje(d, me, od) || L.some(x => x.f == me);       // prijal me konverzáciu od človeka od?

/* obrázky sa neposielajú dookola: appka v poli mam povie, ktoré už má (id~značka obrázka), a server namiesto nich pošle "=" */
const zn = img => img.length.toString(36) + img.slice(-8, -2);
function bezObr(r, mam) {
  if (!Array.isArray(mam)) return r;
  const M = new Set(mam); for (const x of [...r.users, ...r.feed]) if (x.img?.startsWith("data:") && M.has(x.id + "~" + zn(x.img))) x.img = "=";
  return r;
}
const NAL = /^[a-z0-9-]{1,24}$/;                                                       // id nálepky (src/nalepky.js)

/* stav pre používateľa me: ľudia, feed (ja + koho sledujem + oznamy fitka), moje správy */
function stav(d, me, kto) {
  const M = d.users[me];
  const iF = id => M.fol.includes(id), fM = id => sleduje(d, id, me), mut = id => vidi(d, me, id);
  const fl = id => Object.values(d.users).filter(u => u.fol.includes(id)).map(u => u.id); // kto ho sleduje
  const pub = u => ({ id: u.id, n: u.n, u: u.u, img: u.img || "", fitko: !!u.fitko,
    gym: mut(u.id) && Date.now() - (u.gymTs || 0) < VO_FITKU, note: u.id == me || iF(u.id) && mut(u.id) ? u.note || "" : "", fme: fM(u.id),
    priv: u.priv !== false, otv: mut(u.id), ...(u.id == me ? { folT: u.folT || 0, blok: u.blok || [], cit: u.cit || {} } : {}), // otv = jeho obsah vidím
    np: d.posts.filter(p => p.uid == u.id && p.img).length,
    nfo: u.fol.length, nfl: fl(u.id).length, st: u.st || null,          // štatistiky profilu sú verejné
    ...(mut(u.id) ? { fol: u.fol, fl: fl(u.id), split: u.split || null, tr: u.tr || [], sx: u.sx || null, hi: u.hi || [], hf: u.hf || [] } : { fol: [], fl: [] }) });
  const vidim = new Set([me, "fitko", ...M.fol, kto].filter(id => id && vidi(d, me, id))); // kto = práve otvorený (verejný) profil
  const feed = d.posts.filter(p => vidim.has(p.uid)).sort((a, b) => b.ts - a.ts).slice(0, 100).map(p => ({ ...p,
    liked: p.likes.includes(me), likes: p.likes.length, lb: p.likes.find(x => x != me && iF(x)) || "",
    cm: p.cm.map(c => ({ ...c, liked: c.likes.includes(me), likes: c.likes.length })) }));
  const dm = {}, cit = {}; // cit = dokedy si druhý prečítal môj chat („Videné“)
  for (const k in d.dm) { const [a, b] = k.split("|"); if (a != me && b != me) continue;
    const on = a == me ? b : a, L = d.dm[k]; if (blok(d, me, on)) continue;
    let c = 0; const ok = prijal(d, me, on, L);                                        // neprijatá žiadosť = len prvé správy
    dm[on] = L.filter(x => x.f == me || ok || c++ < ZIAD).map(x => ({ m: x.f == me ? 1 : 0, t: x.t, ts: x.ts, p: x.p, s: x.s, o: x.o, h: (x.h || []).length || undefined }));
    if (ok && je(d, on)) cit[on] = d.users[on].cit?.[me] || 0; }
  return { me: pub(M), users: Object.values(d.users).filter(u => u.id != me && !blok(d, u.id, me)).map(pub), feed, dm, cit };
}

/* je prezývka voľná? + návrhy podobných voľných prezývok (z prezývky a mena, bez náhodných dlhých čísel) */
const PREZ = /^[a-z0-9._]{3,24}$/;
const bezDiak = x => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9._ ]/g, "");
function prezyvka(d, me, b) {
  const u = bezDiak(b.u).replace(/\s/g, ""), obsad = x => Object.values(d.users).some(y => y.id != me && y.u == x);
  if (!PREZ.test(u)) return { volna: false, zla: true, navrhy: [] };
  const [m = "", ...pr] = bezDiak(b.n).split(/\s+/).filter(Boolean), p = pr.join("");
  // základ bez čísla a bez fitness koncovky na konci (z „marek.fit7“ je „marek“), nech nevznikne „marek.fit.fit“; rok „26“
  const z = u.replace(/[._]?\d+$/, "").replace(/^the[._]/, "").replace(/[._](fit|gym|lifts|sk|official)$/, "") || u, r = String(new Date().getFullYear()).slice(2);
  const mp = m && p ? [m + "." + p, m + "_" + p, m[0] + "." + p, m + "." + p + ".fit"] : [];  // z mena a priezviska
  const kand = [mp[0], z + ".fit", mp[2], z + "_gym", z + ".lifts", mp[1], "the." + z, mp[3], z + "." + r, z + "_" + r, z + ".sk", z + "_official"];
  for (let i = 2; i < 100; i++) kand.push(z + i);                    // posledná možnosť: krátke číslo
  const navrhy = [...new Set(kand)].filter(x => x && PREZ.test(x) && x != u && !obsad(x)).slice(0, 4);
  return { volna: !obsad(u), navrhy };
}

// splity na skopírovanie {názov: [[cvik, série, zahrievacie, drop, min. kardia], …]} – max. 12 splitov po 30 cvikov
const cislo = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
const splity = x => x && typeof x == "object" ? Object.fromEntries(Object.entries(x).slice(0, 12).map(([k, L]) =>
  [s(k, 30), (Array.isArray(L) ? L : []).slice(0, 30).map(e => [s(e?.[0], 60), cislo(e?.[1], 20), cislo(e?.[2], 10), cislo(e?.[3], 10), cislo(e?.[4], 300)]).filter(e => e[0])]).filter(([k]) => k)) : null;
/* história pre kamarátov (len pri vzájomnom sledovaní, ako split a tréningy):
   hi = posledných 30 tréningov {d dátum, n názov, m min, kg spolu, sr sérií, pr rekordov, x: [[cvik, série, najťažšie kg, opak.]]}
   hf = posledných 14 dní stravy {d, k kcal, p, s, f, j: [[jedlo dňa, názov, kcal]]} – všetko orezané na rozumnú veľkosť */
const desat = (v, max) => Math.max(0, Math.min(max, Math.round((+v || 0) * 10) / 10));
const jeDat = d => /^\d{4}-\d\d-\d\d$/.test(d);
const histTr = x => Array.isArray(x) ? x.slice(0, 30).filter(t => t && typeof t == "object" && jeDat(t.d)).map(t => ({ d: t.d, n: s(t.n, 30), m: cislo(t.m, 600),
  kg: cislo(t.kg, 1e6), sr: cislo(t.sr, 300), pr: cislo(t.pr, 50),
  x: (Array.isArray(t.x) ? t.x : []).slice(0, 15).map(e => [s(e?.[0], 60), cislo(e?.[1], 50), desat(e?.[2], 1000), cislo(e?.[3], 200)]).filter(e => e[0]) })) : [];
const histStr = x => Array.isArray(x) ? x.slice(0, 14).filter(t => t && typeof t == "object" && jeDat(t.d)).map(t => ({ d: t.d, k: cislo(t.k, 2e4),
  p: cislo(t.p, 2000), s: cislo(t.s, 3000), f: cislo(t.f, 2000),
  j: (Array.isArray(t.j) ? t.j : []).slice(0, 25).map(e => [s(e?.[0], 20), s(e?.[1], 60), cislo(e?.[2], 1e4)]).filter(e => e[1]) })) : [];
// štatistiky profilu {h hodiny v gyme, n tréningov, kg zdvihnutých} – len rozumné čísla
const cislaSt = x => { const c = (v, max) => Math.max(0, Math.min(max, Math.round((+v || 0) * 10) / 10));
  return x && typeof x == "object" ? { h: c(x.h, 1e5), n: Math.round(c(x.n, 1e5)), kg: Math.round(c(x.kg, 1e9)) } : null; };
function akcia(d, b) {
  const me = s(b.me, 64);
  if (!/^[\w-]{5,64}$/.test(me)) throw chyba("Chýba používateľ", 400);
  if (b.op == "prezyvka") return prezyvka(d, me, b);          // kontrola pred uložením (aj počas úvodnej obrazovky)
  if (b.op == "zmaz") {                                      // zmazanie účtu: profil, príspevky, komentáre, lajky, sledovania, blokovania a správy
    if (!je(d, me)) return { zmazany: true };
    if (d.users[me].fitko) throw chyba("Účet fitka sa takto zmazať nedá", 403);
    const prec = ["social:u:" + me];                          // riadky, ktoré server zmaže aj v Supabase (server/social.js – d.zmaz)
    delete d.users[me];
    for (let i = d.posts.length; i--;) if (d.posts[i].uid == me) d.posts.splice(i, 1);
    const bez = L => { for (let i = L.length; i--;) if (L[i] == me) L.splice(i, 1) };
    for (const p of d.posts) { bez(p.likes); for (let i = p.cm.length; i--;) if (p.cm[i].uid == me) p.cm.splice(i, 1); else bez(p.cm[i].likes) }
    for (const u of Object.values(d.users)) { if (u.fol.includes(me)) { bez(u.fol); u.folT = Date.now() } if (u.blok) bez(u.blok); if (u.cit) delete u.cit[me] }
    for (const k in d.dm) if (k.split("|").includes(me)) { for (const x of d.dm[k]) if (x.o) prec.push("socfoto:" + x.o); delete d.dm[k]; prec.push("social:d:" + k) }
    (d.zmaz ??= []).push(...prec);
    return { zmazany: true };
  }
  let M = je(d, me) ? d.users[me] : undefined;
  if (b.op == "profil") {                                    // založenie / úprava môjho profilu
    M ??= d.users[me] = { id: me, fol: [] };
    if (!M.fitko) {
      let u = s(b.u, 24).toLowerCase().replace(/[^a-z0-9._]/g, "") || "clen";
      while (Object.values(d.users).some(x => x.id != me && x.u == u)) u += Math.floor(Math.random() * 10); // prezývka musí byť jedinečná
      Object.assign(M, { n: s(b.n, 40) || u, u, img: obr(b.img), note: s(b.note, 60),
        split: b.split && typeof b.split == "object" ? Object.fromEntries(Object.entries(b.split).slice(0, 7).map(([k, v]) => [s(k, 3), s(v, 30)])) : null,
        priv: b.priv !== false,
        tr: Array.isArray(b.tr) ? b.tr.slice(0, 5).map(t => [s(t[0], 20), s(t[1], 30), s(t[2], 60)]) : [],
        st: cislaSt(b.st), sx: splity(b.sx), hi: histTr(b.hi), hf: histStr(b.hf) });
    }
    obnov(d, me, M, b.kam);
    if (b.vstup) M.gymTs = Date.now();                       // pípnutie turniketu
  } else if (!M) throw chyba("Profil neexistuje", 404);
  else if (b.op == "fol") {                                   // sledovať / prestať sledovať
    const id = s(b.id, 64);
    if (id == me || !je(d, id) && !M.fol.includes(id) || blok(d, id, me)) throw chyba("Neznámy používateľ", 404);
    const chce = typeof b.on == "boolean" ? b.on : !M.fol.includes(id);    // on = čo chcem; opakovaná požiadavka tak sledovanie nezruší
    M.fol = [...M.fol.filter(x => x != id), ...(chce ? [id] : [])]; M.folT = Date.now();
    if (M.fol.includes(id)) M.blok = (M.blok || []).filter(x => x != id);
  } else if (b.op == "blok") {                                // zablokovať / odblokovať (zruší sledovanie oboma smermi)
    const id = s(b.id, 64); if (!je(d, id) || id == me || d.users[id].fitko) throw chyba("Neznámy používateľ", 404);
    const bol = blok(d, me, id); M.blok = bol ? M.blok.filter(x => x != id) : [...(M.blok || []), id]; M.folT = Date.now();
    if (!bol) { M.fol = M.fol.filter(x => x != id); const U = d.users[id]; if (U.fol.includes(me)) { U.fol = U.fol.filter(x => x != me); U.folT = Date.now(); } }
  } else if (b.op == "obnov") {                               // záloha z telefónu po výpadku servera
    obnov(d, me, M, b.kam);
  } else if (b.op == "post" || b.op == "oznam") {             // nový príspevok; oznam = príspevok fitka (z portálu majiteľa)
    if (b.op == "oznam" && me != "fitko") throw chyba("Oznamy píše len fitko", 403); // ostrá verzia: overí sa prihlásenie majiteľa
    const txt = s(b.txt, b.op == "oznam" ? 500 : 200), img = obr(b.img), uid = me;
    if (b.op == "post" ? !img : !txt) throw chyba(b.op == "post" ? "Príspevok musí mať fotku" : "Napíš text oznamu", 400); // text bez fotky = poznámka
    d.posts.push({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), uid, txt, w: s(b.w, 40), img, ts: Date.now(), likes: [], cm: [], sh: 0 });
  } else if (b.op == "msg") {                                 // správa – komukoľvek (neznámemu najviac ZIAD správ, kým neodpíše)
    const to = s(b.id, 64), nal = NAL.test(b.s || "") ? b.s : undefined, foto = obr(b.img).startsWith("data:") ? b.img : "";
    const t = s(b.t, 500) || (foto ? "📷 Fotka" : nal ? "Nálepka" : "");       // text vidí aj staršia verzia appky
    if (b.img && (!foto || foto.length > 9e5)) throw chyba("Fotku sa nepodarilo spracovať – skús inú", 400);
    if (!t) throw chyba("Napíš správu", 400);
    if (!/^[\w-]{2,64}$/.test(to) || to == me || to == "fitko" || !je(d, to) && !M.fol.includes(to)) throw chyba("Neznámy používateľ", 404); // kamarát po výpadku servera: správa naňho počká
    if (blok(d, me, to)) throw chyba("Tohto človeka máš zablokovaného", 403);
    if (blok(d, to, me)) throw chyba("Tomuto človeku nemôžeš písať", 403);
    const L = d.dm[kluc(me, to)] ??= [];
    if (je(d, to) && !prijal(d, to, me, L) && L.filter(x => x.f == me).length >= ZIAD) throw chyba("Kým ti neodpíše alebo ťa nezačne sledovať, môžeš poslať najviac " + ZIAD + " správy", 403);
    if (foto && je(d, to) && !prijal(d, to, me, L)) throw chyba("Fotku môžeš poslať, až keď ti odpíše alebo ťa začne sledovať", 403);
    const o = foto ? "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) : undefined;
    if (o) (d.foto ??= {})[o] = { k: kluc(me, to), img: foto };         // fotka je uložená zvlášť, v správe je len jej id
    L.push({ f: me, t, ts: Math.max(Date.now(), (L.at(-1)?.ts || 0) + 1), p: s(b.p, 40) || undefined, s: nal, o });
    (M.cit ??= {})[to] = Date.now();
    const p = b.p && d.posts.find(p => p.id == b.p); if (p) p.sh++;   // zdieľaný príspevok
  } else if (b.op == "cit") {                                 // prečítal som si chat s človekom id
    const id = s(b.id, 64); if (d.dm[kluc(me, id)]) (M.cit ??= {})[id] = Date.now();
  } else if (b.op == "srdce") {                               // ❤️ na správu (dvojité ťuknutie); ts = čas správy, m = 1 moja
    const id = s(b.id, 64), x = (d.dm[kluc(me, id)] || []).find(x => x.ts == b.ts && (x.f == me) == !!b.m); if (!x) throw chyba("Správa už neexistuje", 404);
    x.h = (x.h || []).includes(me) ? x.h.filter(y => y != me) : [...(x.h || []), me];
  } else if (b.op == "foto") {                                // ukážka v prehliadači; na serveri ju vybaví server/social.js
    const v = d.foto?.[b.o]; return { img: v && v.k.split("|").includes(me) ? v.img : "" };
  } else if (b.op != "stav") {                                // akcie s príspevkom
    const p = d.posts.find(p => p.id == b.id);
    if (!p || p.uid != me && !vidi(d, me, p.uid)) throw chyba("Príspevok už neexistuje", 404);
    const prepni = (L, x) => L.includes(x) ? L.splice(L.indexOf(x), 1) : L.push(x);
    if (b.op == "pdel") { if (p.uid != me) throw chyba("Nie je to tvoj príspevok", 403); d.posts.splice(d.posts.indexOf(p), 1); }
    else if (b.op == "like") prepni(p.likes, me);
    else if (b.op == "cm") { const t = s(b.t, 200); if (t) p.cm.push({ uid: me, t, ts: Date.now(), likes: [] }); }
    else if (b.op == "cml") { const c = p.cm[+b.j]; if (c) prepni(c.likes, me); }
    else throw chyba("Neznáma akcia", 400);
  }
  return bezObr(stav(d, me, s(b.kto, 64)), b.mam);
}

/* obnova zo zálohy v telefóne {t, fol, blok, dm}: server bez trvalého úložiska po reštarte všetko zabudne.
   Sledovaní a zablokovaní sa vrátia, len ak je záloha novšia ako stav na serveri; zo správ sa berú iba MOJE
   (cudzie vráti telefón toho druhého, nikto tak nemôže podvrhnúť správu za iného). */
function obnov(d, me, M, k) {
  if (!k || typeof k != "object" || M.fitko) return;
  const ids = L => [...new Set((Array.isArray(L) ? L : []).map(x => s(x, 64)).filter(x => /^[\w-]{5,64}$/.test(x) && x != me))].slice(0, 2000);
  const t = Math.min(Date.now(), +k.t || 0);
  if (t > (M.folT || 0)) { M.fol = ids(k.fol); M.blok = ids(k.blok); M.folT = t; }
  for (const [id, L] of Object.entries(k.dm && typeof k.dm == "object" ? k.dm : {}).slice(0, 300)) {
    if (!ids([id]).length || id == "fitko" || !Array.isArray(L)) continue;
    const D = d.dm[kluc(me, id)] ??= [];
    for (const x of L.slice(-300)) { const tx = s(x?.t, 500), ts = Math.min(Date.now(), +x?.ts || 0);
      if (tx && ts && !D.some(y => y.f == me && y.ts == ts && y.t == tx)) D.push({ f: me, t: tx, ts, p: s(x.p, 40) || undefined, s: NAL.test(x.s || "") ? x.s : undefined, o: /^f[a-z0-9]{6,29}$/.test(x.o || "") ? x.o : undefined }); }
    D.sort((a, b) => a.ts - b.ts); if (!D.length) delete d.dm[kluc(me, id)];
  }
}


  const X = { akcia, stav, zn };
  if (typeof module == "object" && module.exports) module.exports = X; else window.SOCJ = X; // Node (server) alebo prehliadač
})();
