/* ============================================================
   MAKRÁ A MIKROŽIVINY podľa váhy a kalórií – jeden výpočet pre appku (start.js, ai-plan.js) aj server (server/ai-plan.js)
   Bielkoviny 0,8 – 1 g a tuky 0,3 – 0,5 g na libru (1 lb = 0,4536 kg) denne, zvyšok kalórií sú sacharidy.
   Málo kalórií na kg váhy → spodné hranice (aby ostalo na sacharidy), veľa kalórií → horné hranice, medzi tým plynulo.
   Opora: Morton a kol. 2018 (bielkoviny 1,6 – 2,2 g/kg), Helms a kol. 2014 a Iraki a kol. 2019 (tuky 0,5 – 1,5 g/kg, zvyšok sacharidy).
   Mikroživiny: referenčné hodnoty EFSA podľa veku a pohlavia, vláknina 14 g/1000 kcal, cukor a nasýtené tuky do 10 % energie (WHO).
   ============================================================ */
const MAKRA = (() => {
  const LB = 0.45359237, B = [0.8, 1], T = [0.3, 0.5]; // g na libru
  const MALO = 24, VELA = 38;                          // kcal na kg váhy: pri koľkých platí spodná a horná hranica
  // pri veľkej nadváhe (BMI nad 30) sa z váhy navyše ráta len štvrtina – tukové tkanivo bielkoviny nepotrebuje
  const vahaM = (w, h) => { const m = h ? 30 * (h / 100) ** 2 : w; return w > m ? m + (w - m) / 4 : w; };
  const r = Math.round;
  // {w kg, h cm, kcal} → p, f, c v gramoch; lo/hi = rozmedzia v gramoch; q = 0 (spodná hranica) … 1 (horná)
  function rozdel({ w, h, kcal }) {
    const lb = vahaM(w, h) / LB, q = Math.max(0, Math.min(1, (kcal / vahaM(w, h) - MALO) / (VELA - MALO)));
    let p = r(lb * (B[0] + (B[1] - B[0]) * q)), f = r(lb * (T[0] + (T[1] - T[0]) * q));
    const e = p * 4 + f * 9; if (e > kcal * 0.95) { p = r(p * kcal * 0.95 / e); f = r(f * kcal * 0.95 / e); } // extrémne málo kalórií
    return { kcal, p, f, c: Math.max(0, r((kcal - p * 4 - f * 9) / 4)), q, pR: B.map(x => r(lb * x)), fR: T.map(x => r(lb * x)), pLb: p / lb, fLb: f / lb };
  }
  /* denné ciele ostatných živín – kľúče ako DB.g2 / ZIV v appke (strava.js); voda v ml
     akt: 0 = 1–2 tréningy, 1 = 3–4, 2 = 5 a viac týždenne */
  function mikro({ w, a, z, kcal, akt = 1 }) {
    const dieta = a < 15, mlady = a < 18, p = (m, zz) => z ? zz : m, f1 = x => r(x * 10) / 10;
    return { fi: Math.min(50, Math.max(25, r(kcal / 1000 * 14))), su: r(kcal * .1 / 4), sa: 5, nas: r(kcal * .1 / 9), chol: 300, sod: 2000,
      caf: mlady ? r(3 * w / 10) * 10 : Math.min(400, r(5.7 * w / 10) * 10),
      vap: mlady ? 1150 : a < 25 ? 1000 : 950, fe: mlady ? p(11, 13) : z && a < 51 ? 16 : 11, mg: mlady ? p(300, 250) : p(350, 300), kal: dieta ? 2700 : 3500,
      zn: dieta ? 10.7 : mlady ? p(14.2, 11.9) : p(11.7, 9.3), fos: mlady ? 640 : 550, va: dieta ? 600 : p(750, 650), vc: dieta ? 70 : mlady ? p(100, 90) : p(110, 95),
      vd: 15, ve: p(13, 11), vk: r(w), b1: f1(kcal * .004184 * .1), b2: dieta ? 1.4 : 1.6, b3: r(kcal * .004184 * 1.6), b6: dieta ? 1.4 : p(1.7, 1.6), b12: dieta ? 3.5 : 4, fol: dieta ? 270 : 330,
      voda: r((w * 35 + [0, 250, 500][akt]) / 250) * 250 };
  }
  return { rozdel, mikro };
})();
if (typeof module == "object") module.exports = MAKRA;
