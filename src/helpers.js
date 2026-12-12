/* ============================================================
   2) POMOCNÉ KOMPONENTY – QR kód (skutočný, čitateľný čítačkou),
      stĺpcový graf v čistom SVG
   ============================================================ */
function qr(text){ // skutočný QR kód (knižnica qrcode-generator, MIT – src/vendor/qrcode.js), oprava chýb M, okraj 4 moduly
  const q=qrcode(0,"M");q.addData(String(text));q.make();const n=q.getModuleCount(),N=n+8;let d="";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${N} ${N}" width="190" height="190" shape-rendering="crispEdges" style="background:#fff;border-radius:14px" role="img" aria-label="QR kód"><path fill="#0d0f10" d="${d}"/></svg>`;
}
function bars(vals,labels,hi=-1){const m=Math.max(...vals)||1,w=100/vals.length;
 return `<svg viewBox="0 0 400 170" width="100%" role="img">${vals.map((v,i)=>{const h=v/m*130;return `<rect x="${i*w*4+4}" y="${140-h}" width="${w*4-8}" height="${h}" rx="5" fill="${i==hi?'var(--ac)':'rgba(7,153,165,.4)'}"><title>${labels[i]}: ${v}</title></rect><text x="${i*w*4+w*2}" y="162" text-anchor="middle" font-size="11" fill="var(--mu)">${labels[i]}</text>`}).join("")}</svg>`}
