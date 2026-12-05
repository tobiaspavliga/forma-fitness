/* ============================================================
   5) SPUSTENIE APPKY + ODKAZ NA PORTÁL MAJITEĽA
   ============================================================ */
// starý dashboard v appke je preč – majiteľ fitka má vlastný web /portal/ (prihlásenie, členovia, financie…)
// portál potrebuje server: lokálne ten istý, inde (GitHub Pages, appka z plochy) zverejnený server na Render
const PORTAL=(window.FORMA_API||"")+(window.FORMA_API?"/portal/":"portal/");
$("#bDash").href=PORTAL;
if(/[?&]dash\b/.test(location.search))location.replace(PORTAL); // staré odkazy s ?dash vedú do portálu
function show(){mode="app";clearInterval(wI);mobile();fit()} // fit() z native.js – celá obrazovka podľa displeja
$("#bApp").onclick=()=>show();
show(); // v natívnej appke je horná lišta skrytá (CSS .native) – cvičenec vidí len svoju appku
