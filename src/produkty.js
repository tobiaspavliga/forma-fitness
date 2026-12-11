/* ============================================================
   ZNAČKOVÉ PRODUKTY – Open Food Facts (otvorená databáza potravín, licencia ODbL; fotky CC BY-SA)
   • hľadanie podľa názvu alebo značky: search.openfoodfacts.org → názov, značka, balenie, fotka
   • živiny na 100 g sa načítajú až po otvorení produktu: world.openfoodfacts.org/api/v2/product/<kód>
   Open Food Facts má limity požiadaviek, preto hľadáme až po pauze v písaní (0,7 s)
   a výsledky si pamätáme (OFF.s = hľadania, OFF.p = produkty so živinami, OFF.h = nájdené položky).
   Appka volá Open Food Facts priamo (povolené CORS) – funguje aj v telefóne bez nášho servera.
   ============================================================ */
const OFF={s:{},p:{},h:{},q:"",st:"",r:[]};let offT;
const brand=b=>(Array.isArray(b)?b[0]||"":b||"").replace(/^[a-z]{2}:/,"").replace(/^./,c=>c.toUpperCase()); // "xx:milka" → "Milka"
const offName=P=>P.product_name_sk||P.product_name_cs||P.product_name||P.product_name_en||"";
// celý názov výrobku, aby bolo jasné, čo to je: značka + názov + balenie (značku nepridáme, ak už je v názve)
function celeMeno(n,b,q){n=String(n||"").trim().replace(/^./,c=>c.toUpperCase());if(!n)return"";
 const t=nrm(n);return [b&&!t.includes(nrm(b))?b:"",n,q&&!t.includes(nrm(q))?q:""].filter(Boolean).join(" ")}

/* Open Food Facts hľadá podľa presných slov a väčšina produktov má anglický názov
   („protein bar“ nájde tisíce, „proteínová tyčinka“ takmer nič). Bežné slovenské výrazy
   preto hľadáme aj po anglicky a výsledky spojíme (najprv slovenské/české). */
const OFF_EN=[[/protein.*tyc|tyc.*protein/,"protein bar"],[/protein.*(napoj|shake|drink)|shake/,"protein shake"],[/protein.*pud/,"protein pudding"],
 [/cips|lupien/,"chips"],[/susien|keks/,"biscuits"],[/cokolad/,"chocolate"],[/cukrik|gumen/,"gummies"],[/oblat/,"wafer"],
 [/musli.*tyc|cereal.*tyc/,"muesli bar"],[/energetick/,"energy drink"],[/jogurt/,"yogurt"],[/zmrzlin/,"ice cream"],[/krekr/,"crackers"],
 [/slane tyc|tycinky slane/,"pretzel sticks"],[/orech|oriesk/,"nuts"],[/piskot/,"sponge fingers"],[/syr\b|syry/,"cheese"],[/dzus/,"juice"],
 [/limonad|sladen.*napoj/,"soda"],[/tyc/,"bar"]];
async function offQuery(q){
 const r=await fetch("https://search.openfoodfacts.org/search?page_size=30&langs=sk,cs,en&fields=code,product_name,product_name_sk,product_name_cs,product_name_en,brands,quantity,serving_size,serving_quantity,image_front_url,image_front_small_url,nutriments&q="+encodeURIComponent(q));
 if(!r.ok)throw new Error("Open Food Facts neodpovedá");const d=await r.json();
 // len výrobky s nutričnými hodnotami; živiny uložíme hneď → detail sa otvorí bez ďalšej požiadavky
 return (d.hits||[]).map(h=>({code:h.code,n:celeMeno(offName(h),brand(h.brands),h.quantity),b:brand(h.brands),q:h.quantity||"",img:h.image_front_small_url||"",P:h}))
  .filter(h=>h.n&&h.code&&!offP(h.P,h).nok).map(h=>{OFF.p[h.code]??=offP(h.P,h);delete h.P;return h})}
async function offSearch(q){if(OFF.s[q])return OFF.s[q];
 const n=nrm(q),en=OFF_EN.find(([r])=>r.test(n))?.[1],seen=new Set();
 const [a,b]=await Promise.all([offQuery(q),en&&en!=n?offQuery(en):[]]);
 return OFF.s[q]=[...a,...b].filter(h=>!seen.has(h.code)&&seen.add(h.code))}  // bez duplicít

async function offProduct(code){if(OFF.p[code])return OFF.p[code];
 const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+code+"?fields=product_name,product_name_sk,product_name_cs,brands,serving_size,serving_quantity,image_front_url,image_front_small_url,nutriments");
 const d=await r.json();return OFF.p[code]=offP(d.product||{},OFF.h[code]||{})}
// výrobok z Open Food Facts → záznam jedla appky (hodnoty na 100 g, porcia)
function offP(P,h){const N=P.nutriments||{},v=k=>f1(+N[k+"_100g"]||0);
 const kcal=N["energy-kcal_100g"]??(N["energy_100g"]?N["energy_100g"]/4.184:null); // niektoré produkty majú len kJ
 return {n:h.n||celeMeno(offName(P),brand(P.brands),P.quantity)||"Produkt",c:brand(P.brands)||h.b||"Produkt",e:"🛒",img:P.image_front_url||P.image_front_small_url||h.img||"",
  nok:kcal==null,k:Math.round(kcal||0),p:v("proteins"),s:v("carbohydrates"),f:v("fat"),fi:v("fiber"),su:v("sugars"),sa:v("salt"),
  caf:N.caffeine_100g==null?0:Math.round(+N.caffeine_100g<2?+N.caffeine_100g*1000:+N.caffeine_100g), // OFF ukladá kofeín v g/100 g → mg
  g:+P.serving_quantity>0?Math.round(+P.serving_quantity):100,u:P.serving_size||"100 g",off:true}}

/* ---------- lokálna databáza výrobkov (src/vyrobky.json, stiahnutá skriptom scripts/vyrobky.js) ----------
   desaťtisíce výrobkov zo Slovenska a Česka + proteíny, tyčinky, kaše, vločky, nápoje… s hodnotami na 100 g.
   Načíta sa až pri prvom hľadaní; hľadá sa okamžite a bez internetu (bez limitu Open Food Facts). */
const VYR={st:"",r:[],t:[]};
function vyrLoad(){if(!VYR.st){VYR.st="load";VYR.p=fetch("src/vyrobky.json").then(r=>r.json())
 .then(d=>{VYR.r=d.r;VYR.t=d.r.map(x=>" "+nrm(x[1]+" "+x[2]+" "+x[3]));VYR.st="ok"}).catch(()=>{VYR.st="err"})}return VYR.p}
// adresa obrázka Open Food Facts z kódu (priečinky 3/3/3/zvyšok) a konca názvu súboru (napr. front_sk.14)
function vyrImg(c,o,v){if(!o)return"";const k=c.length>8?c.padStart(13,"0").replace(/^(...)(...)(...)(.*)$/,"$1/$2/$3/$4"):c;
 return `https://images.openfoodfacts.org/images/products/${k}/${o}.${v||200}.jpg`}
// hľadanie: všetky slová musia byť v názve, značke alebo balení (bez diakritiky); slovenské výrazy aj po anglicky (OFF_EN)
function vyrFind(q){const n=nrm(q).trim(),en=OFF_EN.find(([r])=>r.test(n))?.[1],S=[n.split(/\s+/),...(en?[en.split(" ")]:[])],R=[];
 for(let i=0;i<VYR.r.length&&R.length<400;i++){const t=VYR.t[i];if(S.some(w=>w.every(x=>t.includes(x))))R.push(i)}
 // málo presných výsledkov → ešte raz s preklepmi (len slová od 4 písmen, prvé písmeno musí sedieť – rýchlejšie)
 if(R.length<10&&n.length>=4){const W=n.split(/\s+/).filter(Boolean),ok=new Set(R);
  for(let i=0;i<VYR.r.length&&R.length<60;i++){const t=VYR.t[i];if(ok.has(i)||!W.every(w=>t.includes(" "+w[0])||t.startsWith(w[0])))continue;if(hSkore(n,t)>=0)R.push(i)}}
 // poradie: názov začína hľadaným slovom → slovo na začiatku slova → zvyšok
 const sk=i=>VYR.t[i].startsWith(" "+n)?0:VYR.t[i].includes(" "+S[0][0])?1:2;
 return R.sort((a,b)=>sk(a)-sk(b)).slice(0,40).map(i=>{const x=VYR.r[i],[c,nm,b,qt,k,pr,sc,f,fi,su,so,caf,g,o]=x;
  // rovno uložíme aj živiny → detail výrobku sa otvorí hneď, bez ďalšej požiadavky
  const cm=celeMeno(nm,b,qt);
  OFF.p[c]??={n:cm,c:b||"Produkt",e:"🛒",img:vyrImg(c,o,400),k,p:pr,s:sc,f,fi,su,sa:so,caf,g:g||100,u:g?g+" g (porcia)":"100 g",off:true};
  return{code:c,n:cm,b,q:qt,img:vyrImg(c,o)}})}

// zoznam nájdených produktov vo výbere jedla
function offHTML(){if(OFF.q.length<3)return `<div class="rw mu sm">Napíš názov produktu alebo značky – napr. proteínová tyčinka, Milka, Bake Rolls, Horalky.</div>`;
 if(OFF.st=="load")return `<div class="rw mu sm">Hľadám produkty…</div>`;
 if(OFF.st=="err")return `<div class="rw mu sm">Produkty sa nepodarilo načítať (skontroluj internet).</div>`;
 // rovnaký výrobok býva v Open Food Facts viackrát (iný kód, „100g“ / „100 g“) → ukážeme ho raz, radšej ten s fotkou
 const U=new Map();for(const h of OFF.r){const k=nrm(h.n).replace(/[\s\-–,.()]+/g,""),x=U.get(k);if(!x||!x.img&&h.img)U.set(k,h)}
 return [...U.values()].map(h=>{OFF.h[h.code]=h;return `<button class="rw fr" data-a="go" data-v="fdet" data-i="o${h.code}">${fimg({img:h.img,e:"🛒"})}<div style="flex:1;min-width:0"><b>${esc(h.n)}</b><div class="mu sm">${esc([h.b,h.q].filter(Boolean).join(" · "))}</div></div><span class="mu">›</span></button>`}).join("")
  ||`<div class="rw mu sm">Žiadny produkt sa nenašiel.</div>`}

// po pauze v písaní vyhľadá produkty a prekreslí len ich zoznam (políčko ostane aktívne)
// najprv lokálna databáza výrobkov (okamžite), Open Food Facts naživo len doplní, keď lokálne nájdeme menej ako 10
function offFind(q){q=q.trim().toLowerCase();if(q==OFF.q)return;OFF.q=q;clearTimeout(offT);
 if(q.length<3){setT("offl",offHTML(),1);return}OFF.st="load";setT("offl",offHTML(),1);
 vyrLoad().then(()=>{if(OFF.q!=q)return;const L=VYR.st=="ok"?vyrFind(q):[];OFF.r=L;OFF.st=L.length?"ok":"load";setT("offl",offHTML(),1);
  if(L.length>=10)return;
  offT=setTimeout(async()=>{try{const r=await offSearch(q);if(OFF.q!=q)return;const v=new Set(L.map(h=>h.code));OFF.r=[...L,...r.filter(h=>!v.has(h.code))];OFF.st="ok"}
   catch(e){OFF.st=L.length?"ok":"err"}setT("offl",offHTML(),1)},700)})}

// detail produktu, kým sa načítajú živiny (potom sa obrazovka prekreslí)
function offLoading(id){const c=id.slice(1),h=OFF.h[c]||{};
 offProduct(c).catch(()=>{OFF.p[c]={n:h.n||"Produkt",c:h.b||"",e:"🛒",img:h.img,nok:true}}).then(()=>{if(S[tab].at(-1).p==id)render()});
 return{t:h.n||"Produkt",h:`<div class="fhero">${fimg({img:h.img,e:"🛒"},"fbig")}</div><h2 style="margin:12px 0 2px">${esc(h.n||"")}</h2><div class="mu sm">Načítavam nutričné hodnoty…</div>`}}
