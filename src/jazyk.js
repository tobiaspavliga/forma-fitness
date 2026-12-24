/* jazyk.js – celá appka v angličtine alebo češtine (Nastavenia → Vzhľad a jazyk).
   Texty sa píšu po slovensky; po vykreslení ich tento súbor vymení podľa slovníka PREKLAD
   (preklady.js: slovenský text → [anglicky, česky], čísla ako {0}, {1}…).
   Sleduje zmeny stránky (MutationObserver), takže preloží aj panely, toasty a okná. */
const JZ_I={EN:0,CS:1};
// názvy potravín z BLS (potraviny-bls.js): po anglicky názov z BLS, po česky ostane slovenský názov
if(typeof POTR_EN!="undefined")for(const[k,v]of Object.entries(POTR_EN))PREKLAD[k]??=[v,k];
const JZ_PRED=["○ ","✓ ","✕ ","＋ ","+ ","⇄ ","‹ ","✨ "];       // značky pred textom – ostanú
/* predpony pred názvom (cvik, jedlo…), ktorý sa sám prekladať nemusí */
const JZ_PP={"Rozcvička: ":["Warm-up: ","Zahřátí: "],"Neporovnané (vlastné cviky a cviky bez kíl): ":["Not compared (custom and weightless exercises): ","Neporovnané (vlastní cviky a cviky bez kil): "],"Vlastné kardio „":["Custom cardio „","Vlastní kardio „"],"Popis cviku ":["Exercise details ","Popis cviku "],"Ako sa cvičí: ":["How to do it: ","Jak se cvičí: "],
  "Cvik vymenený: ":["Exercise swapped: ","Cvik vyměněn: "],"Poslať @":["Send to @","Poslat @"],"Napíš @":["Write to @","Napiš @"],"Dnes užité: ":["Taken today: ","Dnes užito: "],"Pridať do: ":["Add to: ","Přidat do: "],"Pridať: ":["Add: ","Přidat: "],
  "Pridať ":["Add ","Přidat "],"Odstrániť ":["Remove ","Odstranit "],"Zablokovať @":["Block @","Zablokovat @"],"Zapísané do: ":["Logged to: ","Zapsáno do: "],"Zapísať do: ":["Log to: ","Zapsat do: "],"Pridané do: ":["Added to: ","Přidáno do: "],"Zapísané: ":["Logged: ","Zapsáno: "],"Sleduješ @":["Following @","Sleduješ @"],"jedlo: ":["meal: ","jídlo: "]};
/* názvy cvikov (src/nazvy.js) sa vymieňajú vo všetkých jazykoch, aj v slovenčine: "Bench Press (Dumbbell)" → „Bench press (jednoručky)“ */
const jzCv=s=>/[A-Z0-9]/.test(s)?s.replace(NAZR,x=>cvN(x)):s;
const jzI=()=>JZ_I[ST.lang];                         // index do PREKLAD, pre SK undefined
/* jeden text: presne → so zámenou čísel → po častiach " · " → bez známej predpony / emoji */
function jzT(s,h){
  const i=jzI();if(i==null)return jzCv(s);
  const t=s.trim();if(!t||!/[a-zA-ZÀ-ž]/.test(t))return s;
  const r=jzN(t,i,h||0);
  return jzCv(r==null?s:s.replace(t,()=>r));
}
function jzN(t,i,h){
  if(NAZM[t])return cvN(t);let p=PREKLAD[t];if(p)return p[i];
  const n=[];const k=t.replace(/\d+(?:[.,]\d+)?/g,m=>"{"+(n.push(m)-1)+"}");   // čísla → {0}…
  if(n.length&&(p=PREKLAD[k]))return p[i].replace(/\{(\d+)\}/g,(m,j)=>n[j]??m);
  if(h>3)return null;
  const j=t.match(/^(.+) (\(\d+(?:[.,]\d+)? (?:g|ml)\))$/);if(j){const r=jzN(j[1],i,h+1);return r==null?null:r+" "+j[2]}   // „rožok (40 g)“
  if(t.includes(", ")&&!t.includes(". ")){const c=t.split(", ").map(x=>jzN(x,i,h+1));if(c.some(x=>x!=null))return c.map((x,j)=>x??t.split(", ")[j]).join(", ");}
  if(t.includes(" · ")){const c=t.split(" · ").map(x=>jzN(x,i,h+1)??x);return c.join(" · ");}
  for(const q of JZ_PRED)if(t.startsWith(q)&&t.length>q.length){const r=jzN(t.slice(q.length).trim(),i,h+1);if(r!=null)return q+r;}
  for(const q in JZ_PP)if(t.startsWith(q)&&t.length>q.length){const z=t.slice(q.length);return JZ_PP[q][i]+(jzN(z,i,h+1)??z);}
  const e=t.match(/^(\p{Extended_Pictographic}️?\s*)(.+)$/u);           // emoji na začiatku
  if(e){const r=jzN(e[2],i,h+1);if(r!=null)return e[1]+r;}
  return null;
}
const JZ_A=["placeholder","aria-label","title"];
function jzEl(el){
  if(el.nodeType==3){const p=el.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)||p.closest(".msg,.chrp,.imx"))return; // správy ľudí sa nemenia
    if(p.nodeName=="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",p.text);   // hodnota ostane slovenská
    const v=jzT(el.data);if(v!==el.data)el.data=v;return;}
  if(el.nodeType!=1||el.isContentEditable)return;
  for(const a of JZ_A){const v=el.getAttribute(a);if(v){const w=jzT(v);if(w!==v)el.setAttribute(a,w);}}
  if(el.nodeName=="INPUT"&&/^(button|submit)$/.test(el.type)){const w=jzT(el.value);if(w!==el.value)el.value=w;}
  for(const c of el.childNodes)jzEl(c);
}
let JZ_OB=null;
function jzStart(){
  document.documentElement.lang={EN:"en",CS:"cs"}[ST.lang]||"sk";
  jzEl(document.body);
  if(JZ_OB)return;
  JZ_OB=new MutationObserver(L=>{for(const m of L){
    if(m.type=="characterData")jzEl(m.target);
    else if(m.type=="attributes")jzEl(m.target);
    else m.addedNodes.forEach(jzEl);}
    JZ_OB.takeRecords();});                    // vlastné zmeny sa znova neprekladajú – inak sa „Mojito“ → „Cocktail, Mojito“ prekladalo donekonečna a appka zamrzla
  JZ_OB.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:JZ_A});
}
/* systémové okná tiež preložiť */
["alert","confirm","prompt"].forEach(f=>{const o=window[f].bind(window);window[f]=(m,...x)=>o(typeof m=="string"?jzT(m):m,...x);});
/* prepnutie jazyka v Nastaveniach: SK vráti pôvodné texty prekreslením celej stránky */
{const o=ACT.set;ACT.set=(i,t)=>{const pred=ST.lang;o(i,t);
  if(ST.lang==pred)return;save();
  if(pred!=="SK")location.reload();          // späť / medzi jazykmi: načítať znova s pôvodnými textami
  else jzStart();}}
if(document.body)jzStart();else addEventListener("DOMContentLoaded",jzStart);
