/* ============================================================
   Svalová mapa z obrázka postavy (vygenerovaný v Gemini, assets/telo-zdroj.webp)
   Vyrobí:
     src/img/telo.webp       – postava bez šachovnicového pozadia (priehľadná)
     src/img/sval-<partia>.png – maska každej partie (biela = sval, priehľadná = zvyšok)
     src/telo.js             – rozmery obrázka a zoznam masiek pre appku
   Appka potom len položí na postavu farebné vrstvy cez CSS mask-image.

   Ako to funguje:
   1. Svaly majú sivú výplň (jas 62–95), čiary medzi nimi sú tmavé (< 62), pozadie svetlé.
   2. Súvislé oblasti výplne (ohraničené čiarami) = jednotlivé svaly – nájdeme ich vyplňovaním (flood fill).
   3. Každá partia má zoznam bodov (BODY) – oblasť, v ktorej bod leží, patrí tej partii.

   Spustenie (jednorazovo, knižnica sharp nie je v závislostiach projektu):
     npm i --no-save sharp
     node scripts/svaly.js
   ============================================================ */
const fs = require("fs"), path = require("path"), sharp = require("sharp");
const ROOT = path.join(__dirname, ".."), SRC = path.join(ROOT, "assets", "telo-zdroj.webp"), OUT = path.join(ROOT, "src", "img");
const SIRKA = 1400; // šírka výsledného obrázka v pixeloch (ostrá aj pri priblížení na karte tréningu)

/* body vnútri svalov v zdrojovom obrázku 1493×2000 (x, y); spredu je ľavá postava, zozadu pravá */
const BODY = {
  "Horný hrudník": [[329,741],[433,744]],
  "Dolný hrudník": [[298,808],[465,812]],
  "Chrbát": [[328,671],[441,670],[248,808],[524,839], // spredu: trapézy a kúsok latissimu pod pazuchou
    [1095,632],[1133,629],[1078,723],[1150,725],[1023,797],[1206,795],[1031,863],[1196,866],[1043,956],[1185,958],[1090,991],[1137,994],[1018,1005],[1210,1006]],
  "Ramená": [[206,723],[241,734],[535,746],[563,724],[979,742],[1248,741],[927,783],[1300,791]],
  "Biceps": [[195,856],[565,837],[218,900],[549,900]],
  "Triceps": [[951,861],[1274,853],[912,845],[1318,851],[908,880],[1317,878],[899,910],[1330,910]],
  "Predlaktia": [[166,901],[220,929],[224,912],[601,900],[547,930],[544,912],[917,913],[909,914],[956,916],[1312,912],[1320,915],[1272,916]], // spredu aj zozadu, od lakťa po zápästie (dlane ostávajú neutrálne)
  "Core": [[357,849],[411,848],[350,903],[414,903],[350,962],[416,962],[357,1027],[412,1022],[481,1028],[311,997],[458,995], // brucho, šikmé svaly
    [258,850],[505,815],[280,841],[488,836],[305,843],[463,842],[273,864],[493,869],[311,877],[462,875],[269,890],[499,888],[294,896],[469,901],[311,947],[463,937]], // pílovitý sval
  "Nohy": [[274,1072],[494,1070],[254,1271],[514,1271],[290,1194],[478,1197],[319,1186],[449,1190],[356,1209],[412,1212],[318,1306],[447,1300],[360,1165],[409,1164],[243,1506],[524,1511],[304,1512],[468,1526],
    [1056,1109],[1171,1108],[990,1169],[1239,1168],[1142,1202],[1005,1278],[1057,1296],[1172,1305],[1228,1307],[990,1508],[1037,1514],[1191,1516],[1240,1518]]
};
/* Koleno (spredu oblasť od kolena po členok medzi svalmi) a podkolenná jamka sa zámerne nefarbia –
   nedajú sa cvičiť, farbia sa len svaly (ako v bežných fitness appkách). */
const SUBOR = { "Horný hrudník": "horny-hrudnik", "Dolný hrudník": "dolny-hrudnik", "Chrbát": "chrbat", "Ramená": "ramena", "Biceps": "biceps", "Triceps": "triceps", "Core": "core", "Nohy": "nohy", "Predlaktia": "predlaktia" };

(async () => {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const L = new Uint8Array(N); // jas každého pixela
  for (let i = 0; i < N; i++) L[i] = data[i * 3] * .3 + data[i * 3 + 1] * .59 + data[i * 3 + 2] * .11;
  const vypln = i => L[i] >= 62 && L[i] <= 95;
  const susedia = (p, x, y) => [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];

  /* 1) oblasti výplne – každá dostane číslo (lab), pixely si zapamätáme */
  const lab = new Int32Array(N), obl = [null];
  for (let s = 0; s < N; s++) {
    if (lab[s] || !vypln(s)) continue;
    const id = obl.length, st = [s], px = []; lab[s] = id;
    while (st.length) { const p = st.pop(); px.push(p);
      for (const q of susedia(p, p % W, (p / W) | 0)) if (q >= 0 && !lab[q] && vypln(q)) { lab[q] = id; st.push(q); } }
    obl.push(px);
  }

  /* 2) partia každej oblasti podľa bodov; -1 = neutrálna (hlava, ruky, chodidlá…) */
  const PART = Object.keys(BODY), gr = new Int8Array(obl.length).fill(-1);
  PART.forEach((g, k) => BODY[g].forEach(([x, y]) => { const id = lab[y * W + x]; if (!id) throw new Error(`bod ${x},${y} (${g}) nie je vo svale`); gr[id] = k; }));
  // drobné kúsky medzi čiarami (do 150 px) prevezmú partiu, ktorá je okolo nich najčastejšia
  for (let id = 1; id < obl.length; id++) if (obl[id].length <= 150) {
    const hlasy = {};
    for (const p of obl[id]) for (const d of [-6, 6, -6 * W, 6 * W]) { const q = lab[p + d]; if (q && obl[q].length > 150) hlasy[gr[q]] = (hlasy[gr[q]] || 0) + 1; }
    const naj = Object.entries(hlasy).sort((a, b) => b[1] - a[1])[0]; if (naj) gr[id] = +naj[0];
  }

  /* 3) postava bez pozadia s čistým čiernym obrysom
        a) telo = všetko, kam sa od okraja obrázka nedostaneme cez svetlé pozadie (šachovnicu) → aj diery vnútri sa zaplnia
        b) obrys tela vyhladíme rozmazaním a prahom (zmiznú zubaté zvyšky šachovnice)
        c) okolo tela nakreslíme rovnomerný čierny obrys (rozšírenie o OBRYS px), okraj je hladký (antialiasing) */
  const von = new Uint8Array(N), st0 = [];
  for (let x = 0; x < W; x++) st0.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st0.push(y * W, y * W + W - 1);
  for (const p of st0) if (L[p] > 95 && !von[p]) { von[p] = 1; const st = [p];
    while (st.length) { const q = st.pop(); for (const r of susedia(q, q % W, (q / W) | 0)) if (r >= 0 && !von[r] && L[r] > 95) { von[r] = 1; st.push(r); } } }
  const rozmaz = async (m, sigma) => new Uint8Array(await sharp(Buffer.from(m), { raw: { width: W, height: H, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer());
  const telo0 = new Uint8Array(N); for (let i = 0; i < N; i++) telo0[i] = von[i] ? 0 : 255;
  const hl = await rozmaz(telo0, 2.2), telo = new Uint8Array(N); for (let i = 0; i < N; i++) telo[i] = hl[i] > 127 ? 255 : 0;   // vyhladené telo
  const OBRYS = 5, ro = await rozmaz(telo, OBRYS * .75);
  const er = await rozmaz(telo, 2), jadro = i => er[i] > 240;                                            // telo bez pásika pri okraji (tam je obrys)                                                  // rozšírenie = obrys
  const CIARA = [12, 14, 18];                                                                             // farba čiar na obrázku
  const rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const vnutri = jadro(i) && L[i] <= 95, c = vnutri ? [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]] : CIARA;
    rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2];
    rgba[i * 4 + 3] = telo[i] ? 255 : Math.max(0, Math.min(255, (ro[i] - 18) * 255 / 40));           // hladký vonkajší okraj obrysu
  }

  /* 4) masky partií: výplň svalu naplno, susedné pixely čiary čiastočne (podľa toho, koľko výplne v nich je) → hladký okraj */
  const masky = PART.map(() => new Uint8Array(N));
  for (let p = 0; p < N; p++) {
    if (!jadro(p)) continue;                                                // obrys ostane čierny aj pri farebnej partii
    if (lab[p]) { if (gr[lab[p]] >= 0) masky[gr[lab[p]]][p] = 255; continue; }
    if (L[p] > 95) continue;
    const a = Math.max(0, Math.min(255, (L[p] - 8) / (70 - 8) * 255));
    for (const q of susedia(p, p % W, (p / W) | 0)) if (q >= 0 && lab[q] && gr[lab[q]] >= 0) masky[gr[lab[q]]][p] = Math.max(masky[gr[lab[q]]][p], a);
  }

  /* 5) orez na postavy (+ okraj 6 px) a deliaci stĺpec medzi prednou a zadnou postavou */
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  const stlpec = new Array(W).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); stlpec[x]++; }
  x0 = Math.max(0, x0 - 6); y0 = Math.max(0, y0 - 6); x1 = Math.min(W - 1, x1 + 6); y1 = Math.min(H - 1, y1 + 6);
  let a = W / 2 | 0, b = a; while (a > x0 && stlpec[a]) a--; while (b < x1 && stlpec[b]) b++; // prázdne miesto pri strede
  while (a > x0 && !stlpec[a - 1]) a--; while (b < x1 && !stlpec[b + 1]) b++;
  const ow = x1 - x0 + 1, oh = y1 - y0 + 1, rez = { left: x0, top: y0, width: ow, height: oh }, vys = Math.round(oh * SIRKA / ow);
  const fx = ((a + b) / 2 - x0) / ow; // pomer šírky, kde končí predná postava

  fs.mkdirSync(OUT, { recursive: true });
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract(rez).resize(SIRKA).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, "telo.webp"));
  /* 6) obdĺžnik každej partie zvlášť na prednej a zadnej postave (v pomere k šírke/výške polovice obrázka)
        → appka podľa neho priblíži postavu na svaly, ktoré sa v tréningu cvičia */
  const xs = x0 + fx * ow, r4 = v => +v.toFixed(3), bb = {};
  for (const [k, g] of PART.entries()) {
    const m = Buffer.alloc(N * 4, 255); for (let i = 0; i < N; i++) m[i * 4 + 3] = masky[k][i];
    await sharp(m, { raw: { width: W, height: H, channels: 4 } }).extract(rez).resize(SIRKA).png({ compressionLevel: 9, palette: true }).toFile(path.join(OUT, `sval-${SUBOR[g]}.png`));
    const b = [[1, 1, 0, 0], [1, 1, 0, 0]];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (masky[k][y * W + x] > 128) {
      const s = x < xs ? 0 : 1, hx = s ? (x - xs) / (x1 - xs) : (x - x0) / (xs - x0), hy = (y - y0) / oh, o = b[s];
      o[0] = Math.min(o[0], hx); o[1] = Math.min(o[1], hy); o[2] = Math.max(o[2], hx); o[3] = Math.max(o[3], hy);
    }
    bb[g] = b.map(o => o[2] > o[0] ? o.map(r4) : null); // [x0,y0,x1,y1] spredu a zozadu, null = z tej strany nie je vidno
  }
  fs.writeFileSync(path.join(ROOT, "src", "telo.js"), `/* Svalová mapa – vygenerované skriptom scripts/svaly.js (nemeniť ručne).
   Obrázok postavy: src/img/telo.webp, masky partií: src/img/sval-*.png.
   w×h = rozmer obrázka, fx = kde (pomer šírky) končí predná postava a začína zadná,
   bb = obdĺžnik partie [x0,y0,x1,y1] na prednej a zadnej postave (pomer k polovici obrázka) – na priblíženie. */
const TELO=${JSON.stringify({ w: SIRKA, h: vys, fx: +fx.toFixed(4), parts: PART.map(g => [g, SUBOR[g]]), bb })};
`);
  console.log("hotovo:", SIRKA + "×" + vys, "fx", fx.toFixed(3), "oblastí", obl.length - 1);
})();
