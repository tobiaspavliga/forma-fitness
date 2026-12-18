/* ============================================================
   MNOŽSTVO JEDLA – tekutiny v ml a zápis „jednotka × koľkokrát“
   • jeTek(f)  = je to tekutina? (nápoje, mlieko, energeťáky, polievky, oleje…) → v appke sa píše v ml, nie v g
   • hust(f)   = koľko gramov váži 1 ml (olej 0,92, sirup 1,3, ostatné nápoje ≈ 1)
   • jednotky: 1 g · 100 g · porcia (40 g) · celé balenie; vedľa je políčko, koľkokrát si to zjedol
   V dátach ostávajú gramy (x.g), aby sedeli živiny, minerály aj staršie zápisy – ml je len zobrazenie.
   Načítava sa po mobile.js, pred strava.js.
   ============================================================ */
const TEK_KAT=["Nealkoholické nápoje","Alkoholické nápoje","Energetické nápoje","Iontové nápoje","Polievky","Káva, čaj a kofeín"]; // celé kategórie tekutín
const TEK_NIE=/perličky|^pečeňové\S* ?(špikové )?knedličky|^pečeňové.*knedličky|tablet|žuva|\bgum\b|prášok|v prášku|powder|instantn(?!.*pripraven)|zrnkov|mletá káva|kapsul|gélov|\bgel\b|kondenzovan|sladen[éá] mlieko|kocka|bujón v/i; // výnimky – pevné veci
const TEK_ANO=/^(mlieko|ovčie mlieko|kozie mlieko|kyslé mlieko|kefír|cmar|srvátka|ayran|jogurtový nápoj|sójové mlieko|mandľové mlieko|kokosové mlieko|smotana (na|do) |rastlinná smotana do kávy|sójová smotana|sójová omáčka|balzamikový ocot|vínny ocot|jablkový ocot|ocot |citrónov(á šťava|ý koncentrát)|limetková šťava|javorový sirup|ovocný sirup|rastlinný tuk tekutý|rybí olej|gymbeam thor shot|(ovsený|ryžový|mandľový|sójový|kokosový|cmarový) nápoj|olej z )|\bolej$|\bolej dezodor/i;
// značkové výrobky: balenie v ml / l, inak slovo nápoja v názve (nie čokoláda, tyčinka, zmrzlina…)
const TEK_OBJ=/(^|[\s(×x])\d+([.,]\d+)?\s*(ml|cl|dl|l)\b/i,TEK_SLOVO=/(^|[\s(])(mlieko|mléko|milk|džús|džus|juice|nápoj|drink|voda|water|polievka|polévka|soup|cola|pivo|beer|víno|limonáda|smoothie|kefír|shake)([\s,)]|$)/i,
 TEK_INE=/zmrzlin|ice cream|nanuk|magnum|čokol|chocolate|tyčink|\bbar\b|sušien|cookie|keks|cereál|müsli|puding|pudding|jogurt|yogh?urt|krém|cream|bonb|cukr[ií]k/i;
let PODLA_N=null;                                                   // názov → potravina z databázy (na staršie zápisy a AI)
const potrN=n=>(PODLA_N??=new Map(POTR.map(p=>[p.n,p]))).get(n);
function jeTek(f){if(!f)return false;if(f.ml!=null)return !!f.ml;    // ml = výslovne zadané (etiketa, produkt komunity)
 if(f.off)return TEK_INE.test(f.n)||TEK_NIE.test(f.n)?false:TEK_OBJ.test(f.n)||TEK_OBJ.test(f.u||"")||TEK_SLOVO.test(f.n)&&!/\d\s*k?g\b/i.test(f.n);
 const p=potrN(f.n)||f;if(TEK_NIE.test(p.n))return false;
 return TEK_KAT.includes(p.c)||TEK_ANO.test(p.n)&&!/kokosový olej|^tuniak|^sardink/i.test(p.n)||!potrN(f.n)&&!f.por&&!TEK_INE.test(f.n)&&(TEK_OBJ.test(f.n)||TEK_SLOVO.test(f.n))&&!/ s (mliekom|nápojom)/i.test(f.n)}
const hust=f=>!jeTek(f)?1:/\bolej\b|tuk tekutý/i.test(f.n)?.92:/sirup/i.test(f.n)?1.3:1;
const jG=f=>jeTek(f)?"ml":"g";                                       // jednotka potraviny
const vJ=(f,g)=>{const v=g/hust(f);return v>=10?Math.round(v):f1(v)}; // gramy → číslo v jednotke potraviny (ml / g)
const mnT=(f,g)=>vJ(f,g)+" "+jG(f);                                  // „250 ml“, „40 g“
// hodnoty na 100 g; jedlo s hodnotami na porciu (Moje jedlá, recepty) sa prepočíta podľa hmotnosti porcie gp
function na100(f){if(!f.por)return f;if(f.h100)return{...f,...f.h100};const o={...f};NK.forEach(k=>o[k]=(f[k]||0)/(f.gp||100)*100);return o}
// hodnoty na 100 ml / 100 g na zobrazenie (olej: 100 ml váži 92 g)
const na100J=f=>{const p=na100(f),h=hust(f),o={...p};NK.forEach(k=>o[k]=k=="k"||k=="caf"?Math.round((p[k]||0)*h):f1((p[k]||0)*h));return o};
// zjedené jedlo v zozname: „2× 1 rožok · 80 g“, „250 ml“, starší zápis „1 porcia“
const mnZapis=x=>x.g?(x.q?String(x.q).replace(".",",")+"× "+esc(x.qu)+" · ":"")+mnT(x,x.g):(x.x&&x.x!=1?x.x+"× ":"")+esc(x.u||"porcia")+(x.gp?` (${Math.round(x.gp*(x.x||1))} g)`:"");

/* veľkosť balenia z názvu výrobku („Cola 6 x 330 ml“, „Milka 100 g“) v gramoch / ml, inak 0 */
function balenie(t){const m=/(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|l)\b/i.exec(t||"");if(!m)return 0;
 return Math.round(+m[2].replace(",",".")*{kg:1000,g:1,ml:1,cl:10,dl:100,l:1000}[m[3].toLowerCase()])}

/* jednotky, v ktorých sa dá potravina zapísať: [text na tlačidle, gramy, krátky názov do zoznamu] */
function jednotky(f){const j=jG(f),h=hust(f),L=[["1 "+j,h,""],["100 "+j,100*h,""]],por=f.por?f.gp:f.g;
 const u=f.off||f.por?"porcia":String(f.u||"porcia").replace(/\s*\(.*\)$/,"").replace(/^1 (?=[^\d/])/,"");
 if(por>0&&!(f.off&&por==100)&&por!=100*h&&por!=h)L.push([new RegExp("\\b"+vJ(f,por)+" ?"+jG(f)+"\\b").test(u)?u:`${u} (${mnT(f,por)})`,por,u]); // „kelímok 200 g“ bez zdvojenia
 const b=f.off?balenie(f.n)*h:0;if(b>0&&b!=por&&b!=100*h)L.push([`celé balenie (${mnT(f,b)})`,b,"balenie"]);
 return [L[0],...L.slice(1).sort((a,b)=>a[1]-b[1])]} // „1 g“ ostáva prvé (zadanie v gramoch), ostatné hmotnosti vzostupne
// rozpísané množstvo patrí k otvorenej obrazovke (S[tab].at(-1).mn = {j: ktorá jednotka, n: koľkokrát})
const MNS=f=>{const e=S[tab].at(-1),L=jednotky(f),i=L.findIndex(u=>u[2]&&u[2]!="balenie");return e.mn??={j:i>=0?i:L.findIndex(u=>u[1]==100*hust(f)),n:1}}; // predvolená porcia, inak 100 g
const mnG=f=>{const m=MNS(f);return (jednotky(f)[m.j]||[0,1])[1]*m.n}; // spolu v gramoch
const mnKrok=m=>m.j==0?10:.5;
const mnCis=n=>String(n).replace(".",",");
// rýchle hodnoty pod políčkom: pri 1 g celé gramáže, inak násobky porcie / 100 g
const mnRych=m=>m.j==0?[50,100,150,200,250,300]:[.5,1,1.5,2,3,4];
const mnSpolu=f=>{const g=mnG(f),e=entry(na100(f),g);return `<div class="mu sm" style="text-align:center;margin-top:10px">Spolu <b style="color:var(--tx)">${mnT(f,g)}</b></div>${totH(e)}${e.caf?`<div class="sm" style="text-align:center;margin-top:8px">☕ <b>${Math.round(e.caf)} mg</b> kofeínu</div>`:""}`};
function mnHTML(f){const m=MNS(f),L=jednotky(f);
 return `<div class="mu sm up">Jednotka</div><div class="mnj">${L.map(([l],i)=>`<button class="btn ${i==m.j?"":"g"}" data-a="mnJ" data-i="${i}">${esc(l)}</button>`).join("")}</div>
 <div class="mu sm up" style="margin-top:12px">${m.j==0?"Koľko "+(jeTek(f)?"ml":"gramov"):"Koľkokrát"}</div>
 <div class="mnp"><button class="ib" data-a="mnK" data-i="-1" aria-label="Menej">−</button><label class="wi"><input id="mnn" inputmode="decimal" value="${mnCis(m.n)}" aria-label="Množstvo"><span>${m.j==0?jG(f):"×"}</span></label><button class="ib" data-a="mnK" data-i="1" aria-label="Viac">＋</button></div>
 <div class="chips" style="margin:10px 0 0">${mnRych(m).map(v=>`<button class="btn g" data-a="mnQ" data-i="${v}">${m.j==0?v+" "+jG(f):mnCis(v)+"×"}</button>`).join("")}</div>
 <div id="mntot">${mnSpolu(f)}</div>`}
// potravina na otvorenej obrazovke (detail jedla alebo receptu)
const mnF=()=>{const e=S[tab].at(-1);return e.v=="recdet"?recFood(recF(e.p)):e.v=="zjed"?zjedF(e.p):getF(e.p)}; // zjed = už zapísané jedlo (strava.js)
const mnNastav=n=>{const f=mnF(),m=MNS(f);m.n=Math.max(0,Math.min(m.j==0?5000:100,Math.round(n*100)/100));const i=$("#mnn");if(i)i.value=mnCis(m.n);setT("mntot",mnSpolu(f),1)};
// zápis do jedla dňa; pri porcii si zapamätá aj „2× rožok“
function mnZapisat(f,kam){const g=mnG(f),m=MNS(f),u=jednotky(f)[m.j];if(!(g>0))return toast("Zadaj množstvo"),false;
 const e=entry(na100(f),g);if(u?.[2]){e.q=m.n;e.qu=u[2]}(DB.fm[kam]??=[]).push(e);return true}
Object.assign(ACT,{
 // zmena jednotky: množstvo sa prepočíta (2 × 100 g ↔ 200 × 1 g), porcia začína od 1
 mnJ:j=>{const f=mnF(),m=MNS(f),g=mnG(f);m.n=j==0?Math.max(1,Math.round(g/hust(f))):1;m.j=j;render()},
 mnK:s=>{const m=MNS(mnF()),k=mnKrok(m);mnNastav(s>0?(Math.floor(m.n/k+1e-6)+1)*k:(Math.ceil(m.n/k-1e-6)-1)*k)},
 mnQ:v=>mnNastav(+v)});
root.addEventListener("input",e=>{if(mode!="app"||e.target.id!="mnn")return;const f=mnF();MNS(f).n=Math.max(0,parseFloat(e.target.value.replace(",","."))||0);setT("mntot",mnSpolu(f),1)});
