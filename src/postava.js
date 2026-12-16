/* ============================================================
   POSTAVA V ANIMÁCIÁCH CVIKOV – rovnaký štýl ako naša svalová mapa (src/img/telo.webp):
   tmavosivé svaly s čiernym obrysom, precvičované svaly zafarbené (tyrkysová = hlavný, svetlá = pomocný).
   Každá časť tela je tvar okolo „kosti“: začína v bode 0,0 a ide dole po osi y (dĺžka L), +x = predok tela.
   cvKresli (cviky-popis.js) tvar položí medzi dva kĺby a otáča ho spolu s nimi.
   • pohľad zboku: CT, pohľad spredu: CF, zozadu: CZ
   • fl:1 vo vzore = postava otočená doľava (kliky, plank – hlava vľavo, brucho dole)
   Pod tvarmi sú ďalšie vzory pohybu – varianty cvikov, ktoré sa cvičia inak ako základ.
   Načíta sa hneď po cviky-popis.js.
   ============================================================ */
// [sval, tvar]: sval = kľúč z cvSvaly(), "" = bez svalu; čiary (L) kreslia delenie svalov
const CT={
 tors:[["","M-2,-2C-5,0-6.6,6-5.4,11C-4.4,15-3.6,17-4,20C-5,23-5,26-4,28.5L3.4,28.5C4.6,25 4.6,21 4.4,18C4.6,14 5.8,11.5 6.6,8.5C7,4.5 4.6,.5 2,-2Z"],
  ["tra","M-1.2,-3.5C-3.8,-1.5-5.5,1.5-5.9,4.8C-4,3.2-2.3,2.6-.6,2.4Z"],
  ["lat","M-1.8,3C-5,4-6.4,7-5.3,11C-4.4,14.6-3.8,16.5-3.9,18.6C-1.8,15.5.3,11.5.4,7.5C-.2,5-.9,3.6-1.8,3Z"],
  ["ere","M-3.9,18.6C-2.6,17-1.4,15.2-.7,14.6C-.5,17-.4,19-.4,21.5L-4.4,21.5Z"],
  ["chl","M1.1,6.4L6.850,6.4C6.7,10.6 3.6,11.2 1.2,9.5Z"],["chu","M1,1.1C4.3,.3 6.8,3 6.850,6.4L1.1,6.4C.5,4.5.5,2.8 1,1.1Z"],
  ["abs","M2,11.2C3.7,11.7 5.2,11.3 5.7,11.5C4.9,14 4.5,17 4.5,20C4.5,22.5 4.3,25 3.7,27L1.3,27C1.3,21 1,16 2,11.2Z"],
  ["L","M1.5,14.6L4.9,14.6M1.3,18L4.5,18M1.3,21.5L4.4,21.5M1.4,12.5C.2,15 0,18 .6,21"]],
 zad:[["glu","M-3.6,-6C-7.2,-4.5-7.6,1-4.8,4C-2,5.2.8,3 1,0C.8,-3.5-1.3,-5.6-3.6,-6Z"]],
 krk:[["","M-2.6,-6.5L2,-6.5C1.9,-4 2.3,-2.4 3.3,-.6L-3.3,.4C-2.6,-2-2.5,-4-2.6,-6.5Z"]],
 hlava:[["","M-4.9,1.2C-5.9,-3.2-3.2,-6.3.3,-6.3C3.6,-6.3 5.2,-3.8 5,-1.2L5.8,.9L5,1.5L5,3.3C4.7,4.9 3.5,5.5 1.9,5.3L1,6.6L-2.7,6.6C-3,4.6-4.5,3.6-4.9,1.2Z"],["L","M-1.2,-.6C-.2,-1.5.6,-.4.2,.7C-.1,1.6-1,1.7-1.2,.8M1.9,5.3L-1.8,3.8"]],
 rame:[["tri","M-2.3,0C-4.5,4-3.9,9-2,13.4L0,13.4C.6,9 0,4 .2,0Z"],["bic","M.2,0C0,4 .6,9 0,13.4L1.9,13.4C4.3,9.5 4,4 2.4,0Z"],["L","M-2.5,5C-1.7,8-1.6,10-1.3,12.5"],
  ["del","M-3.8,-.8C-4,-4.6 4,-4.8 4.2,-.4C4.2,2.8 1.8,5.6.5,7.4C-1.6,5.2-3.9,2.8-3.8,-.8Z"],["L","M-.9,-3.2C-1.5,0-.9,3.5.2,6.6M1.8,-2.9C2.2,0 1.6,3.2.7,6"]],
 pred:[["for","M-2.2,-.8C-3.4,3-2.5,8-1.4,12L1.4,12C2.2,8.5 3.5,3.5 2.1,-.8C1,-1.8-1.1,-1.8-2.2,-.8Z"],["L","M.4,.6C1,4.5.5,8 .2,11.4M-1.2,1C-1.3,4-.9,6-.6,8"],
  ["","M-1.5,10.8C-2.5,12-2.5,14.6-1,15.3C.5,15.9 2.4,15.3 2.4,13.4C2.4,12.2 1.9,11.3 1.4,10.8Z"],["L","M-.7,15.2L-.7,13.6M.6,15.5L.6,13.8"]],
 steh:[["ham","M-4.3,-.5C-5.7,5-4.5,12-2.7,17.4L0,17.4C.6,11 .4,5 .6,-1.5Z"],["qua","M.6,-1.5C.4,5 .6,11 0,17.4L2.9,17.4C4.7,12.5 6.2,6 4.4,-.5C3.4,-2 1.8,-2 .6,-1.5Z"],
  ["L","M2.5,0C3.9,5 3.5,11 1.7,15.5M-2.4,2C-3,7-2.5,11-1.6,15"]],
 lytk:[["cal","M-2.3,-.6C-5.4,3.5-4.7,8-2.1,12L-1.4,17L0,17C0,11-.2,5 .2,-1Z"],["tib","M.2,-1C-.2,5 0,11 0,17L1.5,17C2,11.5 3.3,5 2.6,-.4C1.8,-1.2 1,-1.4.2,-1Z"],["L","M-2.2,2.5C-2.7,6-2.1,9-1.5,11.5"]],
 chod:[["","M-2.5,.5C-2.9,-1.6-2,-3.7-1.3,-4.6L1.7,-4.6C2.5,-2.7 5,-2 7,-1.4C8.5,-.9 8.5,.5 7.7,.5Z"],["L","M-2,-.9L3,-.9"]]};
// pohľad spredu: jedna (pravá) strana, druhá je jej zrkadlo
const CF={
 tors:[["","M0,-3L2.8,-3C4,-1 7.6,-1.6 8.6,1C8.9,5 8,9 7.1,12C6.2,15.5 5.8,18 6,20C6.7,23 7.2,26 7.3,28.5L0,32Z"],
  ["tra","M2.2,-4.5C3.2,-2.3 5.2,-1.5 7,-.9L1.2,1.2C1.2,-1 1.5,-3 2.2,-4.5Z"],
  ["abs","M3.6,10.3C5,10 6.3,9.3 7,8.5C7,12 5.6,16 5.7,19.5C5.7,22 5.3,25 4,27.5L3.3,20Z"],
  ["chl","M.1,5.2L7.9,5.2C7.5,8 5.5,9.6 3.4,9.7C1.8,9.7.6,9 .1,8.2Z"],["chu","M.1,1.5C3,.5 6,.7 7.8,2.6C8,3.5 8,4.4 7.9,5.2L.1,5.2Z"],
  ["abs","M.15,10.2C1.3,10.4 2.5,10.4 3.2,10.6L3.3,13.3L.15,13.3Z"],["abs","M.15,13.8L3.3,13.8L3.2,16.6L.15,16.6Z"],["abs","M.15,17.1L3.2,17.1L3.1,19.9L.15,19.9Z"],["abs","M.15,20.4L3.1,20.4C3.1,23.5 1.7,27 .15,28.5Z"],
  ["L","M4.3,13.2L6.2,11.8M4.1,16L5.6,14.6M4.1,19L5.6,17.8"]],
 hlava:[["","M0,-6.3C3.8,-6.3 4.9,-3.5 4.7,-.6L5.3,-.4L5,1.7L4.4,1.8C4,4.2 2.3,6 0,6C-2.3,6-4,4.2-4.4,1.8L-5,1.7L-5.3,-.4L-4.7,-.6C-4.9,-3.5-3.8,-6.3 0,-6.3Z"]],
 krk:[["","M0,-6.5L2.7,-6.5C2.6,-4 2.9,-2.5 4.2,-1L0,.8Z"],["L","M2.2,-5.5L.2,.5"]],
 rame:[["tri","M-.5,0L2.6,1C3.9,4.5 3,9.5 1.9,13.4L.6,13.4Z"],["bic","M-2.3,1C-3.6,5-2.9,9.5-1.9,13.4L.9,13.4C2.5,9 2.2,5 1,2Z"],
  ["del","M-2.7,-.5C-2,-3.8 3,-4 4,0C4.4,3 3,5.5 1.7,7.5C.3,5-2.3,3-2.7,-.5Z"],["L","M.2,-2.9C0,.5.8,4 1.6,6.8"]],
 pred:[["for","M-2,-.8C-3,3-2.2,8-1.3,12L1.3,12C2.2,8.5 3.5,3.5 2.2,-.8C1,-1.7-1,-1.7-2,-.8Z"],["L","M.2,.6C.9,4.5.4,8 .1,11.4"],["","M-1.4,10.8C-2.4,12-2.4,14.6-1,15.3C.5,15.9 2.3,15.3 2.3,13.4C2.3,12.2 1.8,11.3 1.3,10.8Z"],["L","M-.6,15.2L-.6,13.6M.6,15.5L.6,13.8"]],
 steh:[["add","M-3.7,0C-3.9,5-3.2,10-2.2,13L.5,-1Z"],["qua","M-.8,-2.5L3.7,-1C5,5 4.2,12 2.8,17.4L-2.5,17.4C-3.3,12-2.7,5-.8,-2.5Z"],["L","M1.5,-1C2,5 1.7,10 .8,14.5M3.2,2C3.2,8 2.7,12 2,15.5M-1.6,6C-1.6,10-1.5,13-1,15.5"]],
 lytk:[["cal","M-2.3,-.6C-4.2,4-3.6,9-1.7,14L-1.3,17L1.3,17L1.7,14C3.5,9 4.2,4 2.5,-.6Z"],["tib","M-.8,0C-1.5,5-1,11-.6,17L1,17C1.3,11 1.8,5 1,0Z"]],
 chod:[["","M-2,-4L1.9,-4C2.3,-2.2 4.5,-1.5 4.9,-.3C5,.4 4.7,.6 4.2,.6L-2.2,.6C-2.7,-.8-2.6,-2.5-2,-4Z"]]};
// zozadu: trup, ruky a nohy s tricepsom, zadkom a zadnými stehnami
const CZ={...CF,
 tors:[["","M0,-3L2.8,-3C4,-1 7.6,-1.6 8.6,1C8.9,5 8,9 7.1,12C6.2,15.5 5.8,18 6,20C6.7,23 7.2,26 7.3,28.5L0,32Z"],
  ["lat","M3,5.5C5,6.5 7.2,6 8.1,5.5C8,9 7,12 6.2,15C5,17.5 2.8,19 .8,20.5C2,16 1.8,11 3,5.5Z"],["del","M3.2,1.2C5,.4 7,.6 8,1.5C8.2,3 8.2,4.2 8.1,5.5C6.5,6.2 4.5,5.6 3,4.8Z"],
  ["tra","M.1,-5L2.2,-4.5C3.2,-2.3 5.2,-1.5 7,-.9C4.6,.6 3.3,3 2.9,6C2.5,9.5 1.3,12.5.1,15Z"],["ere","M.1,15.5C1.3,16 1.5,18.5 1.5,20.5C2.4,21 3.5,21.5 4.5,23L.1,23.5Z"],
  ["glu","M.1,24C2.5,22 6,21.5 6.8,24C7.5,27.5 6.5,31 3.5,32C1.5,32.3.1,31.5.1,30Z"]],
 krk:[["tra","M0,-6.5L2.7,-6.5C2.6,-4 2.9,-2.5 4.2,-1L0,.8Z"]],
 rame:[["bic","M-2.3,1C-3.2,5-2.8,9.5-1.9,13.4L0,13.4L0,2Z"],["tri","M-1.6,1L2.6,1C3.9,4.5 3,9.5 1.9,13.4L-1.4,13.4C-2.4,9-2.2,5-1.6,1Z"],["L","M.4,6C0,8.5.2,10.5.4,13"],
  ["del","M-2.7,-.5C-2,-3.8 3,-4 4,0C4.4,3 3,5.5 1.7,7.5C.3,5-2.3,3-2.7,-.5Z"],["L","M.2,-2.9C0,.5.8,4 1.6,6.8"]],
 steh:[["ham","M-3.7,0L3.7,-1C5,5 4.2,12 2.8,17.4L-2.5,17.4C-3.6,12-4,5-3.7,0Z"],["L","M.2,1C.8,6 .4,11-.2,16"]],
 lytk:[["cal","M-2.3,-.6C-4.2,4-3.6,9-1.7,14L-1.3,17L1.3,17L1.7,14C3.5,9 4.2,4 2.5,-.6Z"],["L","M0,.5C.2,4 .1,7 0,10.5M-2.5,9.5C-1.5,11-.8,11.2 0,10.5C1,11.5 1.8,11 2.6,9.8"]]};

/* ktoré svaly sa na postave zafarbia: {kľúč tvaru: 1 hlavný | .5 pomocný} – z rovnakých údajov ako svalová mapa (zasah) */
function cvSvaly(x){const z=zasah(x),n=cvInfo(x).n,sv=(LIB.find(l=>l[0]==n)?.[2]||"")+" "+n,o={},d=(v,...K)=>K.forEach(k=>o[k]=Math.max(o[k]||0,v>=1?1:.5));
 for(const m in z){const v=z[m];
  if(m=="Horný hrudník")d(v,"chu");else if(m=="Dolný hrudník")d(v,"chl"),v>=1&&!/dolná/.test(sv)&&d(v,"chu");
  else if(m=="Ramená")d(v,"del");else if(m=="Biceps")d(v,"bic");else if(m=="Triceps")d(v,"tri");else if(m=="Core")d(v,"abs");else if(m=="Predlaktia")d(v,"for");
  else if(m=="Chrbát"){if(v<1)d(v,"lat","ere");else{if(/vzpriam|reťazec|Deadlift/i.test(sv))d(1,"ere");if(/trapéz/.test(sv))d(1,"tra");if(/latissimus/.test(sv))d(1,"lat");if(/stred|horný/.test(sv))d(1,"lat","tra");if(!o.ere&&!o.tra&&!o.lat)d(1,"lat")}}
  else if(m=="Nohy"){const H=[[/kvadri|výbuš/,"qua"],[/hamstr|reťaz|Deadlift/i,"ham"],[/zadok|sedac|reťaz|Deadlift/i,"glu"],[/lýtk|šľach/,"cal"],[/priťah/,"add"],[/holen/,"tib"]].filter(([r])=>r.test(sv));
   H.length?H.forEach(([,k])=>d(v,k)):d(v<1?.5:1,"qua","glu");if(o.add)d(.5,"qua");if(o.qua&&!o.glu)d(.5,"glu");if(o.glu&&!o.ham)d(.5,"ham")}}
 return o}

/* nakreslí postavu: att = pripnutie tvaru k bodu s otočením (cvKresli), seq = snímky pohybu, sv = zafarbené svaly */
function postava(P,seq,att,sv={}){const fv=!!P.fv,f0=seq[0],C=fv?(P.bk?CZ:CF):CT,fl=P.fl?-1:1;
 const tvar=(T,far,zrk)=>`<g class="${far?"cv-far":""}"${zrk?' transform="scale(-1,1)"':""}>${T.map(([k,d])=>k=="L"?`<path class="cv-ln" d="${d}"/>`:`<path class="${sv[k]?sv[k]>=1?"cv-m1":"cv-m2":"cv-sv"}" d="${d}"/>`).join("")}</g>`;
 // kosť A → B: otočenie tak, aby os y tvaru smerovala z A do B; dĺžka sa dorovná, keď je kĺb ďalej než kosť
 const kost=(A,B,T,L,far,zrk)=>{if(!f0[A]||!f0[B])return"";const t=tvar(T,far,zrk),q=seq.reduce((s,o)=>s+Math.hypot(o[B][0]-o[A][0],o[B][1]-o[A][1]),0)/seq.length/L;
  return att(A,Math.abs(q-1)>.03?`<g transform="scale(1,${q.toFixed(3)})">${t}</g>`:t,o=>Math.atan2(o[B][1]-o[A][1],o[B][0]-o[A][0])/DEG-90)};
 const oba=T=>[T,0,0],m=fl<0, trup=o=>Math.atan2(o.H[1]-o.N[1],o.H[0]-o.N[0])/DEG-90;
 const chod=(F,T,far,zrk)=>f0[F]&&f0[T]?att(F,fv?tvar(C.chod,far,zrk):`<g${m?' transform="scale(1,-1)"':""}>${tvar(C.chod,far)}</g>`,fv?()=>0:o=>Math.atan2(o[T][1]-o[F][1],o[T][0]-o[F][0])/DEG):"";
 const noha=(H,K,F,T,far,zrk)=>kost(K,F,C.lytk,17,far,zrk)+chod(F,T,far,zrk)+kost(H,K,C.steh,17,far,zrk);
 const ruka=(S,E,W,far,zrk)=>kost(E,W,C.pred,12,far,zrk)+kost(S,E,C.rame,13,far,zrk);
 if(fv){const zrkT=T=>tvar(T)+tvar(T,0,1),h=att("H","",trup); // trup z dvoch zrkadlových polovíc
  return noha("H2","K2","F2","T2",0,1)+noha("H1","K","F","T",0,0)+h+att("N",zrkT(C.krk)+zrkT(C.tors),trup)+att("Hd",tvar(C.hlava),trup)+ruka("S2","E2","W2",0,1)+ruka("S1","E","W",0,0)}
 return ruka("S2","E2","W2",1,m)+noha("H2","K2","F2","T2",1,m)+att("N",tvar(C.krk,0,m)+tvar(C.tors,0,m),trup)+att("Hd",tvar(C.hlava,0,m),trup)+noha("H1","K","F","T",0,m)+att("H",tvar(C.zad,0,m),trup)+ruka("S1","E","W",0,m)}

/* smer chodidla pri pohľade zboku, keď ho vzor nezadá: na zemi vodorovne, vo vzduchu kolmo na holeň, v kľaku a na bruchu natiahnuté */
function spicka(K,F,fl){const l=Math.hypot(F[0]-K[0],F[1]-K[1])||1,x=(F[0]-K[0])/l,y=(F[1]-K[1])/l,fr=fl?[-y,x]:[y,-x],z=fl?-1:1;
 let v=y>.62||F[1]>=86&&y>.45?[z,0]:fr[1]>.3?[x*.93+fr[0]*.3,y*.93+fr[1]*.3]:[fr[0]*.92+x*.35,fr[1]*.92+y*.35];
 return[F[0]+v[0]*6,F[1]+v[1]*6]}

/* ---------- opravy a ďalšie vzory pohybu ---------- */
// kliky, planky, kľak na štyroch: hlava vľavo, brucho dole; členky nad zemou, opreté o špičky
for(const k of["pushup","pushupd","renegade","pike","plank","mount","pushupb","joga","quad"])POHYB[k].fl=1;
{const sp=(k,a,b)=>{Object.assign(POHYB[k].a,a);Object.assign(POHYB[k].b,b||a)},S={f:[91.4,86.5],tt:[88,92]};
 sp("pushup",S,{f:[90.2,86.5],tt:[87,92]});sp("pushupb",S,{f:[90.2,86.5],tt:[87,92]});sp("renegade",{...S,f2:[91.4,86.5],tt2:[88,92]});sp("plank",{f:[90,86.5],tt:[86.6,92]});
 sp("mount",{...S,f2:[91.4,86.5],tt2:[88,92]},{...S,f2:[62,86],tt2:[58,91]});sp("pushupd",{f:[88,71],tt:[84.5,76]});sp("pike",{f:[82,86.5],tt:[78.5,92]});sp("joga",{f:[80,87],tt:[76,92]},{f:[94,87],tt:[92,92]});
 sp("quad",{tt:[84,91]},{tt:[99,65]})}
const V=(k,a,b,x={})=>({...POHYB[k],a:{...POHYB[k].a,...a},b:{...POHYB[k].b,...b},...x});
// jednoručky s osou do strán vidno zboku len z konca (palce k sebe); pri kladivovom úchope celé
for(const k of["bench","incline","ohp","ohps","front","curl","icurl","spider","preach","lat","lats","rdl","rdl1","dcurl","yr"])POHYB[k].ende=1;
for(const k of["lats","pecdeck","flyr","twists","flyt"])POHYB[k].sed=1; // sed (ľah) spredu
for(const k of["pullup","vis","scap","flyr"])POHYB[k].bk=1;       // chrbát vidno zozadu
Object.assign(POHYB.wall.a,{h:[29,74],f:[46,92]});Object.assign(POHYB.wall.b,{h:[29,74.5],f:[46,92]});
Object.assign(POHYB,{
 // hrudník
 decline:{ende:1,a:{h:[60,55],t:285,w:[41,56],e:1,f:[82,72],k:-1},b:{h:[60,55],t:285,w:[38,38.5],e:1,f:[82,72],k:-1},sc:`<line x1="22" y1="71" x2="64" y2="59" stroke-width="4"/><line x1="30" y1="70" x2="30" y2="92"/><line x1="60" y1="62" x2="60" y2="92"/><line x1="60" y1="80" x2="80" y2="76"/>`},
 floorp:{ende:1,a:{h:[62,86],t:270,w:[38,78],e:1,f:[82,91]},b:{h:[62,86],t:270,w:[36,62],e:1,f:[82,91]}},
 benchn:V("bench",{w:[44,57]},{w:[38,38]}),                         // úzko / podhmatom – na spodok hrudníka
 benchk:V("bench",{w:[33,57]},{w:[34,38]}),                         // guillotine – ku krku
 benchp:V("bench",{},{},{pz:"a",dr:3.4}),                             // pauza na hrudníku
 benchs:V("bench",{w:[38,52]},{},{pz:"a",dr:3.2}),                    // Spoto – zastaví nad hrudníkom
 benchl:V("bench",{f:[95.5,60]},{f:[95.5,60]}),                       // Larsen – nohy natiahnuté vo vzduchu
 hexp:V("bench",{w:[40,55]},{w:[37,38]},{ende:0}),
 cpress:{a:{h:[48,58],t:174,w:[57,37],e:1,f:[58,92],f2:[38,92],k2:-1},b:{h:[48,58],t:172,w:[75,36],e:1,f:[58,92],f2:[38,92],k2:-1},ca:[4,38]},
 pushdf:V("pushup",{w:[35,86]},{w:[35,86],h:[56.3,86.8]},{sc:BOX(29,86,12,6)}),
 pushdi:V("pushup",{w:[38.5,92]},{w:[38.5,92]}),
 pusharch:{fv:1,bk:1,nz:1,pr:"",a:{h:[50,58],w:[80,30],w2:[20,30],e:1,f:[52,92]},b:{h:[60,58],t:176,w:[80,31],w2:[20,36],e:-1,f:[54,91]}},
 pushwide:{fv:1,bk:1,nz:1,pr:"",a:{h:[50,58],w:[80.5,30],e:1,f:[52,92]},b:{h:[50,58],w:[74,37],e:1,f:[52,92]}},
 // ramená
 arnold:{fv:1,kf:[{h:[50,58],w:[54.5,32],e:1},{h:[50,58],w:[70,23],e:1},{h:[50,58],w:[56,7.5],e:1},{h:[50,58],w:[70,23],e:1}],dr:3},
 ppress:{ende:1,kf:[{h:[50,58],w:[57,31],e:1,f:[52,92]},{h:[47,64],w:[54,37],e:1,f:[52,92]},{h:[50,58],w:[55,18],e:1,f:[52,92]},{h:[50,58],w:[51,7.5],e:1,f:[52,92]},{h:[50,58],w:[55,18],e:1,f:[52,92]}],dr:3},
 zpress:{ende:1,a:{h:[42,87],w:[49,60],e:1,f:[75,90],k:-1},b:{h:[42,87],w:[43,36.5],e:1,f:[75,90],k:-1}},
 btn:{a:{h:[50,58],w:[44,28],e:-1},b:{h:[50,58],w:[49,7.5],e:-1}},
 bradf:{kf:[{h:[50,58],w:[57,29],e:1},{h:[50,58],w:[50,13],e:1},{h:[50,58],w:[43,27],e:1},{h:[50,58],w:[50,13],e:1}],dr:3.4},
 cuban:{fv:1,kf:[{w:[58,56]},{w:[69,45]},{w:[70,21]},{w:[58,7.5]},{w:[70,21]},{w:[69,45]}].map(p=>({h:[50,58],e:p.w[1]>50?1:-1,...p})),dr:4},
 rdrow:{a:{h:[48,60],t:112,w:[73,73],e:1,f:[52,92]},b:{h:[48,60],t:112,w:[70,58],e:1,f:[52,92]},ca:[96,60]},
 latl:{fv:1,one:1,ende:1,a:{h:[42,60],t:162,w:[60,59],w2:[26,42],e2:-1,f:[42,92],f2:[33,92]},b:{h:[42,60],t:162,w:[80,36],w2:[26,42],e:1,e2:-1,f:[42,92],f2:[33,92]},ca:[26,90],sc:`<line x1="26" y1="6" x2="26" y2="92" stroke-width="3.4"/>`},
 rearc:{fv:1,bk:1,a:{h:[50,58],w:[45,34],e:1},b:{h:[50,58],w:[80,32],e:1},ca:[4,30]},
 // chrbát
 chinup:{fv:1,visi:1,a:{h:[50,56],w:[57,6],f:[54,90]},b:{h:[50,37],w:[57,6],e:-1,f:[54,71]},sc:HRA(4),pr:""},
 pullw:{fv:1,bk:1,visi:1,a:{h:[50,57],w:[70,10],f:[54,91]},b:{h:[50,43],w:[70,10],e:1,f:[54,77]},sc:HRA(8),pr:""},
 pulln:{fv:1,bk:1,visi:1,a:{h:[50,56],w:[59,6],f:[54,90]},b:{h:[50,38],w:[59,6],e:1,f:[54,72]},sc:HRA(4)+`<line x1="59" y1="1" x2="59" y2="9"/><line x1="41" y1="1" x2="41" y2="9"/>`,pr:""},
 pdw:{fv:1,sed:1,bk:1,a:{h:[50,66],w:[68,19],e:1,f:[60,92]},b:{h:[50,66],w:[70,39],e:1,f:[60,92]},sc:`<rect x="36" y="67" width="28" height="4" rx="2"/><line x1="50" y1="71" x2="50" y2="92"/>`,ca:[50,2],pr:"latbar"},
 pdr:{fv:1,sed:1,a:{h:[50,66],w:[57,16.5],e:1,f:[60,92]},b:{h:[50,66],w:[57,41],e:1,f:[60,92]},sc:`<rect x="36" y="67" width="28" height="4" rx="2"/><line x1="50" y1="71" x2="50" y2="92"/>`,ca:[50,2],pr:"latbar"},
 pendlay:{a:{h:[42,60],t:100,w:[68,83.5],e:1,f:[52,92]},b:{h:[42,60],t:100,w:[59,67],e:1,f:[52,92]}},
 yates:{a:{h:[46,60],t:145,w:[63,63],e:1,f:[52,92]},b:{h:[46,60],t:145,w:[55,55],e:1,f:[52,92]}},
 meadows:{a:{h:[42,60],t:115,w:[68,76],e:1,f:[54,92],f2:[32,92],k2:-1,q:[97,91]},b:{h:[42,60],t:115,w:[56,62],e:1,f:[54,92],f2:[32,92],k2:-1,q:[97,91]}},
 hirow:{a:{h:[42,66],t:176,w:[62,26],e:1,f:[62,90]},b:{h:[42,66],t:180,w:[52,46],e:1,f:[62,90]},sc:SED(30,67)+OP(52,62,52,44),mp:[80,14],mt:94},
 lowrow:{a:{h:[42,66],t:174,w:[65,54],e:1,f:[62,90]},b:{h:[42,66],t:182,w:[47,60],e:1,f:[62,90]},sc:SED(30,67)+OP(54,62,54,44),mp:[80,30],mt:94},
 dls:{fv:1,a:{h:[50,81],w:[53,79.5],e:1,f:[69,92],k:-1},b:{h:[50,59],w:[53,57.5],e:1,f:[69,92],k:-1}},
 dld:V("dl",{h:[40,66],w:[62,82],f:[52,87]},{h:[50,53],w:[52,52],f:[52,87]},{sc:BOX(42,87,24,5)}),
 rack:V("dl",{h:[43,60],t:140,w:[61,66]},{},{sc:`<line x1="50" y1="75" x2="74" y2="75" stroke-width="3"/><line x1="72" y1="20" x2="72" y2="92"/>`}),
 sldl:V("rdl",{h:[37,58],t:97,w:[64,84]},{},{ende:1}),
 jeff:{a:{h:[46,50],t:52,w:[67,86],e:1,f:[50,84]},b:{h:[50,50],w:[53,49],e:1,f:[51,84]},dr:4.5,sc:BOX(40,84,22,8)},
 shrugb:V("shrug",{w:[46,57]},{w:[46,52]}),
 hpull:{a:{h:[42,62],t:148,w:[58,64],e:1,f:[52,92]},b:{h:[50,55],t:182,w:[57,35],e:-1,f:[52,88],tt:[57,92]},dr:1.8},
 // ruky
 hammer:V("curl",{},{},{ende:0}),
 cbham:{fv:1,one:1,a:{h:[50,58],w:[59,57],w2:[41,57],e:1},b:{h:[50,58],w:[47,39],w2:[41,57],e:1}},
 c21:{ende:1,kf:[[53,57],[62,46],[53,57],[62,46],[55,34],[62,46],[55,34],[62,46]].map(w=>({h:[50,58],w,e:1})),dr:6,ca:[56,90]},
 waiter:V("curl",{},{},{ende:0}),
 jm:V("skull",{w:[33,52]},{}),
 cbtri:{fv:1,one:1,a:{h:[50,58],w:[47,36],w2:[41,57],e:-1},b:{h:[50,58],w:[74,50],w2:[41,57],e:-1},ca:[4,30]},
 // stred tela
 ocrunch:{a:{h:[60,87],t:268,wr:[-4,-3],w2:[60,78],f:[78,91]},b:{h:[60,87],t:228,w:[62,70],w2:[34,66],e:1,f:[78,91]},pr:""},
 copen:{fv:1,a:{h:[84,50],wz:[28,38],w2z:[26,91],e:-1,e2:1,f:[86,84],rot:[-78,86,84]},b:{h:[84,50],wz:[28,34],w2z:[26,91],e:-1,e2:1,f:[86,84],rot:[-72,86,84]},pr:"",sc:LAV(74,78,24)},
 // nohy
 squatp:V("squat",{},{},{pz:"b",dr:3.6}),
 lp1:V("lp",{f2:[66,90],k2:1},{f2:[66,90],k2:1}),
 lext1:V("lext",{f2:[60,80]},{f2:[60,80]}),
 lungef:{a:{h:[44,58],wr:[2,24],f:[45,92],f2:[44,92]},b:{h:[50,75],wr:[2,24],f:[66,92],f2:[31,90],k2:-1,tt2:[35,92]}},
 lunger:{a:{h:[56,58],wr:[2,24],f:[57,92],f2:[56,92]},b:{h:[46,75],wr:[2,24],f:[60,92],f2:[27,90],k2:-1,tt2:[31,92]}},
 lungew:{kf:[{h:[48,75],f:[65,92],f2:[29,90],k2:-1},{h:[50,58],f:[51,92],f2:[44,84]},{h:[48,75],f:[29,90],k:-1,f2:[65,92]},{h:[50,58],f:[44,84],f2:[51,92]}].map(p=>({wr:[2,24],...p})),dr:3.4},
 ghr:{a:{h:[44,41],t:180,wr:[6,6],f:[25,57],k:1,tt:[24,63]},b:{h:[57,52],t:100,wr:[6,6],f:[25,57],k:1,tt:[24,63]},pr:"",sc:`<ellipse cx="43" cy="62" rx="8" ry="5"/><line x1="43" y1="66" x2="43" y2="92"/><line x1="20" y1="64" x2="20" y2="92"/><line x1="20" y1="90" x2="60" y2="90"/><circle cx="21" cy="52" r="3"/>`},
 frog:V("bridge",{f:[60,90],h:[46,87]},{f:[60,90],h:[48,76]},{dr:1.6})
});
// cvik → vlastný vzor (CVP = základ, CVX = variant s konkrétnym vybavením)
for(const[n,k]of Object.entries({"Reverse Grip Bench Press":"benchn","Guillotine Press":"benchk","Decline Bench Press":"decline","Deficit Push-Up":"pushdf","Wide Push-Up":"pushwide","Archer Push-Up":"pusharch","Diamond Push-Up":"pushdi","Floor Press":"floorp",
 "Hex Press":"hexp","Paused Bench Press":"benchp","Spoto Press":"benchs","Larsen Press":"benchl","Close Grip Bench Press":"benchn","Arnold Press":"arnold","Push Press":"ppress","Z Press":"zpress","Behind-the-Neck Press":"btn","Bradford Press":"bradf","Cuban Press":"cuban",
 "Rear Delt Row":"rdrow","Lean-Away Lateral Raise":"latl","Chin-Up":"chinup","Wide Grip Pull-Up":"pullw","Neutral Grip Pull-Up":"pulln","Lat Pulldown":"pdw","Reverse Grip Lat Pulldown":"pdr","Pendlay Row":"pendlay","Yates Row":"yates","Meadows Row":"meadows",
 "High Row":"hirow","Low Row":"lowrow","Sumo Deadlift":"dls","Deficit Deadlift":"dld","Rack Pull":"rack","Stiff Leg Deadlift":"sldl","Jefferson Curl":"jeff","Behind-the-Back Shrug":"shrugb","Snatch Grip High Pull":"hpull","Hammer Curl":"hammer","Cross Body Hammer Curl":"cbham",
 "21s":"c21","Waiter Curl":"waiter","JM Press":"jm","Cross Body Triceps Extension":"cbtri","Oblique Crunch":"ocrunch","Copenhagen Plank":"copen","Pause Squat":"squatp","Single Leg Press":"lp1","Single Leg Extension":"lext1","Lunge":"lungef","Reverse Lunge":"lunger","Walking Lunge":"lungew",
 "Glute Ham Raise":"ghr","Frog Pump":"frog"}))CVP[n][0]=k;
Object.assign(CVX,{"Chest Press (Cable)":"cpress","Chest Press (Band)":"cpress","Rear Delt Fly (Cable)":"rearc","Rear Delt Fly (Machine)":"flyr","Squat (Dumbbell)":"squatd"});
