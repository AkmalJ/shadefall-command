// SHADEFALL COMMAND — code-drawn volumetric art. No generated assets.
export const W=1280,H=720;
// V14 crisp rendering (Akmal v13: field agak burik). The logical stage
// stays 1280x720, but every bitmap — main canvas and ALL caches — is
// rasterised at SSx and drawn at logical size, so vector edges, tile
// texture and text supersample instead of mush. Caches MUST use
// mkCanvas + explicit logical drawImage size, else they upscale blur.
// Adaptive: native 1:1 on 1x displays (fast), up to 2x on hiDPI /
// DSF-2 capture (sharp). Fixed 2x measured 22fps software raster.
export const SS=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1));
export function mkCanvas(w,h){
  const off=document.createElement('canvas');
  off.width=Math.round(w*SS);off.height=Math.round(h*SS);
  const oc=off.getContext('2d');oc.scale(SS,SS);
  oc.imageSmoothingEnabled=true;oc.imageSmoothingQuality='high';
  return[off,oc];}
export function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
const _panelCache={};
export function panel(c,x,y,w,h,fill='#2a3568',trim='#ffd97a'){
  const key=[x,y,w,h,fill,trim].join('|');
  if(!_panelCache[key]){const[off,oc]=mkCanvas(w+24,h+24);
    oc.translate(-x+12,-y+12);
    _panelRaw(oc,x,y,w,h,fill,trim);_panelCache[key]=off;}
  c.drawImage(_panelCache[key],x-12,y-12,w+24,h+24);}
function _panelRaw(c,x,y,w,h,fill='#2a3568',trim='#ffd97a'){
  c.save();c.shadowColor='rgba(6,4,28,.75)';c.shadowBlur=9;c.shadowOffsetY=4;
  const base=['#1a2038','#161c30','#141a2e','#1d2438'].includes(fill)?'#3a46a0':fill;
  // extruded slab: dark underside peeking below/right of the face
  rr(c,x+2,y+4,w,h,10);c.fillStyle='rgba(10,8,32,.9)';c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  const g=c.createLinearGradient(x,y,x+w*.35,y+h);
  // V29: panel face ends on saturated indigo, not near-black navy —
  // big dark panels were dragging whole-frame luminance down.
  g.addColorStop(0,base);g.addColorStop(.55,base);g.addColorStop(1,'#2c357e');
  rr(c,x,y,w,h,10);c.fillStyle=g;c.fill();
  // hammered-metal / carved-stone texture, deterministic per panel
  c.save();rr(c,x,y,w,h,10);c.clip();
  let seed=(x*73856093)^(y*19349663)^(w*83492791);
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<Math.min(130,w*h/950);i++){
    const tx=x+rnd()*w,ty=y+rnd()*h;
    c.fillStyle=rnd()<.5?'rgba(255,244,214,.05)':'rgba(6,6,24,.09)';
    c.beginPath();c.ellipse(tx,ty,2+rnd()*7,1+rnd()*2.4,rnd()*.8-.4,0,7);c.fill();}
  c.strokeStyle='rgba(255,244,214,.05)';c.lineWidth=1;
  for(let i=0;i<w/46;i++){c.beginPath();c.moveTo(x+8+i*46,y+4);
    c.lineTo(x+2+i*46,y+h-4);c.stroke();}
  const sheen=c.createLinearGradient(x,y,x,y+h*0.45);
  sheen.addColorStop(0,'rgba(255,255,255,.26)');sheen.addColorStop(1,'rgba(255,255,255,0)');
  rr(c,x+2,y+2,w-4,h*0.4,8);c.fillStyle=sheen;c.fill();
  // bevel: lit top/left edges, shaded bottom/right (one light, upper right)
  c.strokeStyle='rgba(255,246,220,.65)';c.lineWidth=2;
  c.beginPath();c.moveTo(x+8,y+h-3);c.lineTo(x+3,y+8);
  c.quadraticCurveTo(x+3,y+3,x+10,y+2);c.lineTo(x+w-10,y+2);c.stroke();
  c.strokeStyle='rgba(5,5,20,.55)';
  c.beginPath();c.moveTo(x+w-3,y+8);c.lineTo(x+w-3,y+h-8);
  c.quadraticCurveTo(x+w-3,y+h-3,x+w-10,y+h-2);
  c.lineTo(x+10,y+h-2);c.stroke();
  c.restore();
  rr(c,x,y,w,h,10);c.strokeStyle=trim;c.lineWidth=2.2;c.stroke();
  rr(c,x+3,y+3,w-6,h-6,8);c.strokeStyle='rgba(255,240,200,.45)';c.lineWidth=1;c.stroke();
  for(const[cx,cy]of[[x+9,y+9],[x+w-9,y+9],[x+9,y+h-9],[x+w-9,y+h-9]]){
    c.beginPath();c.arc(cx,cy,3,0,7);c.fillStyle=trim;c.fill();
    c.beginPath();c.arc(cx-1,cy-1,1.2,0,7);c.fillStyle='#fff3d0';c.fill();}
  c.restore();}
export function txt(c,s,x,y,size=15,color='#f3e9d2',align='left',weight='700',font='Georgia,serif'){
  c.save();c.font=`${weight} ${size}px ${font}`;c.textAlign=align;c.textBaseline='middle';
  c.fillStyle='rgba(0,0,0,.65)';c.fillText(s,x+1,y+2);
  c.fillStyle=color;c.fillText(s,x,y);c.restore();}
export function fitTxt(c,s,x,y,maxW,size,color,align='center'){
  let s2=size;c.save();c.font=`700 ${s2}px Georgia,serif`;
  while(c.measureText(s).width>maxW&&s2>9){s2--;c.font=`700 ${s2}px Georgia,serif`;}
  c.restore();txt(c,s,x,y,s2,color,align);return s2;}
const _bgCache={};
export function backdrop(c,t=0,dark=false,plain=false){
  const ck=(dark?'d':'l')+(plain?'p':'');
  if(_bgCache[ck]){c.drawImage(_bgCache[ck],0,0,W,H);
    // rotating eclipse corona rays + drifting embers (alive, not sleepy)
    if(!plain){c.save();c.translate(1160,214);c.rotate(t*.12);
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);
      const rg=c.createLinearGradient(40,0,190,0);
      rg.addColorStop(0,'rgba(255,205,110,.34)');rg.addColorStop(1,'rgba(255,140,60,0)');
      c.fillStyle=rg;c.beginPath();c.moveTo(42,-7);c.lineTo(190,0);c.lineTo(42,7);c.closePath();c.fill();}
    c.restore();}
    for(let i=0;i<54;i++){const x=(i*173+t*18*(1+i%3))%W,y=(i*97+Math.sin(t*1.6+i)*10)%500;
      c.globalAlpha=.45+.5*Math.abs(Math.sin(t*2.6+i));c.fillStyle=i%4?'#ffe9b8':'#ffb35c';
      c.beginPath();c.arc(x,y,i%5?1.8:2.8,0,7);c.fill();}c.globalAlpha=1;return;}
  const[off,oc]=mkCanvas(W,H);
  _backdropDraw(oc,0,dark,plain);_bgCache[ck]=off;
  c.drawImage(off,0,0,W,H);return;}
function _backdropDraw(c,t=0,dark=false,plain=false){
  const g=c.createLinearGradient(0,0,0,H);
  // V29 vivid sky: brighter, more saturated stops, same eclipse dusk.
  if(dark){g.addColorStop(0,'#3a36a8');g.addColorStop(.45,'#6a46c8');g.addColorStop(.75,'#d85a86');g.addColorStop(1,'#4a3480');}
  else{g.addColorStop(0,'#4662e8');g.addColorStop(.42,'#9668e8');g.addColorStop(.72,'#ff8a4a');g.addColorStop(1,'#7a4a9e');}
  c.fillStyle=g;c.fillRect(0,0,W,H);
  // eclipsed sun, dramatic corona at the right scenery gap
  // (plain = end screen: sky + ranges only, scene draws its own sun)
  const sx=1160,sy=214;
  if(!plain){
  const halo=c.createRadialGradient(sx,sy,10,sx,sy,240);
  halo.addColorStop(0,'rgba(255,225,150,.98)');halo.addColorStop(.32,'rgba(255,160,70,.55)');
  halo.addColorStop(1,'rgba(255,120,50,0)');
  c.fillStyle=halo;c.fillRect(sx-250,sy-250,500,500);
  c.beginPath();c.arc(sx,sy,58,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(sx-24,sy-12,54,0,7);c.fillStyle=dark?'#3a2f7a':'#4a4aa8';c.fill();
  c.beginPath();c.arc(sx,sy,58,0,7);c.strokeStyle='#fff3d0';c.lineWidth=4;c.stroke();}
  // mountain layers, saturated violet/teal with lit ridges
  const layers=[['#5e5ec8',300,60],['#4747a8',380,80],['#35357e',470,90]];
  layers.forEach(([col,base,amp],li)=>{
    c.beginPath();c.moveTo(0,H);
    for(let x=0;x<=W;x+=40){const y=base-Math.abs(Math.sin(x*0.008+li*2.1))*amp
      -Math.sin(x*0.02+li)*18;c.lineTo(x,y);}
    c.lineTo(W,H);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,220,170,.5)';c.lineWidth=2;c.stroke();});
  // castle silhouettes
  if(!plain){c.fillStyle='#1d1a4a';
  for(const[bx,bw,bh]of[[60,70,180],[150,46,130],[1196,44,130],[1248,32,96]]){
    c.fillRect(bx,470-bh,bw,bh);
    for(let i=0;i<bw;i+=14)c.fillRect(bx+i,458-bh,8,14);
    c.beginPath();c.moveTo(bx-4,458-bh);c.lineTo(bx+bw/2,410-bh);c.lineTo(bx+bw+4,458-bh);c.fill();
    c.fillStyle='rgba(255,190,90,.9)';
    for(let wy=470-bh+26;wy<450;wy+=34)c.fillRect(bx+bw/2-3,wy,6,9);
    c.fillStyle='#1d1a4a';}}
  // drifting embers / stars
  for(let i=0;i<70;i++){const x=(i*173+t*12*(1+i%3))%W,y=(i*97+Math.sin(t+i)*8)%430;
    c.globalAlpha=.35+.4*Math.abs(Math.sin(t*2+i));
    c.fillStyle=i%4?'#ffe6b0':'#ffb35c';c.fillRect(x,y,2,2);}
  c.globalAlpha=1;
  // V17 floating islets + cloud sea: the world hangs over sky, like
  // the benchmark's floating gardens — layered depth behind every
  // scene (battle sides, map edges, codex/draft margins).
  const islet=(x,y,s,grass,rock)=>{
    c.beginPath();c.ellipse(x,y,52*s,13*s,0,0,7);
    const gg=c.createLinearGradient(x,y-12*s,x,y+12*s);
    gg.addColorStop(0,grass);gg.addColorStop(1,rock);
    c.fillStyle=gg;c.fill();
    c.beginPath();c.moveTo(x-46*s,y+4*s);c.lineTo(x-16*s,y+52*s);
    c.lineTo(x+4*s,y+66*s);c.lineTo(x+30*s,y+34*s);
    c.lineTo(x+48*s,y+4*s);c.closePath();
    const rg=c.createLinearGradient(x-46*s,y,x+48*s,y+66*s);
    rg.addColorStop(0,rock);rg.addColorStop(.55,'#4a4470');
    rg.addColorStop(1,'#2c2750');
    c.fillStyle=rg;c.fill();
    c.strokeStyle='rgba(20,16,48,.5)';c.lineWidth=1.6;
    for(let i=1;i<4;i++){c.beginPath();
      c.moveTo(x-40*s+i*7*s,y+10*s+i*13*s);
      c.lineTo(x+40*s-i*9*s,y+8*s+i*11*s);c.stroke();}
    c.fillStyle='rgba(255,240,200,.4)';
    c.beginPath();c.ellipse(x-14*s,y-5*s,30*s,6*s,-.12,0,7);c.fill();
    // tiny pine + shrine stone on top
    c.fillStyle='#3a2a18';c.fillRect(x+16*s,y-18*s,3.4*s,10*s);
    c.beginPath();c.moveTo(x+18*s,y-42*s);c.lineTo(x+30*s,y-12*s);
    c.lineTo(x+6*s,y-12*s);c.closePath();
    c.fillStyle=dark?'#1e7a52':'#2fae5c';c.fill();
    c.fillStyle='#e8d9ae';c.fillRect(x-24*s,y-20*s,5*s,13*s);
    c.fillRect(x-27*s,y-24*s,11*s,4*s);
    c.beginPath();c.arc(x-21.5*s,y-15*s,2.2*s,0,7);
    c.fillStyle='#ffd97a';c.fill();};
  if(!plain){islet(120,318,.92,'#5ec96e','#6a5a8a');
  islet(1152,402,1.08,'#4ab8a8','#5a4a7e');
  islet(210,150,.55,'#7ad88a','#7a6a9a');
  islet(1052,132,.5,'#8a7ad8','#5a4a7e');
  // waterfalls pouring off the side islets into mist
  for(const[wx,wy,wl]of[[86,336,120],[1188,424,104]]){
    const wg=c.createLinearGradient(wx,wy,wx,wy+wl);
    wg.addColorStop(0,'rgba(200,240,255,.85)');
    wg.addColorStop(1,'rgba(200,240,255,0)');
    c.fillStyle=wg;c.fillRect(wx,wy,13,wl);
    c.fillStyle='rgba(255,255,255,.75)';
    for(let i=0;i<4;i++)c.fillRect(wx+1.6+i*3.2,wy+4,1.5,wl-18);
    c.fillStyle='rgba(255,246,235,.5)';
    for(const[ox,r]of[[-12,17],[4,22],[20,15]]){
      c.beginPath();c.ellipse(wx+6+ox,wy+wl+4,r,r*.42,0,0,7);c.fill();}}
  // cloud sea along the bottom + drifting cloud banks mid-sky
  for(let i=0;i<26;i++){const cx=(i*113)%1340-30,cy=668+((i*37)%44);
    c.fillStyle=i%2?'rgba(255,238,224,.34)':'rgba(216,196,240,.30)';
    c.beginPath();c.ellipse(cx,cy,64+(i%4)*22,17+(i%3)*5,0,0,7);c.fill();}
  for(const[cx,cy,s]of[[300,120,1],[700,92,.8],[980,168,.9],[90,470,.85],[1190,250,.75]]){
    c.fillStyle='rgba(255,242,228,.30)';
    for(const[ox,r]of[[-52,26],[0,36],[54,27]]){
      c.beginPath();c.ellipse(cx+ox*s,cy,r*1.7*s,r*.6*s,0,0,7);c.fill();}
    c.fillStyle='rgba(110,84,150,.22)';
    c.beginPath();c.ellipse(cx+6*s,cy+13*s,66*s,12*s,0,0,7);c.fill();}}
  const vg=c.createRadialGradient(W/2,H/2,320,W/2,H/2,820);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(20,8,50,.16)');
  c.fillStyle=vg;c.fillRect(0,0,W,H);
}
let _grain=null;
export function grain(c){
  // V15: film grain OFF. Akmal v13/v14 field agak burik — the noise
  // layer read as blur at screenshot scale and bloated JPEG encodes,
  // forcing lower quality. Clean vector edges encode sharper.
  return;
  if(_grain){c.drawImage(_grain,0,0,W,H);return;}
  const[off,oc]=mkCanvas(W,H);oc.globalAlpha=.05;
  for(let i=0;i<260;i++){oc.fillStyle=i%2?'#fff':'#000';oc.fillRect((i*389)%W,(i*613)%H,2,2);}
  _grain=off;c.drawImage(off,0,0,W,H);return;
  c.save();c.globalAlpha=.05;
  for(let i=0;i<260;i++){c.fillStyle=i%2?'#fff':'#000';
    c.fillRect((i*389)%W,(i*613)%H,2,2);}
  c.restore();}
export const TER_HUE={plain:96,forest:130,hill:64,fort:210,water:200,ruin:28,ember:14,shrine:48,thorn:110,crystal:190,ash:20,bridge:250,lava:8,ice:198,grove:140,spire:44};
const _tileCache={};
export function isoTile(c,cx,cy,tw,th,terrain,shade,highlight,palette='vivid'){
  const key=[terrain,shade?1:0,highlight||'',palette,tw,th].join('|');
  if(!_tileCache[key]){const[off,oc]=mkCanvas(tw+8,th+64);
    _isoTileRaw(oc,tw/2+4,44,tw,th,terrain,shade,highlight,palette);_tileCache[key]=off;}
  c.drawImage(_tileCache[key],cx-tw/2-4,cy-44,tw+8,th+64);}
function _isoTileRaw(c,cx,cy,tw,th,terrain,shade,highlight,palette='vivid'){
  const hue=TER_HUE[terrain]??96;
  const lift=terrain==='hill'?16:terrain==='fort'?11:terrain==='spire'?20:terrain==='ruin'?8:0;
  const top=cy-lift;
  // side faces (volume)
  c.beginPath();c.moveTo(cx-tw/2,top);c.lineTo(cx,top+th/2);c.lineTo(cx,cy+th/2+17);
  c.lineTo(cx-tw/2,cy+17);c.closePath();
  c.fillStyle=`hsl(${hue} 62% ${shade?24:32}%)`;c.fill();
  c.beginPath();c.moveTo(cx+tw/2,top);c.lineTo(cx,top+th/2);c.lineTo(cx,cy+th/2+17);
  c.lineTo(cx+tw/2,cy+17);c.closePath();
  c.fillStyle=`hsl(${hue} 68% ${shade?34:44}%)`;c.fill();
  // top face: vivid glossy biome color, lit from the eclipse sun
  c.beginPath();c.moveTo(cx,top-th/2);c.lineTo(cx+tw/2,top);c.lineTo(cx,top+th/2);
  c.lineTo(cx-tw/2,top);c.closePath();
  const g=c.createLinearGradient(cx-tw/2,top-th/2,cx+tw/2,top+th/2);
  if(palette==='calm'){ // one meadow family: terrain reads by props, not rainbow tiles
    const base=terrain==='water'||terrain==='ice'?202:terrain==='fort'||terrain==='ruin'?222:
      terrain==='ember'||terrain==='lava'||terrain==='ash'?26:104;
    g.addColorStop(0,`hsl(${base} 46% ${shade?40:58}%)`);
    g.addColorStop(.55,`hsl(${base} 42% ${shade?34:50}%)`);
    g.addColorStop(1,`hsl(${base} 40% ${shade?28:42}%)`);}
  else{
    g.addColorStop(0,`hsl(${hue} 84% ${shade?46:66}%)`);
    g.addColorStop(.55,`hsl(${hue} 78% ${shade?38:56}%)`);
    g.addColorStop(1,`hsl(${hue} 72% ${shade?30:46}%)`);}
  c.fillStyle=g;c.fill();
  if(shade){c.fillStyle='rgba(109,40,217,.64)';c.fill();
    c.fillStyle='rgba(216,180,254,.22)';
    c.beginPath();c.moveTo(cx,top-th/2+4);c.lineTo(cx+tw/2-10,top);
    c.lineTo(cx,top+th/2-4);c.lineTo(cx-tw/2+10,top);c.closePath();c.fill();}
  c.strokeStyle=shade?'rgba(233,213,255,.98)':'rgba(30,24,60,.5)';
  c.lineWidth=shade?2.2:1.1;c.stroke();
  if(highlight){c.fillStyle=highlight;c.fill();
    c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2;c.stroke();}
  // inner sheen diamond + lit top edge (tile volume)
  c.beginPath();c.moveTo(cx,top-th/2+5);c.lineTo(cx+tw/2-9,top);
  c.lineTo(cx,top+th/2-5);c.lineTo(cx-tw/2+9,top);c.closePath();
  c.strokeStyle=shade?'rgba(220,195,255,.5)':'rgba(255,255,255,.22)';
  c.lineWidth=1.4;c.stroke();
  c.beginPath();c.moveTo(cx-tw/2,top);c.lineTo(cx,top-th/2);c.lineTo(cx+tw/2,top);
  c.strokeStyle='rgba(255,244,210,.55)';c.lineWidth=1.8;c.stroke();
  // terrain props
  c.save();c.translate(cx,top);
  if(terrain==='forest'){for(const[ox,s]of[[-12,1],[10,.8],[0,1.15]]){
    c.fillStyle='#3a2a18';c.fillRect(ox-2,-6*s,4,7*s);
    c.beginPath();c.moveTo(ox,-30*s);c.lineTo(ox+11*s,-4*s);c.lineTo(ox-11*s,-4*s);c.closePath();
    c.fillStyle=shade?'#1e7a46':'#2fae5c';c.fill();
    c.beginPath();c.moveTo(ox,-30*s);c.lineTo(ox+11*s,-4*s);c.lineTo(ox,-4*s);c.closePath();
    c.fillStyle='rgba(255,255,255,.14)';c.fill();}}
  else if(terrain==='fort'||terrain==='ruin'){
    c.fillStyle=shade?'#4a5aa8':'#7e90c8';c.fillRect(-15,-24,30,24);
    c.fillStyle='rgba(255,255,255,.18)';c.fillRect(-15,-24,10,24);
    c.fillStyle=shade?'#1c2138':'#39415e';
    for(let i=0;i<4;i++)c.fillRect(-15+i*8,-30,5,7);
    c.fillStyle='#141830';c.fillRect(-4,-14,8,14);}
  else if(terrain==='water'){c.strokeStyle='rgba(190,230,255,.8)';c.lineWidth=2;
    for(const oy of[-6,2]){c.beginPath();c.moveTo(-18,oy);
      c.quadraticCurveTo(-6,oy-5,4,oy);c.quadraticCurveTo(14,oy+5,20,oy);c.stroke();}}
  else if(terrain==='ember'){for(let i=0;i<5;i++){const ox=-16+i*8;
    c.beginPath();c.moveTo(ox,2);c.quadraticCurveTo(ox+4,-12-(i%3)*5,ox+8,2);c.closePath();
    c.fillStyle=i%2?'#ff8a3c':'#ffc46b';c.fill();}}
  else if(terrain==='shrine'){c.fillStyle='#e8d9ae';c.fillRect(-3,-26,6,26);
    c.beginPath();c.arc(0,-30,7,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();}
  else if(terrain==='hill'){c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;
    c.beginPath();c.moveTo(-16,4);c.lineTo(0,-8);c.lineTo(16,4);c.stroke();}
  else if(terrain==='thorn'){c.strokeStyle='#2e5a34';c.lineWidth=3;
    for(const ox of[-14,-4,8]){c.beginPath();c.moveTo(ox,4);
      c.quadraticCurveTo(ox+6,-14,ox-2,-24);c.stroke();
      c.fillStyle='#c23b4e';c.beginPath();c.arc(ox-2,-24,3.4,0,7);c.fill();}}
  else if(terrain==='crystal'){for(const[ox,h]of[[-10,26],[2,36],[13,20]]){
    c.beginPath();c.moveTo(ox-6,4);c.lineTo(ox,4-h);c.lineTo(ox+6,4);c.closePath();
    c.fillStyle='rgba(150,220,255,.92)';c.fill();c.strokeStyle='#4a90c8';c.stroke();
    c.beginPath();c.moveTo(ox,4-h);c.lineTo(ox+6,4);c.lineTo(ox,4);c.closePath();
    c.fillStyle='rgba(255,255,255,.35)';c.fill();}}
  else if(terrain==='ash'){c.fillStyle='rgba(60,50,55,.8)';
    c.beginPath();c.ellipse(0,0,20,7,0,0,7);c.fill();
    c.fillStyle='#ff8a3c';for(const ox of[-10,2,12]){c.beginPath();c.arc(ox,-2,2.4,0,7);c.fill();}}
  else if(terrain==='lava'){c.fillStyle='#3a1408';c.beginPath();c.ellipse(0,0,24,9,0,0,7);c.fill();
    c.strokeStyle='#ff7a2e';c.lineWidth=3;c.beginPath();c.moveTo(-20,2);c.quadraticCurveTo(0,-8,20,2);c.stroke();
    c.fillStyle='#ffd97a';for(const ox of[-12,0,12]){c.beginPath();c.arc(ox,-3,3,0,7);c.fill();}}
  else if(terrain==='ice'){c.strokeStyle='rgba(230,250,255,.95)';c.lineWidth=2;
    for(const[ox,oy]of[[-14,-4],[0,2],[14,-6]]){c.beginPath();c.moveTo(ox-8,oy);c.lineTo(ox+8,oy-4);c.stroke();}}
  else if(terrain==='grove'){for(const[ox,s]of[[-13,1],[11,.85]]){
    c.fillStyle='#4a3420';c.fillRect(ox-2,-8*s,4,9*s);
    c.beginPath();c.arc(ox,-20*s,13*s,0,7);c.fillStyle=shade?'#2a9a68':'#3ec97e';c.fill();
    c.fillStyle='#ffe6b0';c.beginPath();c.arc(ox-4,-24*s,2.4,0,7);c.fill();}}
  else if(terrain==='spire'){c.beginPath();c.moveTo(-12,6);c.lineTo(0,-34);c.lineTo(12,6);c.closePath();
    c.fillStyle='#8a6a3a';c.fill();c.strokeStyle='#ffd97a';c.lineWidth=2;c.stroke();
    c.beginPath();c.arc(0,-38,6,0,7);c.fillStyle='#ffd97a';c.fill();}
  else if(terrain==='bridge'){c.strokeStyle='#b79aff';c.lineWidth=3;
    c.beginPath();c.moveTo(-24,6);c.quadraticCurveTo(0,-14,24,6);c.stroke();
    c.strokeStyle='rgba(230,210,255,.8)';c.lineWidth=1.6;
    for(const ox of[-16,-6,4,14]){c.beginPath();c.moveTo(ox,2);c.lineTo(ox,-8);c.stroke();}}
  c.restore();
}
// Volumetric code-drawn unit, distinct silhouette per class. Sprites cached.
const _spriteCache={},_silCache={};
export function drawUnit(c,u,x,y,s=1,t=0,opts={}){
  const key=[u.sil,u.hue,u.side,u.boss?1:0,opts.flash?1:0].join('|');
  if(!_spriteCache[key]){
    const[off,oc]=mkCanvas(220,240);
    _drawUnitRaw(oc,{...u,uid:3},110,224,1.6,0,{flash:opts.flash});
    _spriteCache[key]=off;
    // V30 solid silhouette twin: a dark opaque copy of the sprite,
    // drawn offset under it, so the character separates from any
    // background as a solid body (Akmal: karakter keliatan transparan)
    const[so,sc]=mkCanvas(220,240);
    sc.drawImage(off,0,0);
    sc.globalCompositeOperation='source-in';
    sc.fillStyle='#100c28';sc.fillRect(0,0,220,240);
    _silCache[key]=so;}
  // small idle bob only: feet stay planted on the uniform anchor
  const bob=Math.sin(t*2.6+u.uid*1.7)*1.1;
  // cast shadow thrown down-left by the eclipse sun (upper right)
  c.save();c.beginPath();c.ellipse(x-13*s,y+8*s,34*s,9*s,-.16,0,7);
  c.fillStyle='rgba(8,10,18,.58)';c.fill();
  c.beginPath();c.ellipse(x-7*s,y+6*s,26*s,7.5*s,-.12,0,7);
  c.fillStyle='rgba(8,10,18,.52)';c.fill();c.restore();
  // side ground ring so units pop off the bright board (kept faint:
  // a strong glow under the feet read as ghosting, V30)
  c.save();c.beginPath();c.ellipse(x,y+5,30*s,10*s,0,0,7);
  c.fillStyle=u.side==='player'?'rgba(45,225,200,.24)':'rgba(255,70,110,.26)';c.fill();
  c.strokeStyle=u.side==='player'?'rgba(160,255,240,.9)':'rgba(255,180,200,.9)';
  c.lineWidth=1.8;c.stroke();c.restore();
  if(opts.shade){c.save();const g=c.createRadialGradient(x,y-34*s,4,x,y-34*s,58*s);
    g.addColorStop(0,'rgba(205,165,255,.68)');g.addColorStop(1,'rgba(190,150,255,0)');
    c.fillStyle=g;c.fillRect(x-60*s,y-96*s,120*s,110*s);c.restore();}
  const w=220*s/1.6,h=240*s/1.6;
  // V30 opaque drop silhouette first, then the solid sprite at full
  // alpha — no globalAlpha ever touches the character body
  c.save();c.globalAlpha=.52;
  c.drawImage(_silCache[key],x-w/2+3.2*s,y+bob-h+16*s/1.6+3.6*s,w,h);
  c.restore();c.globalAlpha=1;
  c.drawImage(_spriteCache[key],x-w/2,y+bob-h+16*s/1.6,w,h);
}
function _drawUnitRaw(c,u,x,y,s=1,t=0,opts={}){
  const bob=Math.sin(t*2.4+u.uid*1.7)*2;
  const hurt=opts.flash?1:0;
  c.save();c.translate(x,y+bob);c.scale(s*(u.side==='enemy'?-1:1)*0.98,s*1.06);
  // contact shadow
  c.beginPath();c.ellipse(0,4,28,8.5,0,0,7);c.fillStyle='rgba(0,0,0,.62)';c.fill();
  if(opts.shade){const g=c.createRadialGradient(0,-34,4,0,-34,58);
    g.addColorStop(0,'rgba(190,150,255,.55)');g.addColorStop(1,'rgba(190,150,255,0)');
    c.fillStyle=g;c.fillRect(-60,-96,120,110);}
  // V30 opaque solid palette (Akmal: karakter di field + recruit
  // keliatan transparan). Audit: base fills were already alpha 1,
  // but light 96%/74% pastel + stacked white washes (lit plane .34,
  // key .34, specular .30) read as milky glass over the background.
  // Deepen every plane, keep saturation vivid (V29), cut the washes.
  const hue=u.hue, dark=`hsl(${hue} 52% 26%)`, mid=`hsl(${hue} 58% 42%)`,
    light=`hsl(${hue} 62% 56%)`, skin='#e9ac76';
  // V10: body shape differs by class family — robe casters flare to a
  // folded skirt, bulky frames are wide, slim frames narrow-waisted.
  // No two neighbours read as the same template recoloured.
  const robe=['flame','mitre','halo','mask','crystal'].includes(u.sil);
  const bulky=['gear','helm','lance'].includes(u.sil)||u.boss;
  const slim=['hood','dagger','crossbow'].includes(u.sil);
  const BW=u.boss?64:bulky?58:slim?42:50, BH=u.boss?68:robe?60:56;
  const body=(w,h,col)=>{const g=c.createLinearGradient(-w/2,-h,w/2,0);
    g.addColorStop(0,col);g.addColorStop(.5,mid);g.addColorStop(1,dark);
    c.beginPath();
    if(robe){c.moveTo(-w*.62,1);c.quadraticCurveTo(-w*.4,-h*.55,-w*.26,-h);
      c.lineTo(w*.26,-h);c.quadraticCurveTo(w*.4,-h*.55,w*.62,1);
      for(let k=4;k>=-4;k--)c.lineTo(k*w*.14,1-((k+4)%2)*3.4);}
    else if(slim){c.moveTo(-w*.42,0);c.quadraticCurveTo(-w*.3,-h*.4,-w*.34,-h);
      c.lineTo(w*.34,-h);c.quadraticCurveTo(w*.3,-h*.4,w*.42,0);}
    // V20 tapered waist + flared hem: a torso, not a tank hull
    else{c.moveTo(-w*.46,0);c.quadraticCurveTo(-w*.34,-h*.42,-w*.4,-h*.72);
      c.quadraticCurveTo(-w*.42,-h*.92,-w*.26,-h);
      c.lineTo(w*.26,-h);c.quadraticCurveTo(w*.42,-h*.92,w*.4,-h*.72);
      c.quadraticCurveTo(w*.34,-h*.42,w*.46,0);}
    c.closePath();
    c.fillStyle=g;c.fill();c.strokeStyle='#14102a';c.lineWidth=3;c.stroke();
    // ink hatching on the shadow side + lit plane on the sun side
    c.save();c.clip();
    c.strokeStyle='rgba(10,8,26,.42)';c.lineWidth=1.5;
    for(let i=0;i<7;i++){c.beginPath();
      c.moveTo(-w/2+3,-6-i*7);c.lineTo(-w/2+15,-12-i*7);c.stroke();}
    const lp=c.createLinearGradient(w*.1,-h,w/2,0);
    lp.addColorStop(0,'rgba(255,240,200,.13)');lp.addColorStop(1,'rgba(255,240,200,0)');
    c.fillStyle=lp;c.fillRect(w*.08,-h,w*.45,h);
    if(robe){c.strokeStyle='rgba(12,10,30,.45)';c.lineWidth=2;
      for(const fx of[-.4,-.2,0,.2,.4]){c.beginPath();
        c.moveTo(fx*w*.5,-h+8);c.quadraticCurveTo(fx*w*.8,-h*.45,fx*w*1.05,0);
        c.stroke();}}
    c.restore();};
  // flowing cape behind body (volume + side identity)
  const capeG=c.createLinearGradient(-30,-70,10,4);
  capeG.addColorStop(0,u.side==='enemy'?'#c23b5e':'#1e8aa8');
  capeG.addColorStop(1,u.side==='enemy'?'#5e1a34':'#14405e');
  c.beginPath();c.moveTo(-8,-64);c.quadraticCurveTo(-40,-42,-36,0);
  c.lineTo(-28,-6);c.lineTo(-22,1);c.lineTo(-15,-5);c.lineTo(-9,1);
  c.quadraticCurveTo(-16,-34,-4,-58);c.closePath();
  c.fillStyle=capeG;c.fill();c.strokeStyle='#14102a';c.lineWidth=2.2;c.stroke();
  c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=2;
  for(const cx2 of[-14,-22,-29]){c.beginPath();
    c.moveTo(cx2,-54);c.quadraticCurveTo(cx2-8,-30,cx2-6,-4);c.stroke();}
  c.strokeStyle='rgba(255,217,122,.55)';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-36,0);c.lineTo(-28,-6);c.lineTo(-22,1);
  c.lineTo(-15,-5);c.lineTo(-9,1);c.stroke();
  // V17 cape lining: eclipse-star pattern woven into the cloth
  c.fillStyle='rgba(255,233,184,.5)';
  for(const[sx2,sy2]of[[-24,-44],[-17,-30],[-28,-18],[-13,-12]]){
    c.beginPath();c.arc(sx2,sy2,2.2,0,7);c.fill();
    c.fillStyle='rgba(20,16,48,.55)';
    c.beginPath();c.arc(sx2-1,sy2-.8,1.8,0,7);c.fill();
    c.fillStyle='rgba(255,233,184,.5)';}
  // legs in a stance / boots with toe caps (robe hides legs)
  if(!robe){
    c.fillStyle='#2c2438';
    c.beginPath();c.moveTo(-14,-18);c.lineTo(-3,-18);c.lineTo(-5,0);c.lineTo(-16,0);c.closePath();c.fill();
    c.beginPath();c.moveTo(3,-18);c.lineTo(14,-18);c.lineTo(17,0);c.lineTo(6,0);c.closePath();c.fill();
    c.fillStyle='rgba(255,240,200,.12)';c.fillRect(-13,-18,3,16);c.fillRect(12,-18,3,16);
    c.fillStyle='#171221';c.fillRect(-18,-4.5,15,5);c.fillRect(4,-4.5,16,5);
    c.fillStyle='#c9a24d';c.fillRect(-18,-4.5,15,1.8);c.fillRect(4,-4.5,16,1.8);}
  body(BW,BH,light);
  // armor plate seams + hammered texture + gold rim light on the lit side
  c.save();c.beginPath();c.moveTo(-BW/2,0);
  c.quadraticCurveTo(-BW/2,-BH*.75,-BW*.28,-BH);
  c.lineTo(BW*.28,-BH);c.quadraticCurveTo(BW/2,-BH*.75,BW/2,0);
  c.closePath();c.clip();
  c.strokeStyle='rgba(10,8,24,.4)';c.lineWidth=1.7;
  for(const py of[-14,-28,-42]){c.beginPath();c.moveTo(-26,py);
    c.quadraticCurveTo(0,py+6,26,py);c.stroke();}
  c.beginPath();c.moveTo(0,-56);c.lineTo(0,-6);c.stroke();
  for(let i=0;i<26;i++){const tx=-22+((i*37)%44),ty=-6-((i*23)%46);
    c.fillStyle=i%2?'rgba(255,246,220,.09)':'rgba(8,8,24,.18)';
    c.beginPath();c.ellipse(tx,ty,3.4,1.5,.5,0,7);c.fill();}
  c.strokeStyle='rgba(255,220,150,.85)';c.lineWidth=2.6;
  c.beginPath();c.moveTo(13,-55);c.quadraticCurveTo(24,-42,24,-8);c.stroke();
  c.strokeStyle='rgba(8,8,24,.5)';c.lineWidth=3;
  c.beginPath();c.moveTo(-14,-55);c.quadraticCurveTo(-24,-42,-24,-8);c.stroke();
  c.restore();
  // layered pauldrons: three stacked lames with rim light
  for(const px of[-(BW/2-1),BW/2-1]){
    for(let lame=2;lame>=0;lame--){
      const pg=c.createRadialGradient(px-4,-58+lame*5,2,px,-52+lame*5,16);
      pg.addColorStop(0,light);pg.addColorStop(1,dark);
      c.beginPath();c.ellipse(px,-52+lame*5,14-lame*1.6,10-lame,px<0?-.4:.4,0,7);
      c.fillStyle=pg;c.fill();
      c.strokeStyle=lame===0?'#ffd97a':'#14102a';
      c.lineWidth=lame===0?2.4:2;c.stroke();}
    c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.6;
    c.beginPath();c.ellipse(px,-56,10,6,0,Math.PI*1.05,Math.PI*1.7);c.stroke();
    c.beginPath();c.arc(px+(px<0?-7:7),-58,2.4,0,7);
    c.fillStyle='#ffd97a';c.fill();}
  // belt with pouches + eclipse chest emblem
  c.fillStyle='#3a2c18';c.fillRect(-(BW/2-5),-24,BW-10,7.5);
  c.fillStyle='rgba(255,240,200,.3)';c.fillRect(-(BW/2-5),-24,BW-10,2);
  c.fillStyle='#5a4028';c.fillRect(-(BW/2-2),-22,9,11);c.fillRect(BW/2-11,-22,9,11);
  c.strokeStyle='rgba(12,10,24,.7)';c.lineWidth=1.4;
  c.strokeRect(-(BW/2-2),-22,9,11);c.strokeRect(BW/2-11,-22,9,11);
  c.fillStyle='#ffd97a';c.fillRect(-4.5,-24.5,9,8);
  c.beginPath();c.arc(0,-41,8,0,7);c.fillStyle='#ffd97a';c.fill();
  c.strokeStyle='#8a6a24';c.lineWidth=2;c.stroke();
  c.beginPath();c.arc(-3.4,-43.4,6.6,0,7);c.fillStyle=dark;c.fill();
  c.beginPath();c.arc(3,-44,2,0,7);c.fillStyle='#fff3d0';c.fill();
  // V15 tabard: centre cloth stripe in side colour with gold edge,
  // hanging from the emblem to the belt — breaks the flat torso
  const tabG=c.createLinearGradient(-7,0,7,0);
  tabG.addColorStop(0,u.side==='enemy'?'#8e2444':'#146a86');
  tabG.addColorStop(.5,u.side==='enemy'?'#c23b5e':'#1e9ab8');
  tabG.addColorStop(1,u.side==='enemy'?'#6e1a34':'#0f4a66');
  c.beginPath();c.moveTo(-7,-34);c.lineTo(7,-34);c.lineTo(5.4,-17);
  c.lineTo(0,-13.4);c.lineTo(-5.4,-17);c.closePath();
  c.fillStyle=tabG;c.fill();
  c.strokeStyle='rgba(255,217,122,.8)';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.arc(0,-27,3.4,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(-1.4,-28.2,2.8,0,7);
  c.fillStyle=u.side==='enemy'?'#8e2444':'#146a86';c.fill();
  // V17 tabard diamond weave + hanging hem gem
  c.fillStyle='rgba(255,240,200,.4)';
  for(const[dx,dy]of[[-3.4,-22],[3.4,-22],[0,-18.6]]){
    c.beginPath();c.moveTo(dx,dy-2);c.lineTo(dx+1.7,dy);
    c.lineTo(dx,dy+2);c.lineTo(dx-1.7,dy);c.closePath();c.fill();}
  // fur collar + scarf knot under the chin (volume at the neck)
  c.fillStyle=u.side==='enemy'?'#5e2438':'#e8ddc8';
  for(let i=0;i<6;i++){const cx2=-13+i*5.2;
    c.beginPath();c.ellipse(cx2,-49.5+Math.abs(i-2.5)*1.1,4.6,3.6,0,0,7);c.fill();}
  c.strokeStyle='rgba(90,64,40,.5)';c.lineWidth=1.2;
  c.beginPath();c.ellipse(0,-49,15,4.4,0,Math.PI*.08,Math.PI*.92);c.stroke();
  c.beginPath();c.arc(0,-46.5,3.6,0,7);
  c.fillStyle=u.side==='enemy'?'#ff8aa8':'#7ae8d8';c.fill();
  c.strokeStyle='#8a6a24';c.lineWidth=1.5;c.stroke();
  c.beginPath();c.arc(-1.2,-47.8,1.2,0,7);c.fillStyle='#fff';c.fill();
  // tassets: three hanging skirt plates over the hips
  for(const tx of[-15,0,15]){const tg=c.createLinearGradient(tx-8,-20,tx+8,-4);
    tg.addColorStop(0,light);tg.addColorStop(1,dark);
    c.beginPath();c.moveTo(tx-8,-21);c.lineTo(tx+8,-21);
    c.lineTo(tx+5.4,-6);c.lineTo(tx,-3.4);c.lineTo(tx-5.4,-6);
    c.closePath();c.fillStyle=tg;c.fill();
    c.strokeStyle='rgba(12,10,24,.8)';c.lineWidth=1.6;c.stroke();
    c.strokeStyle='rgba(255,217,122,.75)';c.lineWidth=1.4;
    c.beginPath();c.moveTo(tx-5.4,-6);c.lineTo(tx,-3.4);
    c.lineTo(tx+5.4,-6);c.stroke();
    c.beginPath();c.arc(tx,-14,1.9,0,7);c.fillStyle='#ffd97a';c.fill();}
  // arms: solid ink under-stroke first so the limb has a hard edge
  // against any background (V30), then the opaque cloth colour
  c.lineCap='round';
  c.strokeStyle='#14102a';c.lineWidth=15;
  c.beginPath();c.moveTo(-18,-46);c.lineTo(-30,-26);c.stroke();
  c.beginPath();c.moveTo(18,-46);c.lineTo(31,-30);c.stroke();
  c.strokeStyle=mid;c.lineWidth=11;
  c.beginPath();c.moveTo(-18,-46);c.lineTo(-30,-26);c.stroke();
  c.beginPath();c.moveTo(18,-46);c.lineTo(31,-30);c.stroke();
  c.fillStyle=skin;c.beginPath();c.arc(-31,-24,6,0,7);c.fill();
  c.strokeStyle='#14102a';c.lineWidth=1.8;c.stroke();
  c.beginPath();c.arc(32,-29,6,0,7);c.fill();c.stroke();
  // shield shape differs by family: tower / round / kite / tome.
  // V11: carried out at the side, clear of the torso and face.
  // V20 shield smaller + angled like carried weight, torso visible
  c.save();c.translate(-11,4);c.rotate(-.07);c.scale(.82,.88);
  const shG=c.createLinearGradient(-46,-52,-16,-12);
  shG.addColorStop(0,light);shG.addColorStop(.5,mid);shG.addColorStop(1,dark);
  c.beginPath();
  if(bulky){c.moveTo(-46,-54);c.lineTo(-17,-54);c.lineTo(-17,-14);
    c.lineTo(-46,-14);}
  else if(robe){c.moveTo(-43,-52);c.lineTo(-20,-52);c.lineTo(-20,-16);
    c.lineTo(-43,-16);}
  else if(slim){c.beginPath();c.arc(-31,-35,15,0,7);}
  else{c.moveTo(-44,-50);c.lineTo(-18,-50);c.lineTo(-20,-24);
    c.quadraticCurveTo(-31,-12,-42,-24);}
  c.closePath();
  c.fillStyle=shG;c.fill();
  c.strokeStyle='#14102a';c.lineWidth=4.6;c.stroke();
  c.strokeStyle='#c9a24d';c.lineWidth=2.4;c.stroke();
  c.save();c.clip();
  c.strokeStyle='rgba(12,10,30,.5)';c.lineWidth=1.6;
  for(const ly of[-44,-34,-24]){c.beginPath();
    c.moveTo(-47,ly);c.lineTo(-16,ly+3);c.stroke();}
  c.fillStyle='rgba(255,246,220,.14)';c.fillRect(-44,-54,7,42);
  c.fillStyle='rgba(8,8,24,.36)';c.fillRect(-24,-54,7,42);
  c.restore();
  c.beginPath();c.arc(-31,-36,6.4,0,7);c.fillStyle='#ffd97a';c.fill();
  c.strokeStyle='#8a6a24';c.lineWidth=1.6;c.stroke();
  c.beginPath();c.arc(-33.6,-38.4,5.2,0,7);c.fillStyle=dark;c.fill();
  for(const[rx,ry]of[[-42,-50],[-20,-50],[-42,-20],[-20,-20]]){
    c.beginPath();c.arc(rx,ry,1.9,0,7);c.fillStyle='#ffe6b0';c.fill();}
  c.restore();
  // V11 clean face: head+face is one function drawn BEFORE gear and
  // again AFTER gear, so no helm/hood/mask/halo/effect can ever cover
  // the face (Akmal: muka ketutupan). Gear reads as frame around a
  // clean, readable face in battle, codex and recruit alike.
  const drawFace=()=>{
  // V17 painterly head: ears, bigger head, soft cheek planes
  c.fillStyle=skin;
  for(const ex of[-16,16]){c.beginPath();c.ellipse(ex,-65,4.6,6,0,0,7);c.fill();
    c.strokeStyle='rgba(12,10,24,.55)';c.lineWidth=1.3;c.stroke();
    c.fillStyle='rgba(230,150,130,.65)';
    c.beginPath();c.ellipse(ex,-65,2,3.4,0,0,7);c.fill();c.fillStyle=skin;}
  c.beginPath();c.arc(0,-66,16.8,0,7);
  const hg=c.createRadialGradient(-5,-72,3,0,-66,17);
  hg.addColorStop(0,'#f0bd8a');hg.addColorStop(1,skin);
  c.fillStyle=hurt?'#ffffff':hg;c.fill();
  c.strokeStyle='#14102a';c.lineWidth=2.2;c.stroke();
  // cheek light + jaw shadow (painted face planes, V30: light cut so
  // the face reads solid skin, not washed-out glass)
  c.fillStyle='rgba(255,225,190,.28)';
  c.beginPath();c.ellipse(-6,-62,5,7,-.4,0,7);c.fill();
  c.fillStyle='rgba(140,85,50,.45)';
  c.beginPath();c.ellipse(7,-58,6,5,.4,0,7);c.fill();
  // painted face: white+iris eyes, determined brows, nose, mouth,
  // hair tufts at the sides, scar for enemies
  for(const ex of[-5.8,5.8]){
    c.beginPath();c.ellipse(ex,-67,3.7,4.4,0,0,7);c.fillStyle='#fff';c.fill();
    const ig=c.createRadialGradient(ex+.7,-68,0.4,ex+.7,-66.6,2.6);
    ig.addColorStop(0,`hsl(${hue} 95% 72%)`);
    ig.addColorStop(.6,`hsl(${hue} 85% 42%)`);
    ig.addColorStop(1,`hsl(${hue} 80% 24%)`);
    c.beginPath();c.arc(ex+.7,-66.6,2.4,0,7);c.fillStyle=ig;c.fill();
    c.beginPath();c.arc(ex+.7,-66.6,1.15,0,7);c.fillStyle='#181024';c.fill();
    c.beginPath();c.arc(ex+1.6,-67.8,.85,0,7);c.fillStyle='#fff';c.fill();
    c.beginPath();c.arc(ex-.6,-65.2,.5,0,7);
    c.fillStyle='rgba(255,255,255,.85)';c.fill();
    // upper lash line, thicker at the outer corner
    c.strokeStyle='#2c1c14';c.lineWidth=2;c.lineCap='round';
    c.beginPath();c.arc(ex,-67.4,3.9,Math.PI*1.12,Math.PI*1.88);c.stroke();}
  // blush + chin highlight (painted, not flat)
  for(const bx of[-10.5,10.5]){c.fillStyle='rgba(244,140,130,.42)';
    c.beginPath();c.ellipse(bx,-60.5,3.8,2.3,-.25,0,7);c.fill();}
  c.fillStyle='rgba(255,236,205,.5)';
  c.beginPath();c.ellipse(0,-53.5,4.6,2,0,0,7);c.fill();
  c.strokeStyle='#4a2c1a';c.lineWidth=2.3;c.lineCap='round';
  c.beginPath();c.moveTo(-9,-73);c.lineTo(-2,-71.4);c.stroke();
  c.beginPath();c.moveTo(9,-73);c.lineTo(2,-71.4);c.stroke();
  c.strokeStyle='rgba(150,95,55,.8)';c.lineWidth=1.6;
  c.beginPath();c.moveTo(.8,-65);c.quadraticCurveTo(2.4,-61.6,.4,-60.6);c.stroke();
  c.strokeStyle='#7a4630';c.lineWidth=1.9;
  c.beginPath();c.moveTo(-3.6,-57.6);c.quadraticCurveTo(0,-56.2,3.8,-57.8);c.stroke();
  // hair fringe arc over the forehead (face stays clean below it)
  c.fillStyle=`hsl(${(hue+40)%360} 55% 26%)`;
  c.beginPath();c.arc(0,-68.5,15.2,Math.PI*1.08,Math.PI*1.92);
  c.quadraticCurveTo(6,-76.5,0,-75.4);
  c.quadraticCurveTo(-7,-76.8,-14.6,-71.5);c.closePath();c.fill();
  c.fillStyle='rgba(255,240,200,.35)';
  c.beginPath();c.ellipse(-5,-79.5,7,2.6,-.35,0,7);c.fill();
  // V17 hair strands: lit locks over the fringe, dark grooves between
  c.lineCap='round';
  for(let i=0;i<7;i++){const hx=-12+i*4;
    c.strokeStyle=i%2?'rgba(255,240,205,.4)':'rgba(8,6,20,.38)';
    c.lineWidth=1.7;c.beginPath();c.moveTo(hx,-80.5+Math.abs(i-3)*1.1);
    c.quadraticCurveTo(hx+1.6,-76,hx+2.6,-71.8);c.stroke();}
  // small side braid with gold bead (family accent, face untouched)
  c.strokeStyle=`hsl(${(hue+40)%360} 55% 24%)`;c.lineWidth=3.4;
  c.beginPath();c.moveTo(14.5,-70);
  c.quadraticCurveTo(18,-60,15.5,-50);c.stroke();
  c.beginPath();c.arc(15.5,-48.5,2.5,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(14.7,-49.4,.9,0,7);c.fillStyle='#fff3d0';c.fill();
  c.fillStyle=`hsl(${(hue+40)%360} 55% 26%)`;
  for(const hx of[-13.5,13.5]){c.beginPath();
    c.moveTo(hx,-74);c.quadraticCurveTo(hx+(hx<0?-3:3),-62,hx,-54);
    c.quadraticCurveTo(hx+(hx<0?3.4:-3.4),-63,hx+(hx<0?2.6:-2.6),-72);
    c.closePath();c.fill();}
  if(u.side==='enemy'){c.strokeStyle='rgba(190,90,80,.85)';c.lineWidth=1.7;
    c.beginPath();c.moveTo(8,-72);c.lineTo(11.4,-62);c.stroke();}
  };
  drawFace();
  // silhouette gear per class
  c.save();c.translate(32,-29);
  const steel='#cfd8ea',steelD='#7e8aa8';
  switch(u.sil){
    case 'helm':c.restore();c.fillStyle=steelD;
      c.beginPath();c.arc(0,-74,17.5,Math.PI,0);c.fill();
      c.fillRect(-17.5,-76,35,5);c.fillStyle='#ffd97a';
      c.fillRect(-17.5,-72.5,35,2);
      c.fillStyle='#c23b4e';c.fillRect(-3,-96,6,16);
      c.save();c.translate(32,-29);
      c.fillStyle=steel;c.beginPath();c.moveTo(0,0);c.lineTo(6,-38);c.lineTo(11,0);c.closePath();c.fill();
      c.fillStyle='#8a6a24';c.fillRect(-7,-2,20,5);break;
    case 'lance':c.strokeStyle='#6a4a26';c.lineWidth=5;
      c.beginPath();c.moveTo(-4,16);c.lineTo(16,-58);c.stroke();
      c.fillStyle=steel;c.beginPath();c.moveTo(16,-74);c.lineTo(23,-54);c.lineTo(10,-54);c.closePath();c.fill();
      c.fillStyle='#c23b4e';c.beginPath();c.moveTo(13,-52);c.lineTo(30,-44);c.lineTo(13,-38);c.fill();break;
    case 'hood':c.restore();c.fillStyle=dark;
      c.beginPath();c.arc(0,-68,19,Math.PI*.95,Math.PI*2.05);c.lineTo(14,-50);c.lineTo(-14,-50);c.closePath();c.fill();
      c.save();c.translate(32,-29);
      c.strokeStyle='#6a4a26';c.lineWidth=4;
      c.beginPath();c.arc(2,-16,26,-1.2,1.2);c.stroke();
      c.strokeStyle='#e8e2d0';c.lineWidth=1.4;
      c.beginPath();c.moveTo(2+26*Math.cos(-1.2),-16+26*Math.sin(-1.2));
      c.lineTo(2+26*Math.cos(1.2),-16+26*Math.sin(1.2));c.stroke();break;
    case 'crossbow':c.fillStyle='#6a4a26';c.fillRect(-4,-18,34,7);
      c.strokeStyle='#6a4a26';c.lineWidth=5;
      c.beginPath();c.arc(26,-14,20,-1.3,1.3);c.stroke();
      c.fillStyle=steel;c.fillRect(24,-16,16,3);break;
    case 'flame':c.restore();c.fillStyle=dark;
      c.beginPath();c.moveTo(-17,-66);c.lineTo(0,-98);c.lineTo(17,-66);c.closePath();c.fill();
      c.fillStyle='#ffb35c';c.beginPath();c.arc(0,-92,5,0,7);c.fill();
      c.save();c.translate(32,-29);
      for(let i=0;i<3;i++){c.beginPath();c.moveTo(-6+i*6,2);
        c.quadraticCurveTo(2+i*5,-22-i*7,10+i*4,2);c.closePath();
        c.fillStyle=['#ff7a2e','#ffa03c','#ffd97a'][i];c.fill();}break;
    case 'crystal':c.restore();
      for(const[ox,h]of[[-10,22],[0,30],[10,20]]){
        c.beginPath();c.moveTo(ox-6,-76);c.lineTo(ox,-76-h);c.lineTo(ox+6,-76);c.closePath();
        c.fillStyle='#a0e1ff';c.fill();
        c.strokeStyle='#5aa8d8';c.stroke();}
      c.save();c.translate(32,-29);
      c.beginPath();c.moveTo(0,4);c.lineTo(8,-30);c.lineTo(16,4);c.closePath();
      c.fillStyle='#a0e1ff';c.fill();c.strokeStyle='#2a6a9a';c.lineWidth=2;c.stroke();break;
    case 'mitre':c.restore();c.fillStyle='#f3e9d2';
      c.beginPath();c.moveTo(-13,-76);c.lineTo(0,-102);c.lineTo(13,-76);c.closePath();c.fill();
      c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();
      c.fillStyle='#c9a24d';c.fillRect(-2,-96,4,14);c.fillRect(-6,-92,12,4);
      c.save();c.translate(32,-29);
      c.strokeStyle='#8a6a24';c.lineWidth=4;
      c.beginPath();c.moveTo(0,8);c.lineTo(0,-34);c.stroke();
      c.beginPath();c.arc(0,-42,9,0,7);c.fillStyle='#ffd97a';c.fill();break;
    case 'halo':c.restore();c.strokeStyle='#ffd97a';c.lineWidth=4;
      c.beginPath();c.ellipse(0,-90,16,6,0,0,7);c.stroke();
      c.save();c.translate(32,-29);
      c.fillStyle=steel;c.fillRect(2,-44,6,44);
      c.fillStyle='#ffd97a';c.fillRect(-6,-8,22,6);
      c.beginPath();c.arc(5,-50,6,0,7);c.fill();break;
    case 'dagger':c.fillStyle=steel;
      c.beginPath();c.moveTo(0,0);c.lineTo(20,-24);c.lineTo(24,-14);c.lineTo(6,4);c.closePath();c.fill();
      c.fillStyle='#3a2c18';c.fillRect(-5,-3,10,5);break;
    case 'mask':c.restore();
      // assassin hood FRAME around the face, never a mask over it:
      // dark cowl ring + pale trim, face redrawn clean inside
      c.beginPath();c.ellipse(0,-67,20,22,0,0,7);c.fillStyle=dark;c.fill();
      c.beginPath();c.ellipse(0,-67,20,22,0,0,7);
      c.strokeStyle='#e8e2f2';c.lineWidth=2.6;c.stroke();
      c.beginPath();c.moveTo(-16,-82);c.lineTo(0,-96);c.lineTo(16,-82);
      c.quadraticCurveTo(0,-88,-16,-82);c.closePath();
      c.fillStyle=dark;c.fill();
      c.save();c.translate(32,-29);
      c.fillStyle=steel;c.beginPath();c.moveTo(0,0);c.lineTo(24,-18);c.lineTo(26,-8);c.lineTo(5,4);c.closePath();c.fill();break;
    case 'gear':c.restore();c.fillStyle='#8a6a24';
      // cog crest sits ABOVE the forehead, clear of the face
      for(let i=0;i<8;i++){const a=i*Math.PI/4;
        c.save();c.translate(Math.cos(a)*13,-88+Math.sin(a)*13);c.rotate(a);
        c.fillRect(-3,-5,6,10);c.restore();}
      c.beginPath();c.arc(0,-88,11.5,0,7);c.fillStyle='#c9a24d';c.fill();
      c.beginPath();c.arc(0,-88,5.4,0,7);c.fillStyle='#5a4218';c.fill();
      c.save();c.translate(32,-29);
      c.strokeStyle='#6a4a26';c.lineWidth=5;
      c.beginPath();c.moveTo(0,6);c.lineTo(8,-26);c.stroke();
      c.fillStyle=steelD;c.fillRect(-2,-38,22,13);break;
    case 'flask':c.beginPath();c.arc(6,-12,13,0,7);
      c.fillStyle='rgba(80,235,150,.94)';c.fill();
      c.strokeStyle='#2e7a52';c.lineWidth=2;c.stroke();
      c.fillStyle='#8a6a24';c.fillRect(2,-30,8,8);
      c.fillStyle='rgba(255,255,255,.75)';
      c.beginPath();c.arc(1,-17,4,0,7);c.fill();break;
    default:c.fillStyle=steel;c.fillRect(0,-36,6,36);
  }
  c.restore();
  drawFace(); // face always last: clean in every portrait
  // V18 painterly finish: one warm key light (upper right) modelled
  // over the whole sprite — soft lit plane, cool shade plane, gold
  // rim on the sun side, ambient occlusion at the feet. Reads as
  // painted volume instead of flat stacked shapes.
  c.save();
  c.beginPath();c.ellipse(0,-46,40,54,0,0,7);c.clip();
  const key=c.createRadialGradient(26,-84,6,6,-46,86);
  key.addColorStop(0,'rgba(255,236,190,.15)');
  key.addColorStop(.55,'rgba(255,236,190,0)');
  key.addColorStop(1,'rgba(24,16,64,.20)');
  c.fillStyle=key;c.fillRect(-44,-104,88,112);
  const ao=c.createLinearGradient(0,-26,0,4);
  ao.addColorStop(0,'rgba(10,8,30,0)');ao.addColorStop(1,'rgba(10,8,30,.30)');
  c.fillStyle=ao;c.fillRect(-44,-26,88,32);
  // V28 brushwork: seeded painterly strokes over cloth/armour planes
  // (body zone only, face stays clean) — warm lit dabs upper-right,
  // cool shade dabs lower-left, one light system every frame.
  let bs=(u.hue*7919+u.sil.length*104729)>>>0;
  const brnd=()=>{bs=(bs*1664525+1013904223)>>>0;return bs/4294967296;};
  c.lineCap='round';
  for(let i=0;i<46;i++){const bx=-34+brnd()*68,by=-64+brnd()*62,
      lit=bx+(-by)*.35>6;
    c.strokeStyle=lit?'rgba(255,240,205,.09)':'rgba(20,16,58,.15)';
    c.lineWidth=2.2+brnd()*2.6;
    c.beginPath();c.moveTo(bx,by);
    c.quadraticCurveTo(bx+5+brnd()*7,by-2-brnd()*4,bx+11+brnd()*9,by-1);
    c.stroke();}
  // specular sweep on the sun-side armour plane
  const spec=c.createLinearGradient(6,-62,34,-18);
  spec.addColorStop(0,'rgba(255,252,235,0)');
  spec.addColorStop(.5,'rgba(255,252,235,.13)');
  spec.addColorStop(1,'rgba(255,252,235,0)');
  c.fillStyle=spec;
  c.beginPath();c.moveTo(8,-64);c.lineTo(30,-58);c.lineTo(24,-14);
  c.lineTo(4,-20);c.closePath();c.fill();
  // warm bounce under the chin / cheek plane, keeps faces modelled
  const bounce=c.createRadialGradient(10,-56,2,10,-56,20);
  bounce.addColorStop(0,'rgba(255,205,160,.13)');
  bounce.addColorStop(1,'rgba(255,205,160,0)');
  c.fillStyle=bounce;c.fillRect(-12,-78,44,44);
  c.restore();
  c.strokeStyle='rgba(255,224,160,.85)';c.lineWidth=2.6;c.lineCap='round';
  c.beginPath();c.arc(1,-66,17.4,-1.15,.55);c.stroke();
  c.beginPath();c.moveTo(24,-52);c.quadraticCurveTo(31,-34,27,-10);c.stroke();
  c.strokeStyle='rgba(255,224,160,.5)';c.lineWidth=2;
  c.beginPath();c.moveTo(30,-30);c.quadraticCurveTo(38,-24,40,-14);c.stroke();
  // flowing scarf tail in side colour, wind toward the shade
  const scG=c.createLinearGradient(-14,-52,-52,-20);
  scG.addColorStop(0,u.side==='enemy'?'#e04a72':'#2ec8d8');
  scG.addColorStop(1,u.side==='enemy'?'#7a1f3a':'#146a86');
  c.beginPath();c.moveTo(-11,-52);
  c.quadraticCurveTo(-34,-50,-50,-34);
  c.quadraticCurveTo(-38,-32,-42,-22);
  c.quadraticCurveTo(-28,-28,-13,-40);c.closePath();
  c.fillStyle=scG;c.fill();
  c.strokeStyle='rgba(255,217,122,.75)';c.lineWidth=1.6;c.stroke();
  if(hurt){c.globalAlpha=.45;c.fillStyle='#fff';
    c.beginPath();c.ellipse(0,-42,30,48,0,0,7);c.fill();c.globalAlpha=1;}
  c.restore();
}
// V10 ability medallion: segmented gold rim, enamel scene inside,
// detailed motif per kind with its own light and shadow.
export function abilityIcon(c,x,y,r,kind,hue){
  c.save();c.translate(x,y);
  c.beginPath();c.ellipse(1.5,r*.82,r*.92,r*.26,0,0,7);
  c.fillStyle='rgba(8,8,24,.45)';c.fill();
  const g=c.createRadialGradient(-r*.42,-r*.46,2,0,0,r);
  g.addColorStop(0,`hsl(${hue} 96% 76%)`);
  g.addColorStop(.55,`hsl(${hue} 84% 52%)`);
  g.addColorStop(1,`hsl(${hue} 76% 32%)`);
  c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=g;c.fill();
  c.save();c.beginPath();c.arc(0,0,r-2.4,0,7);c.clip();
  // enamel scene: horizon glow + sparkle field inside the medallion
  const hg=c.createLinearGradient(0,-r,0,r);
  hg.addColorStop(0,'rgba(255,246,220,.34)');
  hg.addColorStop(.6,'rgba(255,246,220,0)');
  hg.addColorStop(1,'rgba(10,8,34,.38)');
  c.fillStyle=hg;c.fillRect(-r,-r,r*2,r*2);
  for(let i=0;i<9;i++){const a=i*2.4,rr2=r*(.42+((i*37)%40)/90);
    c.beginPath();c.arc(Math.cos(a)*rr2,Math.sin(a)*rr2,r*.045,0,7);
    c.fillStyle='rgba(255,246,220,.75)';c.fill();}
  c.restore();
  // segmented rim: 12 gold teeth + inner ring + top highlight
  c.strokeStyle='#8a6a24';c.lineWidth=Math.max(1.6,r*.13);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;
    c.beginPath();
    c.moveTo(Math.cos(a)*(r-1),Math.sin(a)*(r-1));
    c.lineTo(Math.cos(a+.26)*(r-1),Math.sin(a+.26)*(r-1));c.stroke();}
  c.beginPath();c.arc(0,0,r-1,0,7);
  c.strokeStyle='#ffd97a';c.lineWidth=Math.max(1.4,r*.09);c.stroke();
  c.beginPath();c.arc(0,0,r*.8,Math.PI*1.02,Math.PI*1.68);
  c.strokeStyle='rgba(255,255,255,.72)';c.lineWidth=Math.max(1.2,r*.08);c.stroke();
  const s=r/16, ink='rgba(24,16,44,.85)';
  c.lineCap='round';c.lineJoin='round';
  const motif=(dx,dy,col)=>{c.save();c.translate(dx,dy);
    c.fillStyle=col;c.strokeStyle=col;
    if(kind==='heal'){
      c.beginPath();c.moveTo(-3*s,-10*s);c.lineTo(3*s,-10*s);c.lineTo(3*s,-3*s);
      c.lineTo(10*s,-3*s);c.lineTo(10*s,3*s);c.lineTo(3*s,3*s);c.lineTo(3*s,10*s);
      c.lineTo(-3*s,10*s);c.lineTo(-3*s,3*s);c.lineTo(-10*s,3*s);
      c.lineTo(-10*s,-3*s);c.lineTo(-3*s,-3*s);c.closePath();c.fill();
      c.fillStyle='rgba(255,255,255,.55)';c.fillRect(-3*s,-10*s,2.4*s,20*s);}
    else if(kind==='buff'){
      c.beginPath();c.moveTo(0,-11.5*s);c.lineTo(9.5*s,-7*s);
      c.lineTo(8*s,4*s);c.quadraticCurveTo(5*s,10*s,0,12.5*s);
      c.quadraticCurveTo(-5*s,10*s,-8*s,4*s);c.lineTo(-9.5*s,-7*s);
      c.closePath();c.fill();
      c.fillStyle='rgba(20,16,48,.4)';
      c.beginPath();c.moveTo(0,-11.5*s);c.lineTo(9.5*s,-7*s);c.lineTo(8*s,4*s);
      c.quadraticCurveTo(5*s,10*s,0,12.5*s);c.closePath();c.fill();
      c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.7*s;
      c.beginPath();c.moveTo(-5.5*s,-2*s);c.lineTo(-1.6*s,2.4*s);
      c.lineTo(5.6*s,-5.4*s);c.stroke();}
    else if(kind==='aoe'){
      for(let i=0;i<8;i++){const a=i*Math.PI/4+(i%2?.2:0),
          len=(i%2?8.4:12)*s;
        c.beginPath();
        c.moveTo(Math.cos(a-.17)*3.6*s,Math.sin(a-.17)*3.6*s);
        c.lineTo(Math.cos(a)*len,Math.sin(a)*len);
        c.lineTo(Math.cos(a+.17)*3.6*s,Math.sin(a+.17)*3.6*s);
        c.closePath();c.fill();}
      c.beginPath();c.arc(0,0,4.6*s,0,7);c.fill();
      c.beginPath();c.arc(-1.4*s,-1.4*s,1.8*s,0,7);
      c.fillStyle='rgba(255,255,255,.85)';c.fill();}
    else if(kind==='dot'){
      c.beginPath();c.moveTo(0,-12.5*s);
      c.quadraticCurveTo(10.5*s,1*s,6.6*s,8.4*s);
      c.quadraticCurveTo(0,13.5*s,-6.6*s,8.4*s);
      c.quadraticCurveTo(-10.5*s,1*s,0,-12.5*s);c.fill();
      c.fillStyle='rgba(20,16,48,.38)';
      c.beginPath();c.moveTo(0,-12.5*s);
      c.quadraticCurveTo(10.5*s,1*s,6.6*s,8.4*s);
      c.quadraticCurveTo(3*s,11.6*s,0,12.6*s);c.closePath();c.fill();
      c.beginPath();c.ellipse(-3.4*s,3.6*s,2.3*s,4.2*s,.5,0,7);
      c.fillStyle='rgba(255,255,255,.8)';c.fill();
      c.beginPath();c.arc(2.6*s,6.4*s,1.5*s,0,7);
      c.fillStyle='rgba(255,255,255,.55)';c.fill();}
    else if(kind==='debuff'){
      c.beginPath();c.arc(0,0,10.5*s,0,7);c.fill();
      c.fillStyle=`hsl(${hue} 62% 24%)`;
      c.beginPath();c.arc(4.4*s,-2.6*s,8.6*s,0,7);c.fill();
      c.beginPath();c.arc(-6.8*s,-5.4*s,1.7*s,0,7);
      c.fillStyle='rgba(255,255,255,.9)';c.fill();
      c.beginPath();c.moveTo(7.6*s,-8.6*s);c.lineTo(8.8*s,-5.4*s);
      c.lineTo(12*s,-4.6*s);c.lineTo(8.8*s,-3.6*s);c.lineTo(7.6*s,-.6*s);
      c.lineTo(6.4*s,-3.6*s);c.lineTo(3.4*s,-4.6*s);c.lineTo(6.4*s,-5.4*s);
      c.closePath();c.fillStyle='#fff3d0';c.fill();}
    else{c.save();c.rotate(-.68);
      c.beginPath();c.moveTo(0,-13.5*s);c.lineTo(3.8*s,-4*s);
      c.lineTo(2.2*s,6*s);c.lineTo(-2.2*s,6*s);c.lineTo(-3.8*s,-4*s);
      c.closePath();c.fill();
      c.fillStyle='rgba(20,16,48,.42)';
      c.beginPath();c.moveTo(0,-13.5*s);c.lineTo(3.8*s,-4*s);
      c.lineTo(2.2*s,6*s);c.lineTo(0,6*s);c.closePath();c.fill();
      c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.5*s;
      c.beginPath();c.moveTo(-1.2*s,-11*s);c.lineTo(-1.2*s,4*s);c.stroke();
      c.fillStyle=col;c.fillRect(-7.6*s,6*s,15.2*s,3.2*s);
      c.fillRect(-1.9*s,9.2*s,3.8*s,4.6*s);
      c.beginPath();c.arc(0,15*s,2.5*s,0,7);c.fill();
      c.restore();}
    c.restore();};
  motif(1.3*s,1.8*s,ink);          // cast shadow of the motif
  motif(0,0,'#fff3d0');            // lit motif
  c.restore();}
export function hpBar(c,x,y,w,hp,max,side){
  c.save();rr(c,x-w/2,y,w,11,5);c.fillStyle='rgba(8,8,18,.92)';c.fill();
  const f=Math.max(0,hp/max);
  const g=c.createLinearGradient(x-w/2,y,x+w/2,y);
  if(side==='player'){g.addColorStop(0,'#2e9e52');g.addColorStop(1,'#8fe388');}
  else{g.addColorStop(0,'#c23b4e');g.addColorStop(1,'#ff8a6b');}
  rr(c,x-w/2+1,y+1,(w-2)*f,9,4);c.fillStyle=g;c.fill();
  c.strokeStyle='rgba(255,240,200,.9)';c.lineWidth=1.3;
  rr(c,x-w/2,y,w,11,5);c.stroke();
  txt(c,`${hp}/${max}`,x,y+5.5,10,'#fff','center','900','Verdana,sans-serif');
  c.restore();}
