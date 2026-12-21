/* ============================================================
   DEŇ A DÁTUMY – nový deň pri otvorenej appke, dátumy s rokom, rozumné hodnoty v zápise
   • denKontrola: telefón appku nezatvára, len uspáva. Každých 20 s a pri návrate do appky sa porovná dátum;
     po polnoci sa posunie TD/ISO, vynulujú sa denné údaje a obrazovka sa prekreslí (denNuluj).
   • DB.sess[cvik] = [dátum na zobrazenie, kg, "2026-12-17"], DB.wt = [dátum, váha, svaly, tuk, "2026-12-17"];
     starším zápisom bez roka ho doplní rokyDopln (idú za sebou, takže rok sa dá odvodiť od konca).
   • DB.tren = história uložených tréningov so všetkými sériami (zapisuje wsave v trening-suhrn.js).
   Načíta sa pred native.js (load tieto funkcie používa).
   ============================================================ */
// „17.12.“, pri inom ako tomto roku „17.12. 25“
const datTxt=iso=>{const[y,m,d]=iso.split("-").map(Number);return d+"."+m+"."+(y==TD.getFullYear()?"":" "+String(y).slice(2))};
// doplní ISO dátum na miesto p v každom zápise a prepíše text dátumu (od Nového roka dostanú staré zápisy rok)
function rokyDopln(L,p){let po=isoOf(TD);
 for(let i=L.length;i--;){const z=L[i];
  if(!z[p]){const m=/^(\d+)\.(\d+)\.(?: (\d\d))?$/.exec(z[0]);if(!m)continue; // ukážkové „T1“ dátum nemá
   const dm="-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");let y=m[3]?2000+ +m[3]:+po.slice(0,4);if(!m[3]&&y+dm>po)y--;
   z[p]=y+dm}
  po=z[p];z[0]=datTxt(po)}}
function rokyVsetko(){for(const x in DB.sess)rokyDopln(DB.sess[x],2);rokyDopln(DB.wt,4)}

// najťažšia séria cviku za deň k (predvolene dnes) → graf sily a rekordy
function zapSila(x,kg,k=isoOf(TD)){const H=(DB.sess[x]??=[]),z=H.find(s=>s[2]==k);
 if(z)z[1]=Math.max(z[1],kg);else{H.push([datTxt(k),kg,k]);H.sort((a,b)=>(a[2]||"")<(b[2]||"")?-1:1)}}
// dnešný riadok váhy (nový prevezme poslednú váhu a svaly)
function dnesVaha(){const k=isoOf(TD),l=DB.wt.at(-1);if(l[4]==k)return l;const n=[datTxt(k),l[1],l[2]||0,null,k];DB.wt.push(n);return n}

/* ---------- nový deň ---------- */
// denné počítadlá od nuly, história ostáva (volá aj load v native.js)
/* archív jedál: pred vynulovaním dňa sa zjedené jedlá uložia do DB.fmH[deň] (história Stravy, ročné zhrnutie).
   Krátko: {m: {jedlo dňa: [položky fmPol]}, v: voda ml, a: aktivity, sp: suplementy}, najviac 400 dní dozadu. */
// položka jedla: [názov, kcal, B, S, T, g, vláknina, cukor, soľ, kofeín mg]
const fmPol=x=>[x.n,Math.round(x.k||0),f1(x.p||0),f1(x.s||0),f1(x.f||0),x.g||0,f1(x.fi||0),f1(x.su||0),f1(x.sa||0),Math.round(cafX(x)||0)];
function fmArchiv(k){if(!k||!/^\d{4}-\d\d-\d\d$/.test(k))return;const m={};
 for(const j in DB.fm){const L=(DB.fm[j]||[]).map(fe).filter(x=>x?.n);if(L.length)m[j]=L.map(fmPol)}
 // aj voda (ml), aktivity [názov, kcal] a užité suplementy – detail dňa v kalendári (historia.js)
 const a=(DB.act||[]).map(x=>[x.n,Math.round(x.k||0)]),sp=(DB.supps||[]).filter(x=>x.done).map(x=>x.n),v=DB.water||0;
 if(!Object.keys(m).length&&!a.length&&!sp.length&&!v)return;DB.fmH??={};DB.fmH[k]={m,v,a,sp};
 const K=Object.keys(DB.fmH).sort();K.slice(0,Math.max(0,K.length-400)).forEach(x=>delete DB.fmH[x])}
function denNuluj(k){fmArchiv(k);
 DB.ton0=(DB.ton0||0)+Object.values(DB.log).flat().reduce((a,s)=>a+s[0]*s[1],0);
 DB.water=0;DB.act=[];DB.log={};DB.me.gym=false;DB.supps.forEach(x=>x.done=false);for(const m in DB.fm)DB.fm[m]=[]}
// jedlá skopírované na ďalšie dni (DB.fmPlan[dátum][jedlo]) – v ten deň sa pridajú do DB.fm, staršie dni sa zmažú
function denPlanJedla(){const t=isoOf(TD);
 for(const k in DB.fmPlan||{})if(k<=t){if(k==t)for(const m in DB.fmPlan[k])(DB.fm[m]??=[]).push(...DB.fmPlan[k][m]);delete DB.fmPlan[k]}}
function denKontrola(hned){const n=new Date();if(isoOf(n)==ISO)return;const stary=ISO;
 if(!hned&&document.activeElement?.matches?.("input,textarea,select"))return; // práve píše → o chvíľu znova, nech sa text nestratí
 if(!window.ONB){kcalZapis();save()}                // včerajšok uzavrieť ešte pod starým dátumom (kalórie, návyky)
 const bolDnes=isoOf(selDt)==ISO;TD.setTime(+n);ISO=isoOf(TD);
 denNuluj(stary);denPlanJedla();rokyVsetko();if(DB.mgym)mgymDen();
 if(bolDnes){selDt=new Date(TD);selDt.setHours(12,0,0,0);selDay=WD[TD.getDay()]}
 save();if(mode=="app"&&!window.ONB)render()}
setInterval(denKontrola,20000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)denKontrola(true)});
addEventListener("pageshow",()=>denKontrola(true));

/* ---------- rozumné hodnoty v zápise série ---------- */
const MAXV={kg:1000,r:200,rir:20};                  // viac nezdvihne ani svetový rekord – je to preklep
function medza(f,v){const k=f.replace("2",""),n=parseFloat(String(v).replace(",","."));if(!(n>0))return n===0?0:"";
 return Math.min(MAXV[k],k=="kg"?Math.round(n*100)/100:Math.round(n))}
// podozrivo veľa (oproti doterajšiemu maximu alebo nad 200 % silnej úrovne) → appka sa opýta; false = oprav to
function vahaOk(x,kg,r){const b=best(x);
 if(!(b>0&&kg>2*b&&kg-b>40||kg>60&&silPct(x,kg,r||1)>200))return true;
 return confirm(b?`Naozaj ${wt(kg)}? Doteraz si mal najviac ${wt(b)}.`:`Naozaj ${wt(kg)}? To je veľmi veľa – nie je to preklep?`)}
