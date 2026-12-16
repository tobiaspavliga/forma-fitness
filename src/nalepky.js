/* ============================================================
   NÁLEPKY do správ – vlastné kresby (SVG), žiadne cudzie obrázky
   Maskot je kettlebell „Kettlo“ s rôznymi náladami + nápisy z fitka.
   V správe sa posiela len id nálepky (napr. "k-laska"), obrázok nakreslí appka.
   Načíta sa pred spravy.js.
   ============================================================ */
// telo Kettla: biely okraj ako pri vystrihnutej nálepke, držadlo, guľa, lesk; f = farba, t = tvár
const kettlo=(f,f2,t,x="")=>`<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="M40 56C34 22 86 22 80 56" stroke="#fff" stroke-width="21"/><circle cx="60" cy="74" r="38" fill="#fff" stroke="#fff" stroke-width="5"/>
 <path d="M40 56C34 22 86 22 80 56" stroke="${f2}" stroke-width="12"/><circle cx="60" cy="74" r="35" fill="${f}"/>
 <path d="M60 109a35 35 0 0 0 34-43c-3 19-17 30-37 30-12 0-22-4-29-11a35 35 0 0 0 32 24z" fill="${f2}" opacity=".55"/>
 <path d="M35 64c3-9 9-14 16-16" stroke="#fff" stroke-width="4" opacity=".55"/></g>${t}${x}`;
const OCI=(d=0)=>`<g fill="#16181c"><ellipse cx="48" cy="${72+d}" rx="4.4" ry="5.6"/><ellipse cx="72" cy="${72+d}" rx="4.4" ry="5.6"/></g><g fill="#fff"><circle cx="49.6" cy="${70+d}" r="1.6"/><circle cx="73.6" cy="${70+d}" r="1.6"/></g>`;
const LIC=`<g fill="#ff6b81" opacity=".55"><ellipse cx="39" cy="82" rx="5" ry="3.2"/><ellipse cx="81" cy="82" rx="5" ry="3.2"/></g>`;
const cr=(d,w=3.4,c="#16181c")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const SRD=(x,y,k,c="#ff3b5c")=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 8S-10 2-10-4a5.2 5.2 0 0 1 10-2 5.2 5.2 0 0 1 10 2C10 2 0 8 0 8z" fill="${c}" stroke="#fff" stroke-width="2"/>`;
const HVZ=(x,y,k,c="#ffd23f")=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0-9 2.6-3 9-2.6 4 1.6 5.6 8 0 4.4-5.6 8-4 1.6-9-2.6-2.6-3z" fill="${c}" stroke="#fff" stroke-width="1.6"/>`;
// ruka s bicepsom (vľavo, pravá je zrkadlo)
const BICEPS=f=>[1,-1].map(s=>`<g transform="translate(60 0) scale(${s} 1)"><path d="M32 86c10 2 18-3 19-11 1-7-3-12-9-13l3-15" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 86c10 2 18-3 19-11 1-7-3-12-9-13l3-15" fill="none" stroke="${f}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="44" r="7" fill="${f}" stroke="#fff" stroke-width="2.4"/></g>`).join("");
// nápis: hrubé písmo s bielym okrajom, mierne natočené
const NAPIS=(L,f,f2,x="",u=-6)=>`<g transform="rotate(${u} 60 60)" font-family="Arial Black,Arial,sans-serif" font-weight="900" text-anchor="middle" style="paint-order:stroke">${L.map(([t,y,s])=>
 `<text x="60" y="${y}" font-size="${s}" fill="${f2}" stroke="#fff" stroke-width="13" stroke-linejoin="round">${t}</text>`).join("")}${L.map(([t,y,s])=>`<text x="61.5" y="${y+2.5}" font-size="${s}" fill="${f2}">${t}</text><text x="60" y="${y}" font-size="${s}" fill="${f}">${t}</text>`).join("")}</g>${x}`;
const NCINKA=(y,c="#2b2f36",k=1)=>`<g transform="translate(60 ${y}) scale(${k})"><g stroke="#fff" stroke-width="6" stroke-linejoin="round" fill="#fff"><rect x="-44" y="-3" width="88" height="6" rx="3"/><rect x="-38" y="-15" width="10" height="30" rx="3.5"/><rect x="28" y="-15" width="10" height="30" rx="3.5"/></g><g fill="${c}"><rect x="-44" y="-3" width="88" height="6" rx="3"/><rect x="-38" y="-15" width="10" height="30" rx="3.5"/><rect x="28" y="-15" width="10" height="30" rx="3.5"/></g><rect x="-27" y="-10" width="6" height="20" rx="2.5" fill="#0799a5"/><rect x="21" y="-10" width="6" height="20" rx="2.5" fill="#0799a5"/></g>`;

// id → [názov pre čítačku obrazovky, SVG obsah (120 × 120)]
const NALEPKY={
 "k-ahoj":["Ahoj",kettlo("#18b7c4","#07727b",OCI()+LIC+cr("M50 84q10 10 20 0"),`<g transform="translate(101 46) rotate(18)"><path d="M0 18V2M-6 6v-7M0 0v-9M6 2v-8M11 8l3-5" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M0 18V2M-6 6v-7M0 0v-9M6 2v-8M11 8l3-5" stroke="#18b7c4" stroke-width="5.4" stroke-linecap="round" fill="none"/></g>`)],
 "k-smiech":["Smiech",kettlo("#ffb52e","#d97f06",cr("M42 73q6-8 12 0M66 73q6-8 12 0")+LIC+`<path d="M46 82h28c0 12-6 17-14 17s-14-5-14-17z" fill="#16181c"/><path d="M51 93q9-6 18 0-3 6-9 6t-9-6z" fill="#ff6b81"/><path d="M36 76c-5 5-7 9-4 12s7 0 7-5zM84 76c5 5 7 9 4 12s-7 0-7-5z" fill="#4cc3ff" stroke="#fff" stroke-width="1.6"/>`)],
 "k-laska":["Zaľúbený",kettlo("#ff6f91","#c93a61",SRD(48,73,.75,"#d90f3c")+SRD(72,73,.75,"#d90f3c")+cr("M50 86q10 9 20 0"),SRD(98,36,1)+SRD(20,48,.7))],
 "k-sila":["Sila",kettlo("#18b7c4","#07727b",cr("M42 65l11 4M78 65l-11 4",3.6)+OCI(3)+cr("M52 89q8 5 16 0"),BICEPS("#18b7c4"))],
 "k-cool":["V pohode",kettlo("#7d6bff","#4a38c9",`<path d="M37 66h46l-2 8q-2 7-10 7t-9-9h-4q-1 9-9 9t-10-7z" fill="#16181c"/><path d="M43 69l5 7M70 69l5 7" stroke="#fff" stroke-width="2" opacity=".6"/>`+cr("M53 90q9 4 15-4"))],
 "k-unava":["Unavený",kettlo("#8fa3b8","#5c6f85",cr("M42 74q6 4 12 0M66 74q6 4 12 0")+`<ellipse cx="60" cy="90" rx="6" ry="5" fill="#16181c"/><path d="M60 92q7 1 6 10-3 4-7 1z" fill="#ff6b81"/>`,`<path d="M96 60c6 8 8 13 3 17s-10-1-8-7z" fill="#4cc3ff" stroke="#fff" stroke-width="2.4"/>`)],
 "k-spi":["Spí",kettlo("#5f7cff","#3448b8",cr("M42 75q6 5 12 0M66 75q6 5 12 0")+LIC+cr("M56 89q4 3 8 0"),`<g font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="#5f7cff" stroke="#fff" stroke-width="5" style="paint-order:stroke"><text x="84" y="42" font-size="22">Z</text><text x="101" y="25" font-size="15">z</text></g>`)],
 "k-place":["Plače",kettlo("#4fb3ff","#1f72bd",cr("M43 66l10-4M77 66l-10-4",3)+OCI(2)+cr("M51 93q9-9 18 0")+`<path d="M45 80c-5 9-6 16-1 17s7-7 4-17zM75 80c5 9 6 16 1 17s-7-7-4-17z" fill="#d8f1ff" stroke="#fff" stroke-width="1.6"/>`)],
 "k-hnev":["Nahnevaný",kettlo("#ff5a4f","#b3211a",cr("M41 63l13 6M79 63l-13 6",4.2)+OCI(3)+`<rect x="48" y="86" width="24" height="9" rx="3" fill="#fff" stroke="#16181c" stroke-width="2.4"/>`+cr("M56 86v9M64 86v9",2),`<path d="M22 34q-7-8 0-15M34 27q-5-8 2-13" stroke="#ff5a4f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M98 34q7-8 0-15M86 27q5-8-2-13" stroke="#ff5a4f" stroke-width="4" fill="none" stroke-linecap="round"/>`)],
 "k-oslava":["Oslava",kettlo("#2ecc71","#178a48",cr("M42 73q6-7 12 0M66 73q6-7 12 0")+LIC+`<path d="M48 82h24c0 10-5 14-12 14s-12-4-12-14z" fill="#16181c"/>`,HVZ(18,40,1)+HVZ(103,38,1.1,"#ff6f91")+HVZ(24,14,.7,"#4cc3ff")+HVZ(96,12,.7)+`<path d="M60 5l13 26H47z" fill="#ff6f91" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="6" r="4.4" fill="#ffd23f" stroke="#fff" stroke-width="2"/>`)],
 "t-pr":["Nový rekord",NAPIS([["PR!",74,54]],"#ffd23f","#d97f06",HVZ(20,26,1.2)+HVZ(102,88,1.2)+HVZ(98,22,.8,"#ff6f91"))],
 "t-legday":["Deň nôh",NAPIS([["LEG",52,38],["DAY",88,38]],"#18b7c4","#07525a")],
 "t-lets":["Poďme",NAPIS([["LET'S",46,30],["GO!",88,46]],"#ff5a4f","#8f1812")],
 "t-more":["Ešte jedno",NAPIS([["1 MORE",50,25],["REP!",84,36]],"#7d6bff","#34239e",NCINKA(104,"#2b2f36",.78))],
 "t-gym":["Ideš do gymu?",NAPIS([["GYM?",66,36]],"#2ecc71","#0f6b36",NCINKA(94))],
 "t-rest":["Deň voľna",NAPIS([["REST",52,34],["DAY",86,34]],"#5f7cff","#26358c",`<text x="96" y="28" font-size="22" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="#5f7cff" stroke="#fff" stroke-width="5" style="paint-order:stroke">Z</text>`)],
 "t-gg":["Dobrá práca",NAPIS([["GG",76,62]],"#ffb52e","#a85b00",SRD(99,30,.9))],
 "t-done":["Hotovo",NAPIS([["DONE",60,33]],"#16a34a","#0b5a28",`<path d="M42 84l13 13 25-27" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 84l13 13 25-27" fill="none" stroke="#16a34a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`)]
};
const nalepka=(id,w=120)=>NALEPKY[id]?`<svg class="nal" viewBox="0 0 120 120" width="${w}" height="${w}" role="img" aria-label="${NALEPKY[id][0]}">${NALEPKY[id][1]}</svg>`:"";
