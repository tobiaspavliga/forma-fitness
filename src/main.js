/* ============================================================
   5) PREPÍNAČ POHĽADOV
   ============================================================ */
function show(m){mode=m;clearInterval(wI);$("#bApp").classList.toggle("on",m=="app");$("#bDash").classList.toggle("on",m!="app");m=="app"?mobile():dashboard();fit()} // fit() z native.js – celá obrazovka podľa displeja
$("#bApp").onclick=()=>show("app");$("#bDash").onclick=()=>show("dash");
// na mobile je horná lišta skrytá – dashboard otvorí adresa s ?dash
show(/[?&]dash\b/.test(location.search)?"dash":"app"); // v natívnej appke je prepínač skrytý (CSS .native) – cvičenec vidí len svoju appku
