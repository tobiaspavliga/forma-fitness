/* ============================================================
   HLAS NA KONCI ODDYCHU – namiesto pípania povie v jazyku appky „Koniec oddychu“ / „Rest is over“ / „Konec odpočinku“
   • web a iPhone: reč systému (speechSynthesis), Android appka: plugin Hlas v MainActivity.java (TextToSpeech)
   • keď telefón nemá hlas v danom jazyku, zaznie len krátke mäkké cinknutie (nikdy nie slovenčina cudzím hlasom)
   • vypína sa v paneli oddychu (ťuk na čas) – DB.hlas. Načíta sa po mobile.js, pred native.js.
   ============================================================ */
const HLAS={SK:["sk-SK","Koniec oddychu"],EN:["en-US","Rest is over"],CS:["cs-CZ","Konec odpočinku"]};
const hlasJ=()=>HLAS[ST.lang]||HLAS.SK;
// hlas v jazyku appky; slovenskú vetu vie prečítať aj český hlas a naopak
const hlasN=()=>{const V=window.speechSynthesis?.getVoices()||[],j=hlasJ()[0].slice(0,2),n=x=>V.filter(v=>v.lang.toLowerCase().startsWith(x));
 const L=n(j).length?n(j):j=="sk"?n("cs"):j=="cs"?n("sk"):[];return L.find(v=>/natural|premium|enhanced|google/i.test(v.name))||L[0]};
let HAC=null; // zvukový kontext – iPhone ho povolí až po ťuknutí
// mäkké cinknutie: dva tiché tóny, ktoré plynulo nabehnú aj doznejú
function cink(){try{HAC??=new AudioContext();HAC.resume();[[523.25,0],[783.99,.18]].forEach(([f,t])=>{const o=HAC.createOscillator(),g=HAC.createGain(),z=HAC.currentTime+t;
 o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,z);g.gain.linearRampToValueAtTime(.16,z+.06);g.gain.exponentialRampToValueAtTime(.001,z+1.1);o.connect(g).connect(HAC.destination);o.start(z);o.stop(z+1.2)})}catch(e){}}
async function povedz(){const[l,t]=hlasJ();
 const H=window.Capacitor?.Plugins?.Hlas;if(H&&window.Capacitor.getPlatform?.()=="android")try{if((await H.povedz({text:t,jazyk:l})).ok)return}catch(e){}
 const v=hlasN();if(!v)return cink();
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=.95;u.volume=.9;u.onerror=e=>{if(e.error!="canceled"&&e.error!="interrupted")cink()};speechSynthesis.speak(u)}
// prvé ťuknutie odomkne reč aj zvuk na iPhone (bez neho by prvý koniec oddychu ostal ticho)
addEventListener("pointerup",()=>{try{HAC??=new AudioContext();HAC.resume();const s=window.speechSynthesis;if(s){s.getVoices();if(!s.speaking){const u=new SpeechSynthesisUtterance(" ");u.volume=0;s.speak(u)}}}catch(e){}},{once:true});
const koniecOddychu=()=>{navigator.vibrate?.(120);if(DB.hlas!==false)povedz()};
