/* ============================================================
   HLAS NA KONCI ODDYCHU – namiesto pípania povie v jazyku appky „Koniec oddychu“ / „Rest is over“ / „Konec odpočinku“
   • web a iPhone: reč systému (speechSynthesis), Android appka: plugin Hlas v MainActivity.java (TextToSpeech)
   • keď telefón nemá hlas v danom jazyku, zaznie len krátke mäkké cinknutie (nikdy nie slovenčina cudzím hlasom)
   • vypína sa v paneli oddychu (ťuk na čas) aj v úprave tréningu (Split) – DB.hlas. Načíta sa po mobile.js, pred native.js.
   • HUDBA: appka nesmie zastaviť hudbu z inej appky (Spotify…). Zvuk preto beží ako „ambient“ (zmieša sa s hudbou)
     a reč/zvuk sa odomyká až ťuknutím v tréningu, nie hneď pri otvorení appky. Keď práve hrá hudba,
     hlas sa nespustí (len zavibruje) – natívny plugin Hlas.hudba() (Android AudioManager, iPhone AVAudioSession).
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
// Safari 16.4+: zvuk stránky sa mieša s hudbou z iných appiek a nezastaví ju
try{if(navigator.audioSession)navigator.audioSession.type="ambient"}catch(e){}
/* prvé ťuknutie V TRÉNINGU (nie hneď po otvorení appky) odomkne reč a zvuk na iPhone – bez neho by prvý koniec
   oddychu ostal ticho. Odomkne sa len pri zapnutom hlase, aby appka zbytočne nesiahala na zvuk (a hudbu). */
let HODOM=false;
addEventListener("pointerup",e=>{if(HODOM||DB.hlas===false||!e.target.closest?.(".wo,.wrest"))return;HODOM=true;
 try{const s=window.speechSynthesis;if(s){s.getVoices();if(!s.speaking){const u=new SpeechSynthesisUtterance(" ");u.volume=0;s.speak(u)}}}catch(e){}});
// hrá práve hudba z inej appky? (len natívna appka to vie zistiť; na webe nie → false)
async function hudbaHra(){try{const H=window.Capacitor?.Plugins?.Hlas;if(H?.hudba)return !!(await H.hudba()).hra}catch(e){}return false}
// koniec oddychu: zavibruje a povie „Koniec oddychu“ – ale nie cez hudbu (vtedy len vibrácia)
const koniecOddychu=async()=>{navigator.vibrate?.(120);if(DB.hlas!==false&&!(await hudbaHra()))povedz()};
