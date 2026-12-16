/* Kontrola webov fitiek: funguje stránka? píše o posilňovni? neoznamuje koniec? Výsledok {web: {ok, gym, koniec, http}} do JSON súboru.
   Z webu sa nič neukladá ani nekopíruje, len tieto príznaky. Používa ho scripts/fitka-zoznam.js. */
const GYM = /posil[oňn]ov|posilov|posilň|fitness|fitko|fitcentr|crossfit|činky|činka|bench|workout|silov[ýéa]+ (zóna|zona|tr[ée]n)|kardio ?(zóna|zona|stroj)|\bgym\b/i;
const KON = /trvale (zatvoren|zavřen|uzavřen)|(fitness|fitko|prevádzka|provoz\w*|posilovna|posilňovňa|gym)[^.]{0,40}(ukončil|ukončen|skončil|zrušen)|ukončili sme (činnosť|prevádzku)|ukončili jsme (činnost|provoz)|natrvalo zatvoren|navždy (zatvoren|zavřen)/i;
const PRED = /domain (is )?for sale|doména (je )?na predaj|doména je na prodej|buy this domain|this domain (is|has)|doména nie je|doména není|parkovan[áa] dom|účet (je|bol|byl) (pozastaven|zrušen)|sedoparking|hugedomains/i;
async function jeden(u) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(u, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; gym-list-check/1.0)", "Accept-Language": "sk,cs;q=0.9" } });
    let s = ""; const rd = r.body?.getReader(), d = new TextDecoder(); // najviac 600 kB
    while (rd) { const { done, value } = await rd.read(); if (done) break; s += d.decode(value, { stream: true }); if (s.length > 6e5) { rd.cancel().catch(() => {}); break } }
    const x = s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " "), tx = x.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    return { http: r.status, ok: r.status < 400 || [401, 403, 405, 406, 429, 503].includes(r.status) ? 1 : 0, gym: GYM.test(x) ? 1 : 0, koniec: KON.test(tx) ? (tx.match(KON)[0]).slice(0, 80) : 0, pred: PRED.test(tx) || new URL(r.url).pathname.includes("/lander") ? 1 : 0, len: tx.length };
  } catch (e) { return { http: 0, ok: 0, err: String(e.cause?.code || e.name) } } finally { clearTimeout(t) }
}
async function weby(L, uz = {}, log = () => {}) {
  const Q = [...new Set(L)].filter(u => !uz[u]); let i = 0, n = 0;
  await Promise.all(Array.from({ length: 50 }, async () => { while (i < Q.length) { const u = Q[i++]; let r = await jeden(u);
    if (!r.ok && !r.http) { const v = u.startsWith("http://") ? u.replace("http://", "https://") : u.replace("https://", "http://"); const q = await jeden(v); if (q.ok) r = q } // skús aj druhý protokol
    uz[u] = r; if (++n % 250 == 0) log(n, Q.length, uz) } }));
  return uz;
}
module.exports = { weby };
