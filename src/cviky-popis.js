/* ============================================================
   DETAIL CVIKU – ako sa cvik robí, animovaná ilustrácia, zapojené svaly a moje výkony
   • ilustrácia: vlastná animovaná postavička (SVG). Každý vzor pohybu (POHYB) má
     začiatočnú (a) a koncovú (b) polohu – body tela sa dopočítajú z dĺžok končatín (IK),
     takže stačí zadať, kde sú boky, náklon trupu a kde má byť ruka / chodidlo.
     Pomôcka (činka, jednoručky, kladka…) sa kreslí podľa vybavenia cviku.
   • technika: TECH = spoločné kroky pre rodinu cvikov, CVP = poznámka ku konkrétnemu cviku.
     Texty sú vlastné, podľa bežných trénerských zásad (NSCA, ExRx, ACE) – nie skopírované.
   • výkony: odhad maxima (vzorec Epley), rekord, súčet sérií a graf z mojich tréningov.
   Načítava sa po workout.js (používa VIEWS, ACT, LIB, MU, zasah, body, lines, wt, PK).
   ============================================================ */

/* ---------- kostra postavičky (viewBox 100 × 100, podlaha y = 92) ----------
   uhly: 0° = dole, 90° = dopredu (+x), 180° = hore, 270° = dozadu (-x)
   pozícia: h = boky, t = trup, w = ruka (alebo wr = ruka voči ramenu), e = smer lakťa ±1,
   f = chodidlo, k = smer kolena ±1, w2/f2 = druhá ruka/noha, s = vytiahnutie ramien, tt = špička,
   q = pomocný bod (lopta, kotva landminu…), u = číslo 0–1 pre pomôcky (švihadlo, laná),
   rot = [uhol, x, y] otočí celú postavu (bočný plank) */
const DEG=Math.PI/180,UH=(a,l)=>[Math.sin(a*DEG)*l,Math.cos(a*DEG)*l],BODP=(A,v)=>[A[0]+v[0],A[1]+v[1]];
// inverzná kinematika: kĺb (lakeť/koleno) medzi bodom A a cieľom B pri dĺžkach l1, l2
function ik(A,B,l1,l2,s){const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.min(l1+l2-.01,Math.max(Math.abs(l1-l2)+.01,Math.hypot(dx,dy))),
 ux=dx/(Math.hypot(dx,dy)||1),uy=dy/(Math.hypot(dx,dy)||1),a=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));
 return [A[0]+l1*(ux*Math.cos(a)-s*uy*Math.sin(a)),A[1]+l1*(uy*Math.cos(a)+s*ux*Math.sin(a))]}
function kostra(P,fv){if(P.rot)P=odtoc(P);const H=P.h,t=P.t??180,N=BODP(H,UH(t,26)),Hd=BODP(N,UH(t,7.5)),so=fv?6:0,ho=fv?4:0,
 S1=[N[0]+so,N[1]-(P.s||0)],H1=[H[0]+ho,H[1]],W=P.w||BODP(N,P.wr||[3,24]),E=ik(S1,W,13,12,P.e??1),
 sd=fv&&P.sed, // sed spredu: stehná smerujú k nám, preto sú skrátené
 F=sd?[H1[0]+4,Math.max(H1[1]+25,92)]:P.f||[H1[0]+(fv?2:1),92],K=sd?[H1[0]+4.5,H1[1]+9]:ik(H1,F,17,17,P.k??-1),T=P.tt||(fv?BODP(F,[3,0]):spicka(K,F,P.fl)),o={H,N,Hd,S1,E,W,H1,K,F,T,u:P.u??0},m=x=>[2*H[0]-x[0],x[1]];
 if(fv||P.w2||P.wr2){const S2=fv?[N[0]-so,S1[1]]:S1,W2=P.w2||(P.wr2?BODP(N,P.wr2):m(W));Object.assign(o,{S2,W2,E2:P.w2||P.wr2?ik(S2,W2,13,12,P.e2??P.e??1):m(E)})}
 if(fv||P.f2){const H2=fv?[H[0]-ho,H[1]]:H1,F2=P.f2||m(F);Object.assign(o,{H2,F2,K2:P.f2?ik(H2,F2,17,17,P.k2??P.k??-1):m(K),T2:P.tt2});o.T2??=P.f2?fv?BODP(F2,[-3,0]):spicka(o.K2,F2,P.fl):m(T)}
 if(P.q)o.Q=P.q;
 if(P.rot){const[d,cx,cy]=P.rot,c=Math.cos(d*DEG),s=Math.sin(d*DEG); // otočenie celej postavy okolo bodu
  for(const k in o)if(Array.isArray(o[k])&&k!="Q"){const[x,y]=o[k];o[k]=[cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c]}}
 return o}

// pri otočenej postave (rot) sa ruky môžu zadať v skutočnej polohe na obrázku (wz, w2z) – prepočítajú sa späť
function odtoc(P){const[d,cx,cy]=P.rot,c=Math.cos(-d*DEG),s=Math.sin(-d*DEG),b=([x,y])=>[cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c];
 return{...P,...(P.wz?{w:b(P.wz)}:{}),...(P.w2z?{w2:b(P.w2z)}:{})}}
/* ---------- kulisy (lavice, stroje, hrazda…) – kreslia sa sivou ---------- */
const LAV=(x,y,w)=>`<rect x="${x}" y="${y}" width="${w}" height="4" rx="2"/><line x1="${x+5}" y1="${y+4}" x2="${x+5}" y2="92"/><line x1="${x+w-5}" y1="${y+4}" x2="${x+w-5}" y2="92"/>`,
 HRA=y=>`<line x1="20" y1="${y}" x2="80" y2="${y}"/><line x1="22" y1="${y}" x2="22" y2="92"/><line x1="78" y1="${y}" x2="78" y2="92"/>`,
 SED=(x,y)=>`<rect x="${x}" y="${y}" width="22" height="4" rx="2"/><line x1="${x+11}" y1="${y+4}" x2="${x+11}" y2="92"/>`,
 OP=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="4.5"/>`, // operadlo / podložka
 BOX=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`,
 PAS=(n=0)=>`<g transform="rotate(${-n} 50 92)"><rect x="14" y="88" width="72" height="5" rx="2.5"/></g><line x1="80" y1="${88-n*.6}" x2="86" y2="40"/><line x1="78" y1="40" x2="90" y2="40"/>`, // bežiaci pás
 SEDK=`<rect x="31" y="61" width="16" height="4" rx="2"/><line x1="40" y1="65" x2="52" y2="92"/><line x1="40" y1="92" x2="72" y2="92"/><line x1="56" y1="80" x2="72" y2="44"/><line x1="68" y1="44" x2="78" y2="44"/>`; // rotoped

/* vzory pohybu: a → b → a (alebo kf = kolobeh polôh); fv = pohľad spredu; ca = bod kladky; cat = čo je ku kladke
   pripnuté (W ruka, F noha, K koleno); mp = os ramena stroja; lv = rameno stroja s valcom pri nohe; sc = kulisy;
   pr = vynútená pomôcka; nz = bez podlahy (pohľad zhora, voda); dr = dĺžka jedného opakovania v s */
const POHYB={
 // hrudník
 bench:{a:{h:[62,62],t:270,w:[38,57],e:1,f:[77,90],k:-1},b:{h:[62,62],t:270,w:[36,38],e:1,f:[77,90],k:-1},sc:LAV(24,63,46)},
 incline:{a:{h:[64,66],t:235,w:[47,46],e:1,f:[80,90]},b:{h:[64,66],t:235,w:[50,27],e:1,f:[80,90]},sc:`<line x1="36" y1="49" x2="66" y2="69" stroke-width="4"/><line x1="60" y1="69" x2="60" y2="92"/>`},
 sedtlak:{a:{h:[40,66],t:185,w:[45,44],e:1,f:[62,90]},b:{h:[40,66],t:185,w:[63,42],e:1,f:[62,90]},sc:SED(28,67)+OP(33,66,30,34),ca:[4,40],mt:8},
 sedinc:{a:{h:[40,66],t:200,w:[42,40],e:1,f:[64,90]},b:{h:[40,66],t:200,w:[46,20],e:1,f:[64,90]},sc:SED(28,67)+OP(34,66,24,38),mt:8,mp:[24,34]},
 flyt:{fv:1,nz:1,a:{h:[50,62],w:[86,37],e:1,f:[52,96]},b:{h:[50,62],w:[55,33],e:1,f:[52,96]},sc:`<rect x="41" y="17" width="18" height="52" rx="4"/>`}, // pohľad zhora na lavicu
 fly:{fv:1,a:{h:[50,58],w:[84,36],e:1},b:{h:[50,58],w:[53,45],e:1},ca:[96,12]},
 flyhl:{fv:1,a:{h:[50,58],w:[82,18],e:1},b:{h:[50,58],w:[55,60],e:1},ca:[96,8]},
 flylh:{fv:1,a:{h:[50,58],w:[80,68],e:1},b:{h:[50,58],w:[55,26],e:1},ca:[96,88]},
 pecdeck:{fv:1,a:{h:[50,62],w:[72,24],e:-1,f:[60,92]},b:{h:[50,62],w:[56,24],e:-1,f:[60,92]},sc:`<rect x="41" y="20" width="18" height="44" rx="3"/><rect x="34" y="63" width="32" height="4" rx="2"/>`,mp:[72,8]},
 flyr:{fv:1,a:{h:[50,62],w:[55,32],e:1,f:[60,92]},b:{h:[50,62],w:[84,34],e:1,f:[60,92]},sc:`<rect x="34" y="63" width="32" height="4" rx="2"/>`,ca:[60,36],mp:[62,10]},
 pullover:{a:{h:[62,62],t:270,w:[14,60],e:1,f:[77,90]},b:{h:[62,62],t:270,w:[37,38],e:1,f:[77,90]},sc:LAV(24,63,46),ca:[2,62]},
 mpull:{a:{h:[44,66],t:182,w:[46,14],e:1,f:[64,90]},b:{h:[44,66],t:182,w:[60,56],e:1,f:[64,90]},sc:SED(32,67)+OP(37,66,35,32),mp:[42,40],mt:8},
 svend:{a:{h:[50,58],w:[56,42],e:1},b:{h:[50,58],w:[74,40],e:1},ca:[4,42]},
 pushup:{a:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91]},b:{h:[56.3,86.6],t:262.6,w:[35,92],e:-1,f:[90,91]},pr:""},
 pushupd:{a:{h:[56,72],t:240,w:[30,92],f:[88,76]},b:{h:[54,79],t:252,w:[30,92],e:-1,f:[88,76]},sc:BOX(80,78,16,14),pr:""},
 renegade:{a:{h:[58.8,77.6],t:246.7,w:[35,90],w2:[35,90],f:[90,91]},b:{h:[58.8,77.6],t:246.7,w:[44,74],e:-1,w2:[35,90],f:[90,91]}},
 pike:{a:{h:[56,48],t:320,w:[34,91],f:[80,91]},b:{h:[56,52],t:328,w:[34,91],e:-1,f:[80,91]},pr:""},
 hspu:{a:{h:[50,42],t:0,w:[44,91],e:1,f:[50,8]},b:{h:[50,52],t:0,w:[44,91],e:-1,f:[50,18]},sc:`<line x1="62" y1="2" x2="62" y2="92" stroke-width="4"/>`,pr:""}, // stojka pri stene
 dip:{visi:1,a:{h:[50,56],t:185,w:[48,57],f:[40,80]},b:{h:[50,68],t:185,w:[48,57],e:1,f:[40,90]},sc:`<line x1="34" y1="58" x2="62" y2="58"/><line x1="58" y1="58" x2="58" y2="92"/>`},
 dipc:{visi:1,a:{h:[48,56],t:200,w:[52,57],f:[38,80]},b:{h:[50,68],t:210,w:[52,57],e:1,f:[40,90]},sc:`<line x1="34" y1="58" x2="64" y2="58"/><line x1="60" y1="58" x2="60" y2="92"/>`}, // na hrudník – predklon
 bdip:{a:{h:[38,60],t:180,w:[32,62],e:-1,f:[76,91],k:1},b:{h:[38,74],t:180,w:[32,62],e:-1,f:[76,91],k:1},sc:LAV(14,63,24),pr:""},
 mdip:{a:{h:[44,66],t:180,w:[52,46],e:-1,f:[64,90]},b:{h:[44,66],t:180,w:[50,64],e:-1,f:[64,90]},sc:SED(32,67)+OP(37,66,35,34),mt:8,mp:[30,56]},
 // ramená
 ohp:{a:{h:[50,58],w:[57,31],e:1},b:{h:[50,58],w:[52,8],e:1}},
 ohps:{a:{h:[46,66],t:180,w:[53,38],e:1,f:[64,90]},b:{h:[46,66],t:180,w:[48,16],e:1,f:[64,90]},sc:SED(34,67)+OP(39,66,38,28),mt:8,mp:[30,30]},
 lmp:{a:{h:[50,58],t:172,w:[59,32],e:1,f:[51,92],q:[97,91]},b:{h:[50,58],t:172,w:[72,13],e:1,f:[51,92],q:[97,91]}},
 lat:{fv:1,a:{h:[50,58],w:[59,56],e:1},b:{h:[50,58],w:[80,31],e:1},ca:[44,90]},
 lats:{fv:1,a:{h:[50,64],w:[59,62],e:1,f:[60,92]},b:{h:[50,64],w:[80,37],e:1,f:[60,92]},sc:`<rect x="34" y="65" width="32" height="4" rx="2"/>`,mp:[56,38]},
 yr:{fv:1,a:{h:[50,58],w:[59,56],e:1},b:{h:[50,58],w:[70,12],e:1},ca:[40,90]},
 front:{a:{h:[50,58],w:[53,57],e:1},b:{h:[50,58],w:[75,30],e:1},ca:[40,90]},
 rear:{a:{h:[48,60],t:118,w:[73,73],e:1,f:[52,92]},b:{h:[48,60],t:118,w:[60,50],e:1,f:[52,92]},ca:[96,88]},
 face:{a:{h:[50,58],w:[74,30],e:-1},b:{h:[50,58],w:[55,27],e:-1},ca:[97,28]},
 upr:{fv:1,a:{h:[50,58],w:[53,56],e:-1},b:{h:[50,58],w:[54,40],e:-1},ca:[56,91]},
 extrot:{fv:1,a:{h:[50,58],w:[58,46],e:1},b:{h:[50,58],w:[76,44],e:1},ca:[30,46]},
 // chrbát
 pullup:{fv:1,visi:1,a:{h:[50,56],w:[64,6],f:[54,90]},b:{h:[50,38],w:[64,6],e:1,f:[54,72]},sc:HRA(4),pr:""},
 pulldown:{a:{h:[46,66],w:[50,16],e:1,f:[66,90]},b:{h:[46,66],t:172,w:[54,40],e:1,f:[66,90]},sc:SED(34,67)+`<rect x="58" y="60" width="10" height="4" rx="2"/>`,ca:[50,2]},
 straight:{a:{h:[50,58],t:170,w:[72,20],e:1},b:{h:[50,58],t:170,w:[58,58],e:1},ca:[94,6]},
 row:{a:{h:[46,60],t:125,w:[70,72],e:1,f:[52,92]},b:{h:[46,60],t:125,w:[58,57],e:1,f:[52,92]},ca:[96,80]},
 rowcs:{a:{h:[40,62],t:130,w:[61,70],e:1,f:[46,92]},b:{h:[40,62],t:130,w:[50,56],e:1,f:[46,92]},sc:OP(46,67,68,48)+`<line x1="60" y1="58" x2="60" y2="92"/>`,mt:92,mp:[70,74]},
 seal:{a:{h:[38,55],t:90,w:[64,80],e:1,f:[6,56],k:1},b:{h:[38,55],t:90,w:[54,62],e:1,f:[6,56],k:1},sc:LAV(18,58,52)},
 row1:{a:{h:[40,58],t:100,w:[66,84],e:1,f:[36,92],f2:[58,92],w2:[78,66]},b:{h:[40,58],t:100,w:[52,66],e:1,f:[36,92],f2:[58,92],w2:[78,66]},sc:LAV(62,67,30)},
 tbar:{a:{h:[44,60],t:125,w:[64,74],e:1,f:[50,92],q:[4,91]},b:{h:[44,60],t:125,w:[56,58],e:1,f:[50,92],q:[4,91]}},
 rowseat:{a:{h:[40,74],t:186,w:[66,54],e:1,f:[74,88]},b:{h:[40,74],t:178,w:[48,58],e:1,f:[74,88]},sc:`<rect x="26" y="75" width="30" height="4" rx="2"/><line x1="40" y1="79" x2="40" y2="92"/><line x1="72" y1="80" x2="78" y2="92" stroke-width="4"/>`,ca:[97,58],mt:94,mp:[78,58]},
 invrow:{a:{h:[56,80],t:255,w:[33,50],f:[92,90]},b:{h:[56,70],t:262,w:[33,50],e:1,f:[92,90]},sc:HRA(50),pr:""},
 dl:{a:{h:[40,70],t:125,w:[62,82],e:1,f:[52,92]},b:{h:[50,58],w:[52,57],e:1,f:[52,92]}},
 rdl:{a:{h:[38,58],t:110,w:[64,76],e:1,f:[50,92]},b:{h:[50,58],w:[52,57],e:1,f:[51,92]},ca:[4,88]},
 rdl1:{a:{h:[44,58],t:105,w:[68,80],e:1,f:[50,92],f2:[12,52],k2:1},b:{h:[50,58],w:[52,57],e:1,f:[51,92],f2:[44,90],k2:1}},
 pullt:{a:{h:[42,58],t:115,w:[50,82],e:1,f:[52,92]},b:{h:[52,58],t:178,w:[57,60],e:1,f:[52,92]},ca:[4,88]}, // pull-through
 gm:{a:{h:[38,58],t:110,wr:[-3,-2],e:1,f:[50,92]},b:{h:[50,58],wr:[-3,-2],e:1,f:[51,92]}},
 backext:{a:{h:[50,60],t:25,wr:[3,3],f:[20,74],k:1},b:{h:[50,60],t:95,wr:[3,3],f:[20,74],k:1},sc:`<rect x="42" y="61" width="14" height="4" rx="2"/><line x1="49" y1="65" x2="49" y2="92"/><line x1="18" y1="78" x2="49" y2="92"/>`},
 revhyper:{a:{h:[52,62],t:90,w:[80,62],f:[46,94]},b:{h:[52,62],t:90,w:[80,62],f:[19,60]},sc:LAV(52,63,30),pr:""},
 superman:{a:{h:[50,86],t:90,w:[100,88],f:[16,89]},b:{h:[50,86],t:100,w:[98,74],f:[17,80]},pr:""},
 shrug:{a:{h:[50,58],w:[52,57],e:1},b:{h:[50,58],s:5,w:[52,52],e:1},ca:[54,91]},
 vis:{fv:1,visi:1,a:{h:[50,56],w:[62,6],f:[54,90]},b:{h:[50,57],w:[62,6],f:[54,91]},sc:HRA(4),pr:""},
 scap:{fv:1,visi:1,a:{h:[50,58],w:[62,6],f:[54,92]},b:{h:[50,53],s:-5,w:[62,6],f:[54,87]},sc:HRA(4),pr:""},
 // ruky
 curl:{a:{h:[50,58],w:[53,57],e:1},b:{h:[50,58],w:[55,34],e:1},ca:[56,90]},
 dcurl:{a:{h:[50,58],w:[52,57],e:-1},b:{h:[50,58],w:[52,40],e:-1}}, // drag curl – lakte idú dozadu
 preach:{a:{h:[42,66],t:182,w:[66,60],e:1,f:[60,90]},b:{h:[42,66],t:182,w:[52,32],e:1,f:[60,90]},sc:SED(30,67)+OP(46,44,62,58)+`<line x1="58" y1="58" x2="58" y2="92"/>`,ca:[72,90],mp:[54,50]},
 icurl:{a:{h:[52,68],t:215,w:[40,72],e:1,f:[72,90]},b:{h:[52,68],t:215,w:[50,48],e:1,f:[72,90]},sc:OP(56,70,32,40)+`<line x1="52" y1="72" x2="52" y2="92"/>`},
 ccurl:{a:{h:[40,66],t:148,w:[62,86],e:1,f:[66,90]},b:{h:[40,66],t:148,w:[60,62],e:1,f:[66,90]},sc:SED(26,67)},
 spider:{a:{h:[40,62],t:130,w:[61,70],e:1,f:[46,92]},b:{h:[40,62],t:130,w:[69,50],e:1,f:[46,92]},sc:OP(46,67,68,48)+`<line x1="60" y1="58" x2="60" y2="92"/>`},
 bcurl:{a:{h:[50,58],t:178,w:[40,60],e:1,f:[56,92],f2:[44,92]},b:{h:[50,58],t:178,w:[54,38],e:1,f:[56,92],f2:[44,92]},ca:[4,80]},
 hcurl:{fv:1,a:{h:[50,58],w:[84,30],e:1},b:{h:[50,58],w:[62,20],e:1},ca:[98,26]},
 pushdown:{a:{h:[50,58],t:176,w:[62,45],e:1},b:{h:[50,58],t:176,w:[53,58],e:1},ca:[60,4]},
 ohext:{a:{h:[50,58],w:[43,24],e:1},b:{h:[50,58],w:[52,8],e:1},ca:[30,70]},
 ohexts:{a:{h:[46,66],t:180,w:[40,32],e:1,f:[64,90]},b:{h:[46,66],t:180,w:[48,16],e:1,f:[64,90]},sc:SED(34,67)+OP(39,66,38,40),mt:8,mp:[40,26]},
 skull:{a:{h:[62,62],t:270,w:[26,54],e:1,f:[77,90]},b:{h:[62,62],t:270,w:[36,38],e:1,f:[77,90]},sc:LAV(24,63,46)},
 kick:{a:{h:[46,60],t:125,w:[69,66],e:1,f:[52,92]},b:{h:[46,60],t:125,w:[48,52],e:1,f:[52,92]},ca:[90,90]},
 wrist:{a:{h:[40,66],t:185,w:[60,62],e:1,f:[62,90]},b:{h:[40,66],t:185,w:[62,56],e:1,f:[62,90]},sc:SED(28,67),ca:[66,91]},
 wroll:{a:{h:[50,58],w:[74,36],e:1,q:[74,88]},b:{h:[50,58],w:[74,36],e:1,q:[74,66]},pr:"roll"},
 grip:{a:{h:[50,58],w:[66,46],e:1,u:0},b:{h:[50,58],w:[66,46],e:1,u:1},pr:"grip",dr:1.4},
 // stred tela
 plank:{a:{h:[56.9,83.1],t:256.5,w:[42,91],e:1,f:[90,91]},b:{h:[56.9,81.5],t:254,w:[42,91],e:1,f:[90,91]},pr:""},
 splank:{fv:1,a:{h:[84,58],wz:[26,44],w2z:[24,91],e:-1,e2:1,f:[86,92],rot:[-74,86,92]},b:{h:[84,58],wz:[26,40],w2z:[24,91],e:-1,e2:1,f:[86,92],rot:[-68,86,92]},pr:""}, // bočný plank (otočená postava)
 crunch:{a:{h:[60,87],t:270,wr:[-4,-3],f:[78,91]},b:{h:[60,87],t:232,wr:[-4,-3],f:[78,91]},pr:""},
 situp:{a:{h:[60,87],t:272,wr:[-4,-3],f:[78,91]},b:{h:[60,87],t:200,wr:[-4,-3],f:[78,91]},pr:""},
 dsit:{a:{h:[56,72],t:292,wr:[-4,-3],f:[74,62],k:1},b:{h:[56,72],t:205,wr:[-4,-3],f:[74,62],k:1},sc:`<line x1="22" y1="86" x2="62" y2="74" stroke-width="4"/><line x1="44" y1="80" x2="44" y2="92"/><line x1="74" y1="66" x2="74" y2="92"/>`,pr:""},
 bicy:{a:{h:[56,86],t:250,wr:[-4,-4],f:[70,70],f2:[86,80],k:1,k2:1},b:{h:[56,86],t:250,wr:[-4,-4],f:[86,80],f2:[70,70],k:1,k2:1},pr:""},
 mcrunch:{a:{h:[42,66],t:182,wr:[6,-4],f:[62,90]},b:{h:[42,66],t:140,wr:[6,-4],f:[62,90]},sc:SED(30,67),mt:8,mp:[36,30]},
 ccrunch:{a:{h:[46,70],t:165,wr:[3,-4],f:[24,91],k:1},b:{h:[46,70],t:110,wr:[3,-4],f:[24,91],k:1},ca:[54,4]},
 hang:{a:{h:[50,56],w:[50,6],f:[51,90]},b:{h:[50,56],w:[50,6],f:[83,52]},sc:HRA(4),pr:""},
 hangk:{a:{h:[50,56],w:[50,6],f:[51,90]},b:{h:[50,54],w:[50,6],f:[58,64],k:1},sc:HRA(4),pr:""},
 ttb:{a:{h:[50,56],w:[50,6],f:[51,90]},b:{h:[48,50],t:172,w:[50,6],f:[66,16],k:1},sc:HRA(4),pr:""},
 cchair:{a:{h:[46,58],w:[60,40],e:-1,f:[48,92]},b:{h:[46,56],w:[60,40],e:-1,f:[78,52]},sc:OP(42,58,42,28)+`<line x1="40" y1="42" x2="64" y2="42" stroke-width="3.5"/><line x1="40" y1="10" x2="40" y2="92"/>`,pr:""},
 lsit:{a:{h:[50,72],w:[52,86],e:1,f:[84,72]},b:{h:[50,70],w:[52,86],e:1,f:[84,68]},sc:`<line x1="44" y1="86" x2="60" y2="86" stroke-width="3"/><line x1="46" y1="86" x2="46" y2="92"/><line x1="58" y1="86" x2="58" y2="92"/>`,pr:""},
 legr:{a:{h:[56,88],t:270,wr:[13,1],f:[90,89]},b:{h:[56,88],t:270,wr:[13,1],f:[58,54]},pr:""},
 vup:{a:{h:[54,88],t:270,w:[14,86],f:[88,88]},b:{h:[54,86],t:222,w:[74,56],f:[78,58]},pr:""},
 rcrunch:{a:{h:[56,88],t:270,wr:[13,1],f:[72,74],k:1},b:{h:[58,80],t:276,wr:[13,1],f:[50,58],k:1},pr:""},
 dbug:{a:{h:[56,88],t:270,w:[30,62],w2:[30,62],f:[70,70],f2:[70,70],k:1,k2:1},b:{h:[56,88],t:270,w:[10,82],w2:[30,62],f:[90,84],f2:[70,70],k:1,k2:1},pr:""},
 hollow:{a:{h:[54,86],t:258,w:[8,74],f:[88,80]},b:{h:[54,86],t:255,w:[8,72],f:[88,78]},pr:"",dr:3},
 dflag:{a:{h:[40,52],t:330,w:[30,62],e:1,f:[52,18]},b:{h:[52,58],t:300,w:[30,62],e:1,f:[84,40]},sc:LAV(14,63,56),pr:""},
 flutter:{a:{h:[56,88],t:265,wr:[13,1],f:[88,78],f2:[88,86]},b:{h:[56,88],t:265,wr:[13,1],f:[88,86],f2:[88,78]},pr:"",dr:1.2},
 roll:{a:{h:[40,73],t:150,w:[58,86],f:[23,91],k:-1},b:{h:[50,80],t:100,w:[94,86],f:[23,91],k:-1},pr:"kolo"},
 twist:{fv:1,a:{h:[50,58],w:[70,46],w2:[64,48],q:[50,91]},b:{h:[50,58],w:[36,48],w2:[30,46],q:[50,91]}},
 rtwist:{fv:1,a:{h:[50,80],w:[68,64],w2:[62,66],f:[60,90],f2:[40,90]},b:{h:[50,80],w:[38,66],w2:[32,64],f:[60,90],f2:[40,90]}},
 chop:{fv:1,one:1,a:{h:[50,58],w:[74,20],w2:[70,22]},b:{h:[50,58],w:[34,70],w2:[30,68]},ca:[96,8]},
 twists:{fv:1,a:{h:[50,64],w:[68,44],w2:[62,46],f:[60,92]},b:{h:[50,64],w:[38,46],w2:[32,44],f:[60,92]},sc:`<rect x="34" y="65" width="32" height="4" rx="2"/>`},
 sidebend:{fv:1,a:{h:[50,58],t:170,w:[60,58],e:1},b:{h:[50,58],t:192,w:[58,63],e:1},ca:[86,91]},
 quad:{a:{h:[62,70],t:270,w:[36,91],f:[78,91],k:1},b:{h:[62,70],t:270,w:[12,66],f:[94,62],k:1},pr:""},
 gkick:{a:{h:[48,58],t:160,w:[66,46],e:1,f:[50,90],f2:[52,92]},b:{h:[48,58],t:155,w:[66,46],e:1,f:[22,70],k:1,f2:[52,92]},ca:[96,90],cat:"F",mt:92},
 mount:{a:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91],f2:[90,91]},b:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91],f2:[58,86],k2:1},pr:"",dr:1.2},
 // nohy
 squat:{a:{h:[50,58],wr:[-4,1],f:[52,92]},b:{h:[38,77],t:145,wr:[-4,1],f:[52,92]}},
 squatd:{a:{h:[50,58],wr:[2,24],f:[52,92]},b:{h:[38,77],t:145,wr:[6,23],f:[52,92]}}, // jednoručky dole pri bokoch
 fsq:{a:{h:[50,58],wr:[9,3],e:1,f:[52,92]},b:{h:[40,77],t:155,wr:[9,3],e:1,f:[52,92]}}, // predný drep – os na ramenách vpredu
 gob:{a:{h:[50,58],wr:[8,10],e:1,f:[52,92]},b:{h:[40,77],t:155,wr:[8,10],e:1,f:[52,92]}},
 zer:{a:{h:[50,58],wr:[12,16],e:1,f:[52,92]},b:{h:[40,77],t:155,wr:[12,16],e:1,f:[52,92]}},
 ohsq:{a:{h:[50,58],wr:[-2,-24],f:[52,92]},b:{h:[40,77],t:158,wr:[-6,-24],f:[52,92]}},
 sumo:{fv:1,a:{h:[50,58],w:[53,64],e:1,f:[66,92]},b:{h:[50,72],w:[53,80],e:1,f:[66,92],k:-1}},
 boxsq:{a:{h:[50,58],wr:[-4,1],f:[56,92]},b:{h:[38,76],t:145,wr:[-4,1],f:[56,92]},sc:BOX(22,78,20,14)},
 pistol:{a:{h:[50,58],w:[66,46],f:[52,92],f2:[60,90]},b:{h:[42,78],t:150,w:[74,58],f:[52,92],f2:[84,76]},pr:""},
 sissy:{a:{h:[50,58],wr:[8,10],f:[52,92]},b:{h:[56,74],t:200,wr:[8,10],f:[52,92],k:-1},sc:`<line x1="64" y1="78" x2="64" y2="92"/><line x1="60" y1="78" x2="68" y2="78" stroke-width="4"/>`},
 hack:{a:{h:[48,56],t:198,w:[42,32],e:1,f:[62,90]},b:{h:[34,72],t:205,w:[30,48],e:1,f:[62,90]},sc:`<line x1="22" y1="88" x2="54" y2="14" stroke-width="3"/><line x1="54" y1="92" x2="80" y2="86" stroke-width="4"/>`,pr:""},
 belt:{a:{h:[50,58],w:[66,44],e:1,f:[52,92]},b:{h:[40,77],t:160,w:[66,60],e:1,f:[52,92]},pr:"belt",sc:`<line x1="62" y1="40" x2="74" y2="40"/><line x1="70" y1="40" x2="70" y2="92"/>`},
 spanish:{a:{h:[50,58],w:[60,62],e:1,f:[52,92]},b:{h:[38,74],t:170,w:[66,56],e:1,f:[52,92]},ca:[4,72],cat:"K",pr:"band"},
 lp:{a:{h:[40,70],t:232,wr:[14,8],f:[61,58],k:1},b:{h:[40,70],t:232,wr:[14,8],f:[69,52],k:1},sc:`<line x1="18" y1="50" x2="44" y2="72" stroke-width="4"/><line x1="52" y1="78" x2="82" y2="48" stroke-width="2"/>`,ft:-50,pr:"m",mt:94},
 lext:{a:{h:[42,62],t:185,wr:[6,24],f:[60,80]},b:{h:[42,62],t:185,wr:[6,24],f:[76,62]},sc:SED(28,63)+OP(31,62,29,34),lv:[58,63],pr:"m"},
 lunge:{a:{h:[48,60],wr:[2,24],f:[66,92],f2:[30,92]},b:{h:[48,76],wr:[2,24],f:[66,92],f2:[30,92],k2:-1}},
 bulg:{a:{h:[52,58],wr:[2,24],f:[66,92],f2:[24,70],k2:-1},b:{h:[48,74],wr:[2,24],f:[66,92],f2:[24,70],k2:-1},sc:LAV(10,72,26)},
 coss:{fv:1,a:{h:[50,58],w:[56,52],w2:[44,52],f:[72,92],f2:[28,92]},b:{h:[64,76],w:[66,70],w2:[56,70],f:[74,92],f2:[28,92],k:1}},
 stepup:{a:{h:[40,60],wr:[2,24],f:[40,92],f2:[62,76],k2:-1},b:{h:[60,44],wr:[2,24],f:[62,76],f2:[50,74]},sc:BOX(54,76,26,16)},
 jump:{a:{h:[42,74],t:150,w:[70,62],f:[52,92]},b:{h:[50,46],t:180,w:[56,4],f:[51,80]},pr:""},
 bjump:{a:{h:[42,74],t:150,w:[34,72],f:[46,92]},b:{h:[64,50],t:168,w:[80,40],f:[68,72],k:-1},sc:BOX(58,72,28,20),pr:""},
 lcurl:{a:{h:[50,80],t:90,wr:[8,6],f:[16,82]},b:{h:[50,80],t:90,wr:[8,6],f:[37,54],k:-1},sc:LAV(18,81,62),lv:[34,82],pr:"m"},
 lcurls:{a:{h:[40,62],t:182,wr:[8,22],f:[76,64]},b:{h:[40,62],t:182,wr:[8,22],f:[56,84]},sc:SED(26,63)+OP(29,62,28,34)+`<line x1="56" y1="56" x2="64" y2="56" stroke-width="4"/>`,lv:[58,58],pr:"m"},
 lcurlst:{a:{h:[50,58],t:178,w:[64,48],e:1,f:[50,92],f2:[52,92]},b:{h:[50,58],t:178,w:[64,48],e:1,f:[30,72],k:-1,f2:[52,92]},ca:[96,90],cat:"F",sc:OP(68,40,68,70)},
 nordic:{a:{h:[40,74],t:180,wr:[6,6],f:[22,91],k:1},b:{h:[52,78],t:118,wr:[6,6],f:[22,91],k:1},pr:""},
 swing:{a:{h:[40,60],t:120,w:[50,76],e:1,f:[51,92]},b:{h:[50,58],w:[75,32],e:1,f:[51,92]},pr:"kb"},
 thrust:{a:{h:[44,82],t:215,w:[44,80],f:[66,92]},b:{h:[48,64],t:270,w:[48,62],f:[66,92]},sc:LAV(14,63,18)},
 thrust1:{a:{h:[44,82],t:215,w:[30,62],f:[66,92],f2:[70,66],k2:1},b:{h:[48,64],t:270,w:[30,62],f:[66,92],f2:[76,54],k2:1},sc:LAV(14,63,18),pr:""},
 bridge:{a:{h:[46,87],t:272,w:[28,91],f:[66,92]},b:{h:[48,74],t:302,w:[28,91],f:[66,92]},pr:""},
 abd:{fv:1,a:{h:[50,66],wr:[10,20],f:[56,92],k:1},b:{h:[50,66],wr:[10,20],f:[74,90],k:1},sc:`<rect x="34" y="67" width="32" height="4" rx="2"/>`,lv:[54,68],pr:"m"},
 add:{fv:1,a:{h:[50,66],wr:[10,20],f:[74,90],k:1},b:{h:[50,66],wr:[10,20],f:[56,92],k:1},sc:`<rect x="34" y="67" width="32" height="4" rx="2"/>`,lv:[54,68],pr:"m"},
 abdc:{fv:1,one:1,a:{h:[50,58],w:[60,58],w2:[40,58],f:[54,92]},b:{h:[50,58],w:[60,58],w2:[40,58],f:[72,86]},ca:[4,90],cat:"F"},
 calf:{a:{h:[50,58],w:[53,57],f:[51,92]},b:{h:[50,52],w:[53,51],f:[51,86],tt:[57,92]}},
 calf1:{a:{h:[50,58],w:[53,57],f:[51,92],f2:[44,80],k2:1},b:{h:[50,52],w:[53,51],f:[51,86],tt:[57,92],f2:[44,74],k2:1}},
 calfs:{a:{h:[40,66],t:180,wr:[14,8],f:[58,92]},b:{h:[40,62],t:180,wr:[14,8],f:[58,86],tt:[64,92]},sc:SED(26,67)+`<line x1="48" y1="58" x2="62" y2="58" stroke-width="4"/>`},
 calfp:{a:{h:[40,70],t:232,wr:[14,8],f:[69,52],k:1,tt:[73,47]},b:{h:[40,70],t:232,wr:[14,8],f:[69,52],k:1,tt:[76,50]},sc:`<line x1="18" y1="50" x2="44" y2="72" stroke-width="4"/>`,ft:-50,mt:94,pr:"m"},
 calfd:{a:{h:[50,58],t:95,w:[76,64],e:1,f:[51,92]},b:{h:[50,52],t:95,w:[76,58],e:1,f:[51,86],tt:[57,92]},sc:SED(68,64)},
 tib:{a:{h:[42,58],t:182,wr:[-2,24],f:[56,92],tt:[62,92]},b:{h:[42,58],t:182,wr:[-2,24],f:[56,92],tt:[61,86]},sc:`<line x1="34" y1="4" x2="34" y2="92" stroke-width="4"/>`},
 carry:{a:{h:[50,58],w:[52,57],f:[60,92],f2:[40,92],k2:-1},b:{h:[50,58],w:[52,57],f:[40,92],f2:[60,92],k:-1}},
 stoj:{a:{h:[50,58],w:[52,57]},b:{h:[50,58],s:1,w:[52,57]}},
 vac:{a:{h:[50,58],w:[48,56],e:-1,u:0},b:{h:[50,58],w:[48,56],e:-1,u:1},pr:"",dr:4},
 pushupb:{bb:1,a:{h:[58.8,77.6],t:246.7,w:[35,92],w2:[37,92],f:[90,91]},b:{h:[56.3,86.6],t:262.6,w:[35,92],w2:[37,92],e:-1,f:[90,91]}},
 addc:{fv:1,one:1,a:{h:[50,58],w:[60,58],w2:[40,58],f:[66,88]},b:{h:[50,58],w:[60,58],w2:[40,58],f:[46,92]},ca:[96,90],cat:"F"},
 abdb:{fv:1,a:{h:[50,66],wr:[10,20],f:[56,92],k:1},b:{h:[50,66],wr:[10,20],f:[70,92],k:1},sc:`<rect x="34" y="67" width="32" height="4" rx="2"/>`,pr:"bandk"},
 wall:{a:{h:[30,66],t:182,wr:[8,22],f:[58,92]},b:{h:[30,66.5],t:182,wr:[8,22],f:[58,92]},sc:`<line x1="22" y1="20" x2="22" y2="92" stroke-width="4"/>`,pr:""}
};

/* ---------- kardio: kolobeh polôh (kf) – chôdza, beh, bicykel… ---------- */
// chôdza / beh: 4 polohy (dopad prednej nohy, prechod, dopad zadnej, prechod); z = základ, s = dĺžka kroku
function krok(z,s,run){const A=run?{w:[40,50],w2:[64,40]}:{w:[43,57],w2:[58,56]},B=run?{w:[64,40],w2:[40,50]}:{w:[58,56],w2:[43,57]},M=run?{w:[51,52],w2:[52,50]}:{w:[51,58],w2:[49,58]},y=z.h[1];
 return[{...z,...A,h:[50,y+1],f:[50+s,92],f2:[50-s,run?84:91]},{...z,...M,h:[50,y-1],f:[50,92],f2:[run?42:45,run?74:83]},
  {...z,...B,h:[50,y+1],f:[50-s,run?84:91],f2:[50+s,92]},{...z,...M,h:[50,y-1],f:[run?42:45,run?74:83],f2:[50,92]}]}
// šliapanie do pedálov: chodidlá na kružnici okolo stredu C s polomerom R (ruky voliteľne tam a späť)
function pedal(z,C,R,ru){return[...Array(8)].map((_,i)=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
 return{...z,f:[C[0]+R*c,C[1]+R*s],f2:[C[0]-R*c,C[1]-R*s],...(ru?{w:[z.w[0]+ru*c,z.w[1]],w2:[z.w[0]-ru*c,z.w[1]]}:{})}})}
const KOLO=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="2.4"/>`;
Object.assign(POHYB,{
 walk:{kf:krok({h:[50,58],t:180},11),pr:"",dr:1.6},
 walkt:{kf:krok({h:[50,58],t:176},10),pr:"",dr:1.8,sc:PAS(7)},
 run:{kf:krok({h:[50,59],t:170,e:1,e2:1},15,1),pr:"",dr:.9},
 runt:{kf:krok({h:[50,59],t:170,e:1,e2:1},14,1),pr:"",dr:.9,sc:PAS()},
 hike:{kf:krok({h:[50,58],t:172},11),pr:"pack",dr:1.8,sc:`<path d="M2 92 L28 52 L42 66 L64 30 L98 80" fill="none" opacity=".5"/>`},
 nwalk:{kf:krok({h:[50,58],t:174},13),pr:"palice",dr:1.6},
 xc:{kf:krok({h:[50,60],t:160},15),pr:["palice","lyze"],dr:1.6},
 bike:{kf:pedal({h:[40,59],t:132,w:[72,46],e:1},[56,80],7),pr:"krok",sc:SEDK,dr:1.1},
 spin:{kf:pedal({h:[42,56],t:120,w:[74,48],e:1},[56,80],7),pr:"krok",sc:SEDK,dr:.8},
 bikeo:{kf:pedal({h:[42,54],t:125,w:[74,46],e:1},[54,76],7),pr:"krok",dr:1,sc:KOLO(26,78,13)+KOLO(80,78,13)+`<path d="M26 78 L42 56 L54 76 Z M42 56 L72 52 L80 78 M54 76 L72 52 M72 52 L74 44" fill="none"/>`},
 airbike:{kf:pedal({h:[40,59],t:150,w:[68,44],e:1},[56,80],7,8),pr:"krok",sc:SEDK,dr:1.1},
 ellip:{kf:[...Array(8)].map((_,i)=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return{h:[50,58+s],t:178,f:[50+10*c,86+3*s],f2:[50-10*c,86-3*s],w:[62-6*c,42],w2:[62+6*c,42],e:1,e2:1}}),
  pr:"",dr:1.4,sc:`<line x1="30" y1="90" x2="78" y2="90" stroke-width="3"/><line x1="72" y1="90" x2="70" y2="30"/>`},
 rower:{a:{h:[42,80],t:150,w:[68,72],e:1,f:[64,86],k:-1},b:{h:[28,80],t:200,w:[38,64],e:1,f:[64,86]},ca:[80,74],pr:"vesl",dr:1.8,
  sc:`<line x1="12" y1="87" x2="80" y2="87" stroke-width="3"/><rect x="22" y="81" width="12" height="4" rx="2"/><circle cx="82" cy="78" r="8" fill="none" stroke-width="2.4"/><line x1="66" y1="80" x2="66" y2="90"/>`},
 stair:{a:{h:[50,56],t:174,w:[68,48],e:1,f:[54,90],f2:[54,78],k2:-1},b:{h:[50,52],t:174,w:[68,48],e:1,f:[54,78],f2:[54,90],k:-1},pr:"",dr:1.2,
  sc:`<line x1="62" y1="48" x2="78" y2="48" stroke-width="3"/><line x1="76" y1="48" x2="80" y2="92"/><line x1="40" y1="92" x2="80" y2="92" stroke-width="3"/>`},
 skierg:{a:{h:[50,58],w:[62,14],e:1,f:[52,92]},b:{h:[44,66],t:128,w:[64,72],e:1,f:[52,92]},ca:[66,4],pr:"cab",dr:1.4},
 rope:{fv:1,kf:[...Array(8)].map((_,i)=>({h:[50,58-2.5*Math.max(0,-Math.cos(i*Math.PI/4))],w:[66,62],e:1,f:[53,92-2.5*Math.max(0,-Math.cos(i*Math.PI/4))],u:i/8})),pr:"svih",dr:.7},
 jacks:{fv:1,a:{h:[50,58],w:[58,62],e:1,f:[53,92]},b:{h:[50,56],w:[74,8],e:1,f:[66,90]},pr:"",dr:.9},
 thruster:{a:{h:[40,77],t:155,wr:[9,3],e:1,f:[52,92]},b:{h:[50,58],w:[54,8],e:1,f:[52,92]},pr:"db",dr:1.6},
 battle:{a:{h:[44,68],t:160,w:[66,56],e:1,f:[56,92],f2:[40,92],u:0},b:{h:[44,68],t:160,w:[66,70],e:1,f:[56,92],f2:[40,92],u:1},pr:"vlny",dr:.6},
 sled:{a:{h:[44,64],t:116,w:[72,54],e:1,f:[62,90],f2:[28,92],k2:-1},b:{h:[44,64],t:116,w:[72,54],e:1,f:[28,92],f2:[62,90],k:-1},pr:"",dr:1.2,
  sc:`<rect x="74" y="72" width="22" height="16" rx="2"/><line x1="76" y1="72" x2="72" y2="50" stroke-width="3"/><line x1="72" y1="92" x2="98" y2="92" stroke-width="3"/>`},
 boxbag:{a:{h:[46,58],t:175,w:[56,30],e:1,w2:[54,26],e2:1,f:[54,92],f2:[36,92]},b:{h:[47,58],t:170,w:[76,30],e:1,w2:[54,26],e2:1,f:[54,92],f2:[36,92]},pr:"",dr:1,
  sc:`<line x1="86" y1="0" x2="86" y2="14"/><rect x="78" y="14" width="16" height="56" rx="7"/>`},
 swim:{nz:1,kf:[...Array(8)].map((_,i)=>{const a=i*Math.PI/4,S=[62,70];return{h:[36,70],t:90,w:[S[0]+22*Math.cos(a),S[1]+20*Math.sin(a)],w2:[S[0]-22*Math.cos(a),S[1]-20*Math.sin(a)],e:1,e2:1,f:[3,72+3*Math.sin(a)],f2:[3,69-3*Math.sin(a)]}}),
  pr:"",dr:1.8,sc:`<path d="M0 68 Q12 64 25 68 T50 68 T75 68 T100 68" fill="none" stroke-width="2"/>`},
 aero:{a:{h:[42,58],w:[54,56],e:1,f:[42,92],f2:[60,84],k2:-1},b:{h:[58,50],w:[60,12],e:1,f:[60,84],f2:[50,82]},pr:"",dr:1.2,sc:BOX(52,84,28,8)},
 zumba:{fv:1,a:{h:[46,58],w:[34,18],w2:[58,48],f:[52,92],f2:[34,92]},b:{h:[54,58],w:[70,46],w2:[66,18],f:[66,92],f2:[48,92]},pr:"",dr:1.2},
 inline:{a:{h:[46,66],t:140,w:[34,64],w2:[60,56],f:[54,92],f2:[28,88],k2:-1},b:{h:[46,66],t:140,w:[60,56],w2:[34,64],f:[28,88],f2:[54,92],k:-1},pr:"korcule",dr:1.4},
 futbal:{a:{h:[48,58],t:176,w:[62,52],w2:[38,50],f:[32,80],k:-1,f2:[56,92],q:[66,88]},b:{h:[48,58],t:170,w:[38,50],w2:[62,52],f:[78,72],f2:[56,92],q:[94,62]},pr:"lopta",dr:1.2},
 basket:{a:{h:[48,66],t:170,w:[58,40],e:1,w2:[54,42],f:[52,92],q:[61,36]},b:{h:[50,54],w:[58,8],e:1,w2:[54,10],f:[52,88],q:[64,2]},pr:"lopta",dr:1.4},
 tenis:{a:{h:[48,58],t:178,w:[30,54],e:1,f:[58,92],f2:[38,92]},b:{h:[50,58],t:172,w:[74,42],e:1,f:[58,92],f2:[38,92]},pr:"raketa",dr:1.3},
 squash:{a:{h:[46,62],t:165,w:[30,48],e:1,f:[60,92],f2:[36,92]},b:{h:[48,62],t:160,w:[74,62],e:1,f:[60,92],f2:[36,92]},pr:"raketa",dr:1.1},
 badm:{a:{h:[50,58],t:186,w:[40,14],e:1,f:[56,92],f2:[40,92]},b:{h:[50,58],t:172,w:[76,30],e:1,f:[56,92],f2:[40,92]},pr:"raketa",dr:1.2},
 volley:{a:{h:[46,66],t:160,w:[66,68],e:1,w2:[66,68],f:[56,92],f2:[38,92],q:[76,44]},b:{h:[48,60],t:170,w:[68,58],e:1,w2:[68,58],f:[56,92],f2:[38,92],q:[74,22]},pr:"lopta",dr:1.3},
 climb:{fv:1,a:{h:[50,60],w:[64,18],w2:[36,36],f:[58,88],f2:[40,78],k:1,k2:1},b:{h:[50,54],w:[66,28],w2:[34,16],f:[62,76],f2:[42,88],k:1,k2:1},pr:"",dr:2.6,
  sc:`<rect x="18" y="2" width="64" height="90" rx="2" opacity=".35"/><g opacity="1">${[[64,18],[36,36],[66,28],[34,16],[58,90],[40,80],[62,78],[42,90],[28,58],[74,52]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4"/>`).join("")}</g>`},
 joga:{a:{h:[56,48],t:320,w:[34,91],f:[80,91]},b:{h:[62,86],t:242,w:[40,91],e:1,f:[92,91]},pr:"",dr:4},
 stretch:{fv:1,a:{h:[50,58],w:[56,8],w2:[44,8]},b:{h:[50,58],t:198,w:[38,10],w2:[28,18]},pr:"",dr:4}
});

/* ---------- animovaná ilustrácia (SVG <animate>) ---------- */
// pomôcky v ruke – kreslené okolo bodu 0,0 (posúva ich animateTransform)
const TVAR={
 db:`<g class="cv-db"><rect x="-4" y="-.9" width="8" height="1.8"/><path d="M-7.6,-2.6L-6.6,-3.7L-3.8,-3.7L-3,-2.6L-3,2.6L-3.8,3.7L-6.6,3.7L-7.6,2.6ZM7.6,-2.6L6.6,-3.7L3.8,-3.7L3,-2.6L3,2.6L3.8,3.7L6.6,3.7L7.6,2.6Z"/></g>`,
 dbk:`<path class="cv-db" d="M-2,-3.9L2,-3.9L3.9,-2L3.9,2L2,3.9L-2,3.9L-3.9,2L-3.9,-2Z"/><circle class="cv-dbo" r="1.5"/>`,
 kb:`<path class="cv-hnd" d="M-3 2 V-1.5 a3 3 0 0 1 6 0 V2"/><circle class="cv-db" cy="6" r="5"/>`,
 kot:`<circle class="cv-pl" r="8.6"/><circle class="cv-plo" r="6.2"/><circle class="cv-plo" r="3.2"/><circle class="cv-db" r="1.7"/>`, // činka zboku = kotúč
 plate:`<circle class="cv-pl" r="6.5"/><circle class="cv-db" r="1.6"/>`,
 trap:`<circle class="cv-pl" r="8"/><circle class="cv-db" r="1.6"/><line class="cv-bar" x1="-12" x2="12"/>`,
 grip:`<circle class="cv-db" r="2.2"/>`,
 kolo:`<circle class="cv-pl" r="5.5"/><circle class="cv-db" r="1.5"/>`,
 lopta:`<circle class="cv-ball" r="4"/>`,
 raketa:`<line class="cv-bar" x1="0" y1="0" x2="0" y2="-12"/><ellipse class="cv-pl" cx="0" cy="-17" rx="4" ry="5.5" style="stroke-width:1.8"/>`,
 korcule:`<rect class="cv-db" x="-3" y="0" width="13" height="2.4" rx="1"/><circle class="cv-db" cx="-1" cy="4" r="1.4"/><circle class="cv-db" cx="4" cy="4" r="1.4"/><circle class="cv-db" cx="9" cy="4" r="1.4"/>`,
 lyze:`<line class="cv-bar" x1="-14" y1="1" x2="18" y2="1"/>`,
 pack:`<rect class="cv-db" x="-9" y="-4" width="8" height="14" rx="2.5"/>`,
 belt:`<line class="cv-cab" x1="0" y1="0" x2="0" y2="10"/><circle class="cv-pl" cy="16" r="6"/>`
};
// vybavenie → pomôcka (Smith = os s vedením, Landmine = os ukotvená v zemi…)
const EQP={Barbell:"bar",Dumbbell:"db",Cable:"cab",Machine:"m",Smith:"smith",Kettlebell:"kb",Bodyweight:"",Weighted:"wt",Assisted:"as",
 Band:"band","EZ Bar":"bar",Plate:"plate","Trap Bar":"trap",Landmine:"lm"};

function cvKresli(P,pr,label,sv){const fv=!!P.fv,z=P.base||{},prs=[].concat(pr).filter(Boolean),r=v=>Math.round(v*10)/10;
 const lerp=(a,b,u)=>typeof a=="number"?a+((b??a)-a)*u:Array.isArray(a)?a.map((v,i)=>v+((b?.[i]??v)-v)*u):a;
 const pose=(A,B,u)=>({fl:P.fl,sed:P.sed,...Object.fromEntries([...new Set([...Object.keys(A),...Object.keys(B)])].map(k=>[k,lerp(A[k]??B[k],B[k]??A[k],u)]))});
 let seq;
 if(P.kf){const K=P.kf.map(k=>({t:180,...z,...k})),n=K.length,sub=P.sub||(n>4?3:5),fr=[]; // kolobeh: rovnomerne dookola
  for(let i=0;i<n;i++)for(let j=0;j<sub;j++)fr.push(kostra(pose(K[i],K[(i+1)%n],j/sub),fv));seq=[...fr,fr[0]]}
 else{const A={t:180,...z,...P.a},B={t:180,...z,...P.b},nf=9,fr=[...Array(nf)].map((_,i)=>kostra(pose(A,B,(1-Math.cos(Math.PI*i/(nf-1)))/2),fv)); // tam a späť, plynulo
  if(P.pz)for(let i=0;i<7;i++)P.pz=="a"?fr.unshift(fr[0]):fr.push(fr.at(-1)); // pauza v dolnej polohe
  seq=[...fr,...fr.slice(0,-1).reverse()]}
 const f0=seq[0],dur=(P.dr||2.6)+"s",rc=`dur="${dur}" repeatCount="indefinite"`;
 const an=(at,vals)=>`<animate attributeName="${at}" ${rc} values="${vals.map(r).join(";")}"/>`;
 const pt=A=>typeof A=="function"?A:Array.isArray(A)?()=>A:o=>o[A]; // bod = kľúč kostry, pevný bod alebo funkcia
 const lnP=(A,B,cl="")=>{A=pt(A);B=pt(B);if(!A(f0)||!B(f0))return"";const a=seq.map(A),b=seq.map(B);
  return `<line class="${cl}" x1="${r(a[0][0])}" y1="${r(a[0][1])}" x2="${r(b[0][0])}" y2="${r(b[0][1])}">${an("x1",a.map(p=>p[0]))}${an("y1",a.map(p=>p[1]))}${an("x2",b.map(p=>p[0]))}${an("y2",b.map(p=>p[1]))}</line>`};
 // tvar pripnutý k bodu; rot = funkcia uhla (napr. podľa predlaktia)
 const att=(A,tvar,rot)=>{A=pt(A);if(!A(f0))return"";const t=seq.map(o=>r(A(o)[0])+" "+r(A(o)[1]));let s=tvar;
  if(rot){let p=null;const v=seq.map(o=>{let a=rot(o);if(p!=null){while(a-p>180)a-=360;while(a-p<-180)a+=360}return p=a});
   s=`<g transform="rotate(${r(v[0])})"><animateTransform attributeName="transform" type="rotate" ${rc} values="${v.map(r).join(";")}"/>${tvar}</g>`}
  return `<g transform="translate(${t[0].replace(" ",",")})"><animateTransform attributeName="transform" type="translate" ${rc} values="${t.join(";")}"/>${s}</g>`};
 const uhol=(W,E)=>o=>Math.atan2(o[W][1]-o[E][1],o[W][0]-o[E][0])/DEG; // smer predlaktia
 const ruky=fv||f0.W2?["W","W2"]:["W"],ext=(A,B,d)=>{A=pt(A);B=pt(B);return o=>{const a=A(o),b=B(o),l=Math.hypot(a[0]-b[0],a[1]-b[1])||1;return[a[0]+(a[0]-b[0])/l*d,a[1]+(a[1]-b[1])/l*d]}};
 const stred=o=>[(o.H[0]+o.N[0])/2,(o.H[1]+o.N[1])/2],avg=i=>seq.reduce((s,o)=>s+o.W[i],0)/seq.length;
 // stojan kladky / stroja: zvislý stĺp so závažím pri kraji a rameno ku kladke
 const veza=(x,ca)=>{const X=x>50?96:4,d=X>50?-1:1;return `<g class="cv-sc"><rect x="${X-2.5}" y="4" width="5" height="88" rx="1.5"/><rect x="${X+d*3-(d<0?7:0)}" y="70" width="7" height="22" rx="1"/>${[74,79,84,89].map(y=>`<line x1="${X+d*3}" y1="${y}" x2="${X+d*10}" y2="${y}" stroke-width="1"/>`).join("")}${ca&&Math.abs(ca[0]-X)>4?`<line x1="${X}" y1="${ca[1]}" x2="${ca[0]}" y2="${ca[1]}" stroke-width="2.4"/>`:""}</g>`};
 let za="",pred="";
 for(const p of prs){
  if(p=="bar"||p=="smith"){
   if(fv){pred+=lnP(ext("W","W2",13),ext("W2","W",13),"cv-bar")+["W","W2"].map((h,i)=>att(ext(h,i?"W":"W2",10),`<rect class="cv-db" x="-2" y="-6.5" width="4" height="13" rx="1.2"/>`)).join("");
    if(p=="smith")za+=`<g class="cv-sc">${[1,-1].map(s=>{const x=r(50+s*(Math.abs(avg(0)-50)+14));return `<line x1="${x}" y1="2" x2="${x}" y2="92" stroke-width="1.6"/>`}).join("")}</g>`}
   else{pred+=att("W",TVAR.kot);if(p=="smith"){const x=r(avg(0));za+=`<g class="cv-sc"><line x1="${x-3}" y1="2" x2="${x-3}" y2="92" stroke-width="1.6"/><line x1="${x+3}" y1="2" x2="${x+3}" y2="92" stroke-width="1.6"/></g>`}}}
  else if(p=="latbar"){za+=`<g class="cv-sc"><line x1="30" y1="2" x2="96" y2="2" stroke-width="3"/></g>`+veza(96);pred+=lnP(P.ca,o=>[(o.W[0]+o.W2[0])/2,(o.W[1]+o.W2[1])/2],"cv-cab")+lnP(ext("W","W2",5),ext("W2","W",5),"cv-bar")}
  else if(p=="trap")pred+=att("W",TVAR.trap);
  else if(p=="db"&&P.ende)pred+=ruky.map(h=>att(h,TVAR.dbk)).join("");   // jednoručka z konca (os ide do strán)
  else if(p=="db")pred+=ruky.map(h=>att(h,TVAR.db,o=>uhol(h,h=="W"?"E":"E2")(o)+90)).join("");
  else if(p=="kb")pred+=att("W",TVAR.kb);
  else if(p=="plate")pred+=att("W",TVAR.plate);
  else if(p=="kolo")pred+=att("W",TVAR.kolo);
  else if(p=="lm"){const Q=f0.Q?"Q":[f0.W[0]>50?96:4,91];za+=lnP(Q,ext("W",Q,8),"cv-bar");pred+=att(ext("W",Q,6),TVAR.plate)+ci(Q)}
  else if(p=="wt"){pred+=P.visi?att("H",TVAR.belt):att(o=>{const m=stred(o);return[m[0],m[1]-4]},TVAR.plate)}
  else if(p=="as")pred+=lnP("W","K","cv-band");
  else if(p=="belt")pred+=att("H",TVAR.belt);
  else if(p=="cab"||(p=="m"&&P.ca&&!P.mp&&!P.lv)){const ca=P.ca||[96,f0.W[1]],cat=P.cat||"W",two=fv&&!P.one&&f0[cat+"2"];
   za+=veza(ca[0],ca)+(two?veza(100-ca[0],[100-ca[0],ca[1]]):"")+`<circle class="cv-kl" cx="${ca[0]}" cy="${ca[1]}" r="2.6"/>`+(two?`<circle class="cv-kl" cx="${100-ca[0]}" cy="${ca[1]}" r="2.6"/>`:"");
   pred+=lnP(ca,cat,"cv-cab")+(two?lnP([100-ca[0],ca[1]],cat+"2","cv-cab"):"")+att(cat,TVAR.grip)+(two?att(cat+"2",TVAR.grip):"")}
  else if(p=="band"&&P.bb)pred+=lnP("W","N","cv-band")+lnP("W2","N","cv-band");
  else if(p=="band"){const cat=P.cat||"W",A=P.ca&&P.ca[1]<80?P.ca:null;
   pred+=lnP(A||"F",cat,"cv-band")+(fv&&!P.one&&f0[cat+"2"]?lnP(A?[100-A[0],A[1]]:"F2",cat+"2","cv-band"):"")}
  else if(p=="bandk")pred+=lnP("K","K2","cv-band");
  else if(p=="m"){za+=veza(P.mt??(fv?96:(f0.W[0]>50?4:96)));
   if(P.mp){const two=fv;za+=lnP(P.mp,"W","cv-lev")+(two?lnP([100-P.mp[0],P.mp[1]],"W2","cv-lev"):"")+`<circle class="cv-kl" cx="${P.mp[0]}" cy="${P.mp[1]}" r="2.4"/>`+(two?`<circle class="cv-kl" cx="${100-P.mp[0]}" cy="${P.mp[1]}" r="2.4"/>`:"")}
   if(P.lv){const two=fv;za+=lnP(P.lv,"F","cv-lev")+(two?lnP([100-P.lv[0],P.lv[1]],"F2","cv-lev"):"");pred+=att("F",`<circle class="cv-db" r="3"/>`)+(two?att("F2",`<circle class="cv-db" r="3"/>`):"")}
   else if(P.ft!=null)pred+=att("F",`<rect class="cv-db" x="-1.5" y="-10" width="3" height="20" rx="1.2"/>`,()=>P.ft);
   else pred+=ruky.map(h=>att(h,TVAR.grip)).join("")}
  // kardio pomôcky
  else if(p=="krok")za+=lnP("F","F2","cv-lev");
  else if(p=="vesl")pred+=lnP(P.ca,"W","cv-cab")+att("W",TVAR.grip);
  else if(p=="svih")pred+=`<path class="cv-svih" d="">${`<animate attributeName="d" ${rc} values="${seq.map(o=>{const ay=48-50*Math.cos(o.u*2*Math.PI),cy=Math.min(2*ay-o.W[1],140);return `M${r(o.W2[0])} ${r(o.W2[1])}Q50 ${r(cy)} ${r(o.W[0])} ${r(o.W[1])}`}).join(";")}"/>`}</path>`;
  else if(p=="vlny")pred+=`<path class="cv-svih" d="">${`<animate attributeName="d" ${rc} values="${seq.map(o=>{const s=o.u*2-1;return `M${r(o.W[0])} ${r(o.W[1])}C${r(o.W[0]+10)} ${r(o.W[1]+16*s)} 84 ${r(88-14*s)} 97 88`}).join(";")}"/>`}</path>`;
  else if(p=="palice")pred+=ruky.map(h=>lnP(h,o=>[o[h][0]-9,92],"cv-bar")).join("");
  else if(p=="lyze")pred+=att("F",TVAR.lyze)+att("F2",TVAR.lyze);
  else if(p=="korcule")pred+=att("F",TVAR.korcule)+att("F2",TVAR.korcule);
  else if(p=="pack")za+=att(o=>{const m=stred(o);return[m[0]-4,m[1]-6]},TVAR.pack);
  else if(p=="lopta")pred+=att("Q",TVAR.lopta);
  else if(p=="raketa")pred+=att("W",TVAR.raketa,o=>uhol("W","E")(o)+90);
  else if(p=="roll")pred+=lnP(o=>[o.W[0]-6,o.W[1]],o=>[o.W[0]+6,o.W[1]],"cv-bar")+lnP("W","Q","cv-cab")+att("Q",TVAR.plate);
  else if(p=="grip")pred+=lnP("W",o=>[o.W[0]+7,o.W[1]-3-o.u*2],"cv-bar")+lnP("W",o=>[o.W[0]+7,o.W[1]+3+o.u*2],"cv-bar")}
 function ci(Q){return Array.isArray(Q)?`<circle class="cv-kl" cx="${Q[0]}" cy="${Q[1]}" r="2.2"/>`:""}
 return `<svg class="cvsvg" viewBox="0 0 100 100" width="100%" role="img" aria-label="${esc(label)}">
  ${P.nz?"":`<line class="cv-zem" x1="2" y1="92.5" x2="98" y2="92.5"/>`}<g class="cv-sc">${P.sc||""}</g>${za}
  <g class="cv-telo">${postava(P,seq,att,sv)}</g>${pred}</svg>`}

/* ---------- technika: rodina cvikov → kroky (posledný riadok = na čo si dať pozor) ---------- */
const TECH={
 tlak_lez:["Ľahni si na lavicu, chodidlá pevne na zemi. Lopatky stiahni k sebe a dole, v kríži malý prirodzený oblúk.","Úchop o niečo širší ako ramená, zápästia rovno nad lakťami.","Spúšťaj činku pomaly na spodnú časť hrudníka, lakte asi 45° od tela.","Vytlač plynulo nahor nad ramená a vydýchni.","Pozor: neodrážaj činku od hrudníka, nedvíhaj zadok a pri ťažkých sériách maj dopomoc."],
 stroj_tlak:["Nastav sedadlo tak, aby rukoväte boli vo výške stredu hrudníka.","Opri sa celým chrbtom, lopatky stiahni dozadu.","Tlač rukoväte dopredu, kým nemáš ruky takmer vystreté.","Pomaly sa vráť, kým necítiš natiahnutie v hrudníku.","Pozor: nezamykaj lakte natvrdo a nepúšťaj záťaž voľne späť."],
 rozpaz:["Lakte mierne pokrčené – ostávajú v tomto uhle počas celého pohybu.","Roztiahni ruky do oblúka, kým necítiš natiahnutie v hrudníku.","Spoj ruky pred sebou, akoby si objímal strom, a na chvíľu stlač hrudník.","Vracaj sa pomaly a kontrolovane.","Pozor: nie je to tlak – lakte sa neohýbajú viac a nechoď hlboko za úroveň ramien."],
 pullover:["Ľahni si naprieč alebo pozdĺž lavice, záťaž drž oboma rukami nad hrudníkom.","Lakte mierne pokrčené, spúšťaj záťaž oblúkom za hlavu.","Choď len tak ďaleko, kým cítiš natiahnutie a rebrá ostávajú dole.","Ťahaj záťaž späť nad hrudník silou chrbta a hrudníka.","Pozor: nepreťahuj ramená a nedvíhaj panvu."],
 svend:["Stlač kotúč (alebo dva) medzi dlaňami pred hrudníkom.","Silno tlač dlane k sebe a vystri ruky dopredu.","Na konci podrž 1 s, stále stláčaj.","Pomaly sa vráť k hrudníku.","Pozor: nejde o váhu, ale o stláčanie – stačí ľahký kotúč."],
 klik:["Ruky na šírku ramien pod ramenami, telo v jednej rovine od hlavy po päty.","Stiahni brucho a sedacie svaly, aby sa nepreliačil chrbát.","Spúšťaj sa, kým hrudník takmer nevyužije zem, lakte asi 45° od tela.","Vytlač sa späť hore.","Pozor: boky nepadajú ani netrčia hore; ak je to ťažké, rob kliky na kolenách alebo o lavicu."],
 dip:["Opri sa o bradlá, ruky vystreté, ramená dole od uší.","Spúšťaj sa pomaly, kým nie sú ramená približne v úrovni lakťov.","Vytlač sa hore do vystretých rúk.","Na hrudník sa predkloň, na triceps ostaň vzpriamený.","Pozor: nechoď príliš hlboko, ak bolia ramená; pri slabšej sile použi gumu alebo stroj s dopomocou."],
 tlak_hore:["Postav sa na šírku bokov (alebo sadni s opretým chrbtom), stiahni brucho a sedacie svaly.","Záťaž drž vo výške ramien, lakte mierne pred telom.","Vytlač nahor, hlava sa na konci mierne posunie dopredu „pod“ ruky.","Pomaly spúšťaj späť k ramenám.","Pozor: neprehýbaj sa v krížoch – ak sa zakláňaš, je váha priťažká."],
 upaz:["Stoj vzpriamene, záťaž pri bokoch, lakte mierne pokrčené.","Dvíhaj ruky do strán, vedie lakeť, nie dlaň.","Zastav vo výške ramien, malíček môže byť mierne vyššie.","Spúšťaj pomaly – aspoň 2 sekundy.","Pozor: nešvihaj telom a nedvíhaj ramená k ušiam – menšia váha je tu lepšia."],
 predpaz:["Stoj vzpriamene, záťaž pred stehnami.","Dvíhaj vystreté ruky dopredu do výšky ramien.","Na chvíľu podrž a pomaly spusti.","Trup ostáva pevný.","Pozor: nešvihaj sa – predné ramená sú už zapojené v tlakoch, stačí menšia váha."],
 zadne_ram:["Lopatky nechaj voľné, ramená dole od uší.","Ťahaj (alebo rozpažuj) lakte dozadu a do strán.","Na konci stlač zadnú časť ramien, palce smerujú dozadu.","Pomaly sa vráť.","Pozor: nepoužívaj chrbát ani švih – zadné ramená sú malý sval, stačí ľahká váha."],
 vzpriam:["Stoj vzpriamene, úchop asi na šírku ramien alebo širší.","Ťahaj lakte nahor a do strán, záťaž ide tesne pri tele.","Zastav, keď sú lakte vo výške ramien.","Pomaly spúšťaj.","Pozor: nechoď s rukami vyššie ako ramená – pri bolesti ramena zvoľ upažovanie."],
 rotacia:["Lakeť pri boku, ohnutý na 90°. Môžeš si dať uterák medzi lakeť a telo.","Otáčaj predlaktie smerom von, lakeť sa nehýbe.","Na konci krátko podrž.","Pomaly sa vráť.","Pozor: veľmi ľahká váha – posilňuje rotátorovú manžetu, nie silu."],
 zhyb:["Chyť hrazdu, ruky vystreté, ramená stiahni dole a dozadu.","Ťahaj sa hore, lakte idú dole k rebrám.","Brada je nad hrazdou, hrudník ide k hrazde.","Spúšťaj sa pomaly až do vystretých rúk.","Pozor: nehojdaj sa; keď nezvládneš zhyb, použi gumu, stroj s dopomocou alebo len spúšťanie."],
 stahovanie:["Sadni si, stehná zapri pod opierku, chyť tyč.","Mierne sa zakloň (asi 10°), hrudník vystrč.","Ťahaj tyč k hornej časti hrudníka, lakte dole k bokom.","Pomaly vráť tyč hore až do natiahnutia chrbta.","Pozor: neťahaj za krk a nezakláňaj sa veľa – nerob z toho veslovanie."],
 stahovanie_rov:["Postav sa pred kladku, mierne sa predkloň, ruky takmer vystreté.","Ťahaj tyč/lano oblúkom dole k stehnám silou chrbta.","Dole stlač latissimus a lopatky.","Pomaly sa vráť hore.","Pozor: lakte sa neohýbajú – inak pracuje triceps namiesto chrbta."],
 veslov:["Predkloň sa s rovným chrbtom (boky dozadu), kolená mierne pokrčené.","Záťaž visí pod ramenami, ramená stiahni od uší.","Ťahaj lakte dozadu k bokom, záťaž k bruchu.","Stlač lopatky k sebe a pomaly spúšťaj.","Pozor: chrbát sa nesmie guľatiť a trup sa nemá dvíhať – keď sa hojdáš, uber váhu."],
 veslov_sed:["Sadni si, chodidlá zapri, chrbát rovno.","Ťahaj rukoväť k bruchu, lakte tesne pri tele (pri širokom úchope do strán).","Stlač lopatky k sebe, hrudník hore.","Pomaly vystri ruky a nechaj lopatky ísť dopredu.","Pozor: nezakláňaj sa dozadu, aby si pomohol – trup ostáva takmer na mieste."],
 mrtvy:["Stoj na šírku bokov, os nad stredom chodidla, chyť ju tesne pri nohách.","Spusti boky, vystri chrbát, hrudník hore, ramená tesne nad osou.","Zapri sa nohami do zeme a dvíhaj, os ide tesne po nohách.","Hore vystri boky aj kolená naraz, nezakláňaj sa.","Pozor: chrbát sa nesmie zaguľatiť – to je najdôležitejšie. Začni ľahko a uč sa techniku."],
 rdl:["Stoj s mierne pokrčenými kolenami, záťaž pred stehnami.","Tlač boky dozadu, chrbát rovný, záťaž ide tesne po nohách.","Choď dole, kým cítiš silné natiahnutie v zadnej strane stehien (zvyčajne pod kolená).","Vráť sa hore stlačením sedacích svalov.","Pozor: kolená sa takmer neohýbajú a chrbát sa neguľatí – nie je to drep."],
 gm:["Os polož na horný chrbát ako pri drepe.","Mierne pokrč kolená a tlač boky dozadu, trup ide dopredu.","Choď dole, kým cítiš natiahnutie v zadnej strane stehien.","Vráť sa hore silou sedacích svalov.","Pozor: začni s prázdnou osou – chrbát musí ostať rovný."],
 zaklon:["Nastav opierku tesne pod bedrovú kosť, ruky prekríž na hrudníku.","Pomaly sa predkloň dole.","Dvihni sa hore, kým nie je telo v jednej línii.","Hore stlač sedacie svaly.","Pozor: nezakláňaj sa za rovinu tela – preťažuje to spodný chrbát."],
 shrug:["Stoj vzpriamene, záťaž v rukách pri tele.","Vytiahni ramená rovno hore k ušiam.","Hore podrž 1 sekundu.","Pomaly spusti.","Pozor: nekrúť ramenami a neohýbaj lakte."],
 bic:["Stoj vzpriamene, lakte pri bokoch, dlane smerujú dopredu.","Ohni lakte a dvíhaj záťaž k ramenám – lakte sa nehýbu.","Hore stlač biceps.","Pomaly spúšťaj až do takmer vystretých rúk.","Pozor: nehojdaj sa trupom a nepredsúvaj lakte – inak pracujú ramená."],
 tri_kladka:["Postav sa ku kladke, lakte pri bokoch, mierny predklon.","Tlač lano/tyč dole, kým nemáš ruky vystreté.","Dole stlač triceps (pri lane roztiahni konce od seba).","Pomaly sa vráť, lakte ostávajú na mieste.","Pozor: lakte neodchádzajú od tela a ramená nepomáhajú."],
 tri_hore:["Záťaž drž nad hlavou, lakte smerujú dopredu/hore.","Spúšťaj záťaž za hlavu ohýbaním lakťov.","Choď hlboko, kým cítiš natiahnutie tricepsu.","Vystri ruky nad hlavu.","Pozor: lakte sa neroztvárajú do strán a chrbát sa neprehýba."],
 tri_lez:["Ľahni si na lavicu, ruky vystreté nad hrudníkom.","Ohýbaj len lakte a spúšťaj záťaž k čelu alebo za hlavu.","Lakte smerujú stále hore.","Vystri ruky späť.","Pozor: ťažká váha nad tvárou – rob kontrolovane, prípadne s dopomocou."],
 tri_kick:["Predkloň sa s oporou, nadlaktie drž pri tele vodorovne.","Vystri lakeť dozadu, kým nie je ruka rovná.","Na konci stlač triceps.","Pomaly sa vráť.","Pozor: nadlaktie sa nehýbe – nešvihaj."],
 plank:["Opri sa o predlaktia (alebo dlane), lakte pod ramenami.","Telo v jednej línii, brucho a sedacie svaly stiahnuté.","Dýchaj pokojne a drž polohu.","Začni napr. 3 × 20–30 s a postupne predlžuj.","Pozor: boky nepadajú ani netrčia hore – keď sa poloha rozpadne, skonči sériu."],
 crunch:["Ľahni si, kolená pokrčené, ruky pri hlave alebo na hrudníku.","Stiahni brucho a odvíjaj hornú časť chrbta od zeme.","Hore vydýchni a stlač brucho.","Pomaly sa vráť.","Pozor: neťahaj sa rukami za krk – pohyb robí brucho."],
 zdvih_nohy:["Chrbát pevne pritlač k zemi (alebo vis na hrazde bez hojdania).","Dvíhaj nohy pomaly, brucho stiahnuté.","Na konci mierne podvihni panvu – to zapne spodné brucho.","Pomaly spúšťaj, neodkladaj úplne.","Pozor: ak sa ti prehýba kríž, pokrč kolená alebo skráť rozsah."],
 roll:["Kľakni si, koliesko drž pod ramenami.","Stiahni brucho a sedacie svaly, chrbát mierne guľatý.","Pomaly sa vyváľaj dopredu, kým udržíš rovný kríž.","Vráť sa späť silou brucha.","Pozor: kríž sa nesmie prepadnúť – začni s krátkym rozsahom."],
 rotacia_trup:["Stoj (alebo sedni) pevne, brucho stiahnuté.","Otáčaj trup do strany, pohyb vychádza z brucha a hrudníka.","Panva ostáva čo najviac na mieste.","Kontrolovane sa vráť a zopakuj na druhú stranu.","Pozor: nešvihaj sa – rýchla rotácia so záťažou preťažuje chrbát."],
 quad:["Kľakni si na štyri, ruky pod ramenami, kolená pod bokmi.","Stiahni brucho, chrbát rovný ako stôl.","Vystri nohu dozadu (a pri bird dog aj opačnú ruku dopredu).","Pomaly sa vráť a vystriedaj strany.","Pozor: panva sa neotáča a kríž sa neprehýba."],
 drep:["Chodidlá na šírku ramien, špičky mierne von.","Nadýchni sa do brucha a spevni trup.","Choď dole – boky dozadu a dole, kolená idú smerom nad špičky.","Choď aspoň po vodorovnú polohu stehien, ak udržíš rovný chrbát.","Pozor: päty ostávajú na zemi a kolená nepadajú dovnútra."],
 lisy:["Sadni si, chrbát celý opretý, chodidlá na šírku bokov na plošine.","Odisti zámky a pomaly spúšťaj plošinu ku hrudníku.","Choď dole, kým sa panva nezačne dvíhať zo sedadla.","Vytlač nohy späť, ale nezamkni kolená.","Pozor: kríž sa nesmie odlepiť od opierky."],
 predkopy:["Nastav opierku na nohy tesne nad členky, os stroja oproti kolenu.","Drž sa rukovätí, sedni si úplne dozadu.","Vystri nohy a hore stlač stehná.","Pomaly spúšťaj.","Pozor: nešvihaj – pomalé spúšťanie je tu dôležité."],
 vypad:["Urob veľký krok (alebo stoj v rozkroku).","Spúšťaj sa rovno dole, kým zadné koleno takmer nevyužije zem.","Predné koleno smeruje nad špičku, trup vzpriamený.","Vytlač sa cez pätu prednej nohy hore.","Pozor: predné koleno nepadá dovnútra a nerozkladaj váhu na zadnú nohu."],
 vystup:["Postav jednu nohu celú na lavicu alebo debnu.","Vytlač sa hore len silou tejto nohy.","Hore sa vystri, druhú nohu prilož.","Pomaly zostúp tou istou nohou.","Pozor: neodrážaj sa zadnou nohou zo zeme."],
 skok:["Postav sa na šírku bokov, ruky dozadu.","Rýchlo sa spusti do štvrťdrepu a výbušne vyskoč.","Dopadni mäkko na celé chodidlá s pokrčenými kolenami.","Medzi skokmi si nájdi stabilitu.","Pozor: kvalita pred počtom – pri únave skonči."],
 zakopy:["Nastav opierku nad päty, kolená tesne za hranou lavice.","Ohni kolená a pritiahni päty k zadku.","Hore stlač zadnú stranu stehien.","Pomaly spúšťaj až do takmer vystretých nôh.","Pozor: boky sa nedvíhajú z lavice."],
 nordic:["Kľakni si, päty zapri (partner, opierka alebo stroj).","Telo rovné od kolien po hlavu, sedacie svaly stiahnuté.","Pomaly padaj dopredu, brzdi zadnou stranou stehien.","Zachyť sa rukami a odtlač sa späť hore.","Pozor: veľmi náročný cvik – začni len pomalým spúšťaním."],
 swing:["Stoj širšie, kettlebell pred sebou.","Predkloň sa s rovným chrbtom a švihni ho medzi nohy.","Výbušne vystri boky – kettlebell vyletí do výšky hrudníka.","Nechaj ho padnúť späť a plynulo pokračuj.","Pozor: je to pohyb bokov, nie drep ani dvíhanie rukami."],
 most:["Horný chrbát opri o lavicu (alebo ľahni na zem), chodidlá na šírku bokov.","Os/kotúč polož na boky.","Vytlač boky hore, kým nie je telo vodorovne, brada k hrudníku.","Hore silno stlač sedacie svaly a pomaly spusti.","Pozor: neprehýbaj sa v krížoch – pohyb robia boky."],
 abd:["Sadni si do stroja, chrbát opretý.","Pomaly roztvor (pri adduktore zatvor) nohy proti odporu.","Na konci krátko podrž.","Pomaly sa vráť.","Pozor: nešvihaj – kontrolovaný pohyb je účinnejší."],
 lytka:["Postav sa špičkami na schod alebo plošinu, päty voľne.","Spusti päty dole do natiahnutia.","Vytlač sa na špičky čo najvyššie, hore podrž 1 s.","Pomaly spúšťaj.","Pozor: nepoužívaj kolená ani pérovanie – rozsah je dôležitejší ako váha."],
 predlaktie:["Opri predlaktia o stehná alebo lavicu, zápästia voľne cez hranu.","Spusti záťaž dole do prstov.","Zroluj ju späť a ohni zápästie hore.","Pomaly sa vráť.","Pozor: malá váha, veľa opakovaní (15–25)."],
 nosenie:["Zdvihni záťaž ako pri mŕtvom ťahu.","Stoj vzpriamene, ramená dole, brucho stiahnuté.","Choď krátkymi rýchlymi krokmi.","Polož záťaž s rovným chrbtom.","Pozor: nenakláňaj sa do strán – trup musí ostať rovno."],
 vis:["Chyť hrazdu, ruky vystreté.","Ramená mierne stiahni dole, aby si nevisel len na kĺboch.","Drž čo najdlhšie, pokojne dýchaj.","Zoskoč opatrne.","Pozor: pri bolesti ramien skráť čas."],
 staticke:["Zaujmi polohu a spevni brucho.","Drž ju pokojne a dýchaj.","Začni krátkymi sériami a postupne predlžuj.","Medzi sériami si oddýchni.","Pozor: keď sa poloha rozpadne, sériu ukonči."]
};

/* ---------- cviky: základný názov → [vzor pohybu, rodina techniky, poznámka] ---------- */
const CVP={
 "Incline Bench Press":["incline","tlak_lez","Lavica na 30–45° – viac zapája hornú časť prsných a predné ramená."],
 "Incline Chest Press":["incline","stroj_tlak","Šikmý tlak na stroji alebo kotúčovom stroji – stabilná dráha, vhodný aj do únavy."],
 "Incline Chest Fly":["flyt","rozpaz","Na šikmej lavici (30°) – dôraz na hornú časť hrudníka."],
 "Low-to-High Cable Fly":["flylh","rozpaz","Kladky dole, ruky ťaháš šikmo nahor pred tvár – horná časť prsných."],
 "Incline Squeeze Press":["incline","tlak_lez","Jednoručky stlačené k sebe počas celého tlaku – vnútorná a horná časť hrudníka."],
 "Landmine Press":["lmp","tlak_hore","Os ukotvená v rohu – tlačíš šikmo vpred, šetrné k ramenám."],
 "Reverse Grip Bench Press":["bench","tlak_lez","Podhmatom – viac hornej časti hrudníka a tricepsu. Drž os pevne, ideálne s dopomocou."],
 "Decline Push-Up":["pushupd","klik","Nohy vyššie ako ruky – záťaž sa presúva na hornú časť hrudníka a ramená."],
 "Guillotine Press":["bench","tlak_lez","Činka ide so širokým úchopom ku krku – len s malou váhou a dopomocou."],
 "Bench Press":["bench","tlak_lez","Základný silový cvik na hrudník, triceps a predné ramená."],
 "Decline Bench Press":["bench","tlak_lez","Hlava nižšie ako boky – dôraz na dolnú časť prsných, kratšia dráha."],
 "Chest Press":["sedtlak","stroj_tlak","Sediaci tlak dopredu – bezpečná náhrada benchu aj bez dopomoci."],
 "Chest Fly":["flyt","rozpaz","Klasické rozpažovanie – prsné svaly v natiahnutí."],
 "Decline Chest Fly":["flyt","rozpaz","Na negatívnej lavici – dôraz na dolnú časť prsných."],
 "Pec Deck":["pecdeck","rozpaz","Stroj s pevnou dráhou – sústredíš sa len na stláčanie hrudníka."],
 "Cable Crossover":["fly","rozpaz","Kladky hore, ruky sa stretnú pred bokmi – napätie v celom rozsahu."],
 "High-to-Low Cable Fly":["flyhl","rozpaz","Ťah zhora šikmo dole k bokom – dolná časť prsných."],
 "Chest Dip":["dipc","dip","Predkloň trup asi o 30° a lakte daj mierne od tela – viac hrudníka."],
 "Push-Up":["pushup","klik","Základ s vlastnou váhou – hrudník, triceps aj stredná časť tela."],
 "Wide Push-Up":["pushup","klik","Ruky širšie ako ramená – viac hrudníka, menej tricepsu."],
 "Deficit Push-Up":["pushup","klik","Ruky na vyvýšení (kotúče, úchyty) – väčší rozsah pohybu."],
 "Archer Push-Up":["pushup","klik","Jedna ruka pracuje, druhá je vystretá do strany – krok k jednoručnému kliku."],
 "Floor Press":["bench","tlak_lez","Ležíš na zemi – lakte sa zastavia o podlahu, šetrí ramená a posilní hornú časť tlaku."],
 "Pullover":["pullover","pullover","Prsné svaly aj latissimus – lakte drž mierne pokrčené."],
 "Hex Press":["bench","tlak_lez","Jednoručky stlačené k sebe – stále napätie vo vnútornej časti hrudníka."],
 "Svend Press":["svend","svend","Stláčanie kotúča pred hrudníkom – vnútorná časť prsných."],
 "Paused Bench Press":["bench","tlak_lez","Činku na hrudi zastav na 1–2 s – bez odrazu, sila zo spodnej pozície."],
 "Spoto Press":["bench","tlak_lez","Zastav 2–3 cm nad hrudníkom – učí kontrolu a napätie."],
 "Larsen Press":["bench","tlak_lez","Nohy vo vzduchu alebo vystreté – bez pomoci nôh, viac stability trupu."],
 "Overhead Press":["ohp","tlak_hore","Stojaci tlak nad hlavu – ramená, triceps a celý trup."],
 "Seated Shoulder Press":["ohps","tlak_hore","V sede s opierkou – menej záťaže na spodný chrbát."],
 "Arnold Press":["ohp","tlak_hore","Začni s dlaňami k sebe a počas tlaku ich otoč dopredu – zapojí všetky časti ramien."],
 "Push Press":["ohp","tlak_hore","Krátky podrep a výbuch z nôh pomôže činke hore – viac váhy aj výbušnosť."],
 "Z Press":["ohp","tlak_hore","Sedíš na zemi s vystretými nohami – bez opory, maximum stability trupu."],
 "Behind-the-Neck Press":["ohp","tlak_hore","Činka za hlavou – len pri dobrej pohyblivosti ramien a s ľahšou váhou."],
 "Lateral Raise":["lat","upaz","Hlavný cvik na bočné časti ramien – šírka ramien."],
 "Lean-Away Lateral Raise":["lat","upaz","Drž sa opory a nakloň sa od nej – väčšie napätie na začiatku pohybu."],
 "Seated Lateral Raise":["lats","upaz","V sede – nedá sa pomáhať nohami ani švihom."],
 "Front Raise":["front","predpaz","Predné časti ramien – stačí do výšky ramien."],
 "Rear Delt Fly":["rear","zadne_ram","V predklone – zadné časti ramien a horný chrbát."],
 "Reverse Pec Deck":["flyr","zadne_ram","Sedíš čelom k stroju a roztváraš ruky dozadu – zadné ramená."],
 "Face Pull":["face","zadne_ram","Lano na kladke vo výške tváre – zadné ramená a zdravie ramenného kĺbu."],
 "Rear Delt Row":["face","zadne_ram","Veslovanie s lakťami vysoko a do strán – zadné ramená namiesto latissimu."],
 "Upright Row":["upr","vzpriam","Bočné ramená a trapézy – ruky len po úroveň ramien."],
 "Y Raise":["yr","upaz","Ruky dvíhaš šikmo nahor do tvaru Y – dolné trapézy a ramená."],
 "Cuban Press":["ohp","rotacia","Upaženie do 90°, vytočenie predlaktí hore a tlak nad hlavu – na zdravie ramien, veľmi ľahko."],
 "Bradford Press":["ohp","tlak_hore","Činku prekladáš spred hlavy za hlavu a späť – stále napätie, ľahká váha."],
 "Handstand Push-Up":["hspu","tlak_hore","Kliky v stojke pri stene – pokročilé, začni pike klikmi."],
 "Pike Push-Up":["pike","klik","Boky vysoko (tvar V), hlava ide medzi ruky – kliky na ramená."],
 "External Rotation":["extrot","rotacia","Rotátorová manžeta – prevencia zranení ramien."],
 "Landmine Lateral Raise":["lat","upaz","Os landmine dvíhaš jednou rukou do strany – plynulá záťaž."],
 "Shoulder Press":["ohps","tlak_hore","Tlak nad hlavu na stroji – stabilná dráha, vhodný aj do únavy."],
 "Pull-Up":["pullup","zhyb","Nadhmatom na šírku ramien – latissimus a horný chrbát."],
 "Chin-Up":["pullup","zhyb","Podhmatom – viac bicepsu, pre väčšinu ľahší ako nadhmat."],
 "Neutral Grip Pull-Up":["pullup","zhyb","Dlane oproti sebe – najšetrnejšie k ramenám."],
 "Wide Grip Pull-Up":["pullup","zhyb","Široký úchop – dôraz na šírku chrbta, kratší rozsah."],
 "Lat Pulldown":["pulldown","stahovanie","Náhrada zhybov – nastavíš presnú váhu."],
 "Close Grip Lat Pulldown":["pulldown","stahovanie","Úzky V-úchop – väčší rozsah a stred chrbta."],
 "Neutral Grip Lat Pulldown":["pulldown","stahovanie","Neutrálny úchop – silná a šetrná pozícia pre ramená."],
 "Reverse Grip Lat Pulldown":["pulldown","stahovanie","Podhmatom – viac dolnej časti latissimu a bicepsu."],
 "Single Arm Lat Pulldown":["pulldown","stahovanie","Jednou rukou – lepšie cítiť latissimus a vyrovnať strany."],
 "Straight Arm Pulldown":["straight","stahovanie_rov","Latissimus bez pomoci bicepsu – dobrý aj ako rozcvička pred zhybmi."],
 "Bent Over Row":["row","veslov","Klasické veslovanie v predklone – hrúbka chrbta."],
 "Pendlay Row":["row","veslov","Každé opakovanie začína z podlahy, trup takmer vodorovne – výbušný ťah."],
 "Yates Row":["row","veslov","Strmší predklon (asi 45°) a podhmat – dovolí viac váhy."],
 "Seated Row":["rowseat","veslov_sed","Sediaci ťah na kladke – stred chrbta."],
 "Wide Grip Seated Row":["rowseat","veslov_sed","Široký úchop, lakte do strán – horný chrbát a zadné ramená."],
 "Chest Supported Row":["rowcs","veslov","Hrudník opretý o šikmú lavicu – žiadne švihanie, šetrí spodný chrbát."],
 "T-Bar Row":["tbar","veslov","Os ukotvená na jednom konci, ťaháš úzkym úchopom k hrudníku."],
 "Chest Supported T-Bar Row":["rowcs","veslov","Hrudník opretý o podložku stroja, rúčky T-baru ťaháš k hrudníku – bez švihania, šetrí spodný chrbát."],
 "Single Arm Row":["row1","veslov","Jednou rukou s oporou o lavicu – plný rozsah a lepšie cítenie."],
 "Kroc Row":["row1","veslov","Ťažké jednoručné veslovanie na veľa opakovaní (15–25) – trocha švihu je povolená."],
 "Meadows Row":["tbar","veslov","Jednou rukou za koniec landmine osi – horný chrbát a zadné ramená."],
 "Seal Row":["seal","veslov","Ležíš na vysokej lavici – izolovaný ťah bez pomoci nôh a chrbta."],
 "Inverted Row":["invrow","veslov","Visíš pod nízkou hrazdou, telo rovno – ťaháš hrudník k hrazde. Čím vodorovnejšie, tým ťažšie."],
 "High Row":["rowseat","veslov_sed","Ťah zhora šikmo k hrudníku – horný chrbát."],
 "Low Row":["rowseat","veslov_sed","Ťah zdola k bruchu – latissimus a stred chrbta."],
 "Renegade Row":["renegade","veslov","Vo vzpore na jednoručkách striedavo veslúješ – chrbát aj stredná časť tela."],
 "Pullover Machine":["mpull","pullover","Stroj vedie ruky po oblúku – latissimus bez pomoci bicepsu."],
 "Deadlift":["dl","mrtvy","Kráľ cvikov – celý zadný reťazec: chrbát, sedacie svaly aj stehná."],
 "Sumo Deadlift":["dl","mrtvy","Široký postoj, ruky vnútri nôh – kratšia dráha, viac stehien a sedacích svalov."],
 "Deficit Deadlift":["dl","mrtvy","Stojíš na vyvýšení 2–5 cm – silnejší štart od zeme."],
 "Rack Pull":["rdl","mrtvy","Ťah z výšky kolien – ťažké zamknutie a horný chrbát."],
 "Back Extension":["backext","zaklon","Spodný chrbát, sedacie svaly a zadná strana stehien."],
 "Reverse Hyperextension":["revhyper","zaklon","Ležíš na lavici a dvíhaš nohy dozadu – sedacie svaly a spodný chrbát bez tlaku na chrbticu."],
 "Superman":["superman","zaklon","Ležíš na bruchu a dvíhaš ruky aj nohy – spevnenie chrbta bez náradia."],
 "Jefferson Curl":["rdl","rdl","Pomalé zroluvávanie chrbta stavec po stavci s ľahkou váhou – pohyblivosť. Len pre pokročilých."],
 "Shrug":["shrug","shrug","Horné trapézy – „krk“ a horná línia ramien."],
 "Behind-the-Back Shrug":["shrug","shrug","Os za chrbtom – ramená idú hore aj mierne dozadu."],
 "Snatch Grip High Pull":["upr","vzpriam","Široký úchop, výbušný ťah od bokov k hrudníku – trapézy a výbušnosť."],
 "Scapular Pull-Up":["scap","zhyb","Len pohyb lopatiek dole a späť, ruky ostanú vystreté – príprava na zhyby."],
 "Bicep Curl":["curl","bic","Základný cvik na biceps."],
 "Hammer Curl":["curl","bic","Dlane oproti sebe – biceps aj brachialis a predlaktie."],
 "Cross Body Hammer Curl":["curl","bic","Kladivový zdvih šikmo cez telo k opačnému ramenu – brachialis."],
 "Preacher Curl":["preach","bic","Nadlaktia opreté o šikmú opierku – žiadne švihanie, dôraz na spodnú časť pohybu."],
 "Incline Curl":["icurl","bic","Ležíš na šikmej lavici, ruky visia za telom – biceps v natiahnutí."],
 "Concentration Curl":["ccurl","bic","V sede, lakeť opretý o vnútornú stranu stehna – maximálne sústredenie."],
 "Spider Curl":["spider","bic","Hrudníkom na šikmej lavici, ruky visia kolmo dole – napätie hore."],
 "Bayesian Curl":["bcurl","bic","Chrbtom ku kladke, ruka za telom – biceps v natiahnutí."],
 "Drag Curl":["dcurl","bic","Os ťaháš tesne po tele, lakte idú dozadu."],
 "Reverse Curl":["curl","bic","Nadhmatom – predlaktia a brachialis."],
 "Zottman Curl":["curl","bic","Hore podhmatom, hore otoč dlane a spúšťaj nadhmatom – biceps aj predlaktie."],
 "High Cable Curl":["hcurl","bic","Ruky upažené na kladkách vo výške ramien – „dvojitý biceps“."],
 "21s":["curl","bic","7 opakovaní spodnou polovicou, 7 hornou a 7 celým rozsahom – bez prestávky."],
 "Waiter Curl":["curl","bic","Jednoručku drž za kotúč dlaňami zospodu ako podnos."],
 "Machine Curl":["preach","bic","Strojový zdvih s opretými lakťami – stabilná dráha."],
 "Rope Pushdown":["pushdown","tri_kladka","Lano – dole roztiahni konce od seba a stlač triceps."],
 "Bar Pushdown":["pushdown","tri_kladka","Rovná alebo V-tyč – dovolí viac váhy."],
 "Reverse Grip Pushdown":["pushdown","tri_kladka","Podhmatom – viac vnútornej hlavy tricepsu."],
 "Single Arm Pushdown":["pushdown","tri_kladka","Jednou rukou – vyrovnáš silu strán."],
 "Overhead Triceps Extension":["ohext","tri_hore","Nad hlavou – dlhá hlava tricepsu v natiahnutí, najviac rastu."],
 "Skull Crusher":["skull","tri_lez","Ležiac – záťaž spúšťaš k čelu alebo tesne za hlavu."],
 "Close Grip Bench Press":["bench","tlak_lez","Úchop na šírku ramien, lakte pri tele – silový cvik na triceps."],
 "JM Press":["skull","tri_lez","Kríženec benchu a skull crushera – os ide k bradu, lakte dopredu."],
 "Triceps Dip":["dip","dip","Trup vzpriamený, lakte smerujú dozadu – triceps."],
 "Bench Dip":["bdip","dip","Ruky na lavici za sebou, nohy pred sebou – ľahšia verzia dipov."],
 "Triceps Kickback":["kick","tri_kick","Nadlaktie pri tele vodorovne, vystieraš lakeť dozadu."],
 "Diamond Push-Up":["pushup","klik","Dlane spolu pod hrudníkom (tvar diamantu) – triceps."],
 "Tate Press":["skull","tri_lez","Jednoručky spúšťaš k hrudníku s lakťami do strán."],
 "Triceps Extension":["ohext","tri_hore","Strojové alebo kladkové vystieranie – stabilná dráha."],
 "Cross Body Triceps Extension":["pushdown","tri_kladka","Jednou rukou šikmo cez telo od kladky – bočná hlava tricepsu."],
 "Dip Machine":["mdip","dip","Sediaci stroj na dipy – presne nastavíš váhu."],
 "Katana Extension":["ohext","tri_hore","Jednou rukou od kladky za hlavou šikmo cez telo – dlhá hlava tricepsu."],
 "Plank":["plank","plank","Základná výdrž na spevnenie celej strednej časti tela."],
 "Side Plank":["splank","plank","Na boku na jednom predlaktí – šikmé brušné svaly."],
 "Crunch":["crunch","crunch","Základný cvik na priamy brušný sval."],
 "Cable Crunch":["ccrunch","crunch","Kľačiac pod kladkou, lano pri hlave – brucho s presnou záťažou."],
 "Hanging Leg Raise":["hang","zdvih_nohy","Vis na hrazde, dvíhaš vystreté nohy – spodné brucho a sila úchopu."],
 "Hanging Knee Raise":["hangk","zdvih_nohy","Vo vise dvíhaš pokrčené kolená – ľahšia verzia."],
 "Lying Leg Raise":["legr","zdvih_nohy","Ležiac na zemi – dôraz na spodnú časť brucha."],
 "Captain's Chair Leg Raise":["cchair","zdvih_nohy","Opretý o predlaktia v stojane – bez hojdania."],
 "Toes to Bar":["ttb","zdvih_nohy","Vo vise dvíhaš špičky až k hrazde – pokročilé."],
 "Ab Wheel Rollout":["roll","roll","Brušné koliesko – jeden z najúčinnejších cvikov na brucho."],
 "Russian Twist":["rtwist","rotacia_trup","V sede v záklone otáčaš trup zo strany na stranu – šikmé brušné svaly."],
 "Bicycle Crunch":["bicy","crunch","Lakeť k opačnému kolenu striedavo – priame aj šikmé brucho."],
 "Sit-Up":["situp","crunch","Celý sed-ľah – brucho aj bedrové flexory."],
 "Decline Sit-Up":["dsit","crunch","Na negatívnej lavici – ťažšia verzia sed-ľahov."],
 "V-Up":["vup","zdvih_nohy","Naraz dvíhaš trup aj vystreté nohy do tvaru V."],
 "Reverse Crunch":["rcrunch","zdvih_nohy","Kolená ťaháš k hrudníku a dvíhaš panvu – spodné brucho."],
 "Oblique Crunch":["crunch","crunch","Skracovanie na bok – šikmé brušné svaly."],
 "Dead Bug":["dbug","zdvih_nohy","Na chrbte striedavo vystieraš opačnú ruku a nohu, kríž pritlačený k zemi."],
 "Bird Dog":["quad","quad","Na štyroch vystieraš opačnú ruku a nohu – stabilita chrbta."],
 "Mountain Climber":["mount","plank","Vo vzpore striedavo ťaháš kolená k hrudníku – brucho aj kondícia."],
 "Hollow Body Hold":["hollow","staticke","Na chrbte, ruky aj nohy nad zemou, kríž pritlačený – gymnastická výdrž."],
 "Pallof Press":["svend","rotacia_trup","Kladka z boku, tlačíš rukoväť pred seba a nedovolíš trupu otočiť sa – anti-rotácia."],
 "Woodchopper":["chop","rotacia_trup","Ťah kladky šikmo cez telo zhora dole (alebo zdola hore) ako pri sekaní dreva."],
 "Dragon Flag":["dflag","zdvih_nohy","Držiac sa lavice za hlavou dvíhaš celé telo rovno – veľmi pokročilé."],
 "L-Sit":["lsit","staticke","Vo vzpore na rukách držíš vystreté nohy vodorovne."],
 "Flutter Kicks":["flutter","zdvih_nohy","Malé striedavé kopy vystretými nohami nad zemou."],
 "Side Bend":["sidebend","rotacia_trup","Úklony do strany so záťažou v jednej ruke – šikmé brušné svaly."],
 "Torso Rotation":["twists","rotacia_trup","Rotácia trupu na stroji alebo kladke – kontrolovane."],
 "Ab Crunch Machine":["mcrunch","crunch","Skracovanie na stroji – presná záťaž."],
 "Suitcase Carry":["carry","nosenie","Záťaž len v jednej ruke – trup sa nesmie nakloniť."],
 "Stomach Vacuum":["vac","staticke","Po výdychu vtiahni brucho k chrbtici a podrž – hlboký brušný sval."],
 "Landmine Rotation":["twist","rotacia_trup","Koniec landmine osi presúvaš oblúkom zo strany na stranu."],
 "Squat":["squat","drep","Kráľ cvikov na nohy – stehná, sedacie svaly aj trup."],
 "Front Squat":["fsq","drep","Os vpredu na ramenách – vzpriamenejší trup, viac stehien."],
 "Goblet Squat":["gob","drep","Jednoručku/kettlebell drž pri hrudníku – ideálny na učenie drepu."],
 "Hack Squat":["hack","drep","Na šikmom stroji – stabilný a bezpečný drep na stehná."],
 "Box Squat":["boxsq","drep","Sadneš si na debnu a vstaneš – učí ísť bokmi dozadu."],
 "Pause Squat":["squat","drep","Dole zastav na 2 s – sila zo spodnej pozície."],
 "Zercher Squat":["zer","drep","Os v ohnutých lakťoch pred telom – trup aj stehná."],
 "Overhead Squat":["ohsq","drep","Os nad hlavou vo vystretých rukách – pohyblivosť a stabilita."],
 "Safety Bar Squat":["squat","drep","Špeciálna os s rúčkami – šetrí ramená."],
 "Belt Squat":["belt","drep","Záťaž visí na opasku – nohy bez zaťaženia chrbtice."],
 "Pendulum Squat":["hack","drep","Kyvadlový stroj – veľký rozsah a dôraz na stehná."],
 "V-Squat":["hack","drep","Stroj s opierkou ramien – drep bez osi na chrbte."],
 "Leg Press":["lp","lisy","Ťažká práca nôh bez zaťaženia chrbta."],
 "Single Leg Press":["lp","lisy","Jednou nohou – vyrovnáš rozdiely medzi stranami."],
 "Leg Extension":["lext","predkopy","Izolácia predných stehien (štvorhlavý sval)."],
 "Single Leg Extension":["lext","predkopy","Jednou nohou – vyrovnanie strán."],
 "Bulgarian Split Squat":["bulg","vypad","Zadná noha na lavici – jeden z najlepších cvikov na stehná a sedacie svaly."],
 "Split Squat":["lunge","vypad","Stoj v rozkroku a dvíhaj sa na mieste."],
 "Lunge":["lunge","vypad","Krok vpred a späť – stehná, sedacie svaly, rovnováha."],
 "Walking Lunge":["lunge","vypad","Výpady v chôdzi – krok za krokom vpred."],
 "Reverse Lunge":["lunge","vypad","Krok dozadu – šetrnejšie ku kolenám."],
 "Step-Up":["stepup","vystup","Výstupy na lavicu alebo debnu."],
 "Pistol Squat":["pistol","drep","Drep na jednej nohe, druhá vystretá vpred – pokročilé."],
 "Sissy Squat":["sissy","drep","Kolená idú dopredu, trup dozadu – izolácia predných stehien."],
 "Wall Sit":["wall","staticke","Opretý o stenu, stehná vodorovne – výdrž."],
 "Jump Squat":["jump","skok","Výskok z drepu – výbušnosť nôh."],
 "Box Jump":["bjump","skok","Výskok na debnu – výbušnosť, dopadni mäkko."],
 "Spanish Squat":["spanish","drep","Guma za kolenami, trup vzpriamený – predné stehná, šetrné ku kolenám."],
 "Romanian Deadlift":["rdl","rdl","Zadná strana stehien a sedacie svaly – boky dozadu, kolená takmer rovné."],
 "Stiff Leg Deadlift":["rdl","rdl","Ešte rovnejšie kolená, väčší rozsah – zadné stehná."],
 "Single Leg Romanian Deadlift":["rdl1","rdl","Na jednej nohe – rovnováha a sedacie svaly."],
 "Good Morning":["gm","gm","Os na chrbte, predklon s rovným chrbtom – zadné stehná a spodný chrbát."],
 "Lying Leg Curl":["lcurl","zakopy","Ležiac na bruchu – zadná strana stehien."],
 "Seated Leg Curl":["lcurls","zakopy","V sede – hamstringy v natiahnutí, výborné na rast."],
 "Standing Leg Curl":["lcurlst","zakopy","Postojačky jednou nohou."],
 "Nordic Curl":["nordic","nordic","Kľačiac, päty zapreté – spúšťaš sa dopredu. Silná prevencia zranení zadných stehien."],
 "Glute Ham Raise":["nordic","nordic","Na špeciálnom stroji – zadné stehná aj sedacie svaly."],
 "Kettlebell Swing":["swing","swing","Švih kettlebellom silou bokov – sedacie svaly a kondícia."],
 "Hip Thrust":["thrust","most","Najlepší cvik na sedacie svaly."],
 "Single Leg Hip Thrust":["thrust1","most","Jednou nohou – ťažšie a vyrovná strany."],
 "Glute Bridge":["bridge","most","Ležíš na zemi – jednoduchšia verzia hip thrustu."],
 "Glute Kickback":["gkick","quad","Zakopávanie nohy dozadu – sedacie svaly."],
 "Cable Pull-Through":["pullt","rdl","Chrbtom ku kladke, lano medzi nohami – učí pohyb bokov."],
 "Frog Pump":["bridge","most","Chodidlá spolu, kolená do strán – krátke rýchle mosty."],
 "Hip Abduction":["abd","abd","Roztváranie nôh – stredný sedací sval (boky)."],
 "Hip Adduction":["add","abd","Zatváranie nôh – vnútorná strana stehien."],
 "Copenhagen Plank":["splank","plank","Bočný plank s hornou nohou na lavici – vnútorné stehná a stabilita."],
 "Cossack Squat":["coss","vypad","Široký postoj, presúvaš sa do drepu na jednu nohu – pohyblivosť bokov."],
 "Sumo Squat":["sumo","drep","Široký postoj, špičky von – viac vnútorných stehien a sedacích svalov."],
 "Standing Calf Raise":["calf","lytka","Postojačky – lýtkový sval (gastrocnemius)."],
 "Seated Calf Raise":["calfs","lytka","V sede s pokrčenými kolenami – hlbší lýtkový sval (soleus)."],
 "Calf Press":["calfp","lytka","Na leg press stroji špičkami."],
 "Donkey Calf Raise":["calfd","lytka","V predklone – lýtka v natiahnutí."],
 "Single Leg Calf Raise":["calf1","lytka","Na jednej nohe – ťažšie a vyrovná strany."],
 "Tibialis Raise":["tib","lytka","Opretý o stenu dvíhaš špičky – predná strana holene, prevencia bolesti holení."],
 "Wrist Curl":["wrist","predlaktie","Ohýbanie zápästia – vnútorná strana predlaktia."],
 "Reverse Wrist Curl":["wrist","predlaktie","Nadhmatom – vonkajšia strana predlaktia."],
 "Farmer's Walk":["carry","nosenie","Chôdza s ťažkou záťažou v oboch rukách – úchop, trapézy aj trup."],
 "Plate Pinch":["stoj","staticke","Držíš kotúče prstami (hladkou stranou von) – sila prstov."],
 "Dead Hang":["vis","vis","Vis na hrazde – úchop a uvoľnenie ramien."],
 "Wrist Roller":["wroll","predlaktie","Navíjaš lano so závažím na tyč – predlaktia dopáliš do maxima."],
 "Hand Gripper":["grip","staticke","Stláčanie posilňovača úchopu."]
};
// moje staršie / slovenské názvy cvikov → cvik z knižnice
const CVA={"Bench press":"Bench Press (Barbell)","Šikmý bench":"Incline Bench Press (Barbell)","Incline Dumbbell Bench Press":"Incline Bench Press (Dumbbell)",
 "Tlaky na ramená":"Overhead Press (Dumbbell)","Upažovanie":"Lateral Raise (Dumbbell)","Mŕtvy ťah":"Deadlift (Barbell)","Zhyby":"Pull-Up (Bodyweight)",
 "Veslovanie":"Bent Over Row (Barbell)","Biceps":"Bicep Curl (Dumbbell)","Kladivové zdvihy":"Hammer Curl (Dumbbell)","Dipy":"Chest Dip (Bodyweight)",
 "Francúzsky tlak":"Skull Crusher (EZ Bar)","Plank":"Plank (Bodyweight)","Drep":"Squat (Barbell)","Rumunský mŕtvy ťah":"Romanian Deadlift (Barbell)",
 "Lýtka":"Standing Calf Raise (Machine)","Výpady":"Lunge (Dumbbell)","Leg press":"Leg Press (Machine)","Hamstringy":"Lying Leg Curl (Machine)"};
/* staršie uložené dáta: cviky s vlastnými slovenskými názvami („Bench press“, „Zhyby“…) → cvik z knižnice,
   aby sa všade ukázal svetovo známy anglický názov (cvN v nazvy.js). Dipy idú na triceps (boli v partii Triceps).
   Prevedie splity, nastavenia, históriu, rekordy aj prebiehajúci tréning; keď už nový názov existuje, záznamy sa spoja. */
const CV_STARE={...CVA,"Dipy":"Triceps Dip (Bodyweight)"};
function cvStare(){const n=x=>CV_STARE[x]&&!LIB.some(l=>l[0]==x)?CV_STARE[x]:x,
  kl=(o,spoj)=>{if(!o)return;for(const k of Object.keys(o)){const m=n(k);if(m==k)continue;o[m]=m in o?spoj(o[m],o[k]):o[k];delete o[k]}},
  zoz=L=>L&&L.forEach((x,i)=>L[i]=n(x));
 Object.values(DB.ex||{}).forEach(zoz);Object.values(DB.extra||{}).forEach(zoz);Object.values(DB.exc||{}).forEach(o=>kl(o,a=>a));
 kl(DB.log,(a,b)=>[...b,...a]);kl(DB.sess,(a,b)=>[...b,...a]);kl(DB.prev,a=>a);kl(DB.rek,a=>a);kl(DB.uni,a=>a);
 (DB.tren||[]).forEach(t=>kl(t.x,(a,b)=>[...b,...a]));DB.wo?.ex?.forEach(e=>e.n=n(e.n));
 if(DB.lib)DB.lib=DB.lib.filter(l=>n(l[0])==l[0])}
// vybavenie → krátka poznámka a pomôcka na obrázku
const EQN={Barbell:["Veľká činka – najviac váhy, obe ruky pracujú spolu.","bar"],Dumbbell:["Jednoručky – väčší rozsah a každá strana pracuje sama.","db"],
 Cable:["Kladka – napätie v celom rozsahu pohybu.","cab"],Machine:["Stroj – stabilná dráha. Nastav sedadlo tak, aby os stroja bola pri pracujúcom kĺbe.","m"],
 Smith:["Multipress – vedená os, bezpečné aj bez dopomoci.","bar"],Kettlebell:["Kettlebell – ťažisko pod rukou, viac stabilizácie.","kb"],
 Bodyweight:["Vlastná váha – stačí len telo.",""],Weighted:["S pridanou záťažou (opasok, vesta) – keď je vlastná váha ľahká.",""],
 Assisted:["S dopomocou (guma alebo stroj) – kým nezvládneš vlastnú váhu.",""],Band:["Odporová guma – záťaž rastie smerom hore.","cab"],
 "EZ Bar":["EZ činka – lomená os, šetrí zápästia.","bar"],Plate:["Kotúč – jednoduchá záťaž do rúk.","db"],"Trap Bar":["Trapbar – stojíš vnútri osi, šetrí chrbát.","bar"],
 Landmine:["Landmine – os ukotvená na jednom konci, pohyb po oblúku.","bar"]};

/* názov cviku → {n: názov, b: základ, eq: vybavenie, cvp: [vzor, rodina, poznámka]} */
function cvInfo(x){const n=CVA[x]&&!LIB.some(l=>l[0]==x)?CVA[x]:x,b=n.replace(/\s*\(.*\)$/,""),eq=(n.match(/\(([^)]+)\)$/)||[])[1]||"";
 const c=CVP[b]||[{"Horný hrudník":"incline","Dolný hrudník":"bench","Chrbát":"row","Ramená":"ohp","Biceps":"curl","Triceps":"pushdown","Core":"crunch","Nohy":"squat","Predlaktia":"wrist"}[MU(x)]||"stoj","staticke",""];
 return{n,b,eq,cvp:CVX[n]?[CVX[n],c[1],c[2]]:c}}

/* vzor pohybu podľa celého názvu – keď sa variant s iným vybavením cvičí inak (stroj sediačky, kladka…) */
const CVX={"Chest Fly (Cable)":"fly","Chest Fly (Machine)":"pecdeck","Incline Chest Fly (Cable)":"flylh","Incline Chest Fly (Machine)":"pecdeck",
 "Bench Press (Machine)":"sedtlak","Decline Bench Press (Machine)":"sedtlak","Incline Bench Press (Machine)":"sedinc","Incline Chest Press (Machine)":"sedinc","Incline Chest Press (Plate)":"sedinc",
 "Overhead Press (Machine)":"ohps","Lateral Raise (Machine)":"lats","T-Bar Row (Machine)":"rowcs","Single Arm Row (Cable)":"row","Bicep Curl (Machine)":"preach",
 "Overhead Triceps Extension (Machine)":"ohexts","Triceps Extension (Machine)":"ohexts","Crunch (Machine)":"mcrunch","Front Squat (Kettlebell)":"gob",
 "Hip Abduction (Cable)":"abdc","Hip Adduction (Cable)":"addc","Hip Abduction (Band)":"abdb","Push-Up (Band)":"pushupb","Squat (Dumbbell)":"squatd","Back Extension (Machine)":"backext"};

/* ---------- animovaná ilustrácia cviku: vzor pohybu + pomôcka podľa vybavenia ---------- */
function cvSvg(x){const I=cvInfo(x),P=POHYB[I.cvp[0]]||POHYB.stoj,e=EQP[I.eq]??"db",vl=typeof P.pr=="string"&&P.pr;
 // záťaž na opasku / dopomoc vždy; kladka, guma, Smith a landmine, ak vzor nemá vlastnú pomôcku; inak pomôcka vzoru
 const pr=e=="wt"||e=="as"?e:["cab","band","smith","lm"].includes(e)?(vl||e):(P.pr??e);
 return cvKresli(P,pr,"Ako sa cvičí: "+cvN(I.n),cvSvaly(x))}

/* ---------- moje výkony v cviku ---------- */
const e1rm=(kg,r)=>r>0&&kg>0?kg*(1+Math.min(r,12)/30)*(r==1?30/31:1):0; // Epley (pri 1 opakovaní = váha)
const r25=v=>Math.round(v/2.5)*2.5;
function cvStats(x){const L=(DB.log[x]||[]).filter(s=>s[1]>0),H=DB.sess[x]||[],bw=L.length&&L.every(s=>!s[0]);
 if(!L.length&&!H.length)return `<div class="mu sm">Zatiaľ žiadne série. Po prvom tréningu tu uvidíš svoj rekord, odhad maxima a graf pokroku.</div>`;
 if(bw){const mx=Math.max(...L.map(s=>s[1]));return `<div class="cvst"><div><b>${mx}</b><span>rekord opakovaní</span></div><div><b>${L.length}</b><span>sérií spolu</span></div><div><b>${L.reduce((a,s)=>a+s[1],0)}</b><span>opakovaní spolu</span></div></div>
  <p class="sm" style="margin:10px 0 0">Tvoj rekord je <b>${mx} opakovaní</b> v jednej sérii. Keď zvládneš 3 série po ${Math.max(mx,12)}, pridaj záťaž alebo ťažšiu variantu.</p>`}
 const best=L.reduce((a,s)=>e1rm(...s)>e1rm(...a)?s:a,L[0]||[0,0]),one=Math.max(e1rm(...best),...H.map(h=>h[1])),
  heavy=L.reduce((a,s)=>s[0]>a[0]||s[0]==a[0]&&s[1]>a[1]?s:a,L[0]||[0,0]),vol=L.reduce((a,s)=>a+s[0]*s[1],0),
  pr=Math.max(heavy[0],...H.map(h=>h[1])),tr=H.length>1?H.at(-1)[1]-H[0][1]:0,last=DB.prev[x];
 return `<div class="cvst"><div><b>${wt(r25(one))}</b><span>odhad maxima (1×)</span></div><div><b>${heavy[0]?wt(heavy[0])+" × "+heavy[1]:wt(pr)}</b><span>najťažšia séria</span></div><div><b>${L.length}</b><span>sérií · ${Math.round(vol/100)/10} t</span></div></div>
  <div class="lab" style="margin:14px 0 6px">Koľko by si mal zvládnuť</div><div class="cvrm">${[1,3,5,8,10,12].map(r=>`<div><b>${wt(r25(r==1?one:one/(1+r/30)))}</b><span>${r}×</span></div>`).join("")}</div>
  <p class="sm" style="margin:12px 0 0">Tvoj rekord: <b>${wt(pr)}</b>${heavy[0]==pr?` × ${heavy[1]} opakovaní`:""}. ${tr>0?`Za ${H.length} tréningov si sa zlepšil o <b style="color:var(--ok)">+${wt(tr)}</b>. `:tr<0?`Oproti začiatku je to ${wt(tr)} – skús viac oddychu alebo ľahší týždeň. `:""}${last?`Naposledy: ${last.map(s=>(s[0]?f1(s[0]):"")+"×"+s[1]).join(", ")}.`:""}</p>
  <p class="mu sm" style="margin:6px 0 0">Odhad podľa vzorca Epley z tvojej najlepšej série – berie sa ako orientačný.</p>
  ${H.length>1?`<div style="margin-top:10px">${lines([[H.map(h=>h[1]),"#0799a5"]],H.map(h=>h[0]))}</div><div class="mu sm">Najťažšia séria v jednotlivých tréningoch</div>`:""}`}

/* ---------- celý obsah detailu cviku ---------- */
function cvHTML(x){if(isK(x))return kHTML(x); // kardio má vlastný detail (src/kardio.js)
 const I=cvInfo(x),g=MU(x),z=zasah(x),T=TECH[I.cvp[1]]||TECH.staticke,lib=LIB.find(l=>l[0]==I.n),sv=lib?.[2]||"";
 const pom=Object.keys(z).filter(k=>z[k]<1);
 return `<div class="card cvan">${cvSvg(x)}</div>
 <h2 style="margin:12px 0 2px">${esc(x)}</h2><div class="mu sm">${esc([g,sv,I.eq].filter(Boolean).join(" · "))}</div>
 ${I.cvp[2]?`<p class="sm" style="margin:8px 0 0">${esc(I.cvp[2])}</p>`:""}
 <div class="lab">Zapojené svaly</div><div class="card cvsv"><div class="cvsv-t">${body(m=>z[m]>=1?MC:z[m]?"#7fd8df":"","100%")}</div>
  <div><div class="sm"><i class="dot" style="background:var(--ac)"></i><b>Hlavný:</b> ${esc(g)}${sv?` <span class="mu">(<span>${esc(sv)}</span>)</span>`:""}</div>
  ${pom.length?`<div class="sm" style="margin-top:8px"><i class="dot" style="background:#7fd8df"></i><b>Pomocné:</b> ${pom.map(esc).join(", ")}</div>`:""}</div></div>
 <div class="lab">Ako na to</div><div class="card"><ol class="cvk">${T.slice(0,-1).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
  ${I.eq&&EQN[I.eq]?`<div class="sm mu" style="margin-top:10px">🛠 ${esc(EQN[I.eq][0])}</div>`:""}
  <div class="sm cvpoz">⚠️ ${esc(T.at(-1).replace(/^Pozor: (.)/,(_,c)=>c.toUpperCase()))}</div></div>
 <div class="lab">Moje výkony</div><div class="card">${cvStats(x)}</div>`}

let CVF=false; // detail otvorený z výberu cviku → tlačidlo Pridať
Object.assign(VIEWS,{
 cvik:x=>{const have=CVF&&PK&&(PK.to=="split"?SD.ex:PK.to=="wo"?DB.wo?.ex.map(e=>e.n)||[]:PK.to=="day"?exs(PK.w):[]).includes(x);
  return{t:x,h:cvHTML(x)+(CVF?`<button class="btn big ${have?"g":""}" style="width:100%;margin-top:4px" data-a="cvAdd" data-i="${esc(x)}">${/swap/.test(PK.to)?"⇄ Vymeniť za tento cvik":have?"✓ Pridané – odobrať":"＋ Pridať "+({split:"do splitu",wo:"do tréningu",day:"do dňa"}[PK.to]||"")}</button>`:"")}}
});
Object.assign(ACT,{
 cvOpen:x=>{CVF=S[tab].at(-1).v=="lib";S[tab].push({v:"cvik",p:x,bt:curT});render("push")},
 cvAdd:x=>{popN(1);ACT.pkAdd(x)} // späť do výberu a pridať (pri výmene sa zavrie aj výber)
});
