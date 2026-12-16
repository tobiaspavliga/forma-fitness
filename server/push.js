/* ============================================================
   UPOZORNENIA NA SPRÁVY (Web Push) – prídu, aj keď je NEXUS zatvorená
   Funguje vo webovej appke: Chrome/Edge/Firefox a iPhone s appkou pridanou na plochu (iOS 16.4+).
   Bez knižníc, len node:crypto:
   • VAPID (RFC 8292) – server sa podpíše vlastným kľúčom (ES256), verejnú časť dostane appka
   • obsah je zašifrovaný (RFC 8291, aes128gcm) – prehliadačová služba (Google, Apple, Mozilla) ho neprečíta
   Adresy odberov posiela appka, preto berieme len známe push služby (server sa nedá zneužiť na volanie cudzích adries).
   ============================================================ */
const C = require("crypto");
const b64 = b => Buffer.from(b).toString("base64url"), z64 = s => Buffer.from(String(s), "base64url");
const SLUZBY = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)\//;

// nový pár kľúčov servera {pub, priv} (uloží ho social.js)
function novyKluc() { const e = C.createECDH("prime256v1"); e.generateKeys(); return { pub: b64(e.getPublicKey()), priv: b64(e.getPrivateKey()) }; }
// odber z prehliadača → len platné údaje
function odber(x) {
  const e = String(x?.endpoint || ""), p = String(x?.keys?.p256dh || ""), a = String(x?.keys?.auth || "");
  return SLUZBY.test(e) && e.length < 800 && z64(p).length == 65 && z64(a).length == 16 ? { e, p, a } : null;
}
const hkdf = (ikm, salt, info, n) => Buffer.from(C.hkdfSync("sha256", ikm, salt, info, n));
// zašifruje text pre jeden odber (RFC 8291); t = pevné hodnoty len pre test
function sifruj(text, o, t = {}) {
  const ec = C.createECDH("prime256v1"); t.priv ? ec.setPrivateKey(z64(t.priv)) : ec.generateKeys();
  const moj = ec.getPublicKey(), jeho = z64(o.p), salt = t.salt ? z64(t.salt) : C.randomBytes(16);
  const ikm = hkdf(ec.computeSecret(jeho), z64(o.a), Buffer.concat([Buffer.from("WebPush: info\0"), jeho, moj]), 32);
  const kluc = hkdf(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16), iv = hkdf(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12);
  const c = C.createCipheriv("aes-128-gcm", kluc, iv), telo = Buffer.concat([c.update(Buffer.from(text)), c.update(Buffer.from([2])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([moj.length]), moj, telo]);
}
// podpis servera pre push službu
function vapid(endpoint, K) {
  const bod = z64(K.pub), jwk = { kty: "EC", crv: "P-256", x: b64(bod.subarray(1, 33)), y: b64(bod.subarray(33)), d: K.priv };
  const t = b64(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." + b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://github.com/tobiaspavliga/forma-fitness" }));
  return t + "." + b64(C.sign("sha256", Buffer.from(t), { key: C.createPrivateKey({ key: jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }));
}
// pošle upozornenie; vráti false, keď odber už neplatí (treba ho zmazať)
async function posli(o, sprava, K) {
  try {
    const r = await fetch(o.e, { method: "POST", redirect: "error", signal: AbortSignal.timeout(10000), body: sifruj(JSON.stringify(sprava), o),
      headers: { TTL: "86400", Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: `vapid t=${vapid(o.e, K)}, k=${K.pub}` } });
    return r.status != 404 && r.status != 410;
  } catch (e) { return true; } // výpadok siete – odber necháme
}
module.exports = { novyKluc, odber, sifruj, vapid, posli };
