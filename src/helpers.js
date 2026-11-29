/* ============================================================
   2) POMOCNÉ KOMPONENTY – QR kód (deterministický z kódu členstva),
      stĺpcový graf v čistom SVG
   ============================================================ */
function qr(code){ // vizuálna simulácia QR; v produkcii knižnica qrcode + podpísaný token
  let s=0;for(const c of code)s=(s*31+c.charCodeAt(0))>>>0;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const N=25,u=8;let r="";
  const finder=(x,y)=>x<8&&y<8||x>N-9&&y<8||x<8&&y>N-9;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let on;
    if(finder(x,y)){const lx=x<8?x:x-(N-8),ly=y<8?y:y-(N-8);on=lx<7&&ly<7&&(lx==0||lx==6||ly==0||ly==6||(lx>1&&lx<5&&ly>1&&ly<5));}
    else on=rnd()>.5;
    if(on)r+=`<rect x="${x*u}" y="${y*u}" width="${u}" height="${u}"/>`;}
  return `<svg viewBox="0 0 ${N*u} ${N*u}" width="190" height="190" style="background:#fff;padding:10px;border-radius:14px"><g fill="#0d0f10">${r}</g></svg>`;
}
function bars(vals,labels,hi=-1){const m=Math.max(...vals),w=100/vals.length;
 return `<svg viewBox="0 0 400 170" width="100%" role="img">${vals.map((v,i)=>{const h=v/m*130;return `<rect x="${i*w*4+4}" y="${140-h}" width="${w*4-8}" height="${h}" rx="5" fill="${i==hi?'var(--ac)':'rgba(7,153,165,.4)'}"><title>${labels[i]}: ${v}</title></rect><text x="${i*w*4+w*2}" y="162" text-anchor="middle" font-size="11" fill="var(--mu)">${labels[i]}</text>`}).join("")}</svg>`}
