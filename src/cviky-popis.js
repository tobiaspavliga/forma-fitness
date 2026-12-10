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
   f = chodidlo, k = smer kolena ±1, w2/f2 = druhá ruka/noha, s = vytiahnutie ramien, tt = špička */
const DEG=Math.PI/180,UH=(a,l)=>[Math.sin(a*DEG)*l,Math.cos(a*DEG)*l],BODP=(A,v)=>[A[0]+v[0],A[1]+v[1]];
// inverzná kinematika: kĺb (lakeť/koleno) medzi bodom A a cieľom B pri dĺžkach l1, l2
function ik(A,B,l1,l2,s){const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.min(l1+l2-.01,Math.max(Math.abs(l1-l2)+.01,Math.hypot(dx,dy))),
 ux=dx/(Math.hypot(dx,dy)||1),uy=dy/(Math.hypot(dx,dy)||1),a=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));
 return [A[0]+l1*(ux*Math.cos(a)-s*uy*Math.sin(a)),A[1]+l1*(uy*Math.cos(a)+s*ux*Math.sin(a))]}
function kostra(P,fv){const H=P.h,t=P.t??180,N=BODP(H,UH(t,26)),Hd=BODP(N,UH(t,7)),so=fv?6:0,ho=fv?4:0,
 S1=[N[0]+so,N[1]-(P.s||0)],H1=[H[0]+ho,H[1]],W=P.w||BODP(N,P.wr||[3,24]),E=ik(S1,W,13,12,P.e??1),
 F=P.f||[H1[0]+(fv?2:1),92],K=ik(H1,F,17,17,P.k??-1),T=P.tt||BODP(F,[fv?3:6,0]),o={H,N,Hd,S1,E,W,H1,K,F,T},m=x=>[2*H[0]-x[0],x[1]];
 if(fv||P.w2){const S2=fv?[N[0]-so,S1[1]]:S1,W2=P.w2||m(W);Object.assign(o,{S2,W2,E2:P.w2?ik(S2,W2,13,12,P.e2??P.e??1):m(E)})}
 if(fv||P.f2){const H2=fv?[H[0]-ho,H[1]]:H1,F2=P.f2||m(F);Object.assign(o,{H2,F2,K2:P.f2?ik(H2,F2,17,17,P.k2??P.k??-1):m(K),T2:P.f2?BODP(F2,[6,0]):m(T)})}
 return o}

/* vzory pohybu: a → b → a; fv = pohľad spredu; ca = bod kladky; sc = kulisy (lavica, hrazda…); pr = vynútená pomôcka */
const LAV=(x,y,w)=>`<rect x="${x}" y="${y}" width="${w}" height="4" rx="2"/><line x1="${x+5}" y1="${y+4}" x2="${x+5}" y2="92"/><line x1="${x+w-5}" y1="${y+4}" x2="${x+w-5}" y2="92"/>`,
 HRA=y=>`<line x1="20" y1="${y}" x2="80" y2="${y}"/><line x1="22" y1="${y}" x2="22" y2="92"/><line x1="78" y1="${y}" x2="78" y2="92"/>`,
 SED=(x,y)=>`<rect x="${x}" y="${y}" width="22" height="4" rx="2"/><line x1="${x+11}" y1="${y+4}" x2="${x+11}" y2="92"/>`;
const POHYB={
 bench:{a:{h:[62,62],t:270,w:[38,57],e:1,f:[77,90],k:-1},b:{h:[62,62],t:270,w:[36,38],e:1,f:[77,90],k:-1},sc:LAV(24,63,46)},
 incline:{a:{h:[64,66],t:235,w:[47,46],e:1,f:[80,90]},b:{h:[64,66],t:235,w:[50,27],e:1,f:[80,90]},sc:`<line x1="36" y1="49" x2="66" y2="69" stroke-width="4"/><line x1="60" y1="69" x2="60" y2="92"/>`},
 sedtlak:{a:{h:[40,66],t:185,w:[45,44],e:1,f:[62,90]},b:{h:[40,66],t:185,w:[63,42],e:1,f:[62,90]},sc:SED(28,67)+`<line x1="33" y1="66" x2="30" y2="36" stroke-width="4"/>`,ca:[96,40]},
 fly:{fv:1,a:{h:[50,58],w:[84,36],e:1},b:{h:[50,58],w:[53,45],e:1},ca:[96,12]},
 flyr:{fv:1,a:{h:[50,58],w:[53,40],e:1},b:{h:[50,58],w:[84,34],e:1},ca:[60,36]},
 pullover:{a:{h:[62,62],t:270,w:[14,60],e:1,f:[77,90]},b:{h:[62,62],t:270,w:[37,38],e:1,f:[77,90]},sc:LAV(24,63,46)},
 svend:{a:{h:[50,58],w:[56,42],e:1},b:{h:[50,58],w:[74,40],e:1}},
 pushup:{a:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91]},b:{h:[56.3,86.6],t:262.6,w:[35,92],e:-1,f:[90,91]},pr:""},
 pike:{a:{h:[56,48],t:320,w:[34,91],f:[80,91]},b:{h:[56,52],t:328,w:[34,91],e:-1,f:[80,91]},pr:""},
 dip:{a:{h:[50,56],t:185,w:[48,57],f:[40,80]},b:{h:[50,68],t:185,w:[48,57],e:1,f:[40,90]},sc:`<line x1="34" y1="58" x2="62" y2="58"/><line x1="58" y1="58" x2="58" y2="92"/>`,pr:""},
 ohp:{a:{h:[50,58],w:[56,31],e:1},b:{h:[50,58],w:[51,8],e:1}},
 lat:{fv:1,a:{h:[50,58],w:[59,56],e:1},b:{h:[50,58],w:[80,31],e:1},ca:[44,90]},
 yr:{fv:1,a:{h:[50,58],w:[59,56],e:1},b:{h:[50,58],w:[70,12],e:1}},
 front:{a:{h:[50,58],w:[53,57],e:1},b:{h:[50,58],w:[75,30],e:1},ca:[40,90]},
 rear:{a:{h:[48,60],t:118,w:[73,73],e:1,f:[52,92]},b:{h:[48,60],t:118,w:[60,50],e:1,f:[52,92]}},
 face:{a:{h:[50,58],w:[74,30],e:-1},b:{h:[50,58],w:[55,27],e:-1},ca:[97,28]},
 upr:{fv:1,a:{h:[50,58],w:[53,56],e:-1},b:{h:[50,58],w:[54,40],e:-1}},
 extrot:{fv:1,a:{h:[50,58],w:[58,46],e:1},b:{h:[50,58],w:[76,44],e:1},ca:[30,46],pr:"m"},
 pullup:{fv:1,a:{h:[50,56],w:[64,6],f:[54,88],k:1},b:{h:[50,38],w:[64,6],e:1,f:[54,70],k:1},sc:HRA(4),pr:""},
 pulldown:{a:{h:[46,66],w:[50,16],e:1,f:[66,90]},b:{h:[46,66],t:172,w:[54,40],e:1,f:[66,90]},sc:SED(34,67)+`<rect x="58" y="60" width="10" height="4" rx="2"/>`,ca:[50,2]},
 straight:{a:{h:[50,58],t:170,w:[72,20],e:1},b:{h:[50,58],t:170,w:[58,58],e:1},ca:[94,6]},
 row:{a:{h:[46,60],t:125,w:[70,72],e:1,f:[52,92]},b:{h:[46,60],t:125,w:[58,57],e:1,f:[52,92]}},
 rowseat:{a:{h:[40,74],t:186,w:[66,54],e:1,f:[74,88]},b:{h:[40,74],t:178,w:[48,58],e:1,f:[74,88]},sc:`<rect x="26" y="75" width="30" height="4" rx="2"/><line x1="40" y1="79" x2="40" y2="92"/>`,ca:[97,58]},
 invrow:{a:{h:[56,80],t:255,w:[33,50],f:[92,90]},b:{h:[56,70],t:262,w:[33,50],e:1,f:[92,90]},sc:HRA(50),pr:""},
 dl:{a:{h:[40,70],t:125,w:[62,82],e:1,f:[52,92]},b:{h:[50,58],w:[52,57],e:1,f:[52,92]}},
 rdl:{a:{h:[38,58],t:110,w:[64,76],e:1,f:[50,92]},b:{h:[50,58],w:[52,57],e:1,f:[51,92]}},
 gm:{a:{h:[38,58],t:110,wr:[-3,-2],e:1,f:[50,92]},b:{h:[50,58],wr:[-3,-2],e:1,f:[51,92]}},
 backext:{a:{h:[50,60],t:25,wr:[3,3],f:[20,74],k:1},b:{h:[50,60],t:95,wr:[3,3],f:[20,74],k:1},sc:`<rect x="42" y="61" width="14" height="4" rx="2"/><line x1="49" y1="65" x2="49" y2="92"/><line x1="18" y1="78" x2="49" y2="92"/>`},
 revhyper:{a:{h:[52,62],t:90,w:[80,62],f:[46,94]},b:{h:[52,62],t:90,w:[80,62],f:[19,60]},sc:LAV(52,63,30),pr:""},
 superman:{a:{h:[50,86],t:90,w:[100,88],f:[16,89]},b:{h:[50,86],t:100,w:[98,74],f:[17,80]},pr:""},
 shrug:{a:{h:[50,58],w:[52,57],e:1},b:{h:[50,58],s:5,w:[52,52],e:1}},
 curl:{a:{h:[50,58],w:[53,57],e:1},b:{h:[50,58],w:[55,34],e:1},ca:[56,90]},
 pushdown:{a:{h:[50,58],t:176,w:[62,45],e:1},b:{h:[50,58],t:176,w:[53,58],e:1},ca:[60,4]},
 ohext:{a:{h:[50,58],w:[43,24],e:1},b:{h:[50,58],w:[52,8],e:1},ca:[30,70]},
 skull:{a:{h:[62,62],t:270,w:[26,54],e:1,f:[77,90]},b:{h:[62,62],t:270,w:[36,38],e:1,f:[77,90]},sc:LAV(24,63,46)},
 kick:{a:{h:[46,60],t:125,w:[69,66],e:1,f:[52,92]},b:{h:[46,60],t:125,w:[48,52],e:1,f:[52,92]}},
 plank:{a:{h:[56.9,83.1],t:256.5,w:[42,91],e:1,f:[90,91]},b:{h:[56.9,81.5],t:254,w:[42,91],e:1,f:[90,91]},pr:""},
 crunch:{a:{h:[60,87],t:270,wr:[-4,-3],f:[78,91]},b:{h:[60,87],t:232,wr:[-4,-3],f:[78,91]},pr:""},
 ccrunch:{a:{h:[46,70],t:165,wr:[3,-4],f:[24,91],k:1},b:{h:[46,70],t:110,wr:[3,-4],f:[24,91],k:1},ca:[54,4]},
 hang:{a:{h:[50,56],w:[50,6],f:[51,90]},b:{h:[50,56],w:[50,6],f:[83,52]},sc:HRA(4),pr:""},
 legr:{a:{h:[56,88],t:270,wr:[13,1],f:[90,89]},b:{h:[56,88],t:270,wr:[13,1],f:[58,54]},pr:""},
 roll:{a:{h:[40,73],t:150,w:[58,86],f:[23,91],k:-1},b:{h:[50,80],t:100,w:[94,86],f:[23,91],k:-1},pr:"kolo"},
 twist:{fv:1,a:{h:[50,58],w:[70,46],w2:[64,48]},b:{h:[50,58],w:[36,48],w2:[30,46]}},
 sidebend:{fv:1,a:{h:[50,58],t:170,w:[60,58],e:1},b:{h:[50,58],t:192,w:[58,63],e:1}},
 quad:{a:{h:[62,70],t:270,w:[36,91],f:[78,91],k:1},b:{h:[62,70],t:270,w:[12,66],f:[94,62],k:1},pr:""},
 mount:{a:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91],f2:[90,91]},b:{h:[58.8,77.6],t:246.7,w:[35,92],f:[90,91],f2:[58,86],k2:1},pr:""},
 squat:{a:{h:[50,58],wr:[-4,1],f:[52,92]},b:{h:[38,77],t:145,wr:[-4,1],f:[52,92]}},
 lp:{a:{h:[40,70],t:232,wr:[14,8],f:[61,58],k:1},b:{h:[40,70],t:232,wr:[14,8],f:[69,52],k:1},sc:`<line x1="18" y1="50" x2="44" y2="72" stroke-width="4"/><line x1="62" y1="46" x2="74" y2="62" stroke-width="4"/>`,pr:""},
 lext:{a:{h:[42,62],t:185,wr:[6,24],f:[60,80]},b:{h:[42,62],t:185,wr:[6,24],f:[76,62]},sc:SED(28,63),pr:""},
 lunge:{a:{h:[48,60],wr:[2,24],f:[66,92],f2:[30,92]},b:{h:[48,76],wr:[2,24],f:[66,92],f2:[30,92],k2:-1}},
 stepup:{a:{h:[40,60],wr:[2,24],f:[40,92],f2:[62,76],k2:-1},b:{h:[60,44],wr:[2,24],f:[62,76],f2:[50,74]},sc:`<rect x="54" y="76" width="26" height="16" rx="2"/>`},
 jump:{a:{h:[42,74],t:150,w:[70,62],f:[52,92]},b:{h:[50,46],t:180,w:[56,4],f:[51,80]},pr:""},
 lcurl:{a:{h:[50,80],t:90,wr:[8,6],f:[16,82]},b:{h:[50,80],t:90,wr:[8,6],f:[37,54],k:-1},sc:LAV(18,81,62),ca:[2,80],pr:""},
 nordic:{a:{h:[40,74],t:180,wr:[6,6],f:[22,91],k:1},b:{h:[52,78],t:118,wr:[6,6],f:[22,91],k:1},pr:""},
 swing:{a:{h:[40,60],t:120,w:[50,76],e:1,f:[51,92]},b:{h:[50,58],w:[75,32],e:1,f:[51,92]},pr:"kb"},
 thrust:{a:{h:[44,82],t:215,w:[44,80],f:[66,92]},b:{h:[48,64],t:270,w:[48,62],f:[66,92]},sc:LAV(14,63,18)},
 abd:{fv:1,a:{h:[50,66],wr:[10,20],f:[56,92],k:1},b:{h:[50,66],wr:[10,20],f:[74,90],k:1},sc:`<rect x="34" y="67" width="32" height="4" rx="2"/>`,pr:""},
 calf:{a:{h:[50,58],w:[53,57],f:[51,92]},b:{h:[50,52],w:[53,51],f:[51,86],tt:[57,92]},sc:``},
 wrist:{a:{h:[40,66],t:185,w:[60,62],e:1,f:[62,90]},b:{h:[40,66],t:185,w:[62,56],e:1,f:[62,90]},sc:SED(28,67)},
 carry:{a:{h:[50,58],w:[52,57],f:[60,92],f2:[40,92],k2:-1},b:{h:[50,58],w:[52,57],f:[40,92],f2:[60,92],k:-1}},
 vis:{fv:1,a:{h:[50,56],w:[62,6],f:[54,90]},b:{h:[50,57],w:[62,6],f:[54,91]},sc:HRA(4),pr:""},
 stoj:{a:{h:[50,58],w:[52,57]},b:{h:[50,58],s:1,w:[52,57]}},
 wall:{a:{h:[30,66],t:182,wr:[8,22],f:[58,92]},b:{h:[30,66.5],t:182,wr:[8,22],f:[58,92]},sc:`<line x1="22" y1="20" x2="22" y2="92" stroke-width="4"/>`,pr:""}
};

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
 "Incline Chest Fly":["fly","rozpaz","Na šikmej lavici (30°) – dôraz na hornú časť hrudníka."],
 "Low-to-High Cable Fly":["fly","rozpaz","Kladky dole, ruky ťaháš šikmo nahor pred tvár – horná časť prsných."],
 "Incline Squeeze Press":["incline","tlak_lez","Jednoručky stlačené k sebe počas celého tlaku – vnútorná a horná časť hrudníka."],
 "Landmine Press":["ohp","tlak_hore","Os ukotvená v rohu – tlačíš šikmo vpred, šetrné k ramenám."],
 "Reverse Grip Bench Press":["bench","tlak_lez","Podhmatom – viac hornej časti hrudníka a tricepsu. Drž os pevne, ideálne s dopomocou."],
 "Decline Push-Up":["pushup","klik","Nohy vyššie ako ruky – záťaž sa presúva na hornú časť hrudníka a ramená."],
 "Guillotine Press":["bench","tlak_lez","Činka ide so širokým úchopom ku krku – len s malou váhou a dopomocou."],
 "Bench Press":["bench","tlak_lez","Základný silový cvik na hrudník, triceps a predné ramená."],
 "Decline Bench Press":["bench","tlak_lez","Hlava nižšie ako boky – dôraz na dolnú časť prsných, kratšia dráha."],
 "Chest Press":["sedtlak","stroj_tlak","Sediaci tlak dopredu – bezpečná náhrada benchu aj bez dopomoci."],
 "Chest Fly":["fly","rozpaz","Klasické rozpažovanie – prsné svaly v natiahnutí."],
 "Decline Chest Fly":["fly","rozpaz","Na negatívnej lavici – dôraz na dolnú časť prsných."],
 "Pec Deck":["fly","rozpaz","Stroj s pevnou dráhou – sústredíš sa len na stláčanie hrudníka."],
 "Cable Crossover":["fly","rozpaz","Kladky hore, ruky sa stretnú pred bokmi – napätie v celom rozsahu."],
 "High-to-Low Cable Fly":["fly","rozpaz","Ťah zhora šikmo dole k bokom – dolná časť prsných."],
 "Chest Dip":["dip","dip","Predkloň trup asi o 30° a lakte daj mierne od tela – viac hrudníka."],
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
 "Seated Shoulder Press":["ohp","tlak_hore","V sede s opierkou – menej záťaže na spodný chrbát."],
 "Arnold Press":["ohp","tlak_hore","Začni s dlaňami k sebe a počas tlaku ich otoč dopredu – zapojí všetky časti ramien."],
 "Push Press":["ohp","tlak_hore","Krátky podrep a výbuch z nôh pomôže činke hore – viac váhy aj výbušnosť."],
 "Z Press":["ohp","tlak_hore","Sedíš na zemi s vystretými nohami – bez opory, maximum stability trupu."],
 "Behind-the-Neck Press":["ohp","tlak_hore","Činka za hlavou – len pri dobrej pohyblivosti ramien a s ľahšou váhou."],
 "Lateral Raise":["lat","upaz","Hlavný cvik na bočné časti ramien – šírka ramien."],
 "Lean-Away Lateral Raise":["lat","upaz","Drž sa opory a nakloň sa od nej – väčšie napätie na začiatku pohybu."],
 "Seated Lateral Raise":["lat","upaz","V sede – nedá sa pomáhať nohami ani švihom."],
 "Front Raise":["front","predpaz","Predné časti ramien – stačí do výšky ramien."],
 "Rear Delt Fly":["rear","zadne_ram","V predklone – zadné časti ramien a horný chrbát."],
 "Reverse Pec Deck":["flyr","zadne_ram","Sedíš čelom k stroju a roztváraš ruky dozadu – zadné ramená."],
 "Face Pull":["face","zadne_ram","Lano na kladke vo výške tváre – zadné ramená a zdravie ramenného kĺbu."],
 "Rear Delt Row":["face","zadne_ram","Veslovanie s lakťami vysoko a do strán – zadné ramená namiesto latissimu."],
 "Upright Row":["upr","vzpriam","Bočné ramená a trapézy – ruky len po úroveň ramien."],
 "Y Raise":["yr","upaz","Ruky dvíhaš šikmo nahor do tvaru Y – dolné trapézy a ramená."],
 "Cuban Press":["ohp","rotacia","Upaženie do 90°, vytočenie predlaktí hore a tlak nad hlavu – na zdravie ramien, veľmi ľahko."],
 "Bradford Press":["ohp","tlak_hore","Činku prekladáš spred hlavy za hlavu a späť – stále napätie, ľahká váha."],
 "Handstand Push-Up":["pike","tlak_hore","Kliky v stojke pri stene – pokročilé, začni pike klikmi."],
 "Pike Push-Up":["pike","klik","Boky vysoko (tvar V), hlava ide medzi ruky – kliky na ramená."],
 "External Rotation":["extrot","rotacia","Rotátorová manžeta – prevencia zranení ramien."],
 "Landmine Lateral Raise":["lat","upaz","Os landmine dvíhaš jednou rukou do strany – plynulá záťaž."],
 "Shoulder Press":["ohp","tlak_hore","Tlak nad hlavu na stroji – stabilná dráha, vhodný aj do únavy."],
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
 "Chest Supported Row":["row","veslov","Hrudník opretý o šikmú lavicu – žiadne švihanie, šetrí spodný chrbát."],
 "T-Bar Row":["row","veslov","Os ukotvená na jednom konci, ťaháš úzkym úchopom k hrudníku."],
 "Single Arm Row":["row","veslov","Jednou rukou s oporou o lavicu – plný rozsah a lepšie cítenie."],
 "Kroc Row":["row","veslov","Ťažké jednoručné veslovanie na veľa opakovaní (15–25) – trocha švihu je povolená."],
 "Meadows Row":["row","veslov","Jednou rukou za koniec landmine osi – horný chrbát a zadné ramená."],
 "Seal Row":["row","veslov","Ležíš na vysokej lavici – izolovaný ťah bez pomoci nôh a chrbta."],
 "Inverted Row":["invrow","veslov","Visíš pod nízkou hrazdou, telo rovno – ťaháš hrudník k hrazde. Čím vodorovnejšie, tým ťažšie."],
 "High Row":["rowseat","veslov_sed","Ťah zhora šikmo k hrudníku – horný chrbát."],
 "Low Row":["rowseat","veslov_sed","Ťah zdola k bruchu – latissimus a stred chrbta."],
 "Renegade Row":["row","veslov","Vo vzpore na jednoručkách striedavo veslúješ – chrbát aj stredná časť tela."],
 "Pullover Machine":["pullover","pullover","Stroj vedie ruky po oblúku – latissimus bez pomoci bicepsu."],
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
 "Scapular Pull-Up":["vis","zhyb","Len pohyb lopatiek dole a späť, ruky ostanú vystreté – príprava na zhyby."],
 "Bicep Curl":["curl","bic","Základný cvik na biceps."],
 "Hammer Curl":["curl","bic","Dlane oproti sebe – biceps aj brachialis a predlaktie."],
 "Cross Body Hammer Curl":["curl","bic","Kladivový zdvih šikmo cez telo k opačnému ramenu – brachialis."],
 "Preacher Curl":["curl","bic","Nadlaktia opreté o šikmú opierku – žiadne švihanie, dôraz na spodnú časť pohybu."],
 "Incline Curl":["curl","bic","Ležíš na šikmej lavici, ruky visia za telom – biceps v natiahnutí."],
 "Concentration Curl":["curl","bic","V sede, lakeť opretý o vnútornú stranu stehna – maximálne sústredenie."],
 "Spider Curl":["curl","bic","Hrudníkom na šikmej lavici, ruky visia kolmo dole – napätie hore."],
 "Bayesian Curl":["curl","bic","Chrbtom ku kladke, ruka za telom – biceps v natiahnutí."],
 "Drag Curl":["curl","bic","Os ťaháš tesne po tele, lakte idú dozadu."],
 "Reverse Curl":["curl","bic","Nadhmatom – predlaktia a brachialis."],
 "Zottman Curl":["curl","bic","Hore podhmatom, hore otoč dlane a spúšťaj nadhmatom – biceps aj predlaktie."],
 "High Cable Curl":["curl","bic","Ruky upažené na kladkách vo výške ramien – „dvojitý biceps“."],
 "21s":["curl","bic","7 opakovaní spodnou polovicou, 7 hornou a 7 celým rozsahom – bez prestávky."],
 "Waiter Curl":["curl","bic","Jednoručku drž za kotúč dlaňami zospodu ako podnos."],
 "Machine Curl":["curl","bic","Strojový zdvih s opretými lakťami – stabilná dráha."],
 "Rope Pushdown":["pushdown","tri_kladka","Lano – dole roztiahni konce od seba a stlač triceps."],
 "Bar Pushdown":["pushdown","tri_kladka","Rovná alebo V-tyč – dovolí viac váhy."],
 "Reverse Grip Pushdown":["pushdown","tri_kladka","Podhmatom – viac vnútornej hlavy tricepsu."],
 "Single Arm Pushdown":["pushdown","tri_kladka","Jednou rukou – vyrovnáš silu strán."],
 "Overhead Triceps Extension":["ohext","tri_hore","Nad hlavou – dlhá hlava tricepsu v natiahnutí, najviac rastu."],
 "Skull Crusher":["skull","tri_lez","Ležiac – záťaž spúšťaš k čelu alebo tesne za hlavu."],
 "Close Grip Bench Press":["bench","tlak_lez","Úchop na šírku ramien, lakte pri tele – silový cvik na triceps."],
 "JM Press":["skull","tri_lez","Kríženec benchu a skull crushera – os ide k bradu, lakte dopredu."],
 "Triceps Dip":["dip","dip","Trup vzpriamený, lakte smerujú dozadu – triceps."],
 "Bench Dip":["dip","dip","Ruky na lavici za sebou, nohy pred sebou – ľahšia verzia dipov."],
 "Triceps Kickback":["kick","tri_kick","Nadlaktie pri tele vodorovne, vystieraš lakeť dozadu."],
 "Diamond Push-Up":["pushup","klik","Dlane spolu pod hrudníkom (tvar diamantu) – triceps."],
 "Tate Press":["skull","tri_lez","Jednoručky spúšťaš k hrudníku s lakťami do strán."],
 "Triceps Extension":["ohext","tri_hore","Strojové alebo kladkové vystieranie – stabilná dráha."],
 "Cross Body Triceps Extension":["pushdown","tri_kladka","Jednou rukou šikmo cez telo od kladky – bočná hlava tricepsu."],
 "Dip Machine":["dip","dip","Sediaci stroj na dipy – presne nastavíš váhu."],
 "Katana Extension":["ohext","tri_hore","Jednou rukou od kladky za hlavou šikmo cez telo – dlhá hlava tricepsu."],
 "Plank":["plank","plank","Základná výdrž na spevnenie celej strednej časti tela."],
 "Side Plank":["plank","plank","Na boku na jednom predlaktí – šikmé brušné svaly."],
 "Crunch":["crunch","crunch","Základný cvik na priamy brušný sval."],
 "Cable Crunch":["ccrunch","crunch","Kľačiac pod kladkou, lano pri hlave – brucho s presnou záťažou."],
 "Hanging Leg Raise":["hang","zdvih_nohy","Vis na hrazde, dvíhaš vystreté nohy – spodné brucho a sila úchopu."],
 "Hanging Knee Raise":["hang","zdvih_nohy","Vo vise dvíhaš pokrčené kolená – ľahšia verzia."],
 "Lying Leg Raise":["legr","zdvih_nohy","Ležiac na zemi – dôraz na spodnú časť brucha."],
 "Captain's Chair Leg Raise":["hang","zdvih_nohy","Opretý o predlaktia v stojane – bez hojdania."],
 "Toes to Bar":["hang","zdvih_nohy","Vo vise dvíhaš špičky až k hrazde – pokročilé."],
 "Ab Wheel Rollout":["roll","roll","Brušné koliesko – jeden z najúčinnejších cvikov na brucho."],
 "Russian Twist":["twist","rotacia_trup","V sede v záklone otáčaš trup zo strany na stranu – šikmé brušné svaly."],
 "Bicycle Crunch":["crunch","crunch","Lakeť k opačnému kolenu striedavo – priame aj šikmé brucho."],
 "Sit-Up":["crunch","crunch","Celý sed-ľah – brucho aj bedrové flexory."],
 "Decline Sit-Up":["crunch","crunch","Na negatívnej lavici – ťažšia verzia sed-ľahov."],
 "V-Up":["legr","zdvih_nohy","Naraz dvíhaš trup aj vystreté nohy do tvaru V."],
 "Reverse Crunch":["legr","zdvih_nohy","Kolená ťaháš k hrudníku a dvíhaš panvu – spodné brucho."],
 "Oblique Crunch":["crunch","crunch","Skracovanie na bok – šikmé brušné svaly."],
 "Dead Bug":["legr","zdvih_nohy","Na chrbte striedavo vystieraš opačnú ruku a nohu, kríž pritlačený k zemi."],
 "Bird Dog":["quad","quad","Na štyroch vystieraš opačnú ruku a nohu – stabilita chrbta."],
 "Mountain Climber":["mount","plank","Vo vzpore striedavo ťaháš kolená k hrudníku – brucho aj kondícia."],
 "Hollow Body Hold":["legr","staticke","Na chrbte, ruky aj nohy nad zemou, kríž pritlačený – gymnastická výdrž."],
 "Pallof Press":["svend","rotacia_trup","Kladka z boku, tlačíš rukoväť pred seba a nedovolíš trupu otočiť sa – anti-rotácia."],
 "Woodchopper":["twist","rotacia_trup","Ťah kladky šikmo cez telo zhora dole (alebo zdola hore) ako pri sekaní dreva."],
 "Dragon Flag":["legr","zdvih_nohy","Držiac sa lavice za hlavou dvíhaš celé telo rovno – veľmi pokročilé."],
 "L-Sit":["hang","staticke","Vo vzpore na rukách držíš vystreté nohy vodorovne."],
 "Flutter Kicks":["legr","zdvih_nohy","Malé striedavé kopy vystretými nohami nad zemou."],
 "Side Bend":["sidebend","rotacia_trup","Úklony do strany so záťažou v jednej ruke – šikmé brušné svaly."],
 "Torso Rotation":["twist","rotacia_trup","Rotácia trupu na stroji alebo kladke – kontrolovane."],
 "Ab Crunch Machine":["crunch","crunch","Skracovanie na stroji – presná záťaž."],
 "Suitcase Carry":["carry","nosenie","Záťaž len v jednej ruke – trup sa nesmie nakloniť."],
 "Stomach Vacuum":["stoj","staticke","Po výdychu vtiahni brucho k chrbtici a podrž – hlboký brušný sval."],
 "Landmine Rotation":["twist","rotacia_trup","Koniec landmine osi presúvaš oblúkom zo strany na stranu."],
 "Squat":["squat","drep","Kráľ cvikov na nohy – stehná, sedacie svaly aj trup."],
 "Front Squat":["squat","drep","Os vpredu na ramenách – vzpriamenejší trup, viac stehien."],
 "Goblet Squat":["squat","drep","Jednoručku/kettlebell drž pri hrudníku – ideálny na učenie drepu."],
 "Hack Squat":["squat","drep","Na šikmom stroji – stabilný a bezpečný drep na stehná."],
 "Box Squat":["squat","drep","Sadneš si na debnu a vstaneš – učí ísť bokmi dozadu."],
 "Pause Squat":["squat","drep","Dole zastav na 2 s – sila zo spodnej pozície."],
 "Zercher Squat":["squat","drep","Os v ohnutých lakťoch pred telom – trup aj stehná."],
 "Overhead Squat":["squat","drep","Os nad hlavou vo vystretých rukách – pohyblivosť a stabilita."],
 "Safety Bar Squat":["squat","drep","Špeciálna os s rúčkami – šetrí ramená."],
 "Belt Squat":["squat","drep","Záťaž visí na opasku – nohy bez zaťaženia chrbtice."],
 "Pendulum Squat":["squat","drep","Kyvadlový stroj – veľký rozsah a dôraz na stehná."],
 "V-Squat":["squat","drep","Stroj s opierkou ramien – drep bez osi na chrbte."],
 "Leg Press":["lp","lisy","Ťažká práca nôh bez zaťaženia chrbta."],
 "Single Leg Press":["lp","lisy","Jednou nohou – vyrovnáš rozdiely medzi stranami."],
 "Leg Extension":["lext","predkopy","Izolácia predných stehien (štvorhlavý sval)."],
 "Single Leg Extension":["lext","predkopy","Jednou nohou – vyrovnanie strán."],
 "Bulgarian Split Squat":["lunge","vypad","Zadná noha na lavici – jeden z najlepších cvikov na stehná a sedacie svaly."],
 "Split Squat":["lunge","vypad","Stoj v rozkroku a dvíhaj sa na mieste."],
 "Lunge":["lunge","vypad","Krok vpred a späť – stehná, sedacie svaly, rovnováha."],
 "Walking Lunge":["lunge","vypad","Výpady v chôdzi – krok za krokom vpred."],
 "Reverse Lunge":["lunge","vypad","Krok dozadu – šetrnejšie ku kolenám."],
 "Step-Up":["stepup","vystup","Výstupy na lavicu alebo debnu."],
 "Pistol Squat":["squat","drep","Drep na jednej nohe, druhá vystretá vpred – pokročilé."],
 "Sissy Squat":["squat","drep","Kolená idú dopredu, trup dozadu – izolácia predných stehien."],
 "Wall Sit":["wall","staticke","Opretý o stenu, stehná vodorovne – výdrž."],
 "Jump Squat":["jump","skok","Výskok z drepu – výbušnosť nôh."],
 "Box Jump":["jump","skok","Výskok na debnu – výbušnosť, dopadni mäkko."],
 "Spanish Squat":["squat","drep","Guma za kolenami, trup vzpriamený – predné stehná, šetrné ku kolenám."],
 "Romanian Deadlift":["rdl","rdl","Zadná strana stehien a sedacie svaly – boky dozadu, kolená takmer rovné."],
 "Stiff Leg Deadlift":["rdl","rdl","Ešte rovnejšie kolená, väčší rozsah – zadné stehná."],
 "Single Leg Romanian Deadlift":["rdl","rdl","Na jednej nohe – rovnováha a sedacie svaly."],
 "Good Morning":["gm","gm","Os na chrbte, predklon s rovným chrbtom – zadné stehná a spodný chrbát."],
 "Lying Leg Curl":["lcurl","zakopy","Ležiac na bruchu – zadná strana stehien."],
 "Seated Leg Curl":["lcurl","zakopy","V sede – hamstringy v natiahnutí, výborné na rast."],
 "Standing Leg Curl":["lcurl","zakopy","Postojačky jednou nohou."],
 "Nordic Curl":["nordic","nordic","Kľačiac, päty zapreté – spúšťaš sa dopredu. Silná prevencia zranení zadných stehien."],
 "Glute Ham Raise":["nordic","nordic","Na špeciálnom stroji – zadné stehná aj sedacie svaly."],
 "Kettlebell Swing":["swing","swing","Švih kettlebellom silou bokov – sedacie svaly a kondícia."],
 "Hip Thrust":["thrust","most","Najlepší cvik na sedacie svaly."],
 "Single Leg Hip Thrust":["thrust","most","Jednou nohou – ťažšie a vyrovná strany."],
 "Glute Bridge":["thrust","most","Ležíš na zemi – jednoduchšia verzia hip thrustu."],
 "Glute Kickback":["quad","quad","Zakopávanie nohy dozadu – sedacie svaly."],
 "Cable Pull-Through":["rdl","rdl","Chrbtom ku kladke, lano medzi nohami – učí pohyb bokov."],
 "Frog Pump":["thrust","most","Chodidlá spolu, kolená do strán – krátke rýchle mosty."],
 "Hip Abduction":["abd","abd","Roztváranie nôh – stredný sedací sval (boky)."],
 "Hip Adduction":["abd","abd","Zatváranie nôh – vnútorná strana stehien."],
 "Copenhagen Plank":["plank","plank","Bočný plank s hornou nohou na lavici – vnútorné stehná a stabilita."],
 "Cossack Squat":["lunge","vypad","Široký postoj, presúvaš sa do drepu na jednu nohu – pohyblivosť bokov."],
 "Sumo Squat":["squat","drep","Široký postoj, špičky von – viac vnútorných stehien a sedacích svalov."],
 "Standing Calf Raise":["calf","lytka","Postojačky – lýtkový sval (gastrocnemius)."],
 "Seated Calf Raise":["calf","lytka","V sede s pokrčenými kolenami – hlbší lýtkový sval (soleus)."],
 "Calf Press":["calf","lytka","Na leg press stroji špičkami."],
 "Donkey Calf Raise":["calf","lytka","V predklone – lýtka v natiahnutí."],
 "Single Leg Calf Raise":["calf","lytka","Na jednej nohe – ťažšie a vyrovná strany."],
 "Tibialis Raise":["calf","lytka","Opretý o stenu dvíhaš špičky – predná strana holene, prevencia bolesti holení."],
 "Wrist Curl":["wrist","predlaktie","Ohýbanie zápästia – vnútorná strana predlaktia."],
 "Reverse Wrist Curl":["wrist","predlaktie","Nadhmatom – vonkajšia strana predlaktia."],
 "Farmer's Walk":["carry","nosenie","Chôdza s ťažkou záťažou v oboch rukách – úchop, trapézy aj trup."],
 "Plate Pinch":["stoj","staticke","Držíš kotúče prstami (hladkou stranou von) – sila prstov."],
 "Dead Hang":["vis","vis","Vis na hrazde – úchop a uvoľnenie ramien."],
 "Wrist Roller":["wrist","predlaktie","Navíjaš lano so závažím na tyč – predlaktia dopáliš do maxima."],
 "Hand Gripper":["wrist","staticke","Stláčanie posilňovača úchopu."]
};
// moje staršie / slovenské názvy cvikov → cvik z knižnice
const CVA={"Bench press":"Bench Press (Barbell)","Šikmý bench":"Incline Bench Press (Barbell)","Incline Dumbbell Bench Press":"Incline Bench Press (Dumbbell)",
 "Tlaky na ramená":"Overhead Press (Dumbbell)","Upažovanie":"Lateral Raise (Dumbbell)","Mŕtvy ťah":"Deadlift (Barbell)","Zhyby":"Pull-Up (Bodyweight)",
 "Veslovanie":"Bent Over Row (Barbell)","Biceps":"Bicep Curl (Dumbbell)","Kladivové zdvihy":"Hammer Curl (Dumbbell)","Dipy":"Chest Dip (Bodyweight)",
 "Francúzsky tlak":"Skull Crusher (EZ Bar)","Plank":"Plank (Bodyweight)","Drep":"Squat (Barbell)","Rumunský mŕtvy ťah":"Romanian Deadlift (Barbell)",
 "Lýtka":"Standing Calf Raise (Machine)","Výpady":"Lunge (Dumbbell)","Leg press":"Leg Press (Machine)","Hamstringy":"Lying Leg Curl (Machine)"};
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
 return{n,b,eq,cvp:CVP[b]||[{"Horný hrudník":"incline","Dolný hrudník":"bench","Chrbát":"row","Ramená":"ohp","Biceps":"curl","Triceps":"pushdown","Core":"crunch","Nohy":"squat","Predlaktia":"wrist"}[MU(x)]||"stoj","staticke",""]}}

/* ---------- animovaná ilustrácia (SVG <animate>, plynulo tam a späť) ---------- */
function cvSvg(x,size="100%"){const I=cvInfo(x),P=POHYB[I.cvp[0]]||POHYB.stoj,fv=!!P.fv,pr=P.pr??(EQN[I.eq]||["","db"])[1],nf=9;
 const lerp=(a,b,u)=>typeof a=="number"?a+(b-a)*u:Array.isArray(a)?a.map((v,i)=>v+((b?.[i]??v)-v)*u):a;
 const keys=[...new Set([...Object.keys(P.a),...Object.keys(P.b)])],pose=u=>Object.fromEntries(keys.map(k=>[k,lerp(P.a[k]??P.b[k],P.b[k]??P.a[k],u)]));
 const fr=[...Array(nf)].map((_,i)=>kostra(pose((1-Math.cos(Math.PI*i/(nf-1)))/2),fv)); // ease in-out
 const seq=[...fr,...fr.slice(0,-1).reverse()],r=v=>Math.round(v*10)/10,dur=(P.dr||2.6)+"s";
 const an=(at,f)=>`<animate attributeName="${at}" dur="${dur}" repeatCount="indefinite" values="${seq.map(f).map(r).join(";")}"/>`;
 const ln=(A,B,cl="")=>fr[0][A]&&fr[0][B]?`<line class="${cl}" x1="${r(fr[0][A][0])}" y1="${r(fr[0][A][1])}" x2="${r(fr[0][B][0])}" y2="${r(fr[0][B][1])}">${an("x1",o=>o[A][0])}${an("y1",o=>o[A][1])}${an("x2",o=>o[B][0])}${an("y2",o=>o[B][1])}</line>`:"";
 const ci=(A,rad,cl,dx=0,dy=0)=>fr[0][A]?`<circle class="${cl}" r="${rad}" cx="${r(fr[0][A][0]+dx)}" cy="${r(fr[0][A][1]+dy)}">${an("cx",o=>o[A][0]+dx)}${an("cy",o=>o[A][1]+dy)}</circle>`:"";
 // pomôcka v ruke
 let prop="";const ca=P.ca,hands=fv||P.a.w2?["W","W2"]:["W"];
 if(pr=="bar")prop=fv?ln("W2","W","cv-bar")+ci("W",6,"cv-pl",9)+ci("W2",6,"cv-pl",-9):ci("W",8,"cv-pl");
 else if(pr=="db")prop=hands.map(h=>ci(h,3.4,"cv-db")).join("");
 else if(pr=="kb")prop=ci("W",4.6,"cv-db",0,4);
 else if(pr=="m")prop=hands.map(h=>ci(h,2.4,"cv-db")).join("");
 else if(pr=="kolo")prop=ci("W",5,"cv-pl");
 else if(pr=="cab"&&ca){const cab=(h,X)=>fr[0][h]?`<line class="cv-cab" x1="${X[0]}" y1="${X[1]}" x2="${r(fr[0][h][0])}" y2="${r(fr[0][h][1])}">${an("x2",o=>o[h][0])}${an("y2",o=>o[h][1])}</line>`:"";
  prop=cab("W",ca)+(fv?cab("W2",[100-ca[0],ca[1]]):"")+hands.map(h=>ci(h,2.2,"cv-db")).join("")}
 else if(pr=="cab")prop=hands.map(h=>ci(h,3,"cv-db")).join("");
 const far=fv?"":"cv-far"; // pri pohľade zboku je druhá končatina vzadu (svetlejšia)
 return `<svg class="cvsvg" viewBox="0 0 100 100" width="${size}" role="img" aria-label="Ako sa cvičí: ${esc(I.b)}">
  <line class="cv-zem" x1="2" y1="92.5" x2="98" y2="92.5"/><g class="cv-sc">${P.sc||""}</g>
  <g class="cv-telo">${ln("S2","E2",far)}${ln("E2","W2",far)}${ln("H2","K2",far)}${ln("K2","F2",far)}${ln("F2","T2",far)}
  ${fv?ln("S2","S1")+ln("H2","H1"):""}${ln("H","N")}${ln("H1","K")}${ln("K","F")}${ln("F","T")}${ci("Hd",5,"cv-hl")}${ln("S1","E")}${ln("E","W")}</g>${prop}</svg>`}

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
  <div><div class="sm"><i class="dot" style="background:var(--ac)"></i><b>Hlavný:</b> ${esc(g)}${sv?` <span class="mu">(${esc(sv)})</span>`:""}</div>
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
