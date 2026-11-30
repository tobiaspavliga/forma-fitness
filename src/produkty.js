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

/* Open Food Facts hľadá podľa presných slov a väčšina produktov má anglický názov
   („protein bar“ nájde tisíce, „proteínová tyčinka“ takmer nič). Bežné slovenské výrazy
   preto hľadáme aj po anglicky a výsledky spojíme (najprv slovenské/české). */
const OFF_EN=[[/protein.*tyc|tyc.*protein/,"protein bar"],[/protein.*(napoj|shake|drink)|shake/,"protein shake"],[/protein.*pud/,"protein pudding"],
 [/cips|lupien/,"chips"],[/susien|keks/,"biscuits"],[/cokolad/,"chocolate"],[/cukrik|gumen/,"gummies"],[/oblat/,"wafer"],
 [/musli.*tyc|cereal.*tyc/,"muesli bar"],[/energetick/,"energy drink"],[/jogurt/,"yogurt"],[/zmrzlin/,"ice cream"],[/krekr/,"crackers"],
 [/slane tyc|tycinky slane/,"pretzel sticks"],[/orech|oriesk/,"nuts"],[/piskot/,"sponge fingers"],[/syr\b|syry/,"cheese"],[/dzus/,"juice"],
 [/limonad|sladen.*napoj/,"soda"],[/tyc/,"bar"]];
async function offQuery(q){
 const r=await fetch("https://search.openfoodfacts.org/search?page_size=24&langs=sk,cs,en&fields=code,product_name,product_name_sk,product_name_cs,product_name_en,brands,quantity,image_front_small_url&q="+encodeURIComponent(q));
 if(!r.ok)throw new Error("Open Food Facts neodpovedá");const d=await r.json();
 return (d.hits||[]).map(h=>({code:h.code,n:offName(h),b:brand(h.brands),q:h.quantity||"",img:h.image_front_small_url||""})).filter(h=>h.n&&h.code)}
async function offSearch(q){if(OFF.s[q])return OFF.s[q];
 const n=nrm(q),en=OFF_EN.find(([r])=>r.test(n))?.[1],seen=new Set();
 const [a,b]=await Promise.all([offQuery(q),en&&en!=n?offQuery(en):[]]);
 return OFF.s[q]=[...a,...b].filter(h=>!seen.has(h.code)&&seen.add(h.code))}  // bez duplicít

async function offProduct(code){if(OFF.p[code])return OFF.p[code];
 const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+code+"?fields=product_name,product_name_sk,product_name_cs,brands,serving_size,serving_quantity,image_front_url,image_front_small_url,nutriments");
 const d=await r.json(),P=d.product||{},N=P.nutriments||{},h=OFF.h[code]||{},v=k=>f1(+N[k+"_100g"]||0);
 const kcal=N["energy-kcal_100g"]??(N["energy_100g"]?N["energy_100g"]/4.184:null); // niektoré produkty majú len kJ
 return OFF.p[code]={n:offName(P)||h.n||"Produkt",c:brand(P.brands)||h.b||"Produkt",e:"🛒",img:P.image_front_url||P.image_front_small_url||h.img||"",
  nok:kcal==null,k:Math.round(kcal||0),p:v("proteins"),s:v("carbohydrates"),f:v("fat"),fi:v("fiber"),su:v("sugars"),sa:v("salt"),
  caf:N.caffeine_100g==null?0:Math.round(+N.caffeine_100g<2?+N.caffeine_100g*1000:+N.caffeine_100g), // OFF ukladá kofeín v g/100 g → mg
  g:+P.serving_quantity>0?Math.round(+P.serving_quantity):100,u:P.serving_size||"100 g",off:true}}

// zoznam nájdených produktov vo výbere jedla
function offHTML(){if(OFF.q.length<3)return `<div class="rw mu sm">Napíš názov produktu alebo značky – napr. proteínová tyčinka, Milka, Bake Rolls, Horalky.</div>`;
 if(OFF.st=="load")return `<div class="rw mu sm">Hľadám produkty…</div>`;
 if(OFF.st=="err")return `<div class="rw mu sm">Produkty sa nepodarilo načítať (skontroluj internet).</div>`;
 return OFF.r.map(h=>{OFF.h[h.code]=h;return `<button class="rw fr" data-a="go" data-v="fdet" data-i="o${h.code}">${fimg({img:h.img,e:"🛒"})}<div style="flex:1;min-width:0"><b>${esc(h.n)}</b><div class="mu sm">${esc([h.b,h.q].filter(Boolean).join(" · "))}</div></div><span class="mu">›</span></button>`}).join("")
  ||`<div class="rw mu sm">Žiadny produkt sa nenašiel.</div>`}

// po pauze v písaní vyhľadá produkty a prekreslí len ich zoznam (políčko ostane aktívne)
function offFind(q){q=q.trim().toLowerCase();if(q==OFF.q)return;OFF.q=q;clearTimeout(offT);
 if(q.length<3){setT("offl",offHTML(),1);return}OFF.st="load";setT("offl",offHTML(),1);
 offT=setTimeout(async()=>{try{const r=await offSearch(q);if(OFF.q!=q)return;OFF.r=r;OFF.st="ok"}catch(e){OFF.st="err"}setT("offl",offHTML(),1)},700)}

// detail produktu, kým sa načítajú živiny (potom sa obrazovka prekreslí)
function offLoading(id){const c=id.slice(1),h=OFF.h[c]||{};
 offProduct(c).catch(()=>{OFF.p[c]={n:h.n||"Produkt",c:h.b||"",e:"🛒",img:h.img,nok:true}}).then(()=>{if(S[tab].at(-1).p==id)render()});
 return{t:h.n||"Produkt",h:`<div class="fhero">${fimg({img:h.img,e:"🛒"},"fbig")}</div><h2 style="margin:12px 0 2px">${esc(h.n||"")}</h2><div class="mu sm">Načítavam nutričné hodnoty…</div>`}}
