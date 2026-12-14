// SHADEFALL COMMAND — scenes. Fixed measured zones, zero overlap by design.
import {W,H,SS,mkCanvas,rr,panel,txt,fitTxt,backdrop,grain,isoTile,drawUnit,hpBar,abilityIcon,TER_HUE} from './art.js';
import {CLASSES,ABILITIES,SPEC,ACTS,RANKS,TERRAINS,RELICS,BOSSES,ENEMIES,mulberry} from './data.js';
import {GW,GH,inShade,moveRange,attackTiles,forecast,currentUnit,terrainAt,schoolSynergy,genTerrain} from './state.js';
// V8 measured zones (1280x720): topbar 0-46 · banner 16-812x54-96 ·
// turn 828-1264x54-96 · WORLD STAGE 0-1280x104-552 · forecast
// 16-316x560-684 · abilities 332-964x560-684 · plan 980-1264x560-684 ·
// spec 692-720. Clean gaps between every zone, board inside its own.
export let TW=116,TH=44,OX=582,OY=152,BOARD='iso';
// V22 field-shape candidates (Akmal: bentuk field v21 belum sreg —
// the sheared parallelogram tiles read slanted/torn):
//  iso     — true isometric diamond, benchmark camera, shade band
//            becomes a clean horizontal band across the diamond
//  slab    — straight rectangular arena, NO shear, deep slab faces
//  valley  — rectangular ground, exaggerated terrain elevation
//  terrace — rectangular rows stepped up toward the back
//  arena   — v21 sheared slab, kept for comparison
// SH = tile top-face shear, LIFT_M = terrain elevation multiplier,
// ROW_STEP = px each back row rises (terrace only).
export let SH=16,LIFT_M=1,ROW_STEP=0;
const RECT=['arena','slab','valley','terrace'];
function setComp(comp){
  BOARD=comp||'iso';SH=16;LIFT_M=1;ROW_STEP=0;
  if(BOARD==='arena'){TW=100;TH=48;OX=190;OY=168;}
  else if(BOARD==='slab'){TW=100;TH=48;OX=190;OY=168;SH=0;LIFT_M=1.5;}
  else if(BOARD==='valley'){TW=100;TH=48;OX=190;OY=168;SH=5;LIFT_M=1.9;}
  else if(BOARD==='terrace'){TW=100;TH=44;OX=190;OY=196;SH=0;
    LIFT_M=1.2;ROW_STEP=5;}
  // V37 true iso as the main stage (Akmal vs TRADEBLADE benchmark):
  // tile 116x44, diamond 1044x396 centred x118..1162 y130..548 —
  // field fills the stage, side scenery zones stay clear.
  else if(BOARD==='iso'){TW=116;TH=44;OX=582;OY=152;LIFT_M=.55;}
  else if(BOARD==='persp'){TW=104;TH=52;OX=640;OY=140;}
  else if(BOARD==='wide'){TW=104;TH=32;OX=640;OY=190;}
  else if(BOARD==='b'){TW=124;TH=54;OX=640;OY=112;}
  else{TW=92;TH=40;OX=594;OY=166;}}
// Cell centre in screen space for the active board projection.
export function iso(gx,gy){
  if(RECT.includes(BOARD))
    return[OX+gx*TW,OY+gy*TH-(GH-1-gy)*ROW_STEP];
  if(BOARD==='persp'){
    const f=gy/(GH-1),cw=84+f*30,ch=40+f*16;
    let y=OY;for(let r=0;r<gy;r++)y+=40+(r/(GH-1))*16;
    return[640+(gx-(GW-1)/2)*cw,y+ch/2];}
  return[OX+(gx-gy)*TW/2,OY+(gx+gy)*TH/2];}
// Outer boundary polygon of the playable field (cell edges, not centres).
function boardCorners(){
  if(RECT.includes(BOARD)){const x0=OX-TW/2,y0=OY-TH/2-(GH-1)*ROW_STEP;
    return[[x0,y0],[x0+GW*TW,y0],
      [x0+GW*TW,y0+GH*TH+(GH-1)*ROW_STEP],[x0,y0+GH*TH+(GH-1)*ROW_STEP]];}
  if(BOARD==='persp'){
    const top=iso(0,0),topR=iso(GW-1,0),bot=iso(0,GH-1),botR=iso(GW-1,GH-1);
    return[[top[0]-42,top[1]-20],[topR[0]+42,topR[1]-20],
      [botR[0]+57,botR[1]+28],[bot[0]-57,bot[1]+28]];}
  // diamond corners: top / right / bottom / left vertices
  return[[OX,OY-TH/2],[OX+GW*TW/2,OY],
    [OX+(GW-GH)*TW/2,OY+(GW+GH-2)*TH/2+TH/2],[OX-GH*TW/2,OY+(GH-1)*TH/2]];}
function cellSize(gy){
  if(BOARD==='persp'){const f=gy/(GH-1);return[84+f*30,40+f*16];}
  return[TW,TH];}
export function specStrip(c,y=706){
  c.save();
  const g=c.createLinearGradient(0,y-14,0,y+14);
  g.addColorStop(0,'#4a38a8');g.addColorStop(1,'#281c66');
  c.fillStyle=g;c.fillRect(0,y-14,W,28);
  c.fillStyle='#ffd97a';c.fillRect(0,y-14,W,2);
  c.fillStyle='rgba(255,217,122,.45)';c.fillRect(0,y-11,W,1.2);
  eclipseEmblem(c,26,y,10);eclipseEmblem(c,W-26,y,10);
  txt(c,`${SPEC.forms} UNIT FORMS · ${SPEC.abilities} ABILITIES · ${SPEC.foes} FOES · ${SPEC.bosses} BOSSES · ${SPEC.battles} BATTLES · ${SPEC.relics} RELICS · ${SPEC.terrains} TERRAINS · SHADE STRIKE ×2`,
    W/2,y,14,'#f0d9a0','center','800','Verdana,sans-serif');c.restore();}
// ---- V11 top HUD system (Akmal: HUD atas jelek, judul gitu-gitu) ----
// One designed identity across every frame: eclipse emblem, extruded
// gold display type, textured slab bars with stat chips, twist banner
// with shade-stripe pattern. Zones unchanged (topbar 0-46, banner
// 54-96) so nothing below moves or collides.
export function eclipseEmblem(c,x,y,r){
  c.save();c.translate(x,y);
  // corona rays
  c.strokeStyle='rgba(255,205,110,.85)';c.lineWidth=Math.max(1.6,r*.11);
  c.lineCap='round';
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
    c.beginPath();
    c.moveTo(Math.cos(a)*r*1.12,Math.sin(a)*r*1.12);
    c.lineTo(Math.cos(a)*r*(i%2?1.34:1.5),Math.sin(a)*r*(i%2?1.34:1.5));
    c.stroke();}
  const g=c.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r);
  g.addColorStop(0,'#fff3d0');g.addColorStop(.55,'#ffd97a');
  g.addColorStop(1,'#e89a3c');
  c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=g;c.fill();
  // the moon crossing the sun: the game's whole twist in one glyph
  c.beginPath();c.arc(-r*.42,-r*.2,r*.88,0,7);
  c.fillStyle='#241a52';c.fill();
  c.beginPath();c.arc(0,0,r,0,7);
  c.strokeStyle='#fff3d0';c.lineWidth=Math.max(1.4,r*.09);c.stroke();
  c.beginPath();c.arc(r*.52,-r*.52,r*.14,0,7);
  c.fillStyle='#ffffff';c.fill();
  c.restore();}
// Extruded display type: dark carved depth, gold gradient face, lit top.
export function displayText(c,s,x,y,size,align='center',face=null){
  c.save();c.font=`900 ${size}px Georgia,serif`;
  c.textAlign=align;c.textBaseline='middle';
  try{c.letterSpacing=Math.max(1,size*.045)+'px';}catch(e){}
  const depth=Math.max(2,size*.07);
  c.fillStyle='#160f38';
  for(let d=depth;d>=1;d--)c.fillText(s,x,y+d);
  c.strokeStyle='rgba(22,15,56,.9)';c.lineWidth=Math.max(1.4,size*.045);
  c.strokeText(s,x,y);
  const g=c.createLinearGradient(0,y-size*.55,0,y+size*.55);
  if(face){g.addColorStop(0,face[0]);g.addColorStop(.55,face[1]);
    g.addColorStop(1,face[2]);}
  else{g.addColorStop(0,'#fff6da');g.addColorStop(.45,'#ffd97a');
    g.addColorStop(.78,'#e8a83c');g.addColorStop(1,'#b87a1e');}
  c.fillStyle=g;c.fillText(s,x,y);
  c.globalAlpha=.5;c.fillStyle='#ffffff';
  c.fillText(s,x,y-Math.max(1,size*.028));c.globalAlpha=1;
  c.restore();}
function slabBar(c,x,y,w,h,fillA,fillB){
  c.save();
  rr(c,x+2,y+4,w,h,10);c.fillStyle='rgba(8,6,28,.85)';c.fill();
  const g=c.createLinearGradient(x,y,x+w*.3,y+h);
  g.addColorStop(0,fillA);g.addColorStop(.6,fillB);g.addColorStop(1,'#2e2070');
  rr(c,x,y,w,h,10);c.fillStyle=g;c.fill();
  c.save();rr(c,x,y,w,h,10);c.clip();
  // diagonal shade-stripe weave, subtle and regular
  c.strokeStyle='rgba(216,180,254,.13)';c.lineWidth=7;
  for(let i=-2;i<w/34+2;i++){c.beginPath();
    c.moveTo(x+i*34,y+h+4);c.lineTo(x+i*34+22,y-4);c.stroke();}
  const sheen=c.createLinearGradient(x,y,x,y+h*.5);
  sheen.addColorStop(0,'rgba(255,255,255,.24)');
  sheen.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=sheen;c.fillRect(x,y,w,h*.5);
  c.restore();
  rr(c,x,y,w,h,10);c.strokeStyle='#ffd97a';c.lineWidth=2.2;c.stroke();
  rr(c,x+3,y+3,w-6,h-6,8);
  c.strokeStyle='rgba(255,240,200,.4)';c.lineWidth=1;c.stroke();
  for(const[cx,cy]of[[x+9,y+9],[x+w-9,y+9],[x+9,y+h-9],[x+w-9,y+h-9]]){
    c.beginPath();c.arc(cx,cy,2.8,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(cx-1,cy-1,1.1,0,7);c.fillStyle='#fff3d0';c.fill();}
  c.restore();}
// Twist banner: emblem + display text on a violet slab, chevron ends.
function twistBanner(c,x,y,w,text,size=18){
  slabBar(c,x,y,w,42,'#7d4fd0','#4c309c');
  eclipseEmblem(c,x+30,y+21,13);
  eclipseEmblem(c,x+w-30,y+21,13);
  // fit display text between the emblems
  let s2=size;c.save();c.font=`900 ${s2}px Georgia,serif`;
  while(c.measureText(text).width>w-118&&s2>11){s2--;
    c.font=`900 ${s2}px Georgia,serif`;}
  c.restore();
  displayText(c,text,x+w/2,y+22,s2,'center',
    ['#ffffff','#f3e9ff','#cdbcf5']);}
function topbar(c,G,label){
  c.save();
  const g=c.createLinearGradient(0,0,0,46);
  // V29 vivid topbar: saturated violet, not near-black.
  g.addColorStop(0,'#4a38a8');g.addColorStop(.55,'#372a86');
  g.addColorStop(1,'#281c66');
  c.fillStyle=g;c.fillRect(0,0,W,46);
  c.save();c.beginPath();c.rect(0,0,W,46);c.clip();
  c.strokeStyle='rgba(216,180,254,.10)';c.lineWidth=6;
  for(let i=-2;i<42;i++){c.beginPath();
    c.moveTo(i*36,50);c.lineTo(i*36+20,-4);c.stroke();}
  c.fillStyle='rgba(255,255,255,.14)';c.fillRect(0,0,W,3);
  c.restore();
  c.fillStyle='#ffd97a';c.fillRect(0,44,W,2);
  c.fillStyle='rgba(255,217,122,.45)';c.fillRect(0,41,W,1.2);
  eclipseEmblem(c,30,23,15);
  displayText(c,'SHADEFALL COMMAND',56,24,20,'left');
  // divider + scene label pill
  c.fillStyle='rgba(255,217,122,.6)';c.fillRect(338,9,2,28);
  rr(c,352,8,428,30,15);c.fillStyle='rgba(12,8,38,.62)';c.fill();
  c.strokeStyle='rgba(216,180,254,.55)';c.lineWidth=1.4;c.stroke();
  fitTxt(c,label,566,24,404,15,'#fff3d0');
  // stat chips: seed / gold / relics / sound, measured, no overlap
  const chips=[['SEED',String(G.seed),'#cdbcf5'],
    ['GOLD',String(G.gold),'#ffd97a'],
    ['RELICS',`${G.relics.length}/${SPEC.relics}`,'#8fe388'],
    [G.muted?'MUTED':'SOUND','[M]','#8fd0ff']];
  let cx=792;
  for(const[k,v,col]of chips){
    const w=k==='RELICS'?118:104;
    rr(c,cx,8,w,30,9);c.fillStyle='rgba(12,8,38,.62)';c.fill();
    c.strokeStyle='rgba(255,217,122,.5)';c.lineWidth=1.3;c.stroke();
    txt(c,k,cx+10,24,10,'#aab6d8','left','900','Verdana,sans-serif');
    txt(c,v,cx+w-10,24,14,col,'right','900','Verdana,sans-serif');
    cx+=w+8;}
  c.restore();}
// V18 TITLE — total rework (Akmal: title screen-nya masih jelek).
// Four candidates rendered head to head (?tv=a/b/c/d), judged by eye:
//  a KEYART  — painted key art: giant eclipse right, floating-island
//              arena with the shade band, rogue mid-strike at the boss,
//              knight huge in the left foreground, title top-left.
//  b POSTER  — centred eclipse portal over a cliff plateau, squad
//              grouped under it, big centred display title.
//  c SPLIT   — dark title panel left, living scene right.
//  d MINIMAL — near-black sky, one eclipse, one island, huge type.
// Menu zones are IDENTICAL in every variant (main.js click targets):
// sound 236-404 · begin 420-860 · codex 876-1044, all y596-652.
// First click/key anywhere starts the music (AudioSys.start).
function _titleSky(c,top,mid,hor,bot){
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,top);g.addColorStop(.45,mid);
  g.addColorStop(.74,hor);g.addColorStop(1,bot);
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<130;i++){const x=(i*173)%W,y=(i*97)%470;
    c.globalAlpha=.25+.6*Math.abs(Math.sin(i*1.7));
    c.fillStyle=i%4?'#ffe9b8':'#ffb35c';
    c.beginPath();c.arc(x,y,i%6?1.6:2.7,0,7);c.fill();}
  c.globalAlpha=1;
  // high cloud banks, lit bellies
  for(const[cx,cy,s]of[[220,120,1.1],[640,84,.85],[1060,140,1],[420,210,.7],[900,70,.65]]){
    c.fillStyle='rgba(255,238,224,.20)';
    for(const[ox,r]of[[-58,28],[0,40],[60,30]]){
      c.beginPath();c.ellipse(cx+ox*s,cy,r*1.75*s,r*.58*s,0,0,7);c.fill();}
    c.fillStyle='rgba(90,64,140,.20)';
    c.beginPath();c.ellipse(cx+8*s,cy+15*s,74*s,13*s,0,0,7);c.fill();}}
function _eclipse(c,ex,ey,r,moonCol){
  const halo=c.createRadialGradient(ex,ey,r*.2,ex,ey,r*2.7);
  halo.addColorStop(0,'rgba(255,234,175,.95)');
  halo.addColorStop(.34,'rgba(255,168,78,.42)');
  halo.addColorStop(1,'rgba(255,120,50,0)');
  c.fillStyle=halo;c.fillRect(ex-r*2.8,ey-r*2.8,r*5.6,r*5.6);
  const sg=c.createRadialGradient(ex-r*.32,ey-r*.4,r*.1,ex,ey,r);
  sg.addColorStop(0,'#fff8e2');sg.addColorStop(.55,'#ffd97a');
  sg.addColorStop(1,'#e89a3c');
  c.beginPath();c.arc(ex,ey,r,0,7);c.fillStyle=sg;c.fill();
  c.beginPath();c.arc(ex-r*.42,ey-r*.2,r*.92,0,7);
  c.fillStyle=moonCol;c.fill();
  // moon surface: soft maria so the disc is painted, not flat
  c.save();c.beginPath();c.arc(ex-r*.42,ey-r*.2,r*.92,0,7);c.clip();
  for(const[ox,oy,or]of[[-.3,-.3,.3],[.18,.12,.24],[-.08,.42,.2],[.34,-.34,.16]]){
    c.beginPath();c.arc(ex-r*.42+ox*r,ey-r*.2+oy*r,or*r,0,7);
    c.fillStyle='rgba(255,240,210,.10)';c.fill();}
  const mg=c.createLinearGradient(ex-r,ey,ex+r*.4,ey);
  mg.addColorStop(0,'rgba(0,0,0,.34)');mg.addColorStop(1,'rgba(255,220,160,.16)');
  c.fillStyle=mg;c.fillRect(ex-r*1.4,ey-r,r*1.9,r*2);
  c.restore();
  c.beginPath();c.arc(ex,ey,r,0,7);
  c.strokeStyle='#fff3d0';c.lineWidth=Math.max(3,r*.038);c.stroke();
  c.beginPath();c.arc(ex+r*.52,ey-r*.52,r*.13,0,7);
  c.fillStyle='#ffffff';c.fill();}
function _corona(c,ex,ey,r,t,alpha=.4){
  c.save();c.translate(ex,ey);c.rotate(t*.06);
  for(let i=0;i<16;i++){c.rotate(Math.PI/8);
    const rg=c.createLinearGradient(r*.9,0,r*2.3,0);
    rg.addColorStop(0,`rgba(255,205,110,${alpha})`);
    rg.addColorStop(1,'rgba(255,140,60,0)');
    c.fillStyle=rg;c.beginPath();
    c.moveTo(r*.92,-r*.085);c.lineTo(r*2.3,0);c.lineTo(r*.92,r*.085);
    c.closePath();c.fill();}
  c.restore();}
function _cloudSea(c,y,alpha=.5){
  for(let i=0;i<30;i++){const cx=(i*113)%1380-50,cy=y+((i*37)%52);
    c.fillStyle=i%2?`rgba(255,238,224,${alpha})`:`rgba(216,196,240,${alpha*.85})`;
    c.beginPath();c.ellipse(cx,cy,70+(i%4)*26,18+(i%3)*6,0,0,7);c.fill();}
  for(let i=0;i<16;i++){const cx=(i*197)%1340-30,cy=y+34+((i*29)%40);
    c.fillStyle=`rgba(120,92,168,${alpha*.5})`;
    c.beginPath();c.ellipse(cx,cy,84,15,0,0,7);c.fill();}}
// Floating island arena: grass top with the violet shade band cutting
// diagonally across it, strata cliff underside, waterfall, pines.
function _island(c,cx,cy,w,band=true,depth=1){
  const hw=w/2,hh=w*.125;
  // underside cliff, tapering strata (depth<1 = shallower island so
  // the underside ends inside its measured zone, above the menu)
  c.beginPath();
  c.moveTo(cx-hw,cy);c.quadraticCurveTo(cx-hw*.72,cy+hh*1.5*depth,cx-hw*.3,cy+hh*2.5*depth);
  c.lineTo(cx-hw*.06,cy+hh*3.3*depth);c.lineTo(cx+hw*.2,cy+hh*2.7*depth);
  c.quadraticCurveTo(cx+hw*.66,cy+hh*1.6*depth,cx+hw,cy);
  c.closePath();
  const cg=c.createLinearGradient(cx-hw,cy,cx+hw,cy+hh*3);
  cg.addColorStop(0,'#6a5a8e');cg.addColorStop(.5,'#463a6e');
  cg.addColorStop(1,'#241c48');
  c.fillStyle=cg;c.fill();
  c.save();c.clip();
  c.strokeStyle='rgba(255,232,200,.20)';c.lineWidth=3;
  for(let i=1;i<6;i++){c.beginPath();
    c.moveTo(cx-hw,cy+i*hh*.52);
    c.quadraticCurveTo(cx,cy+i*hh*.52+16,cx+hw,cy+i*hh*.52);c.stroke();}
  c.strokeStyle='rgba(12,8,36,.5)';c.lineWidth=4;c.lineCap='round';
  for(const gx of[-.62,-.3,.08,.42,.7]){c.beginPath();
    c.moveTo(cx+gx*hw,cy+8);
    c.quadraticCurveTo(cx+gx*hw*.8,cy+hh*1.6,cx+gx*hw*.45,cy+hh*2.9);
    c.stroke();}
  const lit=c.createLinearGradient(cx+hw*.2,cy,cx+hw,cy);
  lit.addColorStop(0,'rgba(255,220,160,0)');
  lit.addColorStop(1,'rgba(255,220,160,.30)');
  c.fillStyle=lit;c.fillRect(cx,cy,hw,hh*3.4);
  c.restore();
  // grass top: meadow slabs in perspective, warm rim
  c.beginPath();c.ellipse(cx,cy,hw,hh,0,0,7);
  const tg=c.createLinearGradient(cx,cy-hh,cx,cy+hh);
  tg.addColorStop(0,'#6ec96a');tg.addColorStop(.55,'#43985c');
  tg.addColorStop(1,'#27603f');
  c.fillStyle=tg;c.fill();
  c.save();c.beginPath();c.ellipse(cx,cy,hw,hh,0,0,7);c.clip();
  for(let r=0;r<4;r++)for(let i=0;i<10;i++){
    if((i+r)%2)continue;
    c.fillStyle='rgba(255,250,205,.13)';
    c.fillRect(cx-hw+i*w/10,cy-hh+r*hh/2,w/10,hh/2);}
  c.strokeStyle='rgba(16,40,26,.45)';c.lineWidth=2;
  for(let i=0;i<=10;i++){c.beginPath();
    c.moveTo(cx-hw+i*w/10,cy-hh);c.lineTo(cx-hw+i*w/10,cy+hh);c.stroke();}
  for(let r=0;r<=4;r++){c.beginPath();
    c.moveTo(cx-hw,cy-hh+r*hh/2);c.lineTo(cx+hw,cy-hh+r*hh/2);c.stroke();}
  if(band){
    const bg=c.createLinearGradient(cx-hw*.1,cy-hh,cx+hw*.55,cy+hh);
    bg.addColorStop(0,'rgba(216,180,254,.85)');
    bg.addColorStop(.55,'rgba(147,51,234,.78)');
    bg.addColorStop(1,'rgba(94,40,168,.85)');
    c.fillStyle=bg;c.beginPath();
    c.moveTo(cx+hw*.06,cy-hh);c.lineTo(cx+hw*.52,cy-hh);
    c.lineTo(cx+hw*.86,cy+hh);c.lineTo(cx+hw*.34,cy+hh);
    c.closePath();c.fill();
    c.strokeStyle='rgba(243,233,255,.95)';c.lineWidth=3;
    c.beginPath();c.moveTo(cx+hw*.06,cy-hh);c.lineTo(cx+hw*.34,cy+hh);
    c.moveTo(cx+hw*.52,cy-hh);c.lineTo(cx+hw*.86,cy+hh);c.stroke();}
  // flower flecks + grass tufts on the meadow
  for(let i=0;i<70;i++){const fx=cx-hw+((i*173)%Math.round(w)),
      fy=cy-hh+((i*97)%Math.round(hh*2));
    c.fillStyle=['#ffd97a','#ff9ab8','#ffffff','#d8b4fe'][i%4];
    c.beginPath();c.arc(fx,fy,2.2,0,7);c.fill();}
  c.restore();
  c.beginPath();c.ellipse(cx,cy,hw,hh,0,0,7);
  c.strokeStyle='#ffd97a';c.lineWidth=3.4;c.stroke();
  c.beginPath();c.ellipse(cx,cy-3,hw-6,hh-3,0,Math.PI*1.05,Math.PI*1.95);
  c.strokeStyle='rgba(255,246,220,.65)';c.lineWidth=2;c.stroke();
  // waterfall off the left lip into mist
  const wx=cx-hw*.86,wy=cy+hh*.4;
  const wg=c.createLinearGradient(wx,wy,wx,wy+hh*2.6*depth);
  wg.addColorStop(0,'rgba(205,242,255,.9)');
  wg.addColorStop(1,'rgba(205,242,255,0)');
  c.fillStyle=wg;c.fillRect(wx,wy,15,hh*2.6*depth);
  c.fillStyle='rgba(255,255,255,.8)';
  for(let i=0;i<4;i++)c.fillRect(wx+2+i*3.6,wy+4,1.7,hh*2.2*depth);
  c.fillStyle='rgba(255,246,235,.5)';
  for(const[ox,r]of[[-14,20],[6,26],[26,17]]){
    c.beginPath();c.ellipse(wx+7+ox,wy+hh*2.6*depth+4,r,r*.42,0,0,7);c.fill();}}
function _titleChips(c,x,y,align='left',cols=6){
  const chips=[`${SPEC.forms} UNIT FORMS`,`${SPEC.abilities} ABILITIES`,
    `${SPEC.foes} FOES`,`${SPEC.bosses} BOSSES`,`${SPEC.battles} BATTLES`,
    `${SPEC.relics} RELICS`];
  // cols=3: measured 3x2 grid filling the 544px title column exactly
  // (3*176+2*8=544, rows 32px + 8 gap). cols=6: single row (b/d).
  const w=cols===3?176:124,h=cols===3?32:30,gap=8;
  const total=cols*w+(cols-1)*gap;
  const sx0=align==='center'?x-total/2:x;
  chips.forEach((s,i)=>{
    const sx=sx0+(i%cols)*(w+gap),sy=y+Math.floor(i/cols)*(h+gap);
    rr(c,sx,sy,w,h,9);c.fillStyle='rgba(18,14,48,.88)';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,246,220,.30)';c.fillRect(sx+8,sy+2,w-16,2);
    txt(c,s,sx+w/2,sy+h/2,12.5,'#ffe6b0','center','900','Verdana,sans-serif');});}
function _titleMenu(c,G){
  // V19 measured shelf: opaque stage band 588-692 with a gold lip, so
  // scenery/heroes end above it and nothing bleeds behind the menu.
  const shelf=c.createLinearGradient(0,588,0,692);
  shelf.addColorStop(0,'#2c2260');shelf.addColorStop(1,'#170f40');
  c.fillStyle=shelf;c.fillRect(0,588,W,104);
  c.fillStyle='#ffd97a';c.fillRect(0,588,W,2);
  c.fillStyle='rgba(255,217,122,.4)';c.fillRect(0,591,W,1.2);
  const btn=(x,w,label,hot)=>{
    c.save();
    rr(c,x+3,601,w,56,12);c.fillStyle='rgba(8,6,28,.85)';c.fill();
    const g=c.createLinearGradient(x,596,x+w*.3,652);
    if(hot){g.addColorStop(0,'#c85a2e');g.addColorStop(.55,'#8a3a1c');
      g.addColorStop(1,'#5e2410');}
    else{g.addColorStop(0,'#3a4a96');g.addColorStop(.55,'#2a3568');
      g.addColorStop(1,'#1a2248');}
    rr(c,x,596,w,56,12);c.fillStyle=g;c.fill();
    c.save();rr(c,x,596,w,56,12);c.clip();
    c.strokeStyle='rgba(216,180,254,.14)';c.lineWidth=7;
    for(let i=-2;i<w/34+2;i++){c.beginPath();
      c.moveTo(x+i*34,656);c.lineTo(x+i*34+22,592);c.stroke();}
    const sheen=c.createLinearGradient(x,596,x,624);
    sheen.addColorStop(0,'rgba(255,255,255,.30)');
    sheen.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=sheen;c.fillRect(x,596,w,28);
    c.restore();
    rr(c,x,596,w,56,12);
    c.strokeStyle=hot?'#ffb35c':'#ffd97a';c.lineWidth=2.6;c.stroke();
    rr(c,x+3,599,w-6,50,10);
    c.strokeStyle='rgba(255,240,200,.45)';c.lineWidth=1.2;c.stroke();
    for(const[cx,cy]of[[x+10,606],[x+w-10,606],[x+10,642],[x+w-10,642]]){
      c.beginPath();c.arc(cx,cy,2.8,0,7);c.fillStyle='#ffd97a';c.fill();}
    txt(c,label,x+w/2,625,hot?21:16,'#ffe6b0','center','900',
      'Verdana,sans-serif');
    c.restore();};
  // buttons 236-404 · 420-860 · 876-1044 (16px gaps, row centred);
  // controls pill aligned to the same row edges, 236-1044.
  btn(236,168,G.muted?'SOUND OFF [M]':'SOUND ON [M]',false);
  btn(420,440,'▶  BEGIN THE CAMPAIGN  [ENTER]',true);
  btn(876,168,'CODEX  [C]',false);
  rr(c,236,660,808,27,13);c.fillStyle='rgba(12,8,38,.74)';c.fill();
  c.strokeStyle='rgba(255,217,122,.45)';c.lineWidth=1.2;c.stroke();
  txt(c,'Click unit → blue move → red strike · 1–4 abilities · Space end turn · first click starts music',
    W/2,674,14,'#e8dfc8','center','700','Verdana,sans-serif');
  // footer band 692-720: one quiet line (depth numbers already live
  // in the chips; the old spec strip duplicated them verbatim)
  const foot=c.createLinearGradient(0,692,0,720);
  foot.addColorStop(0,'#372a86');foot.addColorStop(1,'#20165c');
  c.fillStyle=foot;c.fillRect(0,692,W,28);
  c.fillStyle='#ffd97a';c.fillRect(0,692,W,2);
  eclipseEmblem(c,26,706,10);eclipseEmblem(c,W-26,706,10);
  txt(c,'A TURN-BASED TACTICS CAMPAIGN · KEYBOARD + MOUSE · SEEDED RUNS',
    W/2,706,13,'#f0d9a0','center','800','Verdana,sans-serif');}
function _hero(c,id,x,y,s,t,opts={}){
  const cls=CLASSES.find(z=>z.id===id);
  drawUnit(c,{uid:opts.uid||3,side:opts.side||'player',hue:opts.hue??cls.hue,
    sil:cls.sil,boss:!!opts.boss},x,y,s,t,{shade:!!opts.shade});}
// V19 TITLE A — measured zone map (Akmal: bagus tapi belum rapih).
// Margin 48 · title column 48-592 · gutter 32 · scene 624-1232.
// Left: eyebrow 36-84 · SHADEFALL 92-164 · COMMAND 172-204 ·
// twist panel 216-272 · chips 3x2 288-360 · heroes 376-576.
// Right: eclipse 72-304 (centre 928,188 r116) · shade label pill
// 320-352 · island 372-578 (centre 928,448 w608, shallow depth).
// Shelf 588-692 · menu 596-652 · controls 660-687 · footer 692-720.
// Every element ends inside its zone; gaps are 8/12/16px throughout.
function _titleBaseA(c,G){
  _titleSky(c,'#34309e','#6a42c8','#f06a86','#44307e');
  _eclipse(c,928,188,116,'#3a2a72');
  // distant ranges behind the hero/island stage only (base below the
  // chips, peaks clear of every text zone)
  for(const[col,base,amp]of[['#3d3a86',452,52],['#2a2660',524,66]]){
    c.beginPath();c.moveTo(0,588);
    for(let x=0;x<=W;x+=40)
      c.lineTo(x,base-Math.abs(Math.sin(x*.008+base))*amp-Math.sin(x*.02)*12);
    c.lineTo(W,588);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,220,170,.35)';c.lineWidth=2;c.stroke();}
  // V36 dense premium sky (Akmal: title screen masih kosong): god
  // rays fanning from the eclipse, floating islets with pines and a
  // shrine, a distant throne-castle silhouette, hanging war banners
  // in the top corners and a cloud sea on the horizon — every empty
  // sky zone now carries scene, none of it touches a text zone.
  c.save();c.translate(928,188);
  for(let i=0;i<9;i++){const a=.5+i*.34;
    const rg=c.createLinearGradient(0,0,Math.cos(a)*560,Math.sin(a)*560);
    rg.addColorStop(0,'rgba(255,214,140,.20)');
    rg.addColorStop(1,'rgba(255,160,90,0)');
    c.fillStyle=rg;c.beginPath();c.moveTo(0,0);
    c.lineTo(Math.cos(a-.045)*560,Math.sin(a-.045)*560);
    c.lineTo(Math.cos(a+.045)*560,Math.sin(a+.045)*560);
    c.closePath();c.fill();}
  c.restore();
  for(const[ix,iy,is]of[[612,128,.52],[1148,116,.58],[560,268,.4]]){
    c.beginPath();c.ellipse(ix,iy,58*is,14*is,0,0,7);
    c.fillStyle='#5ec96e';c.fill();
    c.strokeStyle='rgba(255,217,122,.8)';c.lineWidth=1.8;c.stroke();
    c.beginPath();c.moveTo(ix-50*is,iy+5*is);c.lineTo(ix-16*is,iy+58*is);
    c.lineTo(ix+4*is,iy+72*is);c.lineTo(ix+34*is,iy+34*is);
    c.lineTo(ix+52*is,iy+5*is);c.closePath();
    const ig=c.createLinearGradient(ix-50*is,iy,ix+52*is,iy+72*is);
    ig.addColorStop(0,'#6a5a8e');ig.addColorStop(1,'#241c48');
    c.fillStyle=ig;c.fill();
    c.strokeStyle='rgba(255,232,200,.35)';c.lineWidth=1.4;
    c.beginPath();c.moveTo(ix-40*is,iy+20*is);
    c.lineTo(ix+40*is,iy+16*is);c.stroke();
    pineTree(c,ix+18*is,iy-4*is,.7*is);}
  // shrine gate on the big islet
  c.fillStyle='#3a2c66';c.fillRect(1126,66,8,34);c.fillRect(1162,66,8,34);
  c.fillStyle='#7a2c8f';c.fillRect(1118,58,56,10);
  c.fillStyle='#ffd97a';c.fillRect(1118,58,56,2.6);
  eclipseEmblem(c,1146,84,9);
  // distant throne castle silhouette on the right horizon
  c.fillStyle='rgba(34,26,72,.88)';
  c.fillRect(1146,452,86,96);c.fillRect(1128,486,26,62);c.fillRect(1224,486,26,62);
  for(const[tx,ty]of[[1189,404],[1141,452],[1237,452]]){
    c.beginPath();c.moveTo(tx-20,ty+52);c.lineTo(tx,ty);c.lineTo(tx+20,ty+52);
    c.closePath();c.fill();}
  c.fillStyle='rgba(255,205,110,.95)';
  for(const[wx,wy]of[[1172,486],[1198,470],[1185,512],[1140,506],[1236,506]])
    c.fillRect(wx,wy,7,10);
  // hanging war banners, top corners clear of eyebrow and eclipse
  for(const[bx,col]of[[596,'#7a2c8f'],[1252,'#8a3a1c']]){
    c.fillStyle='#2c2260';c.fillRect(bx-24,0,48,7);
    c.fillStyle='#ffd97a';c.fillRect(bx-24,7,48,2.4);
    const bg2=c.createLinearGradient(bx-20,0,bx+20,0);
    bg2.addColorStop(0,col);bg2.addColorStop(.5,'#a84a9e');bg2.addColorStop(1,col);
    c.fillStyle=bg2;c.beginPath();
    c.moveTo(bx-20,9);c.lineTo(bx+20,9);c.lineTo(bx+20,104);
    c.lineTo(bx,86);c.lineTo(bx-20,104);c.closePath();c.fill();
    c.strokeStyle='rgba(255,217,122,.85)';c.lineWidth=1.8;c.stroke();
    eclipseEmblem(c,bx,48,14);}
  _cloudSea(c,540,.34);
  // main island arena inside the scene zone, shade band across it
  // V20 deeper cliff (was pancake .6): underside runs behind the
  // opaque menu shelf, so the visible strata mass grows, zones hold
  _island(c,928,436,608,true,.88);
  pineTree(c,656,440,.8);pineTree(c,1200,440,.8);
  // stone terrace the foreground heroes stand on, with torches
  c.beginPath();c.ellipse(320,576,300,24,0,0,7);
  const tg2=c.createLinearGradient(20,558,620,610);
  tg2.addColorStop(0,'#4a3f7e');tg2.addColorStop(.5,'#332a66');
  tg2.addColorStop(1,'#241c4e');
  c.fillStyle=tg2;c.fill();
  c.strokeStyle='#ffd97a';c.lineWidth=2.2;c.stroke();
  c.strokeStyle='rgba(216,180,254,.4)';c.lineWidth=1.6;
  for(let i=0;i<9;i++){c.beginPath();
    c.moveTo(70+i*62,566);c.lineTo(56+i*62,600);c.stroke();}
  for(const tx of[44,596]){
    c.fillStyle='#3a2a18';c.fillRect(tx-3,512,6,58);
    c.fillStyle='#5a4028';c.fillRect(tx-9,502,18,12);
    const fg=c.createRadialGradient(tx,492,2,tx,492,30);
    fg.addColorStop(0,'rgba(255,236,180,.98)');
    fg.addColorStop(.45,'rgba(255,150,60,.75)');
    fg.addColorStop(1,'rgba(255,120,40,0)');
    c.fillStyle=fg;c.beginPath();c.arc(tx,492,30,0,7);c.fill();
    c.beginPath();c.moveTo(tx-7,504);c.quadraticCurveTo(tx,478,tx+7,504);
    c.quadraticCurveTo(tx,512,tx-7,504);c.closePath();
    c.fillStyle='#ffcf7a';c.fill();}
  // title column, one left edge (48), one right edge (592)
  eclipseEmblem(c,72,60,22);
  txt(c,'THE ECLIPSE MOVES',108,52,15,'#ffe6b0','left','900','Verdana,sans-serif');
  txt(c,'STRIKE FROM ITS SHADOW',108,74,15,'#d8b4fe','left','900','Verdana,sans-serif');
  displayText(c,'SHADEFALL',48,128,80,'left');
  c.fillStyle='#ffd97a';c.fillRect(48,188,128,3);
  c.save();c.translate(192,189.5);c.rotate(Math.PI/4);
  c.fillRect(-6,-6,12,12);c.restore();
  displayText(c,'C O M M A N D',212,188,32,'left',
    ['#ffffff','#f3e9d2','#c9b48a']);
  panel(c,48,216,544,56,'rgba(38,24,84,.94)','#d8b4fe');
  txt(c,'Every round the shadow slides.',320,236,16,'#f3e9ff','center','800',
    'Verdana,sans-serif');
  txt(c,'Stand in shade: DMG ×2 · CRIT 50%',320,256,16,'#ffd97a','center',
    '900','Verdana,sans-serif');
  _titleChips(c,48,288,'left',3);}
function _titleBaseB(c,G){
  _titleSky(c,'#3d3ab0','#7d4fd0','#ff8a4a','#523a8a');
  _eclipse(c,640,318,168,'#3a2a72');
  for(const[col,base,amp]of[['#4a4a9e',420,58],['#33336e',500,80]]){
    c.beginPath();c.moveTo(0,H);
    for(let x=0;x<=W;x+=40)
      c.lineTo(x,base-Math.abs(Math.sin(x*.008+base))*amp-Math.sin(x*.02)*14);
    c.lineTo(W,H);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,220,170,.45)';c.lineWidth=2;c.stroke();}
  _island(c,140,380,210,false);_island(c,1140,380,210,false);
  _cloudSea(c,624,.45);
  _island(c,640,520,760,true);
  pineTree(c,330,486,1.05);pineTree(c,952,486,1.05);
  eclipseEmblem(c,640,44,22);
  displayText(c,'SHADEFALL',640,112,96);
  c.fillStyle='#ffd97a';c.fillRect(298,156,204,3);c.fillRect(778,156,204,3);
  for(const dx of[-354,354]){c.save();c.translate(640+dx,157.5);
    c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore();}
  displayText(c,'C O M M A N D',640,158,34,'center',
    ['#ffffff','#f3e9d2','#c9b48a']);
  panel(c,330,186,620,44,'rgba(38,24,84,.94)','#d8b4fe');
  txt(c,'Every round the shadow slides. Stand in shade: DMG ×2 · CRIT 50%.',
    640,209,16.5,'#f3e9ff','center','800','Verdana,sans-serif');
  _titleChips(c,640,242,'center');}
function _titleBaseC(c,G){
  _titleSky(c,'#3d3ab0','#7d4fd0','#f06a86','#44307e');
  _eclipse(c,930,270,150,'#3a2a72');
  _island(c,920,500,620,true);
  _island(c,1240,300,190,false);
  _cloudSea(c,630,.4);
  pineTree(c,680,466,1.0);
  // dark title panel left, gold edge
  const pg=c.createLinearGradient(0,0,520,0);
  pg.addColorStop(0,'rgba(16,12,44,.96)');
  pg.addColorStop(.85,'rgba(24,18,58,.92)');
  pg.addColorStop(1,'rgba(24,18,58,0)');
  c.fillStyle=pg;c.fillRect(0,0,540,H);
  c.strokeStyle='rgba(216,180,254,.14)';c.lineWidth=7;
  for(let i=-2;i<16;i++){c.beginPath();
    c.moveTo(i*36,H+4);c.lineTo(i*36+150,-4);c.stroke();}
  c.fillStyle='#ffd97a';c.fillRect(486,0,3,H);
  eclipseEmblem(c,76,74,26);
  txt(c,'THE ECLIPSE MOVES',116,66,15,'#ffe6b0','left','900','Verdana,sans-serif');
  txt(c,'STRIKE FROM ITS SHADOW',116,88,15,'#d8b4fe','left','900','Verdana,sans-serif');
  displayText(c,'SHADE',52,168,86,'left');
  displayText(c,'FALL',52,248,86,'left');
  displayText(c,'C O M M A N D',54,308,32,'left',
    ['#ffffff','#f3e9d2','#c9b48a']);
  c.fillStyle='#ffd97a';c.fillRect(56,340,300,3);
  txt(c,'Every round the shadow slides.',54,372,17,'#f3e9ff','left','800',
    'Verdana,sans-serif');
  txt(c,'Stand in shade: DMG ×2 · CRIT 50%',54,398,17,'#ffd97a','left',
    '900','Verdana,sans-serif');
  const rows=[`${SPEC.forms} UNIT FORMS`,`${SPEC.abilities} ABILITIES`,
    `${SPEC.foes} FOES · ${SPEC.bosses} BOSSES`,
    `${SPEC.battles} BATTLES · ${SPEC.relics} RELICS`];
  rows.forEach((s,i)=>{
    rr(c,54,428+i*40,330,32,9);c.fillStyle='rgba(20,16,52,.9)';c.fill();
    c.strokeStyle='rgba(255,217,122,.8)';c.lineWidth=1.6;c.stroke();
    txt(c,s,72,444+i*40,14,'#ffe6b0','left','900','Verdana,sans-serif');});}
function _titleBaseD(c,G){
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0d0b2e');g.addColorStop(.55,'#241a52');
  g.addColorStop(1,'#120e34');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<170;i++){const x=(i*173)%W,y=(i*97)%560;
    c.globalAlpha=.2+.7*Math.abs(Math.sin(i*1.7));
    c.fillStyle=i%4?'#ffe9b8':'#ffb35c';
    c.beginPath();c.arc(x,y,i%7?1.5:2.6,0,7);c.fill();}
  c.globalAlpha=1;
  _eclipse(c,640,300,190,'#17123e');
  _cloudSea(c,640,.34);
  _island(c,640,540,520,true);
  displayText(c,'SHADEFALL',640,104,104);
  c.fillStyle='#ffd97a';c.fillRect(340,152,150,2.6);c.fillRect(790,152,150,2.6);
  displayText(c,'C O M M A N D',640,154,30,'center',
    ['#ffffff','#f3e9d2','#c9b48a']);
  txt(c,'THE ECLIPSE MOVES · STRIKE FROM ITS SHADOW',640,196,16,'#d8b4fe',
    'center','900','Verdana,sans-serif');
  txt(c,'Every round the shadow slides. Stand in shade: DMG ×2 · CRIT 50%',
    640,226,16,'#f3e9ff','center','800','Verdana,sans-serif');
  _titleChips(c,640,252,'center');}
export function drawTitle(c,G,t){
  const tv=G.tv||'a';
  const key=tv+'|'+(G.muted?'m':'s');
  if(!_titleCache[key]){
    const[off,oc]=mkCanvas(W,H);
    ({a:_titleBaseA,b:_titleBaseB,c:_titleBaseC,d:_titleBaseD}[tv]
      ||_titleBaseA)(oc,G);
    _titleCache[key]=off;}
  c.drawImage(_titleCache[key],0,0,W,H);
  if(tv==='a'){
    _corona(c,928,188,116,t,.34);
    // shade label pill in its own zone (320-352), clear of eclipse
    // above and island/units below — never written over a unit
    rr(c,768,312,320,32,16);c.fillStyle='rgba(38,20,84,.92)';c.fill();
    c.strokeStyle='#d8b4fe';c.lineWidth=1.8;c.stroke();
    txt(c,'◆ IN SHADE — STRIKE ×2 ◆',928,328,15,'#e9d5ff','center','900',
      'Verdana,sans-serif');
    // island squad inside 624-1232, feet on the meadow, no overlap:
    // ranger 670-778 · rogue 883-1037 · boss 1040-1183
    _hero(c,'ranger',716,484,.92,t,{uid:11});
    _hero(c,'rogue',956,520,1.2,t,{uid:2,shade:true});
    _hero(c,'assassin',1116,508,1.12,t,{uid:19,side:'enemy',hue:300,
      boss:true,shade:true});
    // frozen forecast floater over the strike gap — the twist with
    // its number, readable at 640px, clear of pill and heads
    rr(c,972,352,148,34,16);c.fillStyle='rgba(138,58,28,.95)';c.fill();
    c.strokeStyle='#ffb35c';c.lineWidth=2;c.stroke();
    txt(c,'50 DMG → FALLS',1046,369,16,'#ffe6b0','center','900',
      'Verdana,sans-serif');
    // frozen strike arc in the gap between rogue and boss
    c.save();c.translate(1038,428);c.rotate(-.5+Math.sin(t*2.2)*.05);
    c.globalAlpha=.75+.25*Math.sin(t*3.4);
    c.strokeStyle='#e9d5ff';c.lineCap='round';c.lineWidth=8;
    c.beginPath();c.arc(0,0,46,-.85,.6);c.stroke();
    c.strokeStyle='#ffffff';c.lineWidth=3.2;
    c.beginPath();c.arc(0,0,46,-.85,.6);c.stroke();
    c.restore();c.globalAlpha=1;
    // foreground pair in the title column, one shared baseline (576),
    // clear of chips above (360) and the menu shelf below (588):
    // knight 86-282 · paladin 385-519
    _hero(c,'pyro',332,570,1.08,t,{uid:12});
    _hero(c,'knight',178,572,1.68,t,{uid:1});
    _hero(c,'paladin',472,572,1.32,t,{uid:13});}
  else if(tv==='b'){
    _corona(c,640,318,168,t,.36);
    _hero(c,'ranger',452,548,1.05,t,{uid:11});
    _hero(c,'pyro',548,562,1.05,t,{uid:12});
    _hero(c,'knight',640,584,1.7,t,{uid:1});
    _hero(c,'rogue',742,562,1.25,t,{uid:2,shade:true});
    txt(c,'◆ IN SHADE — STRIKE ×2 ◆',742,442,15,'#e9d5ff','center','900',
      'Verdana,sans-serif');
    _hero(c,'assassin',852,548,1.15,t,{uid:19,side:'enemy',hue:300,boss:true});}
  else if(tv==='c'){
    _corona(c,930,270,150,t,.34);
    _hero(c,'cleric',742,528,.95,t,{uid:12});
    _hero(c,'rogue',946,556,1.55,t,{uid:2,shade:true});
    txt(c,'◆ IN SHADE — STRIKE ×2 ◆',946,428,16,'#e9d5ff','center','900',
      'Verdana,sans-serif');
    _hero(c,'assassin',1112,544,1.3,t,{uid:19,side:'enemy',hue:300,
      boss:true,shade:true});
    _hero(c,'knight',640,592,1.45,t,{uid:1});}
  else{
    _corona(c,640,300,190,t,.3);
    _hero(c,'knight',548,576,1.35,t,{uid:1});
    _hero(c,'rogue',692,566,1.3,t,{uid:2,shade:true});
    txt(c,'◆ IN SHADE — STRIKE ×2 ◆',692,452,15,'#e9d5ff','center','900',
      'Verdana,sans-serif');}
  // shade sparkles drifting over the band, inside the island zone
  for(let i=0;i<18;i++){
    const px=760+((i*67)%320)+Math.sin(t*2+i)*8;
    const py=404+((i*53)%116);
    c.globalAlpha=.35+.6*Math.abs(Math.sin(t*3.2+i*1.8));
    c.fillStyle=i%3?'#f3e9ff':'#ffd97a';
    c.beginPath();c.arc(px,py,2.6,0,7);c.fill();}
  c.globalAlpha=1;
  _titleMenu(c,G);
}

// V12 TITLE — dedicated scene (Akmal: title di video ga berubah,
// masih sama aja). Not gameplay + words: a giant eclipse hangs over
// a stone arena terrace, the violet shade band cuts diagonally
// across the ground with the rogue standing in it, heroes stand
// large in the foreground, the boss looms in the back right.
// Zones: crest/tagline 18-64 · SHADEFALL 78-168 · COMMAND 176-212 ·
// twist strip 224-258 · depth chips 266-298 · heroes ground 330-652 ·
// menu 596-652 · controls 664-684 · spec 692-720. Menu is real:
// BEGIN (Enter/click) and CODEX (C/click); first click/key anywhere
// starts the music (main.js AudioSys.start on pointerdown/keydown).
const _titleCache={};
function drawTitleV17(c,G,t){
  // static base cached (sky/eclipse/terrace/title/chips); dynamic
  // layer every frame: rotating corona, shade sparkles, torch
  // flicker, bobbing heroes, menu. Keeps title at 60fps software.
  const key=G.muted?'m':'s';
  if(!_titleCache[key]){
    const[off,oc]=mkCanvas(W,H);
    _drawTitleBase(oc,G);_titleCache[key]=off;}
  c.drawImage(_titleCache[key],0,0,W,H);
  const ex=W/2,ey=330;
  c.save();c.translate(ex,ey);c.rotate(t*.07);
  for(let i=0;i<16;i++){c.rotate(Math.PI/8);
    const rg=c.createLinearGradient(120,0,300,0);
    rg.addColorStop(0,'rgba(255,205,110,.4)');
    rg.addColorStop(1,'rgba(255,140,60,0)');
    c.fillStyle=rg;c.beginPath();
    c.moveTo(118,-11);c.lineTo(300,0);c.lineTo(118,11);
    c.closePath();c.fill();}
  c.restore();
  for(let i=0;i<16;i++){
    const px=600+((i*67)%300)+Math.sin(t*2+i)*8;
    const py=470+((i*53)%160);
    c.globalAlpha=.4+.6*Math.abs(Math.sin(t*3.2+i*1.8));
    c.fillStyle=i%3?'#f3e9ff':'#ffd97a';
    c.beginPath();c.arc(px,py,2.6,0,7);c.fill();}
  c.globalAlpha=1;
  for(const[px,py]of[[330,452],[950,452],[150,640],[1130,640]]){
    c.fillStyle='#3a2a18';c.fillRect(px-3,py-30,6.4,32);
    const fl=1+.2*Math.sin(t*7.4+px);
    const fg=c.createRadialGradient(px,py-42,1,px,py-42,24*fl);
    fg.addColorStop(0,'rgba(255,230,170,.98)');
    fg.addColorStop(.45,'rgba(255,150,60,.75)');
    fg.addColorStop(1,'rgba(255,120,40,0)');
    c.fillStyle=fg;c.beginPath();c.arc(px,py-42,24*fl,0,7);c.fill();}
  const back=['ranger','pyro','cleric','paladin'];
  back.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    drawUnit(c,{uid:i+11,side:'player',hue:cls.hue,sil:cls.sil},
      452+i*96,552,.98,t,{shade:i===2});});
  const boss=CLASSES.find(x=>x.id==='assassin');
  drawUnit(c,{uid:19,side:'enemy',hue:300,sil:boss.sil,boss:true},
    1106,584,1.28,t,{shade:true});
  const knight=CLASSES.find(x=>x.id==='knight');
  drawUnit(c,{uid:1,side:'player',hue:knight.hue,sil:knight.sil},
    258,584,1.72,t,{});
  const rogue=CLASSES.find(x=>x.id==='rogue');
  drawUnit(c,{uid:2,side:'player',hue:rogue.hue,sil:rogue.sil},
    884,584,1.62,t,{shade:true});
  txt(c,'◆ IN SHADE — STRIKE ×2 ◆',884,428,16,'#e9d5ff','center','900',
    'Verdana,sans-serif');
  // menu: real buttons, measured zones (main.js click targets match)
  panel(c,420,596,440,56,'#8a3a1c','#ffb35c');
  txt(c,'▶  BEGIN THE CAMPAIGN  [ENTER]',W/2,625,21,'#ffe6b0','center','900',
    'Verdana,sans-serif');
  panel(c,876,596,168,56,'#2a3568');
  txt(c,'CODEX  [C]',960,625,17,'#e2e8ff','center','900','Verdana,sans-serif');
  panel(c,236,596,168,56,'#2a3568');
  txt(c,G.muted?'SOUND OFF [M]':'SOUND ON [M]',320,625,15,'#e2e8ff','center',
    '900','Verdana,sans-serif');
  rr(c,W/2-430,660,860,27,13);c.fillStyle='rgba(12,8,38,.72)';c.fill();
  c.strokeStyle='rgba(255,217,122,.45)';c.lineWidth=1.2;c.stroke();
  txt(c,'Click unit → blue tiles move → red tiles strike · 1-4 abilities · Space end turn · first click starts the music',
    W/2,674,14,'#e8dfc8','center','700','Verdana,sans-serif');
  specStrip(c);grain(c);
}
function _drawTitleBase(c,G){
  const t=0;
  // dedicated sky (not the shared backdrop: its corner eclipse would
  // double the giant centre eclipse). Gradient dusk, star/ember
  // field, two mountain layers, castle silhouettes at the edges.
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#2b2a72');sky.addColorStop(.42,'#5e3a9e');
  sky.addColorStop(.72,'#c85a72');sky.addColorStop(1,'#3a2a5e');
  c.fillStyle=sky;c.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){const x=(i*173)%W,y=(i*97)%430;
    c.globalAlpha=.3+.55*Math.abs(Math.sin(t*2.2+i*1.7));
    c.fillStyle=i%4?'#ffe9b8':'#ffb35c';
    c.beginPath();c.arc(x,y,i%5?1.7:2.6,0,7);c.fill();}
  c.globalAlpha=1;
  for(const[col,base,amp]of[['#4a4a9e',330,58],['#33336e',420,76]]){
    c.beginPath();c.moveTo(0,H);
    for(let x=0;x<=W;x+=40)
      c.lineTo(x,base-Math.abs(Math.sin(x*.008+base))*amp-Math.sin(x*.02)*14);
    c.lineTo(W,H);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,220,170,.45)';c.lineWidth=2;c.stroke();}
  c.fillStyle='#1d1a4a';
  for(const[bx,bw,bh]of[[36,64,210],[118,42,150],[1176,44,160],[1232,34,116]]){
    c.fillRect(bx,560-bh,bw,bh);
    for(let i=0;i<bw;i+=14)c.fillRect(bx+i,548-bh,8,14);
    c.beginPath();c.moveTo(bx-4,548-bh);c.lineTo(bx+bw/2,500-bh);
    c.lineTo(bx+bw+4,548-bh);c.fill();
    c.fillStyle='rgba(255,190,90,.92)';
    for(let wy=560-bh+28;wy<540;wy+=36)c.fillRect(bx+bw/2-3,wy,6,9);
    c.fillStyle='#1d1a4a';}
  // giant eclipse centre stage, corona slowly rotating
  const ex=W/2,ey=330;
  const halo=c.createRadialGradient(ex,ey,30,ex,ey,330);
  halo.addColorStop(0,'rgba(255,232,170,.95)');
  halo.addColorStop(.38,'rgba(255,165,75,.42)');
  halo.addColorStop(1,'rgba(255,120,50,0)');
  c.fillStyle=halo;c.fillRect(ex-340,ey-340,680,680);
  const sunG=c.createRadialGradient(ex-42,ey-52,14,ex,ey,132);
  sunG.addColorStop(0,'#fff6da');sunG.addColorStop(.55,'#ffd97a');
  sunG.addColorStop(1,'#e89a3c');
  c.beginPath();c.arc(ex,ey,128,0,7);c.fillStyle=sunG;c.fill();
  c.beginPath();c.arc(ex-54,ey-26,118,0,7);
  c.fillStyle='#3a2a72';c.fill();
  c.beginPath();c.arc(ex,ey,128,0,7);
  c.strokeStyle='#fff3d0';c.lineWidth=5;c.stroke();
  c.beginPath();c.arc(ex+66,ey-66,17,0,7);
  c.fillStyle='#ffffff';c.fill();
  // arena terrace: perspective stone field, grid lines, shade band
  c.save();c.beginPath();
  c.moveTo(120,652);c.lineTo(330,452);c.lineTo(950,452);c.lineTo(1160,652);
  c.closePath();c.clip();
  const tg=c.createLinearGradient(0,452,0,652);
  tg.addColorStop(0,'#4a7a52');tg.addColorStop(.5,'#38684a');
  tg.addColorStop(1,'#22452f');
  c.fillStyle=tg;c.fillRect(0,452,W,200);
  // checker of meadow slabs in perspective rows
  for(let r=0;r<5;r++){const y0=452+r*40;
    for(let i=0;i<12;i++){if((i+r)%2)continue;
      c.fillStyle='rgba(255,250,200,.10)';
      const spread=330-(y0-452)*1.05;
      c.fillRect(spread+i*(W-2*spread)/12,y0,(W-2*spread)/12,40);}}
  c.strokeStyle='rgba(16,26,20,.55)';c.lineWidth=2;
  for(let r=0;r<=5;r++){c.beginPath();
    c.moveTo(330-r*42,452+r*40);c.lineTo(950+r*42,452+r*40);c.stroke();}
  for(let i=0;i<=10;i++){c.beginPath();
    c.moveTo(330+i*62,452);c.lineTo(120+i*104,652);c.stroke();}
  // the shade band itself, diagonal across the terrace, pulsing
  c.globalAlpha=.62+.13*Math.sin(t*2.6);
  const bg2=c.createLinearGradient(520,452,880,652);
  bg2.addColorStop(0,'#d8b4fe');bg2.addColorStop(.55,'#8b3fe0');
  bg2.addColorStop(1,'#5e28a8');
  c.fillStyle=bg2;c.beginPath();
  c.moveTo(560,452);c.lineTo(760,452);c.lineTo(980,652);c.lineTo(720,652);
  c.closePath();c.fill();c.globalAlpha=1;
  c.strokeStyle='rgba(243,233,255,.9)';c.lineWidth=3;
  c.beginPath();c.moveTo(560,452);c.lineTo(720,652);
  c.moveTo(760,452);c.lineTo(980,652);c.stroke();
  c.restore();
  // terrace rim + corner torches
  c.beginPath();c.moveTo(120,652);c.lineTo(330,452);c.lineTo(950,452);
  c.lineTo(1160,652);c.closePath();
  c.strokeStyle='#ffd97a';c.lineWidth=3.4;c.stroke();
  c.strokeStyle='rgba(255,246,220,.6)';c.lineWidth=1.4;
  c.beginPath();c.moveTo(132,644);c.lineTo(338,460);c.lineTo(942,460);
  c.lineTo(1148,644);c.stroke();
  // title treatment over the eclipse
  eclipseEmblem(c,W/2,40,21);
  rr(c,W/2-272,66,544,30,15);c.fillStyle='rgba(12,8,38,.6)';c.fill();
  c.strokeStyle='rgba(255,217,122,.65)';c.lineWidth=1.4;c.stroke();
  txt(c,'THE ECLIPSE MOVES · STRIKE FROM ITS SHADOW',W/2,82,15,'#ffe6b0',
    'center','900','Verdana,sans-serif');
  displayText(c,'SHADEFALL',W/2,140,96);
  c.fillStyle='#ffd97a';
  c.fillRect(W/2-342,182,204,3);c.fillRect(W/2+138,182,204,3);
  for(const dx of[-354,354]){c.save();c.translate(W/2+dx,183.5);
    c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore();}
  displayText(c,'C O M M A N D',W/2,184,34,'center',
    ['#ffffff','#f3e9d2','#c9b48a']);
  // twist strip + depth chips: the system and its size, one glance
  panel(c,330,212,620,44,'#3a2470','#d8b4fe');
  txt(c,'Every round the shadow slides. Stand in shade: DMG ×2 · CRIT 50%.',
    W/2,235,16.5,'#f3e9ff','center','800','Verdana,sans-serif');
  const chips=[`${SPEC.forms} UNIT FORMS`,`${SPEC.abilities} ABILITIES`,
    `${SPEC.foes} FOES`,`${SPEC.bosses} BOSSES`,`${SPEC.battles} BATTLES`,
    `${SPEC.relics} RELICS`];
  chips.forEach((s,i)=>{const x=252+i*132;
    rr(c,x,264,124,30,9);c.fillStyle='rgba(20,16,52,.92)';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,246,220,.28)';c.fillRect(x+8,266,108,2);
    txt(c,s,x+62,280,12.5,'#ffe6b0','center','900','Verdana,sans-serif');});
}
function turnOrder(c,G,t){
  const st=G.battle;
  const ox=BOARD==='iso'?462:716,oy=BOARD==='iso'?14:54;
  slabBar(c,ox,oy,548,42,'#232c58','#1c2450');
  txt(c,'TURN',ox+21,oy+14,10,'#ffd97a','center','900','Verdana,sans-serif');
  txt(c,'ORDER',ox+21,oy+30,10,'#cdbcf5','center','900','Verdana,sans-serif');
  c.fillStyle='rgba(255,217,122,.6)';c.fillRect(ox+40,oy+8,2,26);
  st.order.slice(0,10).forEach((uid,i)=>{
    const u=st.units.find(x=>x.uid===uid);if(!u)return;
    const x=ox+68+i*46,y=oy+21,cur=currentUnit(st)&&currentUnit(st).uid===uid;
    const shade=inShade(u.x,u.y,st.sunPhase);
    if(i>0){c.fillStyle='rgba(255,217,122,.55)';
      c.beginPath();c.moveTo(x-21,y-5);c.lineTo(x-16,y);c.lineTo(x-21,y+5);
      c.closePath();c.fill();}
    if(cur){const halo=c.createRadialGradient(x,y,4,x,y,24);
      halo.addColorStop(0,'rgba(255,217,122,.75)');
      halo.addColorStop(1,'rgba(255,217,122,0)');
      c.fillStyle=halo;c.fillRect(x-24,y-24,48,48);}
    c.beginPath();c.arc(x,y,cur?16:13.5,0,7);
    const pg=c.createLinearGradient(x,y-16,x,y+16);
    pg.addColorStop(0,u.side==='player'?'#2e6e4a':'#8a2c44');
    pg.addColorStop(1,u.side==='player'?'#173a28':'#481826');
    c.fillStyle=pg;c.fill();
    c.strokeStyle=cur?'#ffd97a':(shade?'#b79aff':'#7a86b0');
    c.lineWidth=cur?3.2:2.2;c.stroke();
    if(shade&&!cur){c.beginPath();c.arc(x,y,16,0,7);
      c.strokeStyle='rgba(183,154,255,.55)';c.lineWidth=1.4;c.stroke();}
    c.save();c.beginPath();c.arc(x,y,cur?14:12,0,7);c.clip();
    drawUnit(c,u,x,y+24,.42,t,{});c.restore();
    if(cur)txt(c,'▼',x,y-19,13,'#ffd97a','center','900');
    // speed chip, bottom-right of the portrait, never over the face
    c.beginPath();c.arc(x+12,y+12,7.5,0,7);
    c.fillStyle='#1c1448';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=1.2;c.stroke();
    txt(c,String(u.spd),x+12,y+12.5,9,'#ffe6b0','center','900',
      'Verdana,sans-serif');
    // V37 clean turn order: portrait + speed chip only (benchmark),
    // tiny name labels removed — unreadable at 640px anyway
    });
}
function leftRail(c,G){
  const st=G.battle;panel(c,12,108,192,426,'#161c30');
  txt(c,'ECLIPSE',108,130,15,'#cdbcf5','center','900','Verdana,sans-serif');
  txt(c,`ROUND ${st.round}`,108,154,20,'#ffd97a','center','900');
  txt(c,'SHADE SLIDES →',108,178,12,'#cfd8ea','center','700','Verdana,sans-serif');
  // sun track
  rr(c,30,192,156,14,7);c.fillStyle='#2c3350';c.fill();
  const fx=30+156*((st.sunPhase%16)/15);
  c.beginPath();c.arc(fx,199,10,0,7);c.fillStyle='#ffb35c';c.fill();
  c.beginPath();c.arc(fx-4,196,8,0,7);c.fillStyle='#232a4a';c.fill();
  txt(c,'IN SHADE: DMG ×2',108,226,13,'#b79aff','center','800','Verdana,sans-serif');
  txt(c,'CRIT 50%',108,246,13,'#b79aff','center','800','Verdana,sans-serif');
  c.fillStyle='rgba(201,162,77,.5)';c.fillRect(28,262,160,2);
  txt(c,'SQUAD',108,282,14,'#c9a24d','center','900','Verdana,sans-serif');
  st.units.filter(u=>u.side==='player').forEach((u,i)=>{
    const y=306+i*34;
    txt(c,u.name,26,y,13,u.alive?'#f3e9d2':'#6a7288','left','700','Verdana,sans-serif');
    hpBar(c,150,y,72,Math.max(0,u.hp),u.maxHp,'player');});
  txt(c,`KILLS ${st.kills} · SHADE KILLS ${st.shadeKills}`,108,486,12,'#8fe388','center','800','Verdana,sans-serif');
  txt(c,'BLUE move · RED strike',108,512,11,'#cfd8ea','center','700','Verdana,sans-serif');
}
function forecastPanel(c,G){
  const st=G.battle;panel(c,1020,108,246,426,'#161c30');
  const sel=G.selected,target=G.target;
  txt(c,'FORECAST',1143,130,16,'#c9a24d','center','900','Verdana,sans-serif');
  if(sel){
    fitTxt(c,sel.name.toUpperCase(),1143,158,224,21,'#ffd97a');
    txt(c,`${RANKS[sel.rank]} · HP ${sel.hp}/${sel.maxHp}`,1143,182,13,'#e8dfc8','center','700','Verdana,sans-serif');
    txt(c,`ATK ${sel.atk} DEF ${sel.def} SPD ${sel.spd} MOV ${sel.move} RNG ${sel.range}`,
      1143,204,12,'#cfd8ea','center','700','Verdana,sans-serif');
    txt(c,terrainAt(st,sel.x,sel.y).name.toUpperCase()+' '+terrainAt(st,sel.x,sel.y).label,
      1143,226,12,'#cfd8ea','center','700','Verdana,sans-serif');
    if(inShade(sel.x,sel.y,st.sunPhase))
      txt(c,'◆ IN SHADE — STRIKE ×2 ◆',1143,248,14,'#b79aff','center','900','Verdana,sans-serif');
  }
  if(sel&&target&&G.ability){
    const f=forecast(st,sel,target,G.ability);
    c.fillStyle='rgba(201,162,77,.5)';c.fillRect(1040,266,206,2);
    fitTxt(c,`${G.ability.name} → ${target.name}`,1143,288,224,15,'#f3e9d2');
    txt(c,`${f.dmg} DMG`,1143,324,38,f.shade?'#cdbcf5':'#ffb35c','center','900');
    txt(c,f.kill?'☠ LETHAL — TARGET FALLS':`TARGET HP ${target.hp} → ${target.hp-f.dmg}`,
      1143,358,14,f.kill?'#8fe388':'#e8dfc8','center','800','Verdana,sans-serif');
    txt(c,`CRIT ${f.crit}% · COVER −${f.cover} · HIGH +${f.high}`,
      1143,382,12,'#cfd8ea','center','700','Verdana,sans-serif');
    txt(c,`COUNTER ${f.counter}`,1143,402,12,'#cfd8ea','center','700','Verdana,sans-serif');
    txt(c,f.shade?'SHADE ×2 APPLIED':'MOVE INTO SHADE FOR ×2',1143,426,13,
      f.shade?'#b79aff':'#8a94b0','center','800','Verdana,sans-serif');
  }else{
    txt(c,'Select a unit, then a foe',1143,310,15,'#8a94b0','center','700','Verdana,sans-serif');
    txt(c,'to read the exact outcome.',1143,336,15,'#8a94b0','center','700','Verdana,sans-serif');
  }
  const foes=st.units.filter(u=>u.alive&&u.side==='enemy');
  c.fillStyle='rgba(201,162,77,.5)';c.fillRect(1040,442,206,2);
  txt(c,'ENEMY INTENTS',1143,458,12,'#ff9a8a','center','900','Verdana,sans-serif');
  foes.slice(0,2).forEach((u,i)=>{
    fitTxt(c,u.name,1096,476+i*17,112,11,'#e8dfc8');
    txt(c,u.intent?`▲ ${u.intent.dmg}${u.intent.shade?' ◆':''}`:'—',
      1246,476+i*17,12,'#ffb35c','right','900','Verdana,sans-serif');});
  txt(c,`FORCE ${foes.length} · SHADE +2 NEXT`,1143,516,11,'#cdbcf5','center','800','Verdana,sans-serif');
}
function abilityBar(c,G,t){
  const sel=G.selected;panel(c,216,548,648,150,'#141a2e');
  if(!sel){txt(c,'—',540,620,20,'#8a94b0','center');return;}
  const abs=ABILITIES.filter(a=>a.cls===sel.cls);
  abs.forEach((ab,i)=>{
    const x=232+i*158,y=560,w=146,h=126;
    const active=G.ability&&G.ability.id===ab.id;
    panel(c,x,y,w,h,active?'#3a2c52':'#1d2438',active?'#b79aff':'#c9a24d');
    const cls=CLASSES.find(z=>z.id===sel.cls);
    c.fillStyle=`hsl(${cls?cls.hue:260} 65% 48%)`;c.fillRect(x+8,y+6,w-16,5);
    abilityIcon(c,x+w/2,y+38,26,ab.kind,cls?cls.hue:260);
    c.beginPath();c.arc(x+22,y+24,15,0,7);c.fillStyle='#ffb35c';c.fill();
    c.strokeStyle='#8a5a18';c.lineWidth=2;c.stroke();
    txt(c,String(ab.cost),x+22,y+24,16,'#241a08','center','900','Verdana,sans-serif');
    txt(c,String(i+1),x+w-16,y+24,13,'#8a94b0','center','800','Verdana,sans-serif');
    fitTxt(c,ab.name.toUpperCase(),x+w/2,y+76,w-14,15,'#ffd97a');
    txt(c,ab.kind==='heal'?`HEAL ${ab.power+6}`:ab.kind==='buff'?'+2 DEF':`${ab.power} PWR`,
      x+w/2,y+98,20,'#f3e9d2','center','900');
    const shadeOn=inShade(sel.x,sel.y,G.battle.sunPhase);
    txt(c,shadeOn&&['dmg','aoe','dot'].includes(ab.kind)
      ?`◆ ×2 → ${ab.power*2} PWR`
      :ab.kind.toUpperCase()+(ab.kind==='aoe'?' · SPLASH':ab.kind==='dot'?' · BURN+POISON':ab.kind==='debuff'?' · SLOW':''),
      x+w/2,y+116,11,shadeOn?'#cdbcf5':'#cfd8ea','center','800','Verdana,sans-serif');});
  panel(c,884,548,382,150,'#141a2e');
  txt(c,'PLAN THIS TURN',1075,570,15,'#c9a24d','center','900','Verdana,sans-serif');
  fitTxt(c,G.plan||'Move into shade, strike ×2,',1075,594,356,15,'#f3e9d2');
  fitTxt(c,G.plan2||'end turn before the shadow slides.',1075,616,356,15,'#f3e9d2');
  panel(c,958,632,234,52,'#5a2c1c','#ffb35c');
  txt(c,'END TURN  [SPACE]',1075,658,18,'#ffe6b0','center','900','Verdana,sans-serif');
}
// V11 terrain legend strip y554-578: every terrain PRESENT on this
// board, identity swatch + code chip + name + effect numbers, so the
// tile concept reads in the battle frame itself. Board base ends
// y552, legend 554-578, bottom panels 582-684: clean gaps, no overlap.
function terrainLegend(c,G){
  const st=G.battle;
  const present=TERRAINS.filter(z=>st.terrain.flat().includes(z.id));
  panel(c,16,552,1248,28,'#1c2248');
  const cw=Math.floor(1240/present.length);
  present.forEach((z,i)=>{
    const x=20+i*cw;
    c.fillStyle=`hsl(${z.col[0]} ${z.col[1]}% ${z.col[2]}%)`;
    rr(c,x,558,22,16,3);c.fill();
    c.strokeStyle='rgba(255,246,220,.8)';c.lineWidth=1.1;c.stroke();
    // V34: code + effect only, bigger — full names were unreadable
    // at feed width; the code chip on each tile matches this strip.
    fitTxt(c,`${z.code} ${z.label}`,
      x+26+(cw-30)/2,566,cw-32,13,'#f3e9d2');});
}
// Bottom strip zones: forecast 16-316 · abilities 332-964 · plan 980-1264,
// all y582-684, 16px clean gaps, legend strip above at y554-578.
function bottomStrip(c,G,t){
  const st=G.battle,sel=G.selected,target=G.target;
  panel(c,16,582,300,102,'#2a3568');
  if(sel){
    fitTxt(c,`FORECAST · ${sel.name.toUpperCase()}`,166,599,276,17,'#ffd97a');
    const selTer=terrainAt(st,sel.x,sel.y);
    fitTxt(c,`HP ${sel.hp}/${sel.maxHp} · ATK ${sel.atk} · DEF ${sel.def} · MOV ${sel.move} · RNG ${sel.range}`,
      166,617,282,13,'#e2e8ff');
  }
  if(sel&&target&&G.ability){
    const f=forecast(st,sel,target,G.ability);
    // V34 one big headline line, readable at 640px feed width:
    // DMG + outcome first, exact terms short below it.
    fitTxt(c,`${f.dmg} DMG${f.kill?' → FALLS ☠':` → HP ${Math.max(0,target.hp-f.dmg)}`}`,
      166,643,282,31,f.shade?'#e2d4ff':'#ffb35c');
    fitTxt(c,`${G.ability.power} PWR +${sel.atk} ATK −${target.def} DEF${f.cover?` −${f.cover} COVER`:''}${f.high?` +${f.high} HIGH`:''}${f.shade?' · ×2 SHADE':''} = ${f.dmg}`,
      166,663,282,14.5,'#e2e8ff');
    fitTxt(c,`CRIT ${f.crit}%${target.intent
      ?` · INTENT ${target.intent.ability} ▲${target.intent.dmg}`:''}`,
      166,679,282,13.5,'#ffb8a8');
  }else txt(c,'Select a unit, then a foe',166,640,14,'#aab6d8','center','700','Verdana,sans-serif');
  panel(c,332,582,632,102,'#232c58');
  if(sel){
    const abs=ABILITIES.filter(a=>a.cls===sel.cls);
    const cls=CLASSES.find(z=>z.id===sel.cls);
    const shadeOn=inShade(sel.x,sel.y,st.sunPhase);
    abs.forEach((ab,i)=>{
      const x=344+i*154,y=590,w=142,h=86;
      const active=G.ability&&G.ability.id===ab.id;
      panel(c,x,y,w,h,active?'#5e3a9e':'#2f3a78',active?'#d8b4fe':'#ffd97a');
      c.fillStyle=`hsl(${cls?cls.hue:260} 90% 62%)`;c.fillRect(x+8,y+5,w-16,5);
      abilityIcon(c,x+w/2,y+26,21,ab.kind,cls?cls.hue:260);
      c.beginPath();c.arc(x+20,y+20,12,0,7);c.fillStyle='#ffb35c';c.fill();
      c.strokeStyle='#8a5a18';c.lineWidth=2;c.stroke();
      txt(c,String(ab.cost),x+20,y+20,13,'#241a08','center','900','Verdana,sans-serif');
      txt(c,String(i+1),x+w-15,y+20,12,'#cdd6f4','center','800','Verdana,sans-serif');
      fitTxt(c,ab.name.toUpperCase(),x+w/2,y+53,w-12,15,'#ffd97a');
      txt(c,ab.kind==='heal'?`HEAL ${ab.power+6}`:ab.kind==='buff'?'+2 DEF':`${ab.power} PWR`,
        x+w/2,y+68,18,'#ffffff','center','900');
      txt(c,shadeOn&&['dmg','aoe','dot'].includes(ab.kind)
        ?`◆ ×2 → ${ab.power*2} PWR`
        :ab.kind.toUpperCase()+(ab.kind==='aoe'?' · SPLASH':ab.kind==='dot'?' · BURN':ab.kind==='debuff'?' · SLOW':''),
        x+w/2,y+80,11,shadeOn?'#e2d4ff':'#cdd6f4','center','800','Verdana,sans-serif');});
  }
  panel(c,980,582,284,102,'#2a3568');
  txt(c,'PLAN THIS TURN',1122,598,15,'#ffd97a','center','900','Verdana,sans-serif');
  fitTxt(c,G.plan||'Move into shade, strike ×2,',1122,620,260,16,'#ffffff');
  fitTxt(c,G.plan2||'end turn before the shadow slides.',1122,641,260,16,'#e2d4ff');
  // V34: log line dropped — it crowded the END TURN button and was
  // unreadable at feed width; plan + forecast carry the frame.
  panel(c,1012,654,220,26,'#8a3a1c','#ffb35c');
  txt(c,'END TURN  [SPACE]',1122,667,15,'#ffe6b0','center','900','Verdana,sans-serif');
}
// The valley the battle sits in: iso ground runs past every frame edge,
// a river and a war-road cross it, trees/rocks/crystals dress the land
// outside the playable grid. The grid is a marked field in a world,
// not a board floating over scenery.
function drawValley(c,G,t,comp){
  const st=G.battle;
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  if(comp==='c'){
    // full-width stone terrace: trapezoid platform, steps, pillars
    const tg=c.createLinearGradient(0,140,0,552);
    tg.addColorStop(0,'#4a4a86');tg.addColorStop(1,'#2c2a5e');
    c.beginPath();c.moveTo(210,150);c.lineTo(1070,150);c.lineTo(1280,552);
    c.lineTo(0,552);c.closePath();c.fillStyle=tg;c.fill();
    c.strokeStyle='rgba(255,217,122,.55)';c.lineWidth=2;
    for(let i=0;i<7;i++){const y=196+i*52,f=(y-150)/402;
      c.beginPath();c.moveTo(210-210*f,y);c.lineTo(1070+210*f,y);c.stroke();}
    for(const px of[86,1150]){ // pillars with banners
      c.fillStyle='#3a3878';c.fillRect(px,190,44,330);
      c.fillStyle='#54499e';c.fillRect(px,190,14,330);
      c.fillStyle='#ffd97a';c.fillRect(px-6,178,56,16);c.fillRect(px-6,514,56,16);
      c.fillStyle=px<640?'#7a2c8f':'#2c5a8f';
      c.beginPath();c.moveTo(px+8,206);c.lineTo(px+36,206);c.lineTo(px+36,300);
      c.lineTo(px+22,282);c.lineTo(px+8,300);c.closePath();c.fill();
      c.beginPath();c.arc(px+22,238,11,0,7);c.fillStyle='#ffd97a';c.fill();
      c.beginPath();c.arc(px+16,234,10,0,7);c.fillStyle='#3a2a6e';c.fill();}}
  // surrounding land tiles (deterministic), darker than the field
  const pool=['plain','plain','plain','forest','grove','plain','hill','plain','forest','plain'];
  for(let s=-12;s<GW+GH+12;s++)for(let gx=-8;gx<GW+8;gx++){const gy=s-gx;
    if(gy<-6||gy>=GH+6)continue;
    if(gx>=0&&gx<GW&&gy>=0&&gy<GH)continue;
    const[cx,cy]=iso(gx,gy);
    if(cx<-80||cx>W+80||cy<70||cy>590)continue;
    const h=Math.abs((gx*73856093)^(gy*19349663))%pool.length;
    isoTile(c,cx,cy,TW,TH,comp==='c'?'fort':pool[h],false,null);}
  // dusk wash over the wilds so the playable field reads first
  c.fillStyle=comp==='c'?'rgba(30,24,80,.34)':'rgba(24,18,66,.58)';
  c.fillRect(0,104,W,448);
  if(comp!=='c'){
    // river along the south-west, war-road crossing east-west
    c.strokeStyle='rgba(70,170,240,.85)';c.lineCap='round';
    for(const[wd,col]of[[26,'rgba(46,120,210,.9)'],[16,'rgba(110,205,255,.95)']]){
      c.lineWidth=wd;c.strokeStyle=col;c.beginPath();
      c.moveTo(-30,470);c.quadraticCurveTo(300,540,620,512);
      c.quadraticCurveTo(950,484,1310,540);c.stroke();}
    c.strokeStyle='rgba(240,220,180,.5)';c.lineWidth=3;
    c.beginPath();c.moveTo(-30,458);c.quadraticCurveTo(300,528,620,500);
    c.quadraticCurveTo(950,472,1310,528);c.stroke();
    // scattered dressing: pines, rocks, crystals, torches
    for(let i=0;i<46;i++){
      const x=(i*271)%1280,y=150+((i*167)%380);
      const[gx,gy]=[(x-OX)/(TW/2),0];
      // keep dressing off the playable diamond
      const u=(x-OX)/(TW/2),v=(y-OY)/(TH/2);
      const pgx=(u+v)/2,pgy=(v-u)/2;
      if(pgx>-1.4&&pgx<GW+.4&&pgy>-1.4&&pgy<GH+.4)continue;
      if(i%3===0){c.fillStyle='#2c1e12';c.fillRect(x-2,y-8,5,10);
        c.beginPath();c.moveTo(x,y-52);c.lineTo(x+17,y-6);c.lineTo(x-17,y-6);
        c.closePath();c.fillStyle=i%2?'#1e7a4e':'#27955e';c.fill();
        c.beginPath();c.moveTo(x,y-52);c.lineTo(x+17,y-6);c.lineTo(x,y-6);
        c.closePath();c.fillStyle='rgba(255,240,200,.18)';c.fill();}
      else if(i%3===1){c.beginPath();c.moveTo(x-16,y);c.lineTo(x-6,y-20);
        c.lineTo(x+8,y-26);c.lineTo(x+18,y);c.closePath();
        c.fillStyle='#5a5a96';c.fill();
        c.beginPath();c.moveTo(x-6,y-20);c.lineTo(x+8,y-26);c.lineTo(x+4,y);
        c.lineTo(x-8,y);c.closePath();c.fillStyle='rgba(255,240,200,.22)';c.fill();}
      else{c.beginPath();c.moveTo(x-7,y);c.lineTo(x,y-34);c.lineTo(x+7,y);
        c.closePath();c.fillStyle='rgba(150,220,255,.9)';c.fill();
        c.strokeStyle='#4a90c8';c.lineWidth=1.6;c.stroke();}}}
  c.restore();
}
// Square/perspective cell: one meadow-stone family, terrain by props and
// tint, hard readable grid lines. Never a rainbow checkerboard.
const _sqCache={};
export function squareTile(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
  const key=[BOARD,terrain,shade?1:0,highlight||'',gx,gy,cw,ch].join('|');
  // V21: cache canvas wider than the cell — the old cw+4 clipped the
  // east face, cast shadow and prop edges, which read as torn tiles.
  if(!_sqCache[key]){const[off,oc]=mkCanvas(cw+40,ch+64);
    oc.translate(-(cx-cw/2)+20,-(cy-ch/2)+54);
    _squareTileRaw(oc,gx,gy,terrain,shade,highlight);
    _sqCache[key]=off;}
  c.drawImage(_sqCache[key],cx-cw/2-20,cy-ch/2-54,cw+40,ch+64);}
// V22 true iso diamond tile: identity colour + pattern + code chip
// (same language as the square tile), SW/SE extruded faces by lift,
// props standing on the raised top, shade wash inside the diamond.
const _diaCache={};
export function diamondTile(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy);
  const key=[terrain,shade?1:0,highlight||'',gx,gy].join('|');
  if(!_diaCache[key]){const[off,oc]=mkCanvas(TW+16,TH+86);
    oc.translate(-cx+TW/2+8,-cy+62);
    _diamondTileRaw(oc,gx,gy,terrain,shade,highlight);
    _diaCache[key]=off;}
  c.drawImage(_diaCache[key],cx-TW/2-8,cy-62,TW+16,TH+86);}
function _diamondTileRaw(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),lift=liftOf(terrain),top=cy-lift;
  let seed=(gx*73856093)^(gy*19349663)^(terrain.length*83492791);
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const ter=TERRAINS.find(z=>z.id===terrain)||TERRAINS[0];
  // V38 one meadow palette (Akmal: v37 jelek, jauh dari TRADEBLADE):
  // every terrain is a shade of the same grass, water the only blue,
  // stone/path warm neutrals. No rainbow checkerboard.
  const MEADOW={plain:[104,42,52],forest:[128,38,40],grove:[122,40,46],
    hill:[92,40,54],thorn:[116,36,44],shrine:[84,38,56],spire:[96,34,50],
    fort:[70,14,52],ruin:[42,26,54],bridge:[36,34,52],water:[198,52,52],
    ice:[196,44,66],crystal:[168,34,52],ember:[30,36,44],lava:[24,42,40],
    ash:[90,14,50]};
  const[base,bsat,bl]=MEADOW[terrain]||[104,42,52];
  const N=[cx,top-TH/2],E=[cx+TW/2,top],S=[cx,top+TH/2],Wv=[cx-TW/2,top];
  const depth=lift+10;
  // cast shadow down-left on the ground plane
  c.fillStyle='rgba(8,18,14,.30)';
  c.beginPath();c.moveTo(Wv[0]-5,cy+8);c.lineTo(S[0]-5,cy+TH/2+8);
  c.lineTo(E[0]-5,cy+8);c.lineTo(cx-5,cy-TH/2+14);c.closePath();c.fill();
  // SW face (lit) and SE face (shaded): one eclipse light upper-right
  const face=(a,b,l0,l1)=>{const g=c.createLinearGradient(a[0],a[1],a[0],a[1]+depth);
    // earth sides, same soil under every tile (benchmark board slab)
    g.addColorStop(0,l0<20?'#7a5636':'#5e4028');
    g.addColorStop(1,l0<20?'#5e4028':'#42301e');
    c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);
    c.lineTo(b[0],b[1]+depth);c.lineTo(a[0],a[1]+depth);c.closePath();
    c.fillStyle=g;c.fill();
    c.strokeStyle='rgba(10,12,20,.55)';c.lineWidth=1.2;c.stroke();
    c.strokeStyle='rgba(255,240,210,.18)';c.lineWidth=1.1;
    for(let i=1;i<3;i++){const f=depth*i/3;
      c.beginPath();c.moveTo(a[0]+3,a[1]+f);
      c.lineTo(b[0]-3,b[1]+f);c.stroke();}};
  face(Wv,S,18,32);face(S,E,27,40);
  // top face
  const lv=bl+((gx+gy)%2?1.6:-1.6);
  const g=c.createLinearGradient(cx-TW/2,top-TH/2,cx+TW/2,top+TH/2);
  g.addColorStop(0,`hsl(${base} ${bsat}% ${Math.min(92,lv+7)}%)`);
  g.addColorStop(.55,`hsl(${base} ${bsat}% ${lv}%)`);
  g.addColorStop(1,`hsl(${base} ${Math.max(6,bsat-6)}% ${Math.max(8,lv-9)}%)`);
  const dia=(inset=0)=>{c.beginPath();
    c.moveTo(N[0],N[1]+inset);c.lineTo(E[0]-inset*2,E[1]);
    c.lineTo(S[0],S[1]-inset);c.lineTo(Wv[0]+inset*2,Wv[1]);c.closePath();};
  dia();c.fillStyle=g;c.fill();
  c.save();dia();c.clip();c.globalAlpha=.16;
  tilePattern(c,cx-TW/2,top-TH/2,TW,TH,ter,rnd);c.globalAlpha=1;
  if(shade){c.fillStyle='rgba(109,40,217,.38)';
    c.fillRect(cx-TW/2,top-TH/2,TW,TH);
    const sg=c.createLinearGradient(cx-TW/2,top,cx+TW/2,top+TH/2);
    sg.addColorStop(0,'rgba(216,180,254,.16)');
    sg.addColorStop(1,'rgba(88,28,180,.06)');
    c.fillStyle=sg;c.fillRect(cx-TW/2,top-TH/2,TW,TH);}
  if(highlight){c.fillStyle=highlight;
    c.fillRect(cx-TW/2,top-TH/2,TW,TH);}
  c.restore();
  c.strokeStyle=shade?'rgba(243,233,255,.95)':'rgba(16,22,18,.85)';
  c.lineWidth=shade?2.6:2;dia();c.stroke();
  c.strokeStyle='rgba(255,248,224,.55)';c.lineWidth=1.6;c.lineCap='round';
  c.beginPath();c.moveTo(Wv[0]+2,Wv[1]);c.lineTo(N[0],N[1]+1);
  c.lineTo(E[0]-2,E[1]);c.stroke();
  if(highlight){c.strokeStyle='rgba(255,255,255,.98)';c.lineWidth=3;
    dia(2.5);c.stroke();}
  if(false){ // V37 clean iso: no code chips on tiles, legend below
    rr(c,cx+TW/2-30,top-9,25,15,4);c.fillStyle='rgba(14,16,38,.82)';c.fill();
    c.strokeStyle='rgba(255,246,220,.75)';c.lineWidth=1.1;c.stroke();
    txt(c,ter.code,cx+TW/2-17.5,top-1.5,10,'#fff3d0','center','900',
      'Verdana,sans-serif');}
  // props on the raised top, small and behind the unit anchor
  c.save();c.translate(cx-30,top+5);c.scale(.30,.30);
  c.beginPath();c.ellipse(-8,3,28,6.4,-.1,0,7);
  c.fillStyle='rgba(10,16,14,.38)';c.fill();
  if(terrain==='forest'||terrain==='grove'){
    for(const[ox,s]of[[-24,.9],[0,1.15],[24,.85]]){
      c.fillStyle='#3a2a18';c.fillRect(ox-2.4*s,-9*s,5.4*s,11*s);
      for(let tier=0;tier<3;tier++){const tw2=(16-tier*3.6)*s,
          tyy=(-8-tier*11)*s,thh=19*s;
        c.beginPath();c.moveTo(ox,tyy-thh);c.lineTo(ox+tw2,tyy);
        c.lineTo(ox-tw2,tyy);c.closePath();
        c.fillStyle=terrain==='grove'?'#2fae6e':'#1e7a46';c.fill();
        c.beginPath();c.moveTo(ox,tyy-thh);c.lineTo(ox+tw2,tyy);
        c.lineTo(ox,tyy);c.closePath();
        c.fillStyle='rgba(255,240,200,.24)';c.fill();}}}
  else if(terrain==='fort'||terrain==='ruin'){
    c.fillStyle=terrain==='fort'?'#7e90c8':'#c8a068';
    c.fillRect(-24,-28,48,28);
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-24,-28,14,28);
    c.fillStyle='rgba(10,14,34,.30)';c.fillRect(12,-28,12,28);
    c.fillStyle='#39415e';
    for(let i=0;i<5;i++)c.fillRect(-24+i*10.4,-36,6.4,9);
    c.fillStyle='#141830';c.fillRect(-6,-16,12,16);}
  else if(terrain==='hill'||terrain==='spire'){
    c.beginPath();c.moveTo(-34,2);c.lineTo(0,-30);c.lineTo(34,2);
    c.closePath();c.fillStyle=terrain==='spire'?'#a87e3e':'#6e9e4e';c.fill();
    c.beginPath();c.moveTo(0,-30);c.lineTo(34,2);c.lineTo(0,2);
    c.closePath();c.fillStyle='rgba(255,240,200,.25)';c.fill();
    if(terrain==='spire'){c.beginPath();c.arc(0,-36,6,0,7);
      c.fillStyle='#ffd97a';c.fill();}}
  else if(terrain==='crystal'){
    for(const[ox,h]of[[-18,30],[0,44],[18,26]]){
      c.beginPath();c.moveTo(ox-8,2);c.lineTo(ox,2-h);c.lineTo(ox+8,2);
      c.closePath();c.fillStyle='rgba(150,220,255,.94)';c.fill();
      c.strokeStyle='#4a90c8';c.stroke();}}
  else if(terrain==='shrine'){
    c.fillStyle='#e8d9ae';c.fillRect(-4,-34,8,34);
    c.beginPath();c.arc(0,-40,9,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();}
  else if(terrain==='ember'||terrain==='lava'){
    c.fillStyle='rgba(58,20,8,.85)';
    c.beginPath();c.ellipse(0,-2,26,8,0,0,7);c.fill();
    for(let i=0;i<5;i++){const ox=-20+i*10;
      c.beginPath();c.moveTo(ox,0);
      c.quadraticCurveTo(ox+5,-18-(i%3)*6,ox+10,0);c.closePath();
      c.fillStyle=i%2?'#ff8a3c':'#ffc46b';c.fill();}}
  else if(terrain==='thorn'){
    c.strokeStyle='#2e5a34';c.lineWidth=3.4;c.lineCap='round';
    for(const ox of[-22,-6,12]){c.beginPath();c.moveTo(ox,2);
      c.quadraticCurveTo(ox+8,-18,ox-2,-30);c.stroke();
      c.fillStyle='#c23b4e';c.beginPath();c.arc(ox-2,-30,4,0,7);c.fill();}}
  else if(terrain==='plain'){
    for(let i=0;i<5;i++){const dx=-34+i*17,dy=(i%2)*5-2;
      c.strokeStyle='rgba(28,110,52,.9)';c.lineWidth=2;c.lineCap='round';
      for(let k=0;k<4;k++){c.beginPath();c.moveTo(dx+k*3,dy);
        c.quadraticCurveTo(dx+k*3+1.4,dy-7,dx+k*3+3.6,dy-12);c.stroke();}
      if(i%2){c.beginPath();c.arc(dx+8,dy-11,3,0,7);
        c.fillStyle=['#ff9ac2','#ffd97a','#f3e9ff'][i%3];c.fill();}}}
  c.restore();}
function _squareTileFlatV8(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
  const x=cx-cw/2,y=cy-ch/2;
  const base=terrain==='water'||terrain==='ice'?202:
    terrain==='fort'||terrain==='ruin'||terrain==='bridge'?222:
    terrain==='ember'||terrain==='lava'||terrain==='ash'?26:
    terrain==='crystal'?190:terrain==='shrine'||terrain==='spire'?46:104;
  const checker=(gx+gy)%2;
  const g=c.createLinearGradient(x,y,x,y+ch);
  const sat=base===104?46:34;
  g.addColorStop(0,`hsl(${base} ${sat}% ${checker?54:58}%)`);
  g.addColorStop(1,`hsl(${base} ${sat-4}% ${checker?42:46}%)`);
  c.beginPath();
  if(BOARD==='persp'){const inset=(cellSize(Math.max(0,gy-1))[0]-cw)/2;
    c.moveTo(x-inset*.4,y);c.lineTo(x+cw+inset*.4,y);
    c.lineTo(x+cw,y+ch);c.lineTo(x,y+ch);}
  else c.rect(x,y,cw,ch);
  c.closePath();c.fillStyle=g;c.fill();
  if(shade){c.fillStyle='rgba(109,40,217,.58)';c.fill();}
  c.strokeStyle=shade?'rgba(233,213,255,.95)':'rgba(24,34,28,.55)';
  c.lineWidth=shade?2.2:1.4;c.stroke();
  if(highlight){c.fillStyle=highlight;c.fill();
    c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.4;c.stroke();}
  // ground texture flecks, deterministic per cell
  c.fillStyle='rgba(255,255,230,.16)';
  for(let i=0;i<4;i++){const fx=x+12+((gx*37+gy*17+i*29)%(cw-24)),
    fy=y+8+((gx*13+gy*31+i*11)%(ch-16));c.fillRect(fx,fy,5,2);}
  // terrain props with mass, sitting in the cell
  c.save();c.translate(cx,cy+ch*.30);c.scale(.85,.85);
  if(terrain==='forest'||terrain==='grove'){
    for(const[ox,s]of[[-24,.9],[0,1.15],[24,.85]]){
      c.fillStyle='#3a2a18';c.fillRect(ox-2,-7*s,5,9*s);
      c.beginPath();c.moveTo(ox,-38*s);c.lineTo(ox+15*s,-6*s);
      c.lineTo(ox-15*s,-6*s);c.closePath();
      c.fillStyle=terrain==='grove'?'#2fae6e':'#1e7a46';c.fill();
      c.beginPath();c.moveTo(ox,-38*s);c.lineTo(ox+15*s,-6*s);
      c.lineTo(ox,-6*s);c.closePath();
      c.fillStyle='rgba(255,240,200,.2)';c.fill();}}
  else if(terrain==='ruin'){
    // broken sandstone columns + fallen lintel: never the fort silhouette
    for(const[px,ph]of[[-24,34],[-6,22],[14,40]]){
      c.fillStyle='#c8a068';c.fillRect(px,-ph,10,ph);
      c.fillStyle='rgba(255,240,200,.45)';c.fillRect(px,-ph,3.4,ph);
      c.fillStyle='rgba(90,52,20,.45)';c.fillRect(px+6.6,-ph,3.4,ph);
      c.strokeStyle='rgba(90,52,20,.6)';c.lineWidth=1.3;
      for(let ly=-ph+8;ly<0;ly+=9){c.beginPath();
        c.moveTo(px,ly);c.lineTo(px+10,ly);c.stroke();}
      c.beginPath();c.moveTo(px,-ph);c.lineTo(px+4,-ph-5);
      c.lineTo(px+10,-ph);c.closePath();c.fillStyle='#a87e4e';c.fill();}
    c.save();c.translate(16,-4);c.rotate(.16);
    c.fillStyle='#b89058';c.fillRect(-20,-5,40,9);
    c.fillStyle='rgba(255,240,200,.4)';c.fillRect(-20,-5,40,2.6);c.restore();
    c.fillStyle='rgba(70,140,70,.8)';
    for(const gx of[-28,2,26]){c.beginPath();
      c.ellipse(gx,-2,7,3,0,0,7);c.fill();}}
  else if(terrain==='fort'){
    c.fillStyle='#7e90c8';c.fillRect(-26,-30,52,30);
    c.fillStyle='rgba(255,255,255,.2)';c.fillRect(-26,-30,16,30);
    c.fillStyle='#39415e';for(let i=0;i<5;i++)c.fillRect(-26+i*11,-38,7,9);
    c.fillStyle='#141830';c.fillRect(-6,-18,12,18);
    c.strokeStyle='#ffd97a';c.lineWidth=1.6;c.strokeRect(-26,-30,52,30);}
  else if(terrain==='hill'||terrain==='spire'){
    c.beginPath();c.moveTo(-34,2);c.lineTo(0,-30);c.lineTo(34,2);
    c.closePath();c.fillStyle=terrain==='spire'?'#a87e3e':'#6e9e4e';c.fill();
    c.beginPath();c.moveTo(0,-30);c.lineTo(34,2);c.lineTo(0,2);
    c.closePath();c.fillStyle='rgba(255,240,200,.25)';c.fill();
    if(terrain==='spire'){c.beginPath();c.arc(0,-36,6,0,7);
      c.fillStyle='#ffd97a';c.fill();}}
  else if(terrain==='water'||terrain==='ice'){
    c.strokeStyle='rgba(220,245,255,.9)';c.lineWidth=2.4;
    for(const oy of[-14,-2]){c.beginPath();c.moveTo(-30,oy);
      c.quadraticCurveTo(-12,oy-6,4,oy);
      c.quadraticCurveTo(20,oy+6,32,oy);c.stroke();}}
  else if(terrain==='ember'||terrain==='lava'){
    c.fillStyle='rgba(58,20,8,.85)';
    c.beginPath();c.ellipse(0,-2,26,8,0,0,7);c.fill();
    for(let i=0;i<5;i++){const ox=-20+i*10;
      c.beginPath();c.moveTo(ox,0);
      c.quadraticCurveTo(ox+5,-18-(i%3)*6,ox+10,0);c.closePath();
      c.fillStyle=i%2?'#ff8a3c':'#ffc46b';c.fill();}}
  else if(terrain==='crystal'){
    for(const[ox,h]of[[-18,30],[0,44],[18,26]]){
      c.beginPath();c.moveTo(ox-8,2);c.lineTo(ox,2-h);c.lineTo(ox+8,2);
      c.closePath();c.fillStyle='rgba(150,220,255,.94)';c.fill();
      c.strokeStyle='#4a90c8';c.stroke();}}
  else if(terrain==='shrine'){
    c.fillStyle='#e8d9ae';c.fillRect(-4,-34,8,34);
    c.beginPath();c.arc(0,-40,9,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();}
  else if(terrain==='thorn'){
    c.strokeStyle='#2e5a34';c.lineWidth=3.4;
    for(const ox of[-22,-6,12]){c.beginPath();c.moveTo(ox,2);
      c.quadraticCurveTo(ox+8,-18,ox-2,-30);c.stroke();
      c.fillStyle='#c23b4e';c.beginPath();c.arc(ox-2,-30,4,0,7);c.fill();}}
  else if(terrain==='ash'){
    c.fillStyle='rgba(60,50,55,.85)';
    c.beginPath();c.ellipse(0,-4,30,10,0,0,7);c.fill();
    c.fillStyle='#ff8a3c';
    for(const ox of[-16,0,16]){c.beginPath();c.arc(ox,-7,3,0,7);c.fill();}}
  else if(terrain==='bridge'){
    c.strokeStyle='#b79aff';c.lineWidth=4;
    c.beginPath();c.moveTo(-36,2);c.quadraticCurveTo(0,-24,36,2);c.stroke();
    c.strokeStyle='rgba(230,210,255,.85)';c.lineWidth=2;
    for(const ox of[-24,-8,8,24]){c.beginPath();
      c.moveTo(ox,-2);c.lineTo(ox,-14);c.stroke();}}
  c.restore();}
// V11 regular surface pattern per terrain: one consistent motif,
// seeded variation only in phase/offset, never random scatter. The
// motif + identity colour + code chip make each terrain read at a
// glance (and at 384px) without the legend; legend confirms effects.
export function tilePattern(c,x,ty,cw,ch,ter,rnd){
  const pat=ter.pat,ph=(rnd()*8)|0;
  c.lineCap='round';
  if(pat==='mow'){ // plain: mown meadow stripes
    for(let i=-2;i<7;i++){c.fillStyle=i%2?'rgba(255,250,200,.13)':'rgba(30,80,30,.13)';
      c.save();c.translate(x+i*22,ty);c.transform(1,0,-.5,1,0,0);
      c.fillRect(0,0,11,ch);c.restore();}}
  else if(pat==='pines'){ // forest: dark needle rows
    c.strokeStyle='rgba(8,40,24,.55)';c.lineWidth=2;
    for(let r=0;r<3;r++)for(let i=0;i<6;i++){const px=x+8+i*17+(r%2)*8,
        py=ty+12+r*15;
      c.beginPath();c.moveTo(px-6,py);c.lineTo(px,py-8);c.lineTo(px+6,py);c.stroke();}}
  else if(pat==='contour'){ // hill: contour arcs
    c.strokeStyle='rgba(90,70,20,.5)';c.lineWidth=2;
    for(let i=0;i<4;i++){c.beginPath();
      c.ellipse(x+cw/2,ty+ch+6,16+i*17,7+i*7,0,Math.PI,2*Math.PI);c.stroke();}}
  else if(pat==='brick'){ // fort: coursed brick grid
    c.strokeStyle='rgba(16,20,44,.55)';c.lineWidth=1.8;
    for(let r=0;r<=3;r++){c.beginPath();c.moveTo(x,ty+r*ch/3);
      c.lineTo(x+cw,ty+r*ch/3);c.stroke();
      for(let i=0;i<4;i++){const px=x+((i+(r%2)*.5)*cw/4);
        c.beginPath();c.moveTo(px,ty+r*ch/3);
        c.lineTo(px,ty+(r+1)*ch/3);c.stroke();}}}
  else if(pat==='waves'){ // water: three regular wave rows
    c.strokeStyle='rgba(225,248,255,.85)';c.lineWidth=2.6;
    for(let r=0;r<3;r++){const py=ty+11+r*15;c.beginPath();
      for(let i=0;i<=4;i++){const px=x+4+i*(cw-8)/4;
        if(i===0)c.moveTo(px,py);
        else c.quadraticCurveTo(px-(cw-8)/8,py+(i%2?-6:6),px,py);}c.stroke();}}
  else if(pat==='cracks'){ // ruin: cracked sandstone slabs
    c.strokeStyle='rgba(90,52,20,.6)';c.lineWidth=2;
    c.beginPath();c.moveTo(x,ty+ch/2);c.lineTo(x+cw,ty+ch/2);
    c.moveTo(x+cw/2,ty);c.lineTo(x+cw/2,ty+ch);c.stroke();
    c.lineWidth=1.5;c.beginPath();
    c.moveTo(x+12+ph,ty+6);c.lineTo(x+30,ty+18);c.lineTo(x+24,ty+32);
    c.moveTo(x+cw-14,ty+10);c.lineTo(x+cw-32,ty+24);c.stroke();}
  else if(pat==='coals'){ // ember: dark crust, glowing coal dots in rows
    for(let r=0;r<3;r++)for(let i=0;i<5;i++){
      const px=x+11+i*20+(r%2)*9,py=ty+11+r*14;
      c.beginPath();c.arc(px,py,3.4,0,7);c.fillStyle='#ff8a3c';c.fill();
      c.beginPath();c.arc(px-1,py-1,1.5,0,7);c.fillStyle='#ffd97a';c.fill();}}
  else if(pat==='rays'){ // shrine: ivory sunburst rays
    c.strokeStyle='rgba(180,130,40,.55)';c.lineWidth=2.4;
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
      c.beginPath();c.moveTo(x+cw/2,ty+ch/2);
      c.lineTo(x+cw/2+Math.cos(a)*cw*.62,ty+ch/2+Math.sin(a)*ch*.85);c.stroke();}}
  else if(pat==='vines'){ // thorn: crosshatched vines + berries
    c.strokeStyle='rgba(24,60,26,.75)';c.lineWidth=2.6;
    for(let i=-2;i<6;i++){c.beginPath();c.moveTo(x+i*22,ty+ch);
      c.quadraticCurveTo(x+i*22+12,ty+ch/2,x+i*22+4,ty);c.stroke();
      c.beginPath();c.moveTo(x+i*22,ty);
      c.quadraticCurveTo(x+i*22+12,ty+ch/2,x+i*22+4,ty+ch);c.stroke();}
    c.fillStyle='#e5486c';
    for(let i=0;i<5;i++){c.beginPath();
      c.arc(x+14+i*19,ty+12+(i%2)*22,3.2,0,7);c.fill();}}
  else if(pat==='facets'){ // crystal: regular facet triangles
    for(let i=0;i<4;i++){const px=x+i*cw/4;
      c.beginPath();c.moveTo(px,ty+ch);c.lineTo(px+cw/8,ty+4);
      c.lineTo(px+cw/4,ty+ch);c.closePath();
      c.fillStyle=i%2?'rgba(255,255,255,.34)':'rgba(20,100,160,.26)';c.fill();
      c.strokeStyle='rgba(240,252,255,.65)';c.lineWidth=1.4;c.stroke();}}
  else if(pat==='ashdots'){ // ash: grey speckle rows + smoke
    c.fillStyle='rgba(240,238,244,.5)';
    for(let r=0;r<3;r++)for(let i=0;i<7;i++){c.beginPath();
      c.arc(x+8+i*15+(r%2)*7,ty+10+r*15,2.2,0,7);c.fill();}
    c.fillStyle='rgba(70,64,80,.35)';
    for(let i=0;i<3;i++){c.beginPath();
      c.ellipse(x+22+i*30,ty+13+(i%2)*18,13,5,0,0,7);c.fill();}}
  else if(pat==='planks'){ // bridge: horizontal deck planks
    for(let r=0;r<4;r++){c.fillStyle=r%2?'rgba(255,240,255,.16)':'rgba(30,18,80,.24)';
      c.fillRect(x,ty+r*ch/4,cw,ch/4);
      c.fillStyle='rgba(255,246,220,.5)';
      c.beginPath();c.arc(x+9,ty+r*ch/4+ch/8,1.9,0,7);c.fill();
      c.beginPath();c.arc(x+cw-9,ty+r*ch/4+ch/8,1.9,0,7);c.fill();}}
  else if(pat==='lavapool'){ // lava: bright pool, black crust islands
    c.fillStyle='rgba(255,220,120,.55)';
    c.beginPath();c.ellipse(x+cw/2,ty+ch/2,cw*.4,ch*.34,0,0,7);c.fill();
    c.fillStyle='rgba(46,16,10,.88)';
    for(const[ox,oy,s]of[[-30,-9,1],[6,7,1.25],[32,-6,.8],[-8,-13,.7]]){
      c.beginPath();c.ellipse(x+cw/2+ox,ty+ch/2+oy,13*s,5.4*s,.2,0,7);c.fill();}}
  else if(pat==='icecracks'){ // ice: pale sheet, white crack web
    c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=2;
    c.beginPath();c.moveTo(x+8,ty+8);c.lineTo(x+cw*.42,ty+ch*.45);
    c.lineTo(x+cw-12,ty+10);c.moveTo(x+cw*.42,ty+ch*.45);
    c.lineTo(x+cw*.6,ty+ch-6);c.moveTo(x+cw*.42,ty+ch*.45);
    c.lineTo(x+16,ty+ch-8);c.stroke();
    c.strokeStyle='rgba(90,160,210,.6)';c.lineWidth=1.4;
    c.beginPath();c.moveTo(x+cw*.42,ty+ch*.45);c.lineTo(x+cw*.78,ty+ch*.6);c.stroke();}
  else if(pat==='moons'){ // grove: mint field, crescent moons
    c.fillStyle='rgba(240,255,246,.8)';
    for(let i=0;i<4;i++){const px=x+16+i*24,py=ty+13+(i%2)*20;
      c.beginPath();c.arc(px,py,5.4,0,7);c.fill();
      c.beginPath();c.arc(px+3,py-1.6,4.6,0,7);
      c.fillStyle=`hsl(${ter.col[0]} ${ter.col[1]}% ${ter.col[2]}%)`;c.fill();
      c.fillStyle='rgba(240,255,246,.8)';}}
  else if(pat==='sunrays'){ // spire: amber disc + rays
    c.strokeStyle='rgba(255,240,190,.8)';c.lineWidth=2.6;
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2;
      c.beginPath();
      c.moveTo(x+cw/2+Math.cos(a)*13,ty+ch/2+Math.sin(a)*8);
      c.lineTo(x+cw/2+Math.cos(a)*30,ty+ch/2+Math.sin(a)*17);c.stroke();}
    c.beginPath();c.arc(x+cw/2,ty+ch/2,10,0,7);
    c.fillStyle='#ffe9a8';c.fill();
    c.strokeStyle='#b87a1e';c.lineWidth=2;c.stroke();}
}
// V9: every cell is a raised slab. Elevation per terrain, a textured
// front face with strata, props casting shadows. One light: eclipse
// sun upper right, shadows fall down-left.
// V20: lifts raised ~40% so elevation reads as volume, not tint.
// Anchor, range ticks and shade wash all read TER_LIFT, so units
// rise with their slab and the uniform anchor rule still holds.
// V21 lifts: one measured ladder, every step >=2px apart so elevation
// tiers read at screenshot scale without units floating off their tile.
export const TER_LIFT={plain:6,forest:12,grove:12,thorn:10,hill:22,spire:26,
  fort:20,ruin:15,shrine:18,crystal:14,bridge:14,ember:9,lava:9,ash:9,
  water:2,ice:4};
// V22: one elevation source for tile, wash, ticks and unit anchor,
// scaled per field candidate so they can never disagree.
export const liftOf=terrain=>Math.round((TER_LIFT[terrain]??3)*LIFT_M);
function _squareTileRaw(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
  const x=cx-cw/2,y=cy-ch/2,lift=liftOf(terrain),ty=y-lift;
  let seed=(gx*73856093)^(gy*19349663)^(terrain.length*83492791);
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  // V11 identity: each terrain's OWN colour (data.js col), never a
  // shared family palette — that sharing is what made tiles nyaru.
  const ter=TERRAINS.find(z=>z.id===terrain)||TERRAINS[0];
  const[base,bsat,bl]=ter.col;
  // V20 three-face slab: top face sheared into a parallelogram
  // (SH px), extruded down by lift into a lit front face and a
  // darker east face — the board reads as raised iso blocks, not a
  // flat checker. Parallelograms tile the grid with no gaps; the
  // east wedge is the next cell's shadow grout.
  // V22: shear is a candidate parameter (slab/terrace 0 = straight)
  const topPath=(inset=0)=>{c.beginPath();
    c.moveTo(x+SH+inset,ty+inset);c.lineTo(x+cw-inset,ty+inset);
    c.lineTo(x+cw-SH-inset,ty+ch-inset);c.lineTo(x+inset,ty+ch-inset);
    c.closePath();};
  // cast shadow of the slab onto the cell below-left
  c.fillStyle='rgba(8,18,14,.30)';
  c.beginPath();c.moveTo(x-4,ty+ch+2);c.lineTo(x+cw-SH-2,ty+ch+2);
  c.lineTo(x+cw-SH-6,y+ch+5);c.lineTo(x-8,y+ch+5);c.closePath();c.fill();
  // east face: darkest plane, one light from the eclipse upper-right
  const eg2=c.createLinearGradient(x+cw-SH,ty,x+cw,ty+ch);
  eg2.addColorStop(0,`hsl(${base} ${Math.round(bsat*.6)}% ${Math.max(10,bl-27)}%)`);
  eg2.addColorStop(1,`hsl(${base} ${Math.round(bsat*.5)}% ${Math.max(6,bl-40)}%)`);
  c.beginPath();c.moveTo(x+cw,ty);c.lineTo(x+cw-SH,ty+ch);
  c.lineTo(x+cw-SH,y+ch);c.lineTo(x+cw,ty+lift);c.closePath();
  c.fillStyle=eg2;c.fill();
  c.strokeStyle='rgba(10,12,20,.55)';c.lineWidth=1.2;c.stroke();
  // front face: earth/stone strata, darker with depth
  const fg=c.createLinearGradient(x,ty+ch,x,y+ch);
  fg.addColorStop(0,`hsl(${base} ${Math.round(bsat*.7)}% ${Math.max(12,bl-20)}%)`);
  fg.addColorStop(.45,`hsl(${base} ${Math.round(bsat*.62)}% ${Math.max(9,bl-29)}%)`);
  fg.addColorStop(1,`hsl(${base} ${Math.round(bsat*.55)}% ${Math.max(7,bl-36)}%)`);
  c.beginPath();c.moveTo(x,ty+ch);c.lineTo(x+cw-SH,ty+ch);
  c.lineTo(x+cw-SH,y+ch);c.lineTo(x,y+ch);c.closePath();
  c.fillStyle=fg;c.fill();
  c.strokeStyle='rgba(255,240,210,.20)';c.lineWidth=1.2;
  for(let i=1;i<3;i++){const sy=ty+ch+lift*i/3;
    c.beginPath();c.moveTo(x+3,sy);
    for(let px=x+3;px<x+cw-SH-3;px+=16)c.lineTo(px,sy+Math.sin(px*.4+gx)*1.4);
    c.stroke();}
  for(let i=0;i<9;i++){c.fillStyle=i%2?'rgba(255,240,210,.14)':'rgba(0,0,0,.25)';
    c.beginPath();c.ellipse(x+6+rnd()*(cw-SH-12),ty+ch+2+rnd()*Math.max(2,lift-3),
      2.6+rnd()*3.4,1.2+rnd()*1.4,0,0,7);c.fill();}
  c.fillStyle='rgba(255,246,220,.5)';c.fillRect(x,ty+ch,cw-SH,1.6);
  // top face: identity colour, only a whisper of checker variation so
  // neighbouring same-terrain cells read as one place, not noise
  const sat=bsat,lv=bl+((gx+gy)%2?1.6:-1.6);
  const g=c.createLinearGradient(x,ty,x+cw*.4,ty+ch);
  g.addColorStop(0,`hsl(${base} ${sat}% ${Math.min(92,lv+7)}%)`);
  g.addColorStop(.55,`hsl(${base} ${sat}% ${lv}%)`);
  g.addColorStop(1,`hsl(${base} ${Math.max(6,sat-6)}% ${Math.max(8,lv-9)}%)`);
  if(BOARD==='persp'){const inset=(cellSize(Math.max(0,gy-1))[0]-cw)/2;
    c.beginPath();
    c.moveTo(x-inset*.4,ty);c.lineTo(x+cw+inset*.4,ty);
    c.lineTo(x+cw,ty+ch);c.lineTo(x,ty+ch);c.closePath();}
  else topPath();
  c.fillStyle=g;c.fill();
  c.save();c.clip();
  // V28 mottled ground: soft seeded light/shade pools under the
  // pattern so the slab top reads as painted earth, not flat fill.
  for(let i=0;i<7;i++){const mx=x+8+rnd()*(cw-16),my=ty+6+rnd()*(ch-12),
      mr=13+rnd()*22,lit=rnd()<.55;
    const mg=c.createRadialGradient(mx,my,1,mx,my,mr);
    mg.addColorStop(0,lit?'rgba(255,248,215,.24)':'rgba(10,18,16,.13)');
    mg.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=mg;c.beginPath();c.ellipse(mx,my,mr,mr*.55,0,0,7);c.fill();}
  tilePattern(c,x,ty,cw,ch,ter,rnd);
  // V28 sun pool upper-right + contact shade lower-left on every top
  const sp=c.createRadialGradient(x+cw*.78,ty+ch*.22,2,x+cw*.78,ty+ch*.22,cw*.62);
  sp.addColorStop(0,'rgba(255,244,205,.28)');sp.addColorStop(1,'rgba(255,244,205,0)');
  c.fillStyle=sp;c.fillRect(x,ty,cw,ch);
  const cs=c.createLinearGradient(x,ty+ch*.55,x+cw*.3,ty+ch);
  cs.addColorStop(0,'rgba(8,14,18,0)');cs.addColorStop(1,'rgba(8,14,18,.24)');
  c.fillStyle=cs;c.fillRect(x,ty,cw,ch);
  // V21 bevel follows the parallelogram edges (axis-aligned rects
  // inside a sheared top were the main "aneh" read): lit north-west
  // inner rim, shaded south-east inner rim, same light every tile.
  c.lineCap='round';
  c.strokeStyle='rgba(255,248,224,.45)';c.lineWidth=2.6;
  c.beginPath();c.moveTo(x+SH+2,ty+2);c.lineTo(x+cw-3,ty+2);
  c.moveTo(x+SH+2,ty+2);c.lineTo(x+3,ty+ch-3);c.stroke();
  c.strokeStyle='rgba(8,12,20,.32)';c.lineWidth=3;
  c.beginPath();c.moveTo(x+3,ty+ch-2.4);c.lineTo(x+cw-SH-3,ty+ch-2.4);
  c.moveTo(x+cw-2.4,ty+3);c.lineTo(x+cw-SH-2.4,ty+ch-3);c.stroke();
  // V14: thinner shade wash — band reads by border+wash, tile texture
  // underneath stays crisp instead of milky (burik).
  // V29: shade wash thinner + purer violet so band tiles keep their
  // terrain chroma instead of going milky-dark.
  if(shade){c.fillStyle='rgba(124,58,237,.30)';c.fillRect(x,ty,cw,ch);
    const sg=c.createLinearGradient(x,ty,x+cw,ty+ch);
    sg.addColorStop(0,'rgba(216,180,254,.16)');sg.addColorStop(1,'rgba(88,28,180,.06)');
    c.fillStyle=sg;c.fillRect(x,ty,cw,ch);}
  if(highlight){c.fillStyle=highlight;c.fillRect(x,ty,cw,ch);}
  c.restore();
  c.strokeStyle=shade?'rgba(243,233,255,.95)':'rgba(16,22,18,.85)';
  c.lineWidth=shade?2.6:2;topPath();c.stroke();
  // lit north-west rim, shaded south-east rim: one light, every tile
  c.strokeStyle='rgba(255,248,224,.55)';c.lineWidth=1.6;
  c.beginPath();c.moveTo(x+SH,ty+1);c.lineTo(x+cw-1,ty+1);
  c.moveTo(x+SH,ty+1);c.lineTo(x+1,ty+ch-1);c.stroke();
  if(highlight){c.strokeStyle='rgba(255,255,255,.98)';c.lineWidth=3;
    topPath(2.5);c.stroke();}
  // V22 slab lip: straight field, volume from a shaded south/east
  // inner lip on every tile (the front face the next row would hide),
  // lit north/west edge — blocks, not flat checker, no slant.
  if(SH===0){
    const lip=6+Math.min(6,lift*.22);
    const lg=c.createLinearGradient(x,ty+ch-lip,x,ty+ch);
    lg.addColorStop(0,`hsl(${base} ${Math.round(bsat*.62)}% ${Math.max(14,bl-16)}%)`);
    lg.addColorStop(1,`hsl(${base} ${Math.round(bsat*.55)}% ${Math.max(8,bl-34)}%)`);
    c.fillStyle=lg;c.fillRect(x+1,ty+ch-lip,cw-2,lip-1);
    c.fillStyle=`hsl(${base} ${Math.round(bsat*.5)}% ${Math.max(10,bl-27)}%)`;
    c.fillRect(x+cw-lip*.8,ty+1,lip*.8-1,ch-2);
    c.fillStyle='rgba(255,246,220,.5)';
    c.fillRect(x+1,ty+ch-lip,cw-2,1.6);
    c.strokeStyle='rgba(255,240,210,.22)';c.lineWidth=1.1;
    c.beginPath();c.moveTo(x+4,ty+ch-lip*.45);
    c.lineTo(x+cw-4,ty+ch-lip*.45);c.stroke();
    // V28 strata detail: second sediment band, pebble flecks and
    // hairline cracks so the lip reads as cut earth/stone strata.
    c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=1;
    c.beginPath();c.moveTo(x+4,ty+ch-lip*.72);
    for(let px=x+4;px<x+cw-4;px+=14)c.lineTo(px,ty+ch-lip*.72+Math.sin(px*.5+gy)*.9);
    c.stroke();
    for(let i=0;i<8;i++){c.fillStyle=i%2?'rgba(255,240,210,.20)':'rgba(0,0,0,.30)';
      c.beginPath();c.ellipse(x+6+rnd()*(cw-12),ty+ch-lip+2.5+rnd()*(lip-4),
        2+rnd()*2.6,.9+rnd()*.9,0,0,7);c.fill();}
    c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.9;
    for(let i=0;i<3;i++){const kx=x+10+rnd()*(cw-20);
      c.beginPath();c.moveTo(kx,ty+ch-lip+1.5);
      c.lineTo(kx+2.5,ty+ch-lip*.5);c.lineTo(kx+1,ty+ch-2);c.stroke();}}
  // V11 code chip: terrain identity in the tile corner, explained by
  // the legend strip. Plain needs no chip (it is the meadow itself).
  if(terrain!=='plain'){
    rr(c,x+cw-28,ty+3,25,15,4);c.fillStyle='rgba(14,16,38,.82)';c.fill();
    c.strokeStyle='rgba(255,246,220,.75)';c.lineWidth=1.1;c.stroke();
    txt(c,ter.code,x+cw-15.5,ty+10.5,10,'#fff3d0','center','900','Verdana,sans-serif');}
  // terrain props with mass + cast shadow, standing on the raised top.
  // Prop base cy+9-lift: same ground plane as the unit anchor
  // (cy+4-lift), 5px behind the feet, on every terrain.
  c.save();c.translate(cx,cy+9-lift);c.scale(.68,.68);
  c.beginPath();c.ellipse(-9,4,30,7,-.1,0,7);
  c.fillStyle='rgba(10,16,14,.38)';c.fill();
  if(terrain==='plain'){
    // V12 meadow dressing (Akmal v11: field sepi): every plain cell
    // carries seeded life at its edges — flower drifts, tall tufts,
    // a faceted rock, mushrooms, a worn dirt patch — kept clear of
    // the centre anchor so units still plant cleanly and the tile
    // identity (mow stripes) still reads under it.
    const spots=[[-38,2],[-26,-6],[30,-4],[40,3],[-12,7],[18,8]];
    for(let i=0;i<4;i++){const[dx,dy]=spots[(rnd()*spots.length)|0];
      const kind=rnd();
      if(kind<.38){ // flower drift: stems + bright heads
        c.strokeStyle='rgba(24,90,40,.85)';c.lineWidth=1.7;c.lineCap='round';
        for(let k=0;k<4;k++){const fx=dx-7+k*4.6,fh=9+rnd()*7;
          c.beginPath();c.moveTo(fx,dy);c.quadraticCurveTo(fx+1,dy-fh*.6,fx+2,dy-fh);
          c.stroke();
          const cols=['#ff9ac2','#ffd97a','#f3e9ff','#ff8a6b'];
          c.beginPath();c.arc(fx+2,dy-fh,3.1,0,7);
          c.fillStyle=cols[(rnd()*4)|0];c.fill();
          c.beginPath();c.arc(fx+1.2,dy-fh-1,1.2,0,7);
          c.fillStyle='#fff8e6';c.fill();}}
      else if(kind<.66){ // tall grass tuft, lit + shaded blades
        c.lineCap='round';
        for(let k=0;k<6;k++){const bx=dx-8+k*3.4,bh=13+rnd()*9;
          c.strokeStyle=k%2?'rgba(170,240,150,.9)':'rgba(28,110,52,.9)';
          c.lineWidth=2.1;c.beginPath();c.moveTo(bx,dy);
          c.quadraticCurveTo(bx+1.6,dy-bh*.6,bx+4.4,dy-bh);c.stroke();}}
      else if(kind<.84){ // faceted meadow rock with moss cap
        const s=.7+rnd()*.6;
        c.beginPath();c.moveTo(dx-11*s,dy);c.lineTo(dx-4*s,dy-12*s);
        c.lineTo(dx+6*s,dy-14*s);c.lineTo(dx+12*s,dy);c.closePath();
        c.fillStyle='#6a6a9e';c.fill();
        c.beginPath();c.moveTo(dx-4*s,dy-12*s);c.lineTo(dx+6*s,dy-14*s);
        c.lineTo(dx+4*s,dy);c.lineTo(dx-5*s,dy);c.closePath();
        c.fillStyle='rgba(255,240,200,.34)';c.fill();
        c.beginPath();c.ellipse(dx-4*s,dy-10*s,6*s,2.4*s,-.25,0,7);
        c.fillStyle='rgba(90,190,100,.75)';c.fill();}
      else{ // mushroom pair + dirt patch
        c.beginPath();c.ellipse(dx,dy+1,13,3.6,0,0,7);
        c.fillStyle='rgba(122,92,56,.5)';c.fill();
        for(const[mx,ms]of[[-4,1],[5,.72]]){
          c.fillStyle='#f3e9d2';c.fillRect(dx+mx-1.8*ms,dy-7*ms,3.6*ms,7*ms);
          c.beginPath();c.ellipse(dx+mx,dy-7*ms,6.4*ms,4*ms,0,Math.PI,0);
          c.fillStyle='#c23b4e';c.fill();
          c.fillStyle='#fff3d0';
          for(const[ox,oy]of[[-2.6,-9.4],[1.8,-10.6],[3.6,-8.2]]){
            c.beginPath();c.arc(dx+mx+ox*ms,dy+oy*ms,1.15*ms,0,7);c.fill();}}}}
    // one proud landmark dressing on ~1 in 7 plain cells: war banner
    // stake or standing stone, at the back edge, never centre
    if(rnd()<.15){
      if(rnd()<.5){c.fillStyle='#3a2a18';c.fillRect(-40,-34,3.6,36);
        c.beginPath();c.moveTo(-36,-34);c.lineTo(-16,-29);c.lineTo(-36,-22);
        c.closePath();c.fillStyle='#7a2c8f';c.fill();
        c.beginPath();c.arc(-31,-28,3.4,0,7);c.fillStyle='#ffd97a';c.fill();
        c.beginPath();c.arc(-32.6,-29.2,3,0,7);c.fillStyle='#7a2c8f';c.fill();}
      else{c.beginPath();c.moveTo(32,2);c.lineTo(34,-24);c.lineTo(42,-28);
        c.lineTo(46,2);c.closePath();c.fillStyle='#7e7eb2';c.fill();
        c.beginPath();c.moveTo(38,-26);c.lineTo(42,-28);c.lineTo(46,2);
        c.lineTo(40,2);c.closePath();c.fillStyle='rgba(255,240,200,.3)';c.fill();
        c.strokeStyle='rgba(20,20,50,.55)';c.lineWidth=1.4;
        c.beginPath();c.moveTo(36,-16);c.lineTo(44,-18);c.stroke();}}}
  else if(terrain==='forest'||terrain==='grove'){
    for(const[ox,s]of[[-24,.9],[0,1.15],[24,.85]]){
      c.fillStyle='#3a2a18';c.fillRect(ox-2.4*s,-9*s,5.4*s,11*s);
      c.fillStyle='rgba(255,230,190,.4)';c.fillRect(ox+1.2*s,-9*s,1.8*s,11*s);
      c.strokeStyle='#2c1e12';c.lineWidth=2.2*s;c.lineCap='round';
      c.beginPath();c.moveTo(ox-2*s,1);c.lineTo(ox-8*s,3.4*s);
      c.moveTo(ox+3*s,1);c.lineTo(ox+9*s,3.4*s);c.stroke();
      for(let tier=0;tier<3;tier++){const tw2=(16-tier*3.6)*s,
          tyy=(-8-tier*11)*s,thh=19*s;
        c.beginPath();c.moveTo(ox,tyy-thh);c.lineTo(ox+tw2,tyy);
        c.lineTo(ox-tw2,tyy);c.closePath();
        c.fillStyle=terrain==='grove'?'#2fae6e':'#1e7a46';c.fill();
        c.beginPath();c.moveTo(ox,tyy-thh);c.lineTo(ox+tw2,tyy);
        c.lineTo(ox,tyy);c.closePath();
        c.fillStyle='rgba(255,240,200,.24)';c.fill();
        c.beginPath();c.moveTo(ox,tyy-thh);c.lineTo(ox-tw2,tyy);
        c.lineTo(ox,tyy);c.closePath();
        c.fillStyle='rgba(6,34,20,.28)';c.fill();
        // scalloped canopy edge + needle texture
        c.fillStyle=terrain==='grove'?'#3ec97e':'#2a9a58';
        for(let k=-2;k<=2;k++){c.beginPath();
          c.arc(ox+k*tw2*.38,tyy-1.5*s,4.6*s,0,7);c.fill();}
        c.strokeStyle='rgba(10,50,28,.45)';c.lineWidth=1.3;
        for(let k=0;k<5;k++){c.beginPath();
          c.moveTo(ox-8*s+k*4*s,tyy-3*s);c.lineTo(ox-4*s+k*4*s,tyy-9*s);
          c.stroke();}}}
    if(terrain==='grove'){ // crescent moon over the mint trees
      c.beginPath();c.arc(24,-52,9,0,7);c.fillStyle='#f4fff6';c.fill();
      c.beginPath();c.arc(28.4,-54.4,7.8,0,7);
      c.fillStyle='rgba(24,70,60,.92)';c.fill();}}
  else if(terrain==='ruin'){
    // broken sandstone columns + fallen lintel: never the fort silhouette
    for(const[px,ph]of[[-24,34],[-6,22],[14,40]]){
      c.fillStyle='#c8a068';c.fillRect(px,-ph,10,ph);
      c.fillStyle='rgba(255,240,200,.45)';c.fillRect(px,-ph,3.4,ph);
      c.fillStyle='rgba(90,52,20,.45)';c.fillRect(px+6.6,-ph,3.4,ph);
      c.strokeStyle='rgba(90,52,20,.6)';c.lineWidth=1.3;
      for(let ly=-ph+8;ly<0;ly+=9){c.beginPath();
        c.moveTo(px,ly);c.lineTo(px+10,ly);c.stroke();}
      c.beginPath();c.moveTo(px,-ph);c.lineTo(px+4,-ph-5);
      c.lineTo(px+10,-ph);c.closePath();c.fillStyle='#a87e4e';c.fill();}
    c.save();c.translate(16,-4);c.rotate(.16);
    c.fillStyle='#b89058';c.fillRect(-20,-5,40,9);
    c.fillStyle='rgba(255,240,200,.4)';c.fillRect(-20,-5,40,2.6);c.restore();
    c.fillStyle='rgba(70,140,70,.8)';
    for(const gx of[-28,2,26]){c.beginPath();
      c.ellipse(gx,-2,7,3,0,0,7);c.fill();}}
  else if(terrain==='fort'){
    c.fillStyle='#7e90c8';c.fillRect(-26,-30,52,30);
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-26,-30,16,30);
    c.fillStyle='rgba(10,14,34,.30)';c.fillRect(14,-30,12,30);
    c.strokeStyle='rgba(20,26,54,.55)';c.lineWidth=1.4;
    for(const ly of[-20,-10]){c.beginPath();c.moveTo(-26,ly);c.lineTo(26,ly);c.stroke();}
    for(const lx of[-9,8]){c.beginPath();c.moveTo(lx,-30);c.lineTo(lx,0);c.stroke();}
    c.fillStyle='#39415e';for(let i=0;i<5;i++)c.fillRect(-26+i*11,-38,7,9);
    c.fillStyle='rgba(255,246,220,.5)';
    for(let i=0;i<5;i++)c.fillRect(-26+i*11,-38,7,2);
    // side towers with conical roofs + lit arrow slits
    for(const tx of[-31,23]){c.fillStyle='#6a7ab8';c.fillRect(tx,-40,10,40);
      c.fillStyle='rgba(255,255,255,.25)';c.fillRect(tx,-40,3.4,40);
      c.beginPath();c.moveTo(tx-2,-40);c.lineTo(tx+5,-52);c.lineTo(tx+12,-40);
      c.closePath();c.fillStyle='#8a3a5e';c.fill();
      c.fillStyle='rgba(255,205,110,.95)';c.fillRect(tx+3.6,-30,2.8,7);}
    // arched gate with portcullis + hanging banner
    c.beginPath();c.moveTo(-7,0);c.lineTo(-7,-13);
    c.quadraticCurveTo(0,-20,7,-13);c.lineTo(7,0);c.closePath();
    c.fillStyle='#141830';c.fill();
    c.strokeStyle='rgba(200,210,240,.65)';c.lineWidth=1.3;
    for(const gx of[-4,0,4]){c.beginPath();c.moveTo(gx,-15);c.lineTo(gx,0);c.stroke();}
    c.fillStyle='#c23b6e';c.fillRect(11,-29,9,15);
    c.beginPath();c.moveTo(11,-14);c.lineTo(15.5,-9);c.lineTo(20,-14);
    c.closePath();c.fill();
    c.beginPath();c.arc(15.5,-22,3.2,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=1.6;c.strokeRect(-26,-30,52,30);}
  else if(terrain==='hill'||terrain==='spire'){
    // V13: rounded grassy dome with rocky strata, never a tent peak.
    c.beginPath();c.moveTo(-38,3);
    c.quadraticCurveTo(-34,-13,-18,-21);
    c.quadraticCurveTo(-6,-28,4,-27);
    c.quadraticCurveTo(24,-25,32,-13);
    c.quadraticCurveTo(38,-5,38,3);c.closePath();
    const hg=c.createLinearGradient(-38,-28,38,3);
    if(terrain==='spire'){hg.addColorStop(0,'#c99a4e');hg.addColorStop(.55,'#a87e3e');hg.addColorStop(1,'#6e5226');}
    else{hg.addColorStop(0,'#8fbf62');hg.addColorStop(.55,'#6e9e4e');hg.addColorStop(1,'#42662e');}
    c.fillStyle=hg;c.fill();
    c.strokeStyle='rgba(24,44,20,.55)';c.lineWidth=1.6;c.stroke();
    // lit crest + shaded foot, one light from the eclipse at right
    c.beginPath();c.ellipse(6,-24,20,5.4,-.08,Math.PI,0);
    c.fillStyle='rgba(255,246,205,.5)';c.fill();
    c.beginPath();c.ellipse(-14,-3,24,5,.06,0,Math.PI);
    c.fillStyle='rgba(16,40,20,.32)';c.fill();
    // exposed rock strata bands across the dome face
    c.strokeStyle='rgba(90,84,110,.75)';c.lineWidth=2.6;c.lineCap='round';
    for(const[wy,x0,x1]of[[-9,-30,26],[-16,-22,18]]){
      c.beginPath();c.moveTo(x0,wy+4);
      c.quadraticCurveTo(0,wy-4,x1,wy+4);c.stroke();}
    c.strokeStyle='rgba(255,246,220,.35)';c.lineWidth=1.2;
    c.beginPath();c.moveTo(-30,-4);c.quadraticCurveTo(0,-12,26,-4);c.stroke();
    // grass tufts on the crest so it reads as ground, not cloth
    c.strokeStyle='#3f7a34';c.lineWidth=1.8;
    for(const[tx,ty]of[[-18,-22],[-4,-26],[12,-24],[24,-16]]){
      for(let k=-1;k<2;k++){c.beginPath();c.moveTo(tx,ty);
        c.quadraticCurveTo(tx+k*3,ty-5,tx+k*5,ty-8);c.stroke();}}
    // contour bands + worn switchback path + scattered rocks
    c.strokeStyle='rgba(20,50,24,.4)';
    for(const[wy,ww]of[[-8,26],[-16,17],[-23,10]]){
      c.beginPath();c.moveTo(-ww,wy+6);
      c.quadraticCurveTo(0,wy-3,ww,wy+6);c.stroke();}
    c.strokeStyle='rgba(214,182,124,.85)';c.lineWidth=3.4;c.lineCap='round';
    c.beginPath();c.moveTo(-24,2);c.quadraticCurveTo(-6,-6,4,-12);
    c.quadraticCurveTo(12,-17,2,-26);c.stroke();
    for(const[rx,ry,rs]of[[-26,-2,.7],[24,-4,.85],[14,-20,.5]]){
      c.beginPath();c.moveTo(rx-7*rs,ry);c.lineTo(rx-2*rs,ry-8*rs);
      c.lineTo(rx+5*rs,ry-9*rs);c.lineTo(rx+8*rs,ry);c.closePath();
      c.fillStyle='#6a6a96';c.fill();
      c.fillStyle='rgba(255,240,200,.35)';
      c.beginPath();c.moveTo(rx-2*rs,ry-8*rs);c.lineTo(rx+5*rs,ry-9*rs);
      c.lineTo(rx+3*rs,ry);c.lineTo(rx-3*rs,ry);c.closePath();c.fill();}
    if(terrain==='spire'){c.beginPath();c.arc(0,-38,6.5,0,7);
      c.fillStyle='#ffd97a';c.fill();
      c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();
      c.beginPath();c.arc(-3.4,-40.4,5,0,7);c.fillStyle='#a87e3e';c.fill();}}
  else if(terrain==='ice'){
    // frozen sheet: snow mounds + crack web, no reeds, no lily
    c.fillStyle='rgba(255,255,255,.92)';
    for(const[mx,ms]of[[-22,1],[4,1.3],[26,.85]]){
      c.beginPath();c.ellipse(mx,-3,15*ms,6*ms,0,Math.PI,0);c.fill();}
    c.strokeStyle='rgba(70,150,205,.85)';c.lineWidth=2.2;
    c.beginPath();c.moveTo(-34,-4);c.lineTo(-8,-13);c.lineTo(14,-6);
    c.lineTo(34,-15);c.moveTo(-8,-13);c.lineTo(-2,-24);
    c.moveTo(14,-6);c.lineTo(22,-20);c.stroke();
    c.fillStyle='#bfe6ff';
    for(const[px,py]of[[-16,-20],[8,-27],[28,-9]]){
      c.beginPath();c.moveTo(px-4,py);c.lineTo(px,py-11);
      c.lineTo(px+4,py);c.closePath();c.fill();}}
  else if(terrain==='water'){
    c.strokeStyle='rgba(220,245,255,.92)';c.lineWidth=2.6;
    for(const oy of[-14,-2]){c.beginPath();c.moveTo(-30,oy);
      c.quadraticCurveTo(-12,oy-6,4,oy);
      c.quadraticCurveTo(20,oy+6,32,oy);c.stroke();}
    // reeds with seed heads + lily pads: a real shore, not waves only
    c.strokeStyle='#2e7a52';c.lineWidth=2.2;c.lineCap='round';
    for(const rx of[-30,-24,26,32])for(let k=0;k<3;k++){
      c.beginPath();c.moveTo(rx+k*3,2);
      c.quadraticCurveTo(rx+k*3-2,-12-k*3,rx+k*3+2,-20-k*4);c.stroke();
      c.fillStyle='#8a5a34';c.beginPath();
      c.ellipse(rx+k*3+2,-21-k*4,2,4.4,.3,0,7);c.fill();}
    for(const[lx,ly]of[[-12,-8],[10,-16],[18,-4]]){
      c.beginPath();c.ellipse(lx,ly,8,3.4,0,.5,6.1);
      c.fillStyle='#3fae6e';c.fill();
      c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.2;c.stroke();}
    c.fillStyle='#ff9ac2';c.beginPath();c.arc(10,-18,2.6,0,7);c.fill();}
  else if(terrain==='lava'){
    // bright lava pool with black crust islands: no flame tongues
    c.beginPath();c.ellipse(0,-4,34,10.5,0,0,7);
    c.fillStyle='#ff7a26';c.fill();
    c.beginPath();c.ellipse(-4,-6,22,6.4,0,0,7);
    c.fillStyle='#ffb35c';c.fill();
    c.fillStyle='#2e100a';
    for(const[ox,oy,s]of[[-24,-7,1],[2,-2,1.3],[24,-8,.85]]){
      c.beginPath();c.ellipse(ox,oy,11*s,4.6*s,.15,0,7);c.fill();
      c.strokeStyle='#ffd97a';c.lineWidth=1.6;c.stroke();}
    c.fillStyle='#fff0c0';
    for(const ox of[-14,10,28]){c.beginPath();
      c.arc(ox,-9,2.4,0,7);c.fill();}}
  else if(terrain==='ember'){
    c.fillStyle='rgba(58,20,8,.88)';
    c.beginPath();c.ellipse(0,-2,27,8.5,0,0,7);c.fill();
    for(let i=0;i<5;i++){const ox=-20+i*10;
      c.beginPath();c.moveTo(ox,0);
      c.quadraticCurveTo(ox+5,-19-(i%3)*6,ox+10,0);c.closePath();
      c.fillStyle=i%2?'#ff8a3c':'#ffc46b';c.fill();
      c.beginPath();c.moveTo(ox+5,-14-(i%3)*5);
      c.quadraticCurveTo(ox+7,-7,ox+10,0);c.lineTo(ox+5,0);c.closePath();
      c.fillStyle='rgba(255,246,200,.65)';c.fill();}}
  else if(terrain==='crystal'){
    for(const[ox,h]of[[-18,32],[0,46],[18,27]]){
      c.beginPath();c.moveTo(ox-9,2);c.lineTo(ox,2-h);c.lineTo(ox+9,2);
      c.closePath();c.fillStyle='rgba(150,220,255,.94)';c.fill();
      c.strokeStyle='#4a90c8';c.lineWidth=1.6;c.stroke();
      c.beginPath();c.moveTo(ox,2-h);c.lineTo(ox+9,2);c.lineTo(ox,2);
      c.closePath();c.fillStyle='rgba(255,255,255,.42)';c.fill();
      c.beginPath();c.moveTo(ox,2-h);c.lineTo(ox-9,2);c.lineTo(ox,2);
      c.closePath();c.fillStyle='rgba(30,90,160,.30)';c.fill();}}
  else if(terrain==='shrine'){
    // stepped dais, two fluted pillars, lintel, eclipse disc, candles
    c.fillStyle='#a8905e';c.fillRect(-20,-3,40,5);
    c.fillStyle='#cbb27e';c.fillRect(-15,-8,30,5.6);
    c.fillStyle='rgba(255,246,220,.45)';c.fillRect(-15,-8,30,1.8);
    for(const px of[-13,9]){c.fillStyle='#e8d9ae';c.fillRect(px,-34,6,27);
      c.fillStyle='rgba(120,90,40,.5)';c.fillRect(px+3.6,-34,2.4,27);
      c.strokeStyle='rgba(140,110,60,.6)';c.lineWidth=1.1;
      c.beginPath();c.moveTo(px+2,-33);c.lineTo(px+2,-8);c.stroke();
      c.fillStyle='#c9a24d';c.fillRect(px-1.4,-36.6,8.8,3.4);}
    c.fillStyle='#d8c08a';c.fillRect(-17,-41,34,5.4);
    c.fillStyle='rgba(255,246,220,.5)';c.fillRect(-17,-41,34,1.8);
    c.beginPath();c.arc(0,-24,9.5,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#c9a24d';c.lineWidth=2.2;c.stroke();
    c.beginPath();c.arc(-3.6,-26.6,8,0,7);c.fillStyle='#8a6a3a';c.fill();
    c.beginPath();c.arc(3,-28,2.2,0,7);c.fillStyle='#fff3d0';c.fill();
    for(const cx2 of[-8,8]){c.fillStyle='#f3e9d2';c.fillRect(cx2-1.6,-13,3.2,6);
      c.beginPath();c.ellipse(cx2,-15.4,2,3.4,0,0,7);
      c.fillStyle='#ffb35c';c.fill();}}
  else if(terrain==='thorn'){
    c.strokeStyle='#2e5a34';c.lineWidth=3.6;c.lineCap='round';
    for(const ox of[-22,-6,12]){c.beginPath();c.moveTo(ox,2);
      c.quadraticCurveTo(ox+9,-18,ox-2,-31);c.stroke();
      c.strokeStyle='rgba(170,235,150,.5)';c.lineWidth=1.4;
      c.beginPath();c.moveTo(ox+2,0);
      c.quadraticCurveTo(ox+10,-17,ox,-29);c.stroke();
      c.strokeStyle='#2e5a34';c.lineWidth=3.6;
      c.fillStyle='#c23b4e';c.beginPath();c.arc(ox-2,-31,4.4,0,7);c.fill();
      c.fillStyle='#ffd0da';c.beginPath();c.arc(ox-3.4,-32.4,1.5,0,7);c.fill();}}
  else if(terrain==='ash'){
    c.fillStyle='rgba(60,50,55,.88)';
    c.beginPath();c.ellipse(0,-4,31,10.5,0,0,7);c.fill();
    c.fillStyle='rgba(200,190,190,.4)';
    c.beginPath();c.ellipse(4,-8,20,5.5,-.1,0,7);c.fill();
    c.fillStyle='#ff8a3c';
    for(const ox of[-16,0,16]){c.beginPath();c.arc(ox,-7,3.2,0,7);c.fill();}}
  else if(terrain==='bridge'){
    // arched moon-bridge: stone arch, plank deck, posts, lanterns
    c.strokeStyle='#6a5aa8';c.lineWidth=9;c.lineCap='round';
    c.beginPath();c.moveTo(-37,4);c.quadraticCurveTo(0,-24,37,4);c.stroke();
    c.strokeStyle='#a890d8';c.lineWidth=4;
    c.beginPath();c.moveTo(-37,1);c.quadraticCurveTo(0,-27,37,1);c.stroke();
    for(let k=0;k<9;k++){const f=k/8,px=-34+f*68,
        py=2-Math.sin(f*Math.PI)*19;
      c.save();c.translate(px,py);c.rotate((.5-f)*.72);
      c.fillStyle=k%2?'#8a6a42':'#a87e52';c.fillRect(-4.4,-2.6,8.8,5.2);
      c.fillStyle='rgba(255,240,200,.4)';c.fillRect(-4.4,-2.6,8.8,1.7);
      c.restore();}
    c.strokeStyle='rgba(240,228,255,.95)';c.lineWidth=2.4;
    for(const ox of[-26,-13,0,13,26]){
      const py=2-Math.sin((ox+34)/68*Math.PI)*19;
      c.beginPath();c.moveTo(ox,py);c.lineTo(ox,py-13);c.stroke();}
    c.beginPath();c.moveTo(-30,-9);c.quadraticCurveTo(0,-29,30,-9);c.stroke();
    for(const ox of[-26,26]){const py=2-Math.sin((ox+34)/68*Math.PI)*19;
      c.beginPath();c.arc(ox,py-16,3.6,0,7);c.fillStyle='#ffb35c';c.fill();
      c.beginPath();c.arc(ox-1,py-17.4,1.4,0,7);c.fillStyle='#fff3d0';c.fill();}}
  c.restore();}
// Living scenery OUTSIDE the hard field boundary: dusk meadow, river,
// pines, torches. The field boundary stays tegas against it.
const _sceneryCache={};
let BG='horizon';
function drawScenery(c,t,bg){
  BG=bg||'horizon';
  const key=BOARD+'|'+BG;
  if(_sceneryCache[key]){c.drawImage(_sceneryCache[key],0,0,W,H);return;}
  const[off,oc]=mkCanvas(W,H);
  if(BOARD==='iso')_sceneryCleanIso(oc);
  else if(BG==='courtyard')_sceneryCourtyard(oc);
  else if(BG==='meadow')_drawSceneryRaw(oc,t);
  else _sceneryHorizon(oc);
  _sceneryCache[key]=off;c.drawImage(off,0,0,W,H);}
// Shared scenery painters: layered pine, faceted rock, grass tuft.
function pineTree(c,x,y,s,lit='#2fae5c',dark='#17603e'){
  c.beginPath();c.ellipse(x-8*s,y+3*s,20*s,5*s,-.12,0,7);
  c.fillStyle='rgba(8,20,14,.42)';c.fill();
  c.fillStyle='#3a2a18';c.fillRect(x-2.4*s,y-10*s,5*s,12*s);
  c.fillStyle='rgba(255,230,190,.35)';c.fillRect(x+.6*s,y-10*s,1.8*s,12*s);
  for(let tier=0;tier<3;tier++){
    const tw=(19-tier*4.4)*s,ty=y-(8+tier*15)*s,th=24*s;
    c.beginPath();c.moveTo(x,ty-th);c.lineTo(x+tw,ty);c.lineTo(x-tw,ty);
    c.closePath();c.fillStyle=dark;c.fill();
    c.beginPath();c.moveTo(x,ty-th);c.lineTo(x+tw,ty);c.lineTo(x,ty);
    c.closePath();c.fillStyle=lit;c.fill();
    c.beginPath();c.moveTo(x,ty-th);c.lineTo(x+tw*.55,ty-th*.42);
    c.lineTo(x,ty-th*.42);c.closePath();
    c.fillStyle='rgba(255,240,200,.30)';c.fill();}}
function rockMass(c,x,y,s){
  c.beginPath();c.ellipse(x-7*s,y+3*s,19*s,4.6*s,-.1,0,7);
  c.fillStyle='rgba(8,18,16,.45)';c.fill();
  c.beginPath();c.moveTo(x-17*s,y);c.lineTo(x-7*s,y-20*s);
  c.lineTo(x+6*s,y-26*s);c.lineTo(x+18*s,y);c.closePath();
  c.fillStyle='#56568c';c.fill();
  c.beginPath();c.moveTo(x-7*s,y-20*s);c.lineTo(x+6*s,y-26*s);
  c.lineTo(x+4*s,y);c.lineTo(x-8*s,y);c.closePath();
  c.fillStyle='rgba(255,240,200,.30)';c.fill();
  c.strokeStyle='rgba(16,16,40,.5)';c.lineWidth=1.4;
  c.beginPath();c.moveTo(x-12*s,y-8*s);c.lineTo(x+12*s,y-11*s);c.stroke();
  c.fillStyle='rgba(90,170,90,.5)';
  c.beginPath();c.ellipse(x-9*s,y-3*s,7*s,2.6*s,-.3,0,7);c.fill();}
function grassTufts(c,n,y0,y1,seed=173){
  c.lineCap='round';
  for(let i=0;i<n;i++){const x=(i*seed)%1280,y=y0+((i*131)%(y1-y0));
    c.strokeStyle=i%2?'rgba(150,235,155,.26)':'rgba(10,44,28,.4)';
    c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+1.8,y-5,x+4,y-8.6);c.stroke();
    c.beginPath();c.moveTo(x+4,y);
    c.quadraticCurveTo(x+5,y-4,x+8,y-6.6);c.stroke();}}
// Candidate A (chosen default): horizon valley. Eclipse sky and two
// mountain layers live in the gap above the arena, a tree line sits
// behind it, then one continuous ground plane darkens toward the
// viewer with a worn dirt apron around the arena rim. Nothing random
// floats beside the field; depth reads back-to-front.
function _sceneryHorizon(c){
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  // sky band above the arena
  const sky=c.createLinearGradient(0,104,0,210);
  sky.addColorStop(0,'#4a3a8f');sky.addColorStop(.6,'#a84a72');
  sky.addColorStop(1,'#e88a52');
  c.fillStyle=sky;c.fillRect(0,104,W,120);
  // eclipse low on the horizon in the left gap beside the arena,
  // fully visible, its glow washing the mountain ridge
  const sx=70,sy=156;
  const halo=c.createRadialGradient(sx,sy,6,sx,sy,150);
  halo.addColorStop(0,'rgba(255,232,170,.98)');
  halo.addColorStop(.4,'rgba(255,165,75,.5)');
  halo.addColorStop(1,'rgba(255,120,50,0)');
  c.fillStyle=halo;c.fillRect(sx-160,sy-90,340,210);
  c.beginPath();c.arc(sx,sy,27,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(sx-11,sy-5.6,25.4,0,7);c.fillStyle='#5e3a7a';c.fill();
  c.beginPath();c.arc(sx,sy,27,0,7);
  c.strokeStyle='#fff3d0';c.lineWidth=3;c.stroke();
  // two mountain layers with lit ridges and snow caps
  for(const[base,amp,col]of[[196,54,'#4a4a9e'],[214,40,'#33336e']]){
    c.beginPath();c.moveTo(0,224);
    for(let x=0;x<=W;x+=46){
      const y=base-Math.abs(Math.sin(x*.0075+base))*amp-Math.sin(x*.021)*9;
      c.lineTo(x,y);}
    c.lineTo(W,224);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,220,170,.55)';c.lineWidth=2;c.stroke();
    c.fillStyle='rgba(255,248,235,.8)';
    for(let x=60;x<W;x+=184){
      const y=base-Math.abs(Math.sin(x*.0075+base))*amp-Math.sin(x*.021)*9;
      c.beginPath();c.moveTo(x-11,y+11);c.lineTo(x,y);c.lineTo(x+11,y+11);
      c.lineTo(x+4,y+8);c.lineTo(x,y+12);c.lineTo(x-5,y+8);
      c.closePath();c.fill();}}
  // tree line behind the arena: small, dense, one family
  for(let i=0;i<44;i++){const x=8+i*29.5,y=222+((i*37)%10);
    pineTree(c,x,y,.52+((i*13)%10)/38,'#2c8a58','#1a5a3e');}
  // ground plane: lit at the horizon, deep in the foreground
  const g=c.createLinearGradient(0,214,0,552);
  g.addColorStop(0,'#4e8a52');g.addColorStop(.45,'#356e46');
  g.addColorStop(1,'#1e4634');
  c.fillStyle=g;c.fillRect(0,214,W,338);
  for(let i=0;i<70;i++){const x=(i*197)%1280,y=226+((i*149)%312);
    c.beginPath();c.ellipse(x,y,34+(i%4)*16,8+(i%3)*3.4,0,0,7);
    c.fillStyle=i%2?'rgba(255,255,220,.08)':'rgba(10,34,20,.17)';c.fill();}
  grassTufts(c,300,232,548);
  // worn dirt apron the arena stands on, wider than the rim
  const bc=boardCorners(),[x0,y0]=bc[0],[x1,y1]=bc[2];
  c.beginPath();c.ellipse((x0+x1)/2,y1+26,(x1-x0)/2+96,44,0,0,7);
  c.fillStyle='rgba(122,92,56,.55)';c.fill();
  c.beginPath();c.ellipse((x0+x1)/2,y1+22,(x1-x0)/2+70,34,0,0,7);
  c.fillStyle='rgba(150,116,72,.5)';c.fill();
  for(let i=0;i<60;i++){
    c.fillStyle=i%2?'rgba(255,240,200,.20)':'rgba(70,48,26,.4)';
    c.beginPath();
    c.ellipse(x0-70+((i*211)%(x1-x0+140)),y1+2+((i*67)%44),
      4+(i%3)*3,1.8+(i%2)*1.4,0,0,7);c.fill();}
  // side clusters with depth: far small, near large, never on the rim
  // V21 measured side zones: board rim outer edge x=126 / x=1154.
  // Every scenery mass stays inside x<=118 or x>=1162, clear of rim,
  // towers and HUD — nothing half-clipped behind the board any more.
  const clusters=[[44,258,.7],[38,428,1.02],[80,500,.9],
    [1236,262,.72],[1244,440,1.05],[1202,506,.88]];
  for(const[x,y,s]of clusters){pineTree(c,x,y,s);
    pineTree(c,x+(x<640?26:-26),y+14,s*.66);}
  for(const[x,y,s]of[[62,382,.88],[1220,394,.94],[52,528,.8],[1230,532,.84]])
    rockMass(c,x,y,s);
  // V17 side landmarks (benchmark depth): windmill on the left
  // rise, eclipse shrine gate on the right, cliff strata under the
  // side ground, flower foreground — arena stays the main stage.
  // windmill: tapered stone tower, lit window, four lattice sails
  c.save();c.translate(62,336);c.scale(.76,.76); // sails span x~14..110
  c.beginPath();c.ellipse(-4,4,40,8,-.08,0,7);
  c.fillStyle='rgba(10,26,18,.45)';c.fill();
  const twg=c.createLinearGradient(-20,-104,20,0);
  twg.addColorStop(0,'#e8d9ae');twg.addColorStop(.6,'#c8ae7e');
  twg.addColorStop(1,'#8a6e4a');
  c.beginPath();c.moveTo(-19,0);c.lineTo(-12,-96);c.lineTo(12,-96);
  c.lineTo(19,0);c.closePath();c.fillStyle=twg;c.fill();
  c.strokeStyle='rgba(90,64,34,.55)';c.lineWidth=1.6;
  for(let ly=-78;ly<-8;ly+=17){c.beginPath();
    c.moveTo(-17+(-ly)*.07,ly);c.lineTo(17-(-ly)*.07,ly);c.stroke();}
  c.beginPath();c.moveTo(-16,-96);c.lineTo(0,-122);c.lineTo(16,-96);
  c.closePath();c.fillStyle='#8a4a3a';c.fill();
  c.fillStyle='rgba(255,240,200,.35)';
  c.beginPath();c.moveTo(0,-122);c.lineTo(16,-96);c.lineTo(0,-96);
  c.closePath();c.fill();
  c.fillStyle='#5a4028';c.fillRect(-5,-26,10,26);
  c.fillStyle='rgba(255,205,110,.96)';c.fillRect(-4,-66,8,11);
  c.strokeStyle='#8a6a24';c.lineWidth=1.4;c.strokeRect(-4,-66,8,11);
  c.save();c.translate(0,-104);c.rotate(.62);
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);
    c.strokeStyle='#6a4a26';c.lineWidth=3.4;c.lineCap='round';
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-52);c.stroke();
    c.fillStyle='rgba(243,233,210,.92)';
    c.beginPath();c.moveTo(2,-50);c.lineTo(17,-44);c.lineTo(15,-14);
    c.lineTo(2,-12);c.closePath();c.fill();
    c.strokeStyle='rgba(140,110,70,.8)';c.lineWidth=1.3;
    for(const fy of[-40,-30,-20]){c.beginPath();
      c.moveTo(2.6,fy);c.lineTo(16,fy+4);c.stroke();}}
  c.restore();
  c.beginPath();c.arc(0,-104,5.4,0,7);c.fillStyle='#8a6a24';c.fill();
  c.restore();
  // eclipse shrine gate right: twin pillars, lintel, hanging banner
  c.save();c.translate(1218,362);c.scale(.76,.76); // gate spans x~1174..1262
  c.beginPath();c.ellipse(0,4,44,8,-.06,0,7);
  c.fillStyle='rgba(16,12,40,.5)';c.fill();
  for(const px of[-26,26]){
    const pg=c.createLinearGradient(px-8,-96,px+8,0);
    pg.addColorStop(0,'#9a8ac8');pg.addColorStop(1,'#4a3a7e');
    c.fillStyle=pg;c.fillRect(px-8,-96,16,96);
    c.strokeStyle='rgba(24,18,56,.6)';c.lineWidth=1.5;
    for(let ly=-78;ly<-6;ly+=18){c.beginPath();
      c.moveTo(px-8,ly);c.lineTo(px+8,ly);c.stroke();}
    c.fillStyle='#ffd97a';c.fillRect(px-11,-106,22,11);
    c.fillStyle='rgba(255,205,110,.95)';c.fillRect(px-3,-58,6,12);}
  c.fillStyle='#5e2c8f';c.fillRect(-42,-122,84,17);
  c.fillStyle='rgba(255,240,200,.35)';c.fillRect(-42,-122,84,4);
  c.strokeStyle='#d8b4fe';c.lineWidth=2;c.strokeRect(-42,-122,84,17);
  c.beginPath();c.arc(0,-113.5,7.4,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(-2.8,-116,6.2,0,7);c.fillStyle='#5e2c8f';c.fill();
  c.beginPath();c.moveTo(-13,-105);c.lineTo(13,-105);c.lineTo(13,-66);
  c.lineTo(0,-56);c.lineTo(-13,-66);c.closePath();
  c.fillStyle='#7a2c8f';c.fill();
  c.fillStyle='rgba(255,240,200,.28)';c.fillRect(-13,-105,5,42);
  c.beginPath();c.arc(0,-88,6,0,7);c.fillStyle='#ffd97a';c.fill();
  c.beginPath();c.arc(-2.4,-90.4,5,0,7);c.fillStyle='#7a2c8f';c.fill();
  // stone lanterns flanking the gate
  for(const lx of[-46,46]){c.fillStyle='#6a6a96';
    c.fillRect(lx-3,-30,6,30);c.fillRect(lx-8,-44,16,14);
    c.beginPath();c.moveTo(lx-11,-44);c.lineTo(lx,-56);
    c.lineTo(lx+11,-44);c.closePath();c.fillStyle='#4a4a7e';c.fill();
    c.fillStyle='rgba(255,205,110,.96)';c.fillRect(lx-4.4,-41,8.8,8.4);}
  c.restore();
  // cliff strata: the side ground is a floating shelf edge
  for(const[edge,dir]of[[0,1],[1280,-1]]){
    for(let i=0;i<5;i++){const yy=468+i*18,ww=96-i*13;
      c.beginPath();
      c.moveTo(edge,yy);c.lineTo(edge+dir*ww,yy+7);
      c.lineTo(edge+dir*(ww-26),yy+19);c.lineTo(edge,yy+18);
      c.closePath();
      c.fillStyle=['#5a4a72','#4c3e66','#40345a','#342a4e','#2a2242'][i];
      c.fill();
      c.strokeStyle='rgba(255,232,200,.28)';c.lineWidth=1.6;
      c.beginPath();c.moveTo(edge,yy);
      c.lineTo(edge+dir*ww,yy+7);c.stroke();}}
  // flower foreground bottom corners + god-ray wash from eclipse
  for(let i=0;i<64;i++){const x=i<32?6+(i*37)%106:1168+(i*41)%106;
    const y=500+((i*53)%46);
    c.strokeStyle='rgba(30,110,60,.8)';c.lineWidth=1.6;
    c.beginPath();c.moveTo(x,y+8);c.lineTo(x,y);c.stroke();
    c.fillStyle=['#ffd97a','#ff9ab8','#d8b4fe','#ffffff'][i%4];
    for(let p=0;p<5;p++){const a=p*Math.PI*2/5;
      c.beginPath();c.arc(x+Math.cos(a)*3,y+Math.sin(a)*3,2.5,0,7);c.fill();}
    c.beginPath();c.arc(x,y,1.8,0,7);c.fillStyle='#ffb35c';c.fill();}
  // V21 god-ray confined to the left side zone, never across board
  const ray=c.createLinearGradient(20,150,118,552);
  ray.addColorStop(0,'rgba(255,214,140,.20)');
  ray.addColorStop(1,'rgba(255,214,140,0)');
  c.fillStyle=ray;
  c.beginPath();c.moveTo(8,150);c.lineTo(64,150);
  c.lineTo(118,552);c.lineTo(28,552);c.closePath();c.fill();
  // foreground grass silhouettes at the very bottom corners
  c.strokeStyle='rgba(12,40,26,.85)';c.lineWidth=3;c.lineCap='round';
  for(let i=0;i<46;i++){const x=i<23?i*7:1280-(i-23)*7;
    c.beginPath();c.moveTo(x,552);
    c.quadraticCurveTo(x+3,530,x+9,516-((i*29)%16));c.stroke();}
  c.restore();}
// Candidate B: stone courtyard — plaza slabs, distant walls, banners.
function _sceneryCourtyard(c){
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  const sky=c.createLinearGradient(0,104,0,200);
  sky.addColorStop(0,'#3a3a8f');sky.addColorStop(1,'#c86a62');
  c.fillStyle=sky;c.fillRect(0,104,W,110);
  c.fillStyle='#2c2a62';c.fillRect(0,150,W,64);
  for(let x=0;x<W;x+=44)c.fillRect(x,134,24,20);
  c.fillStyle='rgba(255,220,170,.35)';c.fillRect(0,150,W,4);
  for(let i=0;i<8;i++){const x=70+i*164;
    c.fillStyle=i%2?'#7a2c8f':'#2c5a8f';
    c.beginPath();c.moveTo(x,158);c.lineTo(x+34,158);c.lineTo(x+34,206);
    c.lineTo(x+17,194);c.lineTo(x,206);c.closePath();c.fill();
    c.beginPath();c.arc(x+17,178,8,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(x+13,175,7,0,7);
    c.fillStyle=i%2?'#7a2c8f':'#2c5a8f';c.fill();}
  const g=c.createLinearGradient(0,214,0,552);
  g.addColorStop(0,'#6a6a96');g.addColorStop(1,'#3a3a66');
  c.fillStyle=g;c.fillRect(0,214,W,338);
  c.strokeStyle='rgba(16,16,40,.5)';c.lineWidth=2;
  for(let y=230;y<552;y+=34){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  for(let x=0;x<W;x+=86){c.beginPath();c.moveTo(x,214);c.lineTo(x-30,552);c.stroke();}
  for(let i=0;i<130;i++){c.fillStyle=i%2?'rgba(255,246,220,.10)':'rgba(10,10,34,.16)';
    c.beginPath();c.ellipse((i*197)%1280,224+((i*149)%316),
      8+(i%4)*6,3+(i%3)*2,0,0,7);c.fill();}
  c.restore();}
function _drawSceneryRaw(c,t){
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  const g=c.createLinearGradient(0,104,0,552);
  g.addColorStop(0,'#2e5a44');g.addColorStop(.6,'#234636');g.addColorStop(1,'#18302a');
  c.fillStyle=g;c.fillRect(0,104,W,448);
  for(let i=0;i<90;i++){const x=(i*197)%1280,y=118+((i*149)%420);
    c.beginPath();c.ellipse(x,y,30+(i%4)*14,8+(i%3)*3,0,0,7);
    c.fillStyle=i%2?'rgba(255,255,220,.07)':'rgba(8,24,16,.16)';c.fill();}
  // meadow texture: grass strokes + dirt flecks across the wilds
  c.lineCap='round';
  for(let i=0;i<420;i++){const x=(i*173)%1280,y=112+((i*131)%432);
    c.strokeStyle=i%2?'rgba(140,230,150,.20)':'rgba(10,44,28,.34)';
    c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+1.6,y-4.4,x+3.6,y-7.4);c.stroke();}
  for(let i=0;i<70;i++){c.fillStyle='rgba(110,82,48,.28)';
    c.beginPath();c.ellipse((i*211)%1280,118+((i*167)%420),
      4+(i%3)*3,2+(i%2)*1.6,0,0,7);c.fill();}
  // river along the south edge, below the field
  c.lineCap='round';
  for(const[wd,col]of[[20,'rgba(46,130,205,.9)'],[12,'rgba(130,215,255,.95)']]){
    c.lineWidth=wd;c.strokeStyle=col;c.beginPath();
    c.moveTo(-30,540);c.quadraticCurveTo(340,512,680,534);
    c.quadraticCurveTo(1000,554,1310,528);c.stroke();}
  // pines/rocks/crystals only outside the boundary polygon
  const bc=boardCorners();
  const inside=(x,y)=>{let inn=false;
    for(let i=0,j=bc.length-1;i<bc.length;j=i++){
      const[xi,yi]=bc[i],[xj,yj]=bc[j];
      if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inn=!inn;}
    return inn;};
  for(let i=0;i<70;i++){
    const x=18+((i*173)%1244),y=126+((i*131)%404);
    if(inside(x,y-14)||inside(x,y+8))continue;
    c.beginPath();c.ellipse(x-9,y+4,21,5.4,-.12,0,7);
    c.fillStyle='rgba(8,20,14,.4)';c.fill();
    if(i%3===0){c.fillStyle='#2c1e12';c.fillRect(x-2,y-8,5,10);
      c.beginPath();c.moveTo(x,y-54);c.lineTo(x+18,y-6);c.lineTo(x-18,y-6);
      c.closePath();c.fillStyle=i%2?'#17603e':'#1e7a4e';c.fill();
      c.beginPath();c.moveTo(x,y-54);c.lineTo(x+18,y-6);c.lineTo(x,y-6);
      c.closePath();c.fillStyle='rgba(255,240,200,.16)';c.fill();}
    else if(i%3===1){c.beginPath();c.moveTo(x-17,y);c.lineTo(x-6,y-22);
      c.lineTo(x+9,y-28);c.lineTo(x+19,y);c.closePath();
      c.fillStyle='#4a4a7e';c.fill();
      c.beginPath();c.moveTo(x-6,y-22);c.lineTo(x+9,y-28);c.lineTo(x+4,y);
      c.lineTo(x-8,y);c.closePath();
      c.fillStyle='rgba(255,240,200,.2)';c.fill();}
    else{c.beginPath();c.moveTo(x-8,y);c.lineTo(x,y-36);c.lineTo(x+8,y);
      c.closePath();c.fillStyle='rgba(150,220,255,.88)';c.fill();
      c.strokeStyle='#4a90c8';c.lineWidth=1.6;c.stroke();}}
  c.restore();}
const _boardCache={};
// V38 clean iso stage (Akmal: v37 jelek, jauh dari TRADEBLADE):
// night meadow, one moon, pine silhouettes at the edges only.
// No windmill, no shrine, no rainbow mountains behind the board.
function _sceneryCleanIso(c){
  const sky=c.createLinearGradient(0,0,0,300);
  sky.addColorStop(0,'#1c2450');sky.addColorStop(.6,'#3a3670');
  sky.addColorStop(1,'#6a5a8e');
  c.fillStyle=sky;c.fillRect(0,0,W,300);
  for(let i=0;i<90;i++){const x=(i*173)%W,y=(i*97)%240;
    c.globalAlpha=.3+.6*Math.abs(Math.sin(i*1.7));c.fillStyle='#ffe9b8';
    c.beginPath();c.arc(x,y,i%6?1.4:2.2,0,7);c.fill();}
  c.globalAlpha=1;
  // crescent moon upper right, clear of the turn order
  c.beginPath();c.arc(1218,150,26,0,7);c.fillStyle='#f7ead2';c.fill();
  c.beginPath();c.arc(1206,142,23,0,7);c.fillStyle='#45407a';c.fill();
  // far hill silhouette
  c.beginPath();c.moveTo(0,268);
  for(let x=0;x<=W;x+=64)c.lineTo(x,238-Math.abs(Math.sin(x*.006+2))*36);
  c.lineTo(W,300);c.lineTo(0,300);c.closePath();
  c.fillStyle='#2c3a5e';c.fill();
  // meadow ground
  const g=c.createLinearGradient(0,260,0,H);
  g.addColorStop(0,'#3f7a4c');g.addColorStop(.5,'#2e633e');
  g.addColorStop(1,'#1e4630');
  c.fillStyle=g;c.fillRect(0,260,W,H-260);
  for(let i=0;i<46;i++){const x=(i*197)%1280,y=280+((i*149)%400);
    c.beginPath();c.ellipse(x,y,40+(i%4)*18,9+(i%3)*3,0,0,7);
    c.fillStyle=i%2?'rgba(255,255,220,.06)':'rgba(8,32,18,.16)';c.fill();}
  grassTufts(c,180,300,700);
  // pines only in the side gaps, never behind the diamond
  for(const[x,y,s]of[[36,330,.9],[74,420,1.15],[30,520,1.3],[92,600,1.1],
      [1244,330,.9],[1206,430,1.15],[1250,530,1.3],[1188,610,1.1]])
    pineTree(c,x,y,s,'#2c7a4c','#17452e');
  for(const[x,y,s]of[[58,640,.9],[1222,650,.95]])rockMass(c,x,y,s);
}
// V38 slim battle HUD: cream unit card left, forecast right,
// ability chips centre-bottom. No legend strip, no spec strip,
// no objective bar, no plan panel — benchmark ramping.
function slimBattleHud(c,G,t){
  const st=G.battle,sel=G.selected,target=G.target;
  const cream='#f7ead2',ink='#2a2118',gold='#c9a24d';
  const card=(x,y,w,h)=>{rr(c,x+3,y+5,w,h,14);
    c.fillStyle='rgba(6,8,20,.55)';c.fill();
    rr(c,x,y,w,h,14);c.fillStyle=cream;c.fill();
    c.strokeStyle=gold;c.lineWidth=2.4;c.stroke();};
  // top-left: title + round + twist, one quiet block
  panel(c,16,14,430,76,'#1c2450','#c9a24d');
  displayText(c,'SHADEFALL',36,40,27,'left');
  txt(c,`BATTLE ${G.battleIdx+1}/${SPEC.battles} · ROUND ${st.round} · YOUR TURN`,
    36,68,14,'#ffe6b0','left','900','Verdana,sans-serif');
  // twist pill under the title block, shade band explained in 1 line
  rr(c,16,98,430,34,17);c.fillStyle='rgba(76,29,149,.92)';c.fill();
  c.strokeStyle='#d8b4fe';c.lineWidth=1.8;c.stroke();
  txt(c,'◆ IN SHADE: DMG ×2 · CRIT 50% · SHADE SLIDES NEXT ROUND',
    231,115,13.5,'#f3e9ff','center','900','Verdana,sans-serif');
  // left unit card
  card(16,552,292,152);
  if(sel){
    const cls=CLASSES.find(z=>z.id===sel.cls);
    c.save();rr(c,28,564,84,84,12);c.clip();
    c.fillStyle=`hsl(${cls?cls.hue:260} 45% 78%)`;c.fillRect(28,564,84,84);
    drawUnit(c,sel,70,646,.62,t,{});c.restore();
    rr(c,28,564,84,84,12);c.strokeStyle=gold;c.lineWidth=2;c.stroke();
    fitTxt(c,sel.name.toUpperCase(),206,578,176,21,ink);
    txt(c,`${cls?cls.name:''} · ${RANKS[sel.rank]}`.toUpperCase(),
      206,600,12,'#7a6a4a','center','900','Verdana,sans-serif');
    txt(c,`HP ${sel.hp}/${sel.maxHp}`,206,626,19,'#b03a3a','center','900','Verdana,sans-serif');
    txt(c,`ATK ${sel.atk} · DEF ${sel.def} · MOV ${sel.move} · RNG ${sel.range}`,
      160,668,14.5,ink,'center','900','Verdana,sans-serif');
    txt(c,inShade(sel.x,sel.y,st.sunPhase)?'◆ IN SHADE — STRIKE ×2'
      :terrainAt(st,sel.x,sel.y).name.toUpperCase(),
      160,690,13,inShade(sel.x,sel.y,st.sunPhase)?'#7a2cbe':'#7a6a4a',
      'center','900','Verdana,sans-serif');
  }
  // centre ability chips, slim
  if(sel){
    const abs=ABILITIES.filter(a=>a.cls===sel.cls);
    const cls=CLASSES.find(z=>z.id===sel.cls);
    const shadeOn=inShade(sel.x,sel.y,st.sunPhase);
    abs.forEach((ab,i)=>{
      const x=324+i*156,y=596,w=144,h=108;
      const active=G.ability&&G.ability.id===ab.id;
      card(x,y,w,h);
      if(active){rr(c,x,y,w,h,14);c.strokeStyle='#7a2cbe';
        c.lineWidth=4;c.stroke();}
      abilityIcon(c,x+w/2,y+30,22,ab.kind,cls?cls.hue:260);
      c.beginPath();c.arc(x+20,y+20,12,0,7);c.fillStyle='#ffb35c';c.fill();
      c.strokeStyle='#8a5a18';c.lineWidth=2;c.stroke();
      txt(c,String(ab.cost),x+20,y+20,13,'#241a08','center','900','Verdana,sans-serif');
      txt(c,String(i+1),x+w-16,y+20,13,'#7a6a4a','center','900','Verdana,sans-serif');
      fitTxt(c,ab.name.toUpperCase(),x+w/2,y+66,w-14,15,ink);
      txt(c,ab.kind==='heal'?`HEAL ${ab.power+6}`:ab.kind==='buff'?'+2 DEF'
        :`${ab.power} PWR${shadeOn&&['dmg','aoe','dot'].includes(ab.kind)?` ◆×2`:''}`,
        x+w/2,y+90,17,shadeOn?'#7a2cbe':'#b03a3a','center','900','Verdana,sans-serif');
    });
  }
  // right forecast card + END TURN
  card(964,552,300,152);
  txt(c,'FORECAST',1114,574,15,'#7a6a4a','center','900','Verdana,sans-serif');
  if(sel&&target&&G.ability){
    const f=forecast(st,sel,target,G.ability);
    fitTxt(c,`${sel.name} → ${target.name}`,1114,598,272,16,ink);
    fitTxt(c,`${f.dmg} DMG${f.kill?' → FALLS ☠':` → HP ${Math.max(0,target.hp-f.dmg)}`}`,
      1114,630,272,32,f.shade?'#7a2cbe':'#b03a3a');
    fitTxt(c,`${G.ability.power} PWR +${sel.atk} ATK −${target.def} DEF${f.shade?' · ×2 SHADE':''} = ${f.dmg}`,
      1114,654,272,14,'#5a4a34');
    txt(c,`CRIT ${f.crit}%${target.intent?` · INTENT ▲${target.intent.dmg}`:''}`,
      1114,674,13.5,'#b03a3a','center','900','Verdana,sans-serif');
  }else txt(c,'Select a unit, then a foe',1114,630,15,'#7a6a4a',
    'center','800','Verdana,sans-serif');
  rr(c,1096,14,168,48,14);c.fillStyle='#c25e2c';c.fill();
  c.strokeStyle='#ffd97a';c.lineWidth=2.4;c.stroke();
  txt(c,'END TURN ▸',1180,38,19,'#fff3d0','center','900','Verdana,sans-serif');
  txt(c,`${SPEC.forms} FORMS · ${SPEC.abilities} ABILITIES · ${SPEC.foes} FOES · ${SPEC.bosses} BOSSES · ${SPEC.battles} BATTLES · ${SPEC.relics} RELICS`,
    640,712,12.5,'rgba(247,234,210,.85)','center','800','Verdana,sans-serif');
}
export function drawBattle(c,G,t){
  setComp(G.comp||'iso');
  const st=G.battle;
  if(BOARD!=='iso'){
    backdrop(c,t,true);
    topbar(c,G,`BATTLE ${G.battleIdx+1}/${SPEC.battles} · ${ACTS[Math.floor(G.battleIdx/8)].name}`);
    twistBanner(c,16,54,688,
      `ROUND ${st.round} · STRIKE FROM THE SHADOW — DMG ×2 · CRIT 50%`,18);
  }
  if(BOARD!=='iso')turnOrder(c,G,t);
  // V16 objective strip + eclipse dial + shadow forecast (benchmark:
  // objective strip, sun dial, next-round shadow warning). Zone
  // x300-980 y100-124, clear of corner towers (x140/1140) and board.
  // Drawn AFTER the cached board layer, which would cover it.
  const drawObjective=()=>{
    const foes=st.units.filter(u=>u.alive&&u.side==='enemy').length;
    const next=(st.sunPhase+2)%16;
    const gain=st.units.filter(u=>u.alive&&u.side==='player'
      &&!inShade(u.x,u.y,st.sunPhase)&&inShade(u.x,u.y,next)).length;
    const lose=st.units.filter(u=>u.alive&&u.side==='player'
      &&inShade(u.x,u.y,st.sunPhase)&&!inShade(u.x,u.y,next)).length;
    panel(c,300,100,680,24,'rgba(22,18,54,.94)','#c9a24d');
    // eclipse dial: arc with sun marker at current phase
    c.strokeStyle='rgba(255,217,122,.8)';c.lineWidth=2;
    c.beginPath();c.arc(330,124,17,Math.PI,0);c.stroke();
    const ang=Math.PI-(st.sunPhase/15)*Math.PI;
    c.beginPath();c.arc(330+Math.cos(ang)*17,124-Math.sin(ang)*17,4.6,0,7);
    c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(328+Math.cos(ang)*17,122-Math.sin(ang)*17,4,0,7);
    c.fillStyle='#2a2060';c.fill();
    fitTxt(c,`DEFEAT ALL FOES · ${foes} LEFT · SHADE SLIDES NEXT → +${gain} GAIN · −${lose} LOSE`,
      664,112,600,15,'#ffe6b0');
  };
  const sel=G.selected;
  const moves=sel&&sel.side==='player'?moveRange(st,sel):new Map();
  const atk=sel?attackTiles(st,sel).map(([x,y])=>x+','+y):[];
  // scenery outside a hard boundary; v7 valley kept only for comp a/b/c
  const square=RECT.includes(BOARD)||BOARD==='persp';
  // static board layer cache: scenery+rim+tiles+shade, keyed by state
  const boardKey=[BOARD,G.bg||'horizon',st.sunPhase,st.terrain.flat().join(','),
    [...moves.keys()].join(';'),atk.join(';')].join('|');
  const realC=c;let boardOff=null;
  if(_boardCache[boardKey])c.drawImage(_boardCache[boardKey],0,0,W,H);
  else{let boardCtx;[boardOff,boardCtx]=mkCanvas(W,H);c=boardCtx;
  // ---- static board layer (skipped on cache hit) ----
  if(square||BOARD==='iso'||BOARD==='calm'||BOARD==='wide')drawScenery(c,t,G.bg);
  else drawValley(c,G,t,G.comp||'a');
  const bc=boardCorners();
  // field boundary: stone rim + gold war-line, tegas against scenery.
  // Arena gets a raised stone frame with corner posts.
  c.save();
  if(RECT.includes(BOARD)){
    const[x0,y0]=bc[0],[x1,y1]=bc[2];
    // arena slab extruded south onto the scenery (base y1+14 -> +24,
    // still 10px clear of the bottom panel zone at y560)
    c.fillStyle='rgba(8,16,12,.5)';
    rr(c,x0-20,y0-2,(x1-x0)+40,(y1-y0)+38,16);c.fill();
    const eg=c.createLinearGradient(x0,y1,x0,y1+26);
    eg.addColorStop(0,'#3a3a66');eg.addColorStop(1,'#1c1c3e');
    c.fillStyle=eg;c.fillRect(x0-14,y1+12,(x1-x0)+28,12);
    c.strokeStyle='rgba(255,240,210,.16)';c.lineWidth=1.4;
    for(let i=0;i<26;i++){const sx=x0-8+i*40;
      c.beginPath();c.moveTo(sx,y1+14);c.lineTo(sx+22,y1+22);c.stroke();}
    c.shadowColor='rgba(6,10,8,.7)';c.shadowBlur=16;c.shadowOffsetY=8;
    rr(c,x0-14,y0-14,(x1-x0)+28,(y1-y0)+28,14);
    const rg=c.createLinearGradient(x0,y0,x0,y1);
    rg.addColorStop(0,'#5a5a8e');rg.addColorStop(.5,'#3e3e6e');rg.addColorStop(1,'#2a2a52');
    c.fillStyle=rg;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
    // stacked rim stones: two courses of rounded blocks, lit tops,
    // shaded bellies, deterministic size/offset jitter
    let rseed=987654321;
    const rrnd=()=>{rseed=(rseed*1664525+1013904223)>>>0;return rseed/4294967296;};
    const stone=(sx,sy,sw,sh)=>{
      const sg=c.createLinearGradient(sx,sy,sx,sy+sh);
      const lv=38+rrnd()*16;
      sg.addColorStop(0,`hsl(244 30% ${lv+17}%)`);
      sg.addColorStop(.55,`hsl(244 30% ${lv}%)`);
      sg.addColorStop(1,`hsl(244 34% ${lv-15}%)`);
      rr(c,sx,sy,sw,sh,5);c.fillStyle=sg;c.fill();
      c.strokeStyle='rgba(10,10,30,.65)';c.lineWidth=1.4;c.stroke();
      c.fillStyle='rgba(255,246,220,.4)';c.fillRect(sx+3,sy+1.6,sw-6,2);
      for(let i=0;i<3;i++){c.fillStyle='rgba(255,246,220,.13)';
        c.beginPath();c.ellipse(sx+4+rrnd()*(sw-8),sy+3+rrnd()*(sh-6),
          2.6,1.2,0,0,7);c.fill();}
      if(rrnd()<.4){c.fillStyle='rgba(74,180,96,.55)';
        c.beginPath();c.ellipse(sx+sw*.7,sy+1.6,7,2.4,0,0,7);c.fill();}};
    for(let i=0;i<GW*2;i++){const sx=x0-13+i*(TW/2)+1;
      stone(sx,y0-13,TW/2-2.4,6.4);stone(sx+((i%2)?7:-3),y0-6.4,TW/2-2.4,6.4);
      stone(sx,y1+6.6,TW/2-2.4,6.4);stone(sx+((i%2)?-3:7),y1-.2,TW/2-2.4,6.4);}
    for(let i=0;i<GH*2;i++){const sy=y0-13+i*(TH/2)+1;
      stone(x0-13,sy,6.4,TH/2-2.4);stone(x0-6.4,sy+((i%2)?5:-2),6.4,TH/2-2.4);
      stone(x1+6.6,sy,6.4,TH/2-2.4);stone(x1-.2,sy+((i%2)?-2:5),6.4,TH/2-2.4);}
    rr(c,x0-14,y0-14,(x1-x0)+28,(y1-y0)+28,14);
    c.strokeStyle='#ffd97a';c.lineWidth=3;c.stroke();
    rr(c,x0-7,y0-7,(x1-x0)+14,(y1-y0)+14,10);
    c.strokeStyle='rgba(255,246,220,.55)';c.lineWidth=1.4;c.stroke();
    // massed corner towers with gold caps (tops clear the banner zone)
    for(const[px,py]of bc){
      c.fillStyle='rgba(8,16,12,.45)';
      c.beginPath();c.ellipse(px-7,py+13,25,7,-.1,0,7);c.fill();
      const tg=c.createLinearGradient(px-17,py-30,px+17,py+14);
      tg.addColorStop(0,'#6a6aa8');tg.addColorStop(.55,'#44447c');
      tg.addColorStop(1,'#2a2a52');
      rr(c,px-17,py-30,34,44,7);c.fillStyle=tg;c.fill();
      c.strokeStyle='rgba(10,10,30,.7)';c.lineWidth=1.8;c.stroke();
      c.strokeStyle='rgba(14,14,38,.55)';c.lineWidth=1.4;
      for(const ly of[-18,-6,6]){c.beginPath();
        c.moveTo(px-16,py+ly);c.lineTo(px+16,py+ly);c.stroke();}
      c.fillStyle='rgba(255,246,220,.4)';c.fillRect(px-15,py-28,30,2.6);
      c.fillStyle='#ffd97a';c.fillRect(px-19,py-36,38,7);
      c.fillStyle='#c9a24d';c.fillRect(px-19,py-31,38,2.4);
      for(let i=0;i<3;i++)c.fillRect(px-16+i*13,py-43,8,8);
      c.fillStyle='rgba(255,205,110,.95)';c.fillRect(px-3,py-16,6,9);
      // war banner on each corner tower, side colour by corner
      const bcol=(px<640)===(py<360)?'#1e9ab8':'#c23b5e';
      c.beginPath();c.moveTo(px+3,py-43);c.lineTo(px+27,py-37);
      c.lineTo(px+3,py-30);c.closePath();c.fillStyle=bcol;c.fill();
      c.fillStyle='rgba(255,240,200,.4)';
      c.beginPath();c.moveTo(px+3,py-43);c.lineTo(px+27,py-37);
      c.lineTo(px+3,py-37);c.closePath();c.fill();}}
  c.beginPath();bc.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
  c.closePath();
  c.strokeStyle='rgba(24,18,54,.85)';c.lineWidth=BOARD==='iso'?5:9;c.stroke();
  c.strokeStyle='#ffd97a';c.lineWidth=BOARD==='iso'?2:3;c.stroke();
  c.strokeStyle='rgba(255,246,220,.85)';c.lineWidth=1.2;c.stroke();
  // boundary torches at the four corners of the field (not iso: clean)
  for(const[px,py]of BOARD==='iso'?[]:bc){
    c.fillStyle='#3a2a18';c.fillRect(px-2,py-16,5,18);
    const fl=1+.18*Math.sin(t*7+px);
    const fg=c.createRadialGradient(px,py-24,1,px,py-24,17*fl);
    fg.addColorStop(0,'rgba(255,230,170,.98)');
    fg.addColorStop(.45,'rgba(255,150,60,.75)');
    fg.addColorStop(1,'rgba(255,120,40,0)');
    c.fillStyle=fg;c.beginPath();c.arc(px,py-24,17*fl,0,7);c.fill();}
  c.restore();
  // tiles back to front
  for(let s=0;s<GW+GH-1;s++)for(let gx=0;gx<GW;gx++){const gy=s-gx;
    if(gy<0||gy>=GH)continue;
    const[cx,cy]=iso(gx,gy);
    let hl=null;
    // range wash stays light so terrain identity still reads under it;
    // the white inner border carries the move/strike meaning
    if(moves.has(gx+','+gy))hl='rgba(0,210,255,.10)';
    if(atk.includes(gx+','+gy)&&st.units.some(u=>u.alive&&u.side==='enemy'&&u.x===gx&&u.y===gy))
      hl='rgba(255,64,64,.40)';
    if(square)squareTile(c,gx,gy,st.terrain[gy][gx],
      inShade(gx,gy,st.sunPhase),hl);
    else if(BOARD==='iso')diamondTile(c,gx,gy,st.terrain[gy][gx],
      inShade(gx,gy,st.sunPhase),hl);
    else isoTile(c,cx,cy,TW,TH,st.terrain[gy][gx],
      inShade(gx,gy,st.sunPhase),hl,BOARD==='calm'||BOARD==='wide'?'calm':'vivid');}
  // V13 range language readable in a still: cyan corner ticks + centre
  // dot on every reachable tile, red corner brackets on strike tiles.
  if(square){
    for(const key of moves.keys()){
      const[gx,gy]=key.split(',').map(Number);
      const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
      const lf=liftOf(st.terrain[gy][gx]),top=cy-ch/2-lf;
      c.strokeStyle='rgba(140,240,255,.95)';c.lineWidth=2.6;c.lineCap='round';
      for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){
        const px=cx+sx*(cw/2-5),py=top+ch/2+sy*(ch/2-5);
        c.beginPath();c.moveTo(px-sx*9,py);c.lineTo(px,py);
        c.lineTo(px,py-sy*7);c.stroke();}
      c.fillStyle='rgba(190,250,255,.9)';
      c.beginPath();c.arc(cx,top+ch/2,2.6,0,7);c.fill();}
    for(const key of atk){
      const[gx,gy]=key.split(',').map(Number);
      if(!st.units.some(u=>u.alive&&u.side==='enemy'&&u.x===gx&&u.y===gy))continue;
      const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
      const lf=liftOf(st.terrain[gy][gx]),top=cy-ch/2-lf;
      c.strokeStyle='rgba(255,92,92,.98)';c.lineWidth=3;c.lineCap='round';
      for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){
        const px=cx+sx*(cw/2-3),py=top+ch/2+sy*(ch/2-3);
        c.beginPath();c.moveTo(px-sx*13,py);c.lineTo(px,py);
        c.lineTo(px,py-sy*10);c.stroke();}}}
  if(BOARD==='iso'){ // same range language on diamond vertices
    const tick=(gx,gy,col,lw,len)=>{
      const[cx,cy]=iso(gx,gy),top=cy-liftOf(st.terrain[gy][gx]);
      c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';
      for(const[dx,dy]of[[0,-1],[1,0],[0,1],[-1,0]]){
        const px=cx+dx*(TW/2-6),py=top+dy*(TH/2-3);
        c.beginPath();
        c.moveTo(px-dx*len-dy*len*.5,py-dy*len*.5+dx*len*.25);
        c.lineTo(px,py);
        c.lineTo(px-dx*len+dy*len*.5,py-dy*len*.5-dx*len*.25);
        c.stroke();}};
    for(const key of moves.keys()){
      const[gx,gy]=key.split(',').map(Number);
      tick(gx,gy,'rgba(140,240,255,.95)',2.6,11);
      const[cx,cy]=iso(gx,gy);
      c.fillStyle='rgba(190,250,255,.9)';
      c.beginPath();c.arc(cx,cy-liftOf(st.terrain[gy][gx]),2.6,0,7);c.fill();}
    for(const key of atk){
      const[gx,gy]=key.split(',').map(Number);
      if(!st.units.some(u=>u.alive&&u.side==='enemy'&&u.x===gx&&u.y===gy))continue;
      tick(gx,gy,'rgba(255,92,92,.98)',3.2,15);}}
  // eclipse beam: pulsing violet-magenta diagonal band (x+y in shade
  // range), clipped inside the field so it never spills onto scenery.
  const gp=(gx,gy)=>{const u=(gx+.5)/GW,v=(gy+.5)/GH;
    const tx=bc[0][0]+(bc[1][0]-bc[0][0])*u,ty=bc[0][1]+(bc[1][1]-bc[0][1])*u;
    const bx=bc[3][0]+(bc[2][0]-bc[3][0])*u,by=bc[3][1]+(bc[2][1]-bc[3][1])*u;
    return[tx+(bx-tx)*v,ty+(by-ty)*v];};
  c.save();
  c.beginPath();bc.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
  c.closePath();c.clip();
  const sp=st.sunPhase;
  // strip polygon in grid space, Sutherland-clipped to the field rect
  let poly=[[sp-1,-.5],[sp+2,-.5],[-.5,sp+2],[-.5,sp-1]];
  const clipEdge=(pts,inside,cut)=>{const out=[];
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];
      if(inside(a))out.push(a);
      if(inside(a)!==inside(b))out.push(cut(a,b));}
    return out;};
  const lerpPt=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  poly=clipEdge(poly,p=>p[0]>=-.5,(a,b)=>lerpPt(a,b,(-.5-a[0])/(b[0]-a[0])));
  poly=clipEdge(poly,p=>p[0]<=GW-.5,(a,b)=>lerpPt(a,b,(GW-.5-a[0])/(b[0]-a[0])));
  poly=clipEdge(poly,p=>p[1]>=-.5,(a,b)=>lerpPt(a,b,(-.5-a[1])/(b[1]-a[1])));
  poly=clipEdge(poly,p=>p[1]<=GH-.5,(a,b)=>lerpPt(a,b,(GH-.5-a[1])/(b[1]-a[1])));
  const pts=poly.map(p=>gp(p[0],p[1]));
  if(BOARD==='iso'){ // x+y band = one clean horizontal band on iso
    const yA=OY+(sp-2)*TH/2,yB=OY+(sp+2)*TH/2;
    const bg=c.createLinearGradient(0,yA,0,yB);
    bg.addColorStop(0,'rgba(216,180,254,0)');
    bg.addColorStop(.18,`rgba(147,51,234,${.42+.08*Math.sin(t*2.6)})`);
    bg.addColorStop(.82,`rgba(147,51,234,${.42+.08*Math.sin(t*2.6)})`);
    bg.addColorStop(1,'rgba(236,72,153,0)');
    c.fillStyle=bg;c.fillRect(0,yA,W,yB-yA);
    c.globalAlpha=.5;c.strokeStyle='#e9d5ff';c.lineWidth=2.4;
    for(const yy of[yA+8,yB-8]){c.beginPath();
      c.moveTo(0,yy);c.lineTo(W,yy);c.stroke();}
    c.globalAlpha=1;}
  else if(!square){ // old iso: band edges hug tile edges, fill the strip
    c.globalAlpha=.38+.1*Math.sin(t*2.6);
    c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
    c.closePath();
    const bg=c.createLinearGradient(pts[0][0],pts[0][1],
      pts[Math.floor(pts.length/2)][0],pts[Math.floor(pts.length/2)][1]);
    bg.addColorStop(0,'#d8b4fe');bg.addColorStop(.55,'#a855f7');bg.addColorStop(1,'#ec4899');
    c.fillStyle=bg;c.fill();
    c.globalAlpha=.85;c.strokeStyle='#f3e9ff';c.lineWidth=2.2;c.stroke();}
  else{ // square: shade lives INSIDE its cells — pulsing violet wash +
    // bright cell borders, never a diagonal slicing non-shade cells
    for(let gy=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++){
      if(!inShade(gx,gy,sp))continue;
      const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
      const lf=liftOf(st.terrain[gy][gx]);
      // V21 wash follows the sheared top face exactly (SH=16, see tile)
      const tx=cx-cw/2,tt=cy-ch/2-lf;
      c.beginPath();c.moveTo(tx+SH+2,tt+2);c.lineTo(tx+cw-2,tt+2);
      c.lineTo(tx+cw-SH-2,tt+ch-2);c.lineTo(tx+2,tt+ch-2);c.closePath();
      c.globalAlpha=.20+.08*Math.sin(t*2.6+gx*.7);
      c.fillStyle='#a855f7';c.fill();
      c.globalAlpha=.9;c.strokeStyle='#e9d5ff';c.lineWidth=2.2;
      c.stroke();}
    // V15: the band's two diagonal edges drawn as glowing guide lines
    // across the whole field, so the moving shadow reads as ONE
    // diagonal band in a still (v14: purple cells, band not obvious).
    // Lines sit on cell boundaries (shade centres x+y in sp-1..sp+1,
    // cell extent +-1, so edges at sp-2 / sp+2), never slicing a
    // cell, and stay under the units.
    for(const k of[sp-2,sp+2]){
      const a=[Math.max(-.5,k-(GH-.5)),0],b=[0,Math.max(-.5,k-(GW-.5))];
      a[1]=k-a[0];b[0]=k-b[1];
      if(a[1]<-.5||a[1]>GH-.5||b[0]<-.5||b[0]>GW-.5)continue;
      const pa=gp(a[0],a[1]),pb=gp(b[0],b[1]);
      // V16: soft shadow edge, not a dashed laser — wide translucent
      // violet falloff with a faint solid core, like light failing
      // along the eclipse boundary.
      c.lineCap='round';
      c.globalAlpha=.16+.06*Math.sin(t*2.6);
      c.strokeStyle='#7e22ce';c.lineWidth=22;
      c.beginPath();c.moveTo(pa[0],pa[1]);c.lineTo(pb[0],pb[1]);c.stroke();
      c.globalAlpha=.30+.10*Math.sin(t*2.6);
      c.strokeStyle='#a855f7';c.lineWidth=10;
      c.beginPath();c.moveTo(pa[0],pa[1]);c.lineTo(pb[0],pb[1]);c.stroke();
      // V20: no hard core line — a shadow edge, not a laser
      c.globalAlpha=.26;c.strokeStyle='#e9d5ff';c.lineWidth=3.4;
      c.beginPath();c.moveTo(pa[0],pa[1]);c.lineTo(pb[0],pb[1]);c.stroke();}}
  // sparkles on shade cells only
  for(let gy=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++){
    if(!inShade(gx,gy,sp))continue;
    const[px,py]=BOARD==='iso'?iso(gx,gy):gp(gx,gy);
    c.globalAlpha=.45+.5*Math.abs(Math.sin(t*3.4+gx*1.9+gy));
    c.fillStyle=(gx+gy)%3?'#f3e9ff':'#ffd97a';
    c.beginPath();c.arc(px+((gx*29)%40)-20,py-6+((gy*17)%14),2.2,0,7);c.fill();}
  c.restore();
  if(boardOff){_boardCache[boardKey]=boardOff;
    realC.drawImage(boardOff,0,0,W,H);c=realC;}}
  // ---- end static board layer ----
  // V12 ambient life over the field (Akmal v11: sepi): drifting
  // embers, shade motes and pollen on the wind, corner torch glow
  // flickering live, birds crossing the side sky. Deterministic in t,
  // clipped to the arena, drawn under the units so nothing covers a
  // sprite, HP bar or intent chip.
  if(square){
    c.save();c.beginPath();c.rect(128,118,1024,436);c.clip();
    for(let i=0;i<30;i++){
      const speed=14+(i%5)*7;
      const px=128+((i*197+t*speed)%1024);
      const py=150+((i*149)%380)+Math.sin(t*1.7+i*2.3)*13;
      const tw=.35+.65*Math.abs(Math.sin(t*2.9+i*1.7));
      c.globalAlpha=.75*tw;
      c.fillStyle=i%5===0?'#d8b4fe':i%5===1?'#ffb35c':i%5===2?'#ffe9b8':'#b8f0c8';
      c.beginPath();c.arc(px,py,i%4===0?2.7:1.8,0,7);c.fill();
      if(i%4===0){c.globalAlpha=.22*tw;
        c.beginPath();c.arc(px,py,6.4,0,7);c.fill();}}
    c.globalAlpha=1;
    for(const[px,py]of boardCorners()){
      const fl=1+.22*Math.sin(t*7.3+px*1.7);
      const fg=c.createRadialGradient(px,py-24,1,px,py-24,26*fl);
      fg.addColorStop(0,'rgba(255,230,170,.55)');
      fg.addColorStop(.5,'rgba(255,150,60,.22)');
      fg.addColorStop(1,'rgba(255,120,40,0)');
      c.fillStyle=fg;c.beginPath();c.arc(px,py-24,26*fl,0,7);c.fill();}
    c.restore();
    // birds in the side sky gaps, never over the board or banner
    c.strokeStyle='rgba(30,22,64,.85)';c.lineWidth=2.2;c.lineCap='round';
    for(let i=0;i<6;i++){
      const bx=(i<3?16:1172)+((t*22+i*37)%84);
      const by=168+i*34+Math.sin(t*2.2+i*1.9)*7;
      const flap=Math.sin(t*9+i*2.1)*4.4;
      c.beginPath();c.moveTo(bx-8,by+flap);
      c.quadraticCurveTo(bx-3,by-3,bx,by);
      c.quadraticCurveTo(bx+3,by-3,bx+8,by+flap);c.stroke();}}
  // units sorted by depth
  const sorted=[...st.units].filter(u=>u.alive).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  for(const u of sorted){
    const[cx,cy]=iso(u.x,u.y);
    const isSel=sel&&sel.uid===u.uid,isTgt=G.target&&G.target.uid===u.uid;
    const fx=G.fxUnit&&G.fxUnit[u.uid];
    // V10 UNIFORM ANCHOR (Akmal v9: feet sometimes mid-cell, sometimes
    // on the bottom line — that was anchor cy+16-lift, 8px from the
    // slab's bottom edge, shifted again by lift 1..19). Now every
    // unit's feet plant at the SAME point of its slab top face:
    // centre-x, centre-y + 4px (cell is 100x48, top face centre is
    // cy-lift, bottom edge cy+24-lift, so feet sit 20px above the
    // bottom line on every terrain). Elevation still raises the
    // whole slab+unit together, deliberately. HP/intent offsets are
    // fixed from the anchor: HP bar 80px above feet (92 boss).
    const us=BOARD==='iso'?(u.boss?.76:.64):square?(u.boss?.85:.73):(u.boss?.98:.82)*(TW/92);
    const ulift=liftOf(st.terrain[u.y][u.x]);
    const anchorY=cy+(BOARD==='iso'?3-ulift:square?4-ulift:6);
    if(isSel||isTgt){const pr=30+3*Math.sin(t*4);
      c.beginPath();c.ellipse(cx,anchorY+3,pr,pr*.4,0,0,7);
      c.strokeStyle=isSel?'#ffd97a':'#ff5c7a';c.lineWidth=3.4;c.stroke();}
    drawUnit(c,u,cx+(fx?fx.dx:0),anchorY+(fx?fx.dy:0),us,t,
      {shade:inShade(u.x,u.y,st.sunPhase),flash:fx&&fx.flash>0});
    const hpY=anchorY-(BOARD==='iso'?(u.boss?76:64):square?(u.boss?92:80):(u.boss?100:88));
    hpBar(c,cx,hpY,BOARD==='iso'?44:54,u.hp,u.maxHp,u.side);
    if(u.side==='enemy'&&u.intent){
      // intent chip beside the HP bar: exact incoming damage, readable
      // at a glance, never climbs into the banner
      const ix=cx>1000?cx-84:cx+30;
      panel(c,ix,hpY-7,54,24,'#7a1f3a','#ff9a8a');
      txt(c,`▲${u.intent.dmg}${u.intent.shade?'◆':''}${u.intent.kill?'☠':''}`,
        ix+27,hpY+5,13.5,'#ffffff','center','900','Verdana,sans-serif');}
    // V13: YOU/TARGET on dark plaques so the callouts survive any
    // tile colour underneath in a still screenshot.
    if(isSel||isTgt){
      const label=isSel?'▼ YOU':'TARGET ▼',pw=isSel?62:82;
      const px2=cx+(isSel?-34:34);
      panel(c,px2-pw/2,hpY-30,pw,21,isSel?'#4a3208':'#5e1226',
        isSel?'#ffd97a':'#ff9a8a');
      txt(c,label,px2,hpY-19.5,12.5,isSel?'#ffe9ad':'#ffd3da','center',
        '900','Verdana,sans-serif');}}
  if(BOARD==='iso'){turnOrder(c,G,t);slimBattleHud(c,G,t);}
  else{drawObjective();terrainLegend(c,G);bottomStrip(c,G,t);specStrip(c);}
}
// Campaign world map: three living biomes, a dimensional war-road,
// landmarks, massed labelled nodes. Zones: title 54-96 · world
// 0-1280x104-552 · squad 16-560x560-684 · next 576-964x560-684 ·
// enter 980-1264x560-684 · spec 692-720. No overlap anywhere.
const nodeXY=n=>[64+n.i*50,200+((n.y-160)/280)*290];
function mapLandmark(c,kind,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);
  if(kind==='volcano'){
    c.beginPath();c.ellipse(-8,4,78,11,-.06,0,7);
    c.fillStyle='rgba(30,14,30,.45)';c.fill();
    c.beginPath();c.moveTo(-72,0);c.lineTo(-40,-46);c.lineTo(-18,-88);
    c.lineTo(14,-88);c.lineTo(38,-48);c.lineTo(74,0);c.closePath();
    const g=c.createLinearGradient(-72,0,74,0);
    g.addColorStop(0,'#5e2c44');g.addColorStop(.45,'#9e4a4a');
    g.addColorStop(.72,'#b85a44');g.addColorStop(1,'#4e2438');
    c.fillStyle=g;c.fill();
    c.save();c.clip();
    // rock strata bands following the cone + gully shading
    for(let i=0;i<6;i++){const yy=-76+i*14,ww=22+i*10;
      c.strokeStyle=i%2?'rgba(255,220,180,.22)':'rgba(30,12,26,.4)';
      c.lineWidth=3;c.beginPath();c.moveTo(-ww,yy);
      c.quadraticCurveTo(0,yy+9,ww,yy);c.stroke();}
    c.strokeStyle='rgba(30,12,26,.5)';c.lineWidth=4;c.lineCap='round';
    for(const gx of[-34,-14,20,42]){c.beginPath();
      c.moveTo(gx*.4,-80);c.quadraticCurveTo(gx,-40,gx*1.25,-4);c.stroke();}
    c.fillStyle='rgba(255,230,190,.30)';
    c.beginPath();c.moveTo(14,-88);c.lineTo(38,-48);c.lineTo(74,0);
    c.lineTo(20,0);c.closePath();c.fill();
    c.restore();
    c.beginPath();c.ellipse(-2,-88,18,6.4,0,0,7);
    c.fillStyle='#3a1408';c.fill();
    c.beginPath();c.ellipse(-2,-89,13.5,4.4,0,0,7);
    c.fillStyle='#ffb35c';c.fill();
    c.beginPath();c.ellipse(-4,-90,6,2.2,0,0,7);
    c.fillStyle='#fff0c0';c.fill();
    // lava flows with glowing cores and dark crust edges
    for(const[fx,fw]of[[-8,7],[10,5.4],[26,4]]){
      c.strokeStyle='#5e1e0c';c.lineWidth=fw+3.4;c.lineCap='round';
      c.beginPath();c.moveTo(fx,-84);
      c.quadraticCurveTo(fx-8,-42,fx+2,-4);c.stroke();
      c.strokeStyle='#ff8a3c';c.lineWidth=fw;
      c.beginPath();c.moveTo(fx,-84);
      c.quadraticCurveTo(fx-8,-42,fx+2,-4);c.stroke();
      c.strokeStyle='#ffd97a';c.lineWidth=fw*.42;
      c.beginPath();c.moveTo(fx,-84);
      c.quadraticCurveTo(fx-8,-42,fx+2,-4);c.stroke();}
    // smoke plume: shaded puffs drifting left
    for(let i=0;i<6;i++){const px=-6-i*10,py=-104-i*15,pr=10+i*3.4;
      c.beginPath();c.arc(px,py+4,pr,0,7);
      c.fillStyle='rgba(90,70,100,.5)';c.fill();
      c.beginPath();c.arc(px-3,py,pr*.82,0,7);
      c.fillStyle='rgba(255,224,190,.55)';c.fill();}}
  else if(kind==='falls'){
    c.beginPath();c.ellipse(-6,6,76,11,-.05,0,7);
    c.fillStyle='rgba(14,30,54,.45)';c.fill();
    // cliff mass with strata, lit left face, shaded right
    c.beginPath();c.moveTo(-62,0);c.lineTo(-54,-98);c.lineTo(54,-98);
    c.lineTo(62,0);c.closePath();
    const cg=c.createLinearGradient(-62,0,62,0);
    cg.addColorStop(0,'#4a74b8');cg.addColorStop(.5,'#3a5a96');
    cg.addColorStop(1,'#263e6e');
    c.fillStyle=cg;c.fill();
    c.save();c.clip();
    for(let i=0;i<7;i++){const yy=-88+i*14;
      c.strokeStyle=i%2?'rgba(255,240,210,.20)':'rgba(12,24,52,.45)';
      c.lineWidth=3;c.beginPath();c.moveTo(-62,yy);
      c.quadraticCurveTo(0,yy+6,62,yy);c.stroke();}
    c.fillStyle='rgba(70,170,100,.55)';
    for(let i=0;i<12;i++){c.beginPath();
      c.ellipse(-52+((i*37)%104),-94+((i*23)%16),9,3.4,0,0,7);c.fill();}
    c.restore();
    // falling water: three ribbons with streaks and foam at the base
    for(let i=0;i<3;i++){const fx=-34+i*30,fw=17-i*2;
      const wg=c.createLinearGradient(fx,-96,fx,-6);
      wg.addColorStop(0,'rgba(220,248,255,.96)');
      wg.addColorStop(1,'rgba(120,200,250,.88)');
      c.fillStyle=wg;c.fillRect(fx,-96,fw,92);
      c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2;
      for(let k=0;k<4;k++){c.beginPath();
        c.moveTo(fx+3+k*4.4,-92);c.lineTo(fx+2+k*4.4,-14);c.stroke();}
      c.fillStyle='rgba(40,100,170,.4)';c.fillRect(fx+fw-4,-96,4,92);}
    c.beginPath();c.ellipse(0,4,68,13.5,0,0,7);
    c.fillStyle='rgba(150,218,255,.94)';c.fill();
    for(const[er,ea]of[[52,.9],[38,.7],[24,.55]]){
      c.strokeStyle=`rgba(255,255,255,${ea})`;c.lineWidth=2.4;
      c.beginPath();c.ellipse(0,4,er,er*.2,0,0,7);c.stroke();}
    for(let i=0;i<16;i++){c.beginPath();
      c.arc(-44+((i*29)%88),-4-((i*17)%12),2.4+(i%3),0,7);
      c.fillStyle='rgba(255,255,255,.75)';c.fill();}
    // mist rainbow arc in the spray
    c.strokeStyle='rgba(255,180,160,.5)';c.lineWidth=4;
    c.beginPath();c.arc(0,-6,56,Math.PI*1.12,Math.PI*1.62);c.stroke();
    c.strokeStyle='rgba(160,220,255,.5)';
    c.beginPath();c.arc(0,-6,49,Math.PI*1.12,Math.PI*1.62);c.stroke();
    pineTree(c,-76,-2,1.05,'#3ec97e','#1e7a52');
    pineTree(c,76,-2,.92,'#3ec97e','#1e7a52');}
  else{ // eclipse throne castle: towers, roofs, banners, stone courses
    c.beginPath();c.ellipse(-8,5,92,12,-.05,0,7);
    c.fillStyle='rgba(16,10,40,.5)';c.fill();
    const wall=(x,y,w,h)=>{const wg=c.createLinearGradient(x,y,x+w,y);
      wg.addColorStop(0,'#4a3f8a');wg.addColorStop(.55,'#332a66');
      wg.addColorStop(1,'#221c4a');
      c.fillStyle=wg;c.fillRect(x,y,w,h);
      c.strokeStyle='rgba(14,10,38,.55)';c.lineWidth=1.5;
      for(let ly=y+14;ly<y+h;ly+=15){c.beginPath();
        c.moveTo(x,ly);c.lineTo(x+w,ly);c.stroke();}
      for(let lx=x+13;lx<x+w;lx+=26){c.beginPath();
        c.moveTo(lx,y);c.lineTo(lx,y+h);c.stroke();}
      c.fillStyle='rgba(255,240,200,.30)';c.fillRect(x,y,w,3);};
    wall(-52,-118,104,118);wall(-80,-86,32,86);wall(48,-86,32,86);
    for(const[bx,bw,by]of[[-52,104,-118],[-80,32,-86],[48,32,-86]]){
      c.fillStyle='#241c52';
      for(let i=0;i<bw;i+=16)c.fillRect(bx+i,by-13,9,13);
      c.fillStyle='rgba(255,240,200,.4)';
      for(let i=0;i<bw;i+=16)c.fillRect(bx+i,by-13,9,2.6);}
    // conical roofs on the side towers
    for(const tx of[-64,64]){
      c.beginPath();c.moveTo(tx-21,-86);c.lineTo(tx,-124);c.lineTo(tx+21,-86);
      c.closePath();
      const rg=c.createLinearGradient(tx-21,-86,tx+21,-86);
      rg.addColorStop(0,'#7a3a9e');rg.addColorStop(.6,'#5e2c8f');
      rg.addColorStop(1,'#3e1e66');
      c.fillStyle=rg;c.fill();
      c.strokeStyle='#d8b4fe';c.lineWidth=1.8;c.stroke();
      c.beginPath();c.arc(tx,-127,3.6,0,7);c.fillStyle='#ffd97a';c.fill();}
    // great roof with shingle rows + eclipse finial
    c.beginPath();c.moveTo(-60,-118);c.lineTo(0,-170);c.lineTo(60,-118);
    c.closePath();
    const rg2=c.createLinearGradient(-60,-118,60,-118);
    rg2.addColorStop(0,'#8a4ab8');rg2.addColorStop(.55,'#5e2c8f');
    rg2.addColorStop(1,'#3a1c66');
    c.fillStyle=rg2;c.fill();
    c.save();c.clip();c.strokeStyle='rgba(20,12,48,.5)';c.lineWidth=2;
    for(let i=1;i<5;i++){c.beginPath();
      c.moveTo(-60+i*12,-118-i*10);c.lineTo(60-i*12,-118-i*10);c.stroke();}
    c.restore();
    c.strokeStyle='#d8b4fe';c.lineWidth=2.4;
    c.beginPath();c.moveTo(-60,-118);c.lineTo(0,-170);c.lineTo(60,-118);c.stroke();
    c.fillStyle='#ffd97a';c.fillRect(-2,-198,4,30);
    c.beginPath();c.arc(0,-204,9,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(-3.6,-207,7.6,0,7);c.fillStyle='#5e2c8f';c.fill();
    c.beginPath();c.moveTo(2,-196);c.lineTo(32,-187);c.lineTo(2,-178);
    c.closePath();c.fillStyle='#c23b6e';c.fill();
    c.fillStyle='rgba(255,240,200,.35)';
    c.beginPath();c.moveTo(2,-196);c.lineTo(32,-187);c.lineTo(2,-187);
    c.closePath();c.fill();
    // arched lit windows with mullions
    for(const[wx,wy]of[[-36,-94],[24,-94],[-68,-58],[58,-58],[-6,-66]]){
      c.beginPath();c.moveTo(wx,wy+15);c.lineTo(wx,wy+4);
      c.quadraticCurveTo(wx+5,wy-3,wx+10,wy+4);c.lineTo(wx+10,wy+15);
      c.closePath();c.fillStyle='rgba(255,205,110,.96)';c.fill();
      c.strokeStyle='#8a6a24';c.lineWidth=1.6;c.stroke();
      c.strokeStyle='rgba(120,80,30,.8)';c.lineWidth=1.3;
      c.beginPath();c.moveTo(wx+5,wy);c.lineTo(wx+5,wy+15);
      c.moveTo(wx,wy+8);c.lineTo(wx+10,wy+8);c.stroke();}
    // hanging banners flanking the gate
    for(const bx of[-38,26]){c.fillStyle='#7a2c8f';c.fillRect(bx,-52,13,34);
      c.beginPath();c.moveTo(bx,-18);c.lineTo(bx+6.5,-11);c.lineTo(bx+13,-18);
      c.closePath();c.fill();
      c.fillStyle='rgba(255,240,200,.28)';c.fillRect(bx,-52,4,34);
      c.beginPath();c.arc(bx+6.5,-38,4.4,0,7);c.fillStyle='#ffd97a';c.fill();
      c.beginPath();c.arc(bx+4.4,-39.6,3.8,0,7);c.fillStyle='#7a2c8f';c.fill();}
    c.beginPath();c.moveTo(-16,0);c.lineTo(-16,-35);
    c.quadraticCurveTo(0,-52,16,-35);c.lineTo(16,0);c.closePath();
    c.fillStyle='#17122e';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=2.6;c.stroke();
    c.strokeStyle='rgba(200,180,240,.55)';c.lineWidth=1.6;
    for(const gx of[-9,-3,3,9]){c.beginPath();
      c.moveTo(gx,-40);c.lineTo(gx,0);c.stroke();}}
  c.restore();}
const _sceneCache={};
function cachedScene(c,key,raw,G,t){
  if(_sceneCache[key]){c.drawImage(_sceneCache[key],0,0,W,H);return;}
  const[off,oc]=mkCanvas(W,H);
  raw(oc,G,t);_sceneCache[key]=off;c.drawImage(off,0,0,W,H);}
export function drawMap(c,G,t){
  cachedScene(c,['map',G.seed,G.battlesWon,G.battleIdx,G.gold,
    G.squad.join(','),G.relics.length].join('|'),drawMapRaw,G,t);
  // V12 living overlay: the cached world stays fast, but clouds,
  // birds, embers and the current-node pulse move every frame —
  // the map is alive in video, not a frozen painting.
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  // V20 depth grade: warm light from the top, cool foreground falloff
  // at the world lip so the landmass sits in space, not on a poster
  const grade=c.createLinearGradient(0,104,0,552);
  grade.addColorStop(0,'rgba(255,232,180,.18)');
  grade.addColorStop(.45,'rgba(255,232,180,0)');
  grade.addColorStop(1,'rgba(16,10,44,.20)');
  c.fillStyle=grade;c.fillRect(0,104,W,448);
  for(let i=0;i<7;i++){const cx=((i*263+t*16)%1420)-70,cy=152+(i%3)*36;
    c.fillStyle='rgba(255,244,230,.36)';
    for(const[ox,r]of[[-34,17],[0,24],[36,18]]){
      c.beginPath();c.ellipse(cx+ox,cy,r*1.5,r*.55,0,0,7);c.fill();}
    c.fillStyle='rgba(120,90,140,.20)';
    c.beginPath();c.ellipse(cx+4,cy+9,44,9,0,0,7);c.fill();}
  c.strokeStyle='rgba(24,18,48,.8)';c.lineWidth=2.2;c.lineCap='round';
  for(let i=0;i<9;i++){const bx=70+((i*157+t*26)%1140),
      by=180+((i*53)%104)+Math.sin(t*3+i)*4,fl=Math.sin(t*9+i*2)*4;
    c.beginPath();c.moveTo(bx-9,by+fl);c.quadraticCurveTo(bx-3,by-4,bx,by);
    c.quadraticCurveTo(bx+3,by-4,bx+9,by+fl);c.stroke();}
  for(let i=0;i<42;i++){
    const px=(i*211+t*(12+(i%4)*6))%1280;
    const py=140+((i*167)%390)+Math.sin(t*1.9+i*2.1)*11;
    c.globalAlpha=.35+.6*Math.abs(Math.sin(t*2.8+i*1.6));
    c.fillStyle=i%4===0?'#d8b4fe':i%4===1?'#ffb35c':'#ffe9b8';
    c.beginPath();c.arc(px,py,i%5===0?2.6:1.7,0,7);c.fill();}
  c.globalAlpha=1;
  // V32 marching light: sparks travel the road the squad has won,
  // always flowing toward the current node — progress you can watch.
  const trail=G.nodes.slice(0,G.battlesWon+1).map(nodeXY);
  if(trail.length>1){
    const segs=[];let total=0;
    for(let i=0;i<trail.length-1;i++){
      const len=Math.hypot(trail[i+1][0]-trail[i][0],
        trail[i+1][1]-trail[i][1]);
      segs.push(len);total+=len;}
    for(let k=0;k<16;k++){
      let d=((k/16)+(t*.045)%1)%1*total;
      let i=0;while(i<segs.length-1&&d>segs[i]){d-=segs[i];i++;}
      const f=segs[i]?d/segs[i]:0;
      const px=trail[i][0]+(trail[i+1][0]-trail[i][0])*f;
      const py=trail[i][1]+(trail[i+1][1]-trail[i][1])*f;
      const tw=.55+.45*Math.sin(t*6+k*2.2);
      c.globalAlpha=tw;c.fillStyle='#ffe9a8';
      c.beginPath();c.arc(px,py,3.1,0,7);c.fill();
      c.globalAlpha=tw*.4;c.fillStyle='#ffb35c';
      c.beginPath();c.arc(px,py,6.4,0,7);c.fill();}
    c.globalAlpha=1;}
  const cur=G.nodes.find(n=>n.current);
  if(cur){const[x,y]=nodeXY(cur),pr=41+4*Math.sin(t*4);
    c.beginPath();c.arc(x,y,pr,0,7);
    c.strokeStyle='rgba(255,243,208,.9)';c.lineWidth=3;c.stroke();
    c.beginPath();c.arc(x,y,pr+9,0,7);
    c.strokeStyle='rgba(255,217,122,.45)';c.lineWidth=2;c.stroke();}
  c.restore();}
// V32 campaign map polish (Akmal: map campaign bisa dipoles lagi).
// Audit of v31: landmarks sat flat behind the road with no name or
// aura, act banners were plain name plates, the road gave no sense
// of direction, and the world lip was a flat poster edge. Now each
// landmark burns with an aura + name plaque in a road-free gap, act
// banners carry battle span + exact boss + progress pips, chevrons
// point down every road stretch, special nodes halo in kind colour,
// foreground hills/corner dressing + compass + gold frame give the
// land depth, and overlay sparks march the won road to YOU.
function drawMapRaw(c,G,t){
  backdrop(c,t,true);topbar(c,G,'CAMPAIGN MAP');
  twistBanner(c,16,54,796,
    '24 BATTLES · 3 ACTS · THE ECLIPSE THRONE ENDS THE RUN',18);
  slabBar(c,828,54,436,42,'#4a38a8','#372a86');
  txt(c,'⚔ BATTLE · ★ ELITE · ? OMEN · ♛ BOSS',1046,76,16.5,'#ffe6b0',
    'center','900','Verdana,sans-serif');
  // ---- the world, edge to edge ----
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  const biomes=[
    {x1:452,top:'#8ee05e',mid:'#5cbc52',bot:'#38824e',name:'ACT I · THE VALE OF EMBERS',nc:'#fff3d0'},
    {x1:876,top:'#5accee',mid:'#3690d8',bot:'#2662a8',name:'ACT II · THE DROWNED STAIR',nc:'#e2f4ff'},
    {x1:1280,top:'#a870e8',mid:'#7d4fd0',bot:'#4c309c',name:'ACT III · THE ECLIPSE THRONE',nc:'#f3e9ff'}];
  let bx=0;
  for(const b of biomes){
    const g=c.createLinearGradient(0,104,0,552);
    g.addColorStop(0,b.top);g.addColorStop(.55,b.mid);g.addColorStop(1,b.bot);
    c.beginPath();c.moveTo(bx,104);
    // wavy living border between biomes
    for(let y=104;y<=552;y+=32)
      c.lineTo(b.x1+Math.sin(y*.03+b.x1)*16,y);
    c.lineTo(bx,552);c.closePath();c.fillStyle=g;c.fill();
    bx=b.x1;}
  // V18 world depth: dawn glow over the vale, eclipse gloom over the
  // throne, waterfalls pouring down the biome seams, island underside
  // strata + cloud sea under the whole campaign landmass.
  // V36 living world composition: sun shafts raking each biome,
  // big painted ground pools, and a bright horizon band so the
  // landmass reads as a place with weather, not three flat stripes
  for(const[sx,sc]of[[120,'255,226,160'],[300,'255,226,160'],
      [560,'190,240,255'],[760,'190,240,255'],[960,'216,180,254'],
      [1160,'216,180,254']]){
    const sg=c.createLinearGradient(sx,104,sx+150,552);
    sg.addColorStop(0,`rgba(${sc},.20)`);sg.addColorStop(1,`rgba(${sc},0)`);
    c.fillStyle=sg;c.beginPath();
    c.moveTo(sx,104);c.lineTo(sx+64,104);c.lineTo(sx+214,552);
    c.lineTo(sx+110,552);c.closePath();c.fill();}
  for(let i=0;i<26;i++){
    const x=40+((i*197)%1200),y=170+((i*149)%350);
    c.beginPath();c.ellipse(x,y,54+(i%4)*22,13+(i%3)*5,-.08,0,7);
    c.fillStyle=i%2?'rgba(255,250,220,.13)':'rgba(14,10,44,.16)';c.fill();}
  const hz=c.createLinearGradient(0,104,0,196);
  hz.addColorStop(0,'rgba(255,240,205,.34)');hz.addColorStop(1,'rgba(255,240,205,0)');
  c.fillStyle=hz;c.fillRect(0,104,W,92);
  const dawn=c.createRadialGradient(200,120,20,200,120,430);
  dawn.addColorStop(0,'rgba(255,226,160,.5)');
  dawn.addColorStop(1,'rgba(255,226,160,0)');
  c.fillStyle=dawn;c.fillRect(0,104,640,448);
  const gloom=c.createRadialGradient(1120,130,20,1120,130,420);
  gloom.addColorStop(0,'rgba(147,51,234,.42)');
  gloom.addColorStop(1,'rgba(147,51,234,0)');
  c.fillStyle=gloom;c.fillRect(760,104,520,448);
  eclipseEmblem(c,1178,168,30);
  for(const sx of[452,876]){
    const wg2=c.createLinearGradient(sx,190,sx,470);
    wg2.addColorStop(0,'rgba(210,244,255,.42)');
    wg2.addColorStop(1,'rgba(210,244,255,.03)');
    c.fillStyle=wg2;c.fillRect(sx-4,196,8,268);
    c.fillStyle='rgba(255,255,255,.5)';
    for(let i=0;i<3;i++)c.fillRect(sx-2.6+i*2.6,204,1.3,238);
    c.fillStyle='rgba(255,246,235,.5)';
    for(const[ox,r]of[[-18,24],[2,32],[24,20]]){
      c.beginPath();c.ellipse(sx+ox,474,r,r*.4,0,0,7);c.fill();}}
  // rolling hill shading + texture flecks per biome
  for(let i=0;i<130;i++){
    const x=(i*197)%1280,y=130+((i*149)%400);
    c.beginPath();c.ellipse(x,y,26+(i%4)*12,7+(i%3)*3,0,0,7);
    c.fillStyle=i%2?'rgba(255,255,230,.10)':'rgba(16,10,44,.13)';c.fill();}
  // terrain texture: contour arcs on hills, grass strokes, rock speckle
  c.lineCap='round';
  for(let i=0;i<46;i++){const x=(i*241)%1280,y=150+((i*173)%380);
    c.strokeStyle='rgba(255,248,224,.16)';c.lineWidth=2;
    c.beginPath();c.arc(x,y,16+(i%4)*9,Math.PI*1.08,Math.PI*1.72);c.stroke();
    c.strokeStyle='rgba(14,10,40,.20)';
    c.beginPath();c.arc(x,y+7,20+(i%4)*9,Math.PI*1.1,Math.PI*1.7);c.stroke();}
  for(let i=0;i<380;i++){const x=(i*173)%1280,y=116+((i*131)%428);
    c.strokeStyle=i%2?'rgba(255,250,230,.15)':'rgba(12,10,38,.22)';
    c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+1.6,y-4.4,x+3.6,y-7.4);c.stroke();}
  for(let i=0;i<90;i++){c.fillStyle=i%2?'rgba(255,246,220,.16)':'rgba(14,10,40,.20)';
    c.beginPath();c.ellipse((i*211)%1280,122+((i*167)%418),
      3+(i%3)*2.6,1.6+(i%2)*1.4,0,0,7);c.fill();}
  // V17 map depth: rolling hill layers per biome (lit crest, shaded
  // foot), flower fields, cloud shadows drifting over the land
  for(const[hx0,hx1,hcol]of[[0,452,'46,120,62'],[452,876,'36,96,150'],
      [876,1280,'84,54,150']]){
    for(let layer=0;layer<3;layer++){
      const base=250+layer*108,amp=34-layer*6;
      c.beginPath();c.moveTo(hx0,552);
      for(let x=hx0;x<=hx1;x+=36)
        c.lineTo(x,base-Math.abs(Math.sin(x*.009+layer*2.4+hx0))*amp
          -Math.sin(x*.024+layer)*8);
      c.lineTo(hx1,552);c.closePath();
      c.fillStyle=`rgba(${hcol},${.16+layer*.13})`;c.fill();
      c.strokeStyle='rgba(255,246,220,.30)';c.lineWidth=2;c.stroke();}}
  for(let i=0;i<64;i++){const x=(i*167)%1280,y=150+((i*181)%386);
    c.fillStyle=['rgba(255,217,122,.85)','rgba(255,154,184,.85)',
      'rgba(216,180,254,.85)','rgba(255,255,255,.85)'][i%4];
    for(let p=0;p<5;p++){const a=p*Math.PI*2/5;
      c.beginPath();c.arc(x+Math.cos(a)*2.6,y+Math.sin(a)*2.6,2.1,0,7);c.fill();}
    c.beginPath();c.arc(x,y,1.5,0,7);c.fillStyle='#ffb35c';c.fill();}
  for(const[cx,cy]of[[240,300],[620,240],[1020,330],[420,470],[900,180]]){
    c.fillStyle='rgba(24,18,58,.20)';
    c.beginPath();c.ellipse(cx,cy,96,22,0,0,7);c.fill();
    c.beginPath();c.ellipse(cx+52,cy+10,62,16,0,0,7);c.fill();}
  // fences + signposts along the lowlands (settled, lived-in world)
  c.strokeStyle='#6a4a2c';c.lineWidth=3;c.lineCap='round';
  for(const[fx,fy,fn]of[[70,452,6],[300,540,5],[520,452,6],[1080,520,5]]){
    for(let i=0;i<fn;i++){c.beginPath();
      c.moveTo(fx+i*22,fy);c.lineTo(fx+i*22,fy-17);c.stroke();}
    c.lineWidth=2.4;
    c.beginPath();c.moveTo(fx-4,fy-13);c.lineTo(fx+(fn-1)*22+4,fy-13);c.stroke();
    c.beginPath();c.moveTo(fx-4,fy-6);c.lineTo(fx+(fn-1)*22+4,fy-6);c.stroke();
    c.lineWidth=3;}
  for(const[sx,sy]of[[238,420],[716,420],[1010,452]]){
    c.fillStyle='#5a4028';c.fillRect(sx-2.4,sy-34,4.8,34);
    c.fillStyle='#a87e52';
    c.beginPath();c.moveTo(sx-16,sy-34);c.lineTo(sx+13,sy-34);
    c.lineTo(sx+20,sy-28.5);c.lineTo(sx+13,sy-23);c.lineTo(sx-16,sy-23);
    c.closePath();c.fill();
    c.strokeStyle='rgba(90,64,34,.8)';c.lineWidth=1.4;c.stroke();
    c.fillStyle='rgba(255,240,200,.5)';c.fillRect(sx-16,sy-34,36,2.4);}
  // floating islets over the map + cliff shelf edge at the bottom:
  // the campaign world hangs over sky like the battle arena
  for(const[ix,iy,is]of[[150,168,.62],[1130,160,.7],[640,150,.5]]){
    c.beginPath();c.ellipse(ix,iy,52*is,13*is,0,0,7);
    c.fillStyle='#5ec96e';c.fill();
    c.beginPath();c.moveTo(ix-46*is,iy+4*is);c.lineTo(ix-14*is,iy+52*is);
    c.lineTo(ix+6*is,iy+64*is);c.lineTo(ix+32*is,iy+32*is);
    c.lineTo(ix+48*is,iy+4*is);c.closePath();
    const ig=c.createLinearGradient(ix-46*is,iy,ix+48*is,iy+64*is);
    ig.addColorStop(0,'#6a5a8a');ig.addColorStop(1,'#2c2750');
    c.fillStyle=ig;c.fill();
    c.strokeStyle='rgba(255,232,200,.35)';c.lineWidth=1.6;
    c.beginPath();c.moveTo(ix-38*is,iy+18*is);
    c.lineTo(ix+38*is,iy+14*is);c.stroke();
    pineTree(c,ix+16*is,iy-4*is,.62*is);}
  for(let i=0;i<4;i++){const yy=524+i*8;
    c.beginPath();c.moveTo(0,yy);
    for(let x=0;x<=1280;x+=80)c.lineTo(x,yy+Math.sin(x*.01+i)*4);
    c.lineTo(1280,552);c.lineTo(0,552);c.closePath();
    c.fillStyle=['rgba(74,58,102,.55)','rgba(62,48,90,.6)',
      'rgba(50,38,78,.68)','rgba(38,28,64,.78)'][i];c.fill();}
  // river through the vale, lake in the stair, shade rift at the throne
  c.lineCap='round';
  for(const[wd,col]of[[20,'rgba(46,140,220,.9)'],[12,'rgba(140,220,255,.95)']]){
    c.lineWidth=wd;c.strokeStyle=col;c.beginPath();
    c.moveTo(-20,520);c.quadraticCurveTo(180,452,330,500);
    c.quadraticCurveTo(470,544,640,506);c.stroke();}
  c.beginPath();c.ellipse(668,492,118,30,0,0,7);
  c.fillStyle='rgba(110,205,255,.92)';c.fill();
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=2.6;
  c.beginPath();c.ellipse(668,492,86,19,0,0,7);c.stroke();
  c.strokeStyle='rgba(216,180,254,.9)';c.lineWidth=5;
  c.beginPath();c.moveTo(930,552);c.quadraticCurveTo(1010,440,980,340);
  c.quadraticCurveTo(962,272,1018,196);c.stroke();
  c.strokeStyle='rgba(147,51,234,.55)';c.lineWidth=13;
  c.beginPath();c.moveTo(930,552);c.quadraticCurveTo(1010,440,980,340);
  c.quadraticCurveTo(962,272,1018,196);c.stroke();
  // V32 landmarks: aura halo behind each mass so it lifts off its
  // biome, then a name plaque at its foot — the three destinations
  // read as places, not dressing the road happens to pass.
  for(const[hx,hy,hr,hc]of[[168,262,120,'255,150,70'],
      [646,252,118,'140,220,255'],[1152,300,132,'196,150,250']]){
    const hg=c.createRadialGradient(hx,hy,8,hx,hy,hr);
    hg.addColorStop(0,`rgba(${hc},.42)`);hg.addColorStop(1,`rgba(${hc},0)`);
    c.fillStyle=hg;c.fillRect(hx-hr,hy-hr,hr*2,hr*2);}
  // V36 landmark plinths: a stone shelf + cast shadow under each
  // mass so it stands ON the land, then the masses themselves bigger
  for(const[px,py,pw]of[[168,322,190],[646,320,186],[1152,382,216]]){
    c.beginPath();c.ellipse(px,py+8,pw/2,17,0,0,7);
    c.fillStyle='rgba(14,10,40,.5)';c.fill();
    c.beginPath();c.ellipse(px,py,pw/2,15,0,0,7);
    const pg=c.createLinearGradient(px-pw/2,py,px+pw/2,py);
    pg.addColorStop(0,'#5a4a86');pg.addColorStop(.5,'#7a68a8');
    pg.addColorStop(1,'#3a2f66');
    c.fillStyle=pg;c.fill();
    c.strokeStyle='rgba(255,232,190,.75)';c.lineWidth=2;c.stroke();
    c.strokeStyle='rgba(20,14,48,.55)';c.lineWidth=1.6;
    for(let i=-3;i<=3;i++){c.beginPath();
      c.moveTo(px+i*pw/7,py-11);c.lineTo(px+i*pw/7-7,py+12);c.stroke();}}
  mapLandmark(c,'volcano',168,318,1.16);
  mapLandmark(c,'falls',646,316,1.2);
  mapLandmark(c,'throne',1152,378,1.13);
  // floating eclipse shards orbiting the throne, embers over the peak
  for(let i=0;i<9;i++){const sx=1152+Math.cos(i*2.4)*(86+(i%3)*22),
      sy=268+Math.sin(i*2.4)*46-(i%4)*9;
    c.save();c.translate(sx,sy);c.rotate(i*.7);
    c.beginPath();c.moveTo(0,-9-(i%3)*3);c.lineTo(5,4);c.lineTo(-5,4);
    c.closePath();c.fillStyle='rgba(216,180,254,.92)';c.fill();
    c.strokeStyle='#7a4fd0';c.lineWidth=1.2;c.stroke();c.restore();}
  for(let i=0;i<14;i++){const ex=128+((i*37)%92),ey=196-((i*29)%64);
    c.globalAlpha=.45+.5*((i*13)%10)/10;c.fillStyle='#ffb35c';
    c.beginPath();c.arc(ex,ey,1.6+(i%3),0,7);c.fill();}
  c.globalAlpha=1;
  // (name plaques are drawn in the foreground layer below, after
  // road and nodes, so dressing can never bury the words)
  // dressing: pines, palms of the stair, crystals of the throne
  for(let i=0;i<64;i++){
    const x=24+((i*173)%1232),y=150+((i*131)%376);
    if(G.nodes.some(n=>{const[nx,ny]=nodeXY(n);
      return Math.abs(nx-x)<46&&Math.abs(ny-y)<46;}))continue;
    if(x<452){pineTree(c,x,y,.78+((i*13)%10)/30,
      i%2?'#2fae5c':'#3ec97e',i%2?'#17603e':'#1e7a46');}
    else if(x<876){c.strokeStyle='#2e6e52';c.lineWidth=4;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y-24,x+12,y-36);c.stroke();
      c.strokeStyle='#3ec97e';c.lineWidth=3.4;
      for(const a of[-2.6,-1.9,-1.2,-.5]){c.beginPath();c.moveTo(x+12,y-36);
        c.quadraticCurveTo(x+12+Math.cos(a)*20,y-36+Math.sin(a)*14-6,
          x+12+Math.cos(a)*30,y-36+Math.sin(a)*20+8);c.stroke();}}
    else{for(const[ox,hh]of[[-9,24],[0,38+(i%3)*8],[9,27]]){
        c.beginPath();c.moveTo(x+ox-7,y);c.lineTo(x+ox,y-hh);
        c.lineTo(x+ox+7,y);c.closePath();
        c.fillStyle='rgba(196,150,250,.92)';c.fill();
        c.beginPath();c.moveTo(x+ox,y-hh);c.lineTo(x+ox+7,y);
        c.lineTo(x+ox,y);c.closePath();
        c.fillStyle='rgba(255,255,255,.42)';c.fill();
        c.strokeStyle='#7a4fd0';c.lineWidth=1.5;c.stroke();}
      c.beginPath();c.ellipse(x-5,y+3,17,4.4,-.1,0,7);
      c.fillStyle='rgba(30,16,60,.45)';c.fill();}}
  // V12 world depth: distant ranges per biome, villages, watch
  // towers, a bridge and boats, act gates where the lands meet.
  for(const[range,col,base,amp]of[
      [[0,452],'rgba(46,90,60,.55)',196,44],
      [[452,876],'rgba(30,70,120,.55)',192,48],
      [[876,1280],'rgba(52,32,96,.6)',190,52]]){
    c.beginPath();c.moveTo(range[0],226);
    for(let x=range[0];x<=range[1];x+=34){
      c.lineTo(x,base-Math.abs(Math.sin(x*.011+base))*amp-Math.sin(x*.03)*7);}
    c.lineTo(range[1],226);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,240,210,.4)';c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,248,235,.75)';
    for(let x=range[0]+52;x<range[1];x+=118){
      const y=base-Math.abs(Math.sin(x*.011+base))*amp-Math.sin(x*.03)*7;
      c.beginPath();c.moveTo(x-9,y+9);c.lineTo(x,y);c.lineTo(x+9,y+9);
      c.lineTo(x+3,y+6);c.lineTo(x,y+10);c.lineTo(x-4,y+6);
      c.closePath();c.fill();}}
  const house=(x,y,s,roof)=>{
    c.beginPath();c.ellipse(x-4*s,y+3*s,24*s,5*s,-.08,0,7);
    c.fillStyle='rgba(16,10,40,.4)';c.fill();
    const wg=c.createLinearGradient(x-17*s,y-24*s,x+17*s,y);
    wg.addColorStop(0,'#e8d9ae');wg.addColorStop(1,'#b89a68');
    c.fillStyle=wg;c.fillRect(x-17*s,y-24*s,34*s,24*s);
    c.strokeStyle='rgba(90,64,34,.6)';c.lineWidth=1.4;
    c.strokeRect(x-17*s,y-24*s,34*s,24*s);
    c.beginPath();c.moveTo(x-22*s,y-24*s);c.lineTo(x,y-42*s);
    c.lineTo(x+22*s,y-24*s);c.closePath();c.fillStyle=roof;c.fill();
    c.fillStyle='rgba(255,240,200,.35)';
    c.beginPath();c.moveTo(x,y-42*s);c.lineTo(x+22*s,y-24*s);
    c.lineTo(x,y-24*s);c.closePath();c.fill();
    c.fillStyle='#5a4028';c.fillRect(x-4*s,y-15*s,8*s,15*s);
    c.fillStyle='rgba(255,205,110,.95)';
    c.fillRect(x-13*s,y-18*s,6*s,7*s);c.fillRect(x+8*s,y-18*s,6*s,7*s);
    c.fillStyle='#8a6a4a';c.fillRect(x+9*s,y-40*s,5*s,12*s);};
  house(96,486,1,'#a84a3a');house(150,506,.82,'#8a3a5e');
  house(356,214,.8,'#a84a3a');house(540,500,.9,'#2e6e8a');
  house(596,520,.75,'#3a5a96');house(788,222,.78,'#2e6e8a');
  const tower=(x,y,s,col)=>{
    c.beginPath();c.ellipse(x-5*s,y+3*s,20*s,5*s,-.08,0,7);
    c.fillStyle='rgba(16,10,40,.45)';c.fill();
    const wg=c.createLinearGradient(x-13*s,y-64*s,x+13*s,y);
    wg.addColorStop(0,'#8a8ab8');wg.addColorStop(1,'#4a4a7e');
    c.fillStyle=wg;c.fillRect(x-13*s,y-64*s,26*s,64*s);
    c.strokeStyle='rgba(20,18,48,.55)';c.lineWidth=1.4;
    for(let ly=y-50*s;ly<y;ly+=14*s){c.beginPath();
      c.moveTo(x-13*s,ly);c.lineTo(x+13*s,ly);c.stroke();}
    c.fillStyle='#332a66';
    for(let i=0;i<3;i++)c.fillRect(x-14*s+i*10*s,y-74*s,7*s,11*s);
    c.beginPath();c.moveTo(x-17*s,y-72*s);c.lineTo(x,y-98*s);
    c.lineTo(x+17*s,y-72*s);c.closePath();c.fillStyle=col;c.fill();
    c.fillStyle='rgba(255,240,200,.3)';
    c.beginPath();c.moveTo(x,y-98*s);c.lineTo(x+17*s,y-72*s);
    c.lineTo(x,y-72*s);c.closePath();c.fill();
    c.fillStyle='rgba(255,205,110,.96)';
    c.fillRect(x-3*s,y-52*s,6*s,10*s);c.fillRect(x-3*s,y-30*s,6*s,10*s);
    c.beginPath();c.moveTo(x,y-98*s);c.lineTo(x+24*s,y-91*s);
    c.lineTo(x,y-84*s);c.closePath();c.fillStyle='#c23b6e';c.fill();};
  tower(414,238,.9,'#a84a3a');tower(838,246,.9,'#2e6e8a');
  tower(1226,492,1,'#7a2c8f');
  // bridge over the vale river + boats on the stair lake
  c.strokeStyle='#6a4a2c';c.lineWidth=7;c.lineCap='round';
  c.beginPath();c.moveTo(286,522);c.quadraticCurveTo(330,492,374,518);c.stroke();
  c.strokeStyle='#a87e52';c.lineWidth=3.4;
  c.beginPath();c.moveTo(286,516);c.quadraticCurveTo(330,486,374,512);c.stroke();
  for(const px of[300,330,360]){c.fillStyle='#5a4028';
    c.fillRect(px-2.4,502,4.8,24);}
  for(const[bx2,by2,s]of[[596,506,1],[732,512,.8]]){
    c.beginPath();c.moveTo(bx2-24*s,by2);c.lineTo(bx2+24*s,by2);
    c.lineTo(bx2+15*s,by2+10*s);c.lineTo(bx2-15*s,by2+10*s);
    c.closePath();c.fillStyle='#7a5230';c.fill();
    c.fillStyle='#5a3c20';c.fillRect(bx2-1.6*s,by2-30*s,3.2*s,30*s);
    c.beginPath();c.moveTo(bx2+3*s,by2-29*s);c.lineTo(bx2+3*s,by2-4*s);
    c.lineTo(bx2+20*s,by2-4*s);c.closePath();
    c.fillStyle='#f3e9d2';c.fill();
    c.strokeStyle='rgba(120,90,50,.7)';c.lineWidth=1.3;c.stroke();
    c.strokeStyle='rgba(255,255,255,.65)';c.lineWidth=1.8;
    c.beginPath();c.ellipse(bx2,by2+13*s,30*s,4.4*s,0,0,7);c.stroke();}
  // act gates: twin pillars + banner where the biomes meet
  for(const[gx,label]of[[439,'ACT II'],[863,'ACT III']]){
    for(const px of[gx-27,gx+27]){
      const wg=c.createLinearGradient(px-9,168,px+9,268);
      wg.addColorStop(0,'#8a8ab8');wg.addColorStop(1,'#3e3e6e');
      c.fillStyle=wg;c.fillRect(px-9,176,18,92);
      c.strokeStyle='rgba(20,18,48,.6)';c.lineWidth=1.5;
      c.strokeRect(px-9,176,18,92);
      c.fillStyle='#ffd97a';c.fillRect(px-12,166,24,11);
      c.fillStyle='rgba(255,205,110,.95)';c.fillRect(px-3,206,6,11);}
    // V16: label plate below the pillars — at y156 it collided with
    // the elite node + label beside the gate.
    c.fillStyle='#332a66';c.fillRect(gx-92,272,72,17);
    c.strokeStyle='#ffd97a';c.lineWidth=2;c.strokeRect(gx-92,272,72,17);
    txt(c,label,gx-56,281,12,'#ffe6b0','center','900','Verdana,sans-serif');
    c.beginPath();c.moveTo(gx-24,176);c.lineTo(gx+24,176);
    c.lineTo(gx+24,208);c.lineTo(gx,196);c.lineTo(gx-24,208);
    c.closePath();c.fillStyle='#7a2c8f';c.fill();
    eclipseEmblem(c,gx,191,8.5);}
  // V32 act banners carry the act's exact stake: battle span, the
  // boss waiting at its end (same pick newBattle makes), and eight
  // progress pips filled by battles already won in that act.
  biomes.forEach((b,i)=>{
    const cx=[226,664,1078][i];
    const actBoss=BOSSES[(i*4+(G.seed%4))%BOSSES.length];
    const wonInAct=Math.max(0,Math.min(8,G.battlesWon-i*8));
    panel(c,cx-176,110,352,50,i===0?'rgba(46,80,34,.96)':
      i===1?'rgba(24,58,96,.96)':'rgba(52,32,96,.97)','#ffd97a');
    // V36 act medallion riveted to the banner's left end
    c.beginPath();c.arc(cx-152,135,19,0,7);c.fillStyle='#1c1644';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=2.2;c.stroke();
    c.beginPath();c.arc(cx-152,135,14.5,0,7);
    c.fillStyle=i===0?'#3fae62':i===1?'#2e9ad8':'#7a4fd0';c.fill();
    txt(c,['I','II','III'][i],cx-152,136,14,'#fff','center','900',
      'Verdana,sans-serif');
    txt(c,b.name,cx+16,124,17,b.nc,'center','900','Verdana,sans-serif');
    txt(c,`BATTLES ${i*8+1}–${i*8+8} · ♛ ${actBoss.name}`,cx+16,141,12,
      '#ffe6b0','center','800','Verdana,sans-serif');
    for(let p=0;p<8;p++){const px=cx-47+p*18;
      c.beginPath();c.arc(px,152,4.6,0,7);
      c.fillStyle=p<wonInAct?'#8fe388':'rgba(255,246,220,.28)';c.fill();
      c.strokeStyle='rgba(255,217,122,.85)';c.lineWidth=1.1;c.stroke();}
    if(wonInAct===8)txt(c,'✓',cx+140,133,17,'#8fe388','center','900',
      'Verdana,sans-serif');});
  // ---- the war-road: shadow, stone bed, lit centre line ----
  const pts=G.nodes.map(nodeXY);
  // V15: road curves through the nodes (quadratic via midpoints)
  // instead of hard zigzag segments — a war-road worn into the land,
  // not a ruler line. Nodes still sit exactly on the road.
  const roadPath=(list,dy=0)=>{c.beginPath();
    if(list.length<3){list.forEach(([x,y],i)=>
      i?c.lineTo(x,y+dy):c.moveTo(x,y+dy));return;}
    c.moveTo(list[0][0],list[0][1]+dy);
    for(let i=1;i<list.length-1;i++){
      const[x,y]=list[i],[nx,ny]=list[i+1];
      c.quadraticCurveTo(x,y+dy,(x+nx)/2,(y+ny)/2+dy);}
    const last=list[list.length-1];c.lineTo(last[0],last[1]+dy);};
  const road=(wd,col,dy=0,dash=null)=>{c.strokeStyle=col;c.lineWidth=wd;
    c.lineCap='round';c.lineJoin='round';
    c.setLineDash(dash||[]);roadPath(pts,dy);c.stroke();
    c.setLineDash([]);};
  // V36 premium war-road: deep cast shadow, dark kerb edges, wide
  // stone bed with a lit crown — the route is the map's spine
  road(26,'rgba(16,10,40,.55)',8);
  road(21,'#4a3420');road(17,'#8a683f');road(13,'#d8b984');
  road(7,'#ecd3a0');
  // cobblestones worn into the road bed, deterministic along segments
  for(let i=0;i<pts.length-1;i++){
    const[x1,y1]=pts[i],[x2,y2]=pts[i+1];
    const seg=Math.hypot(x2-x1,y2-y1),n=Math.floor(seg/13);
    for(let k=1;k<n;k++){const f=k/n;
      const px=x1+(x2-x1)*f+Math.sin(k*7.3+i)*3.4;
      const py=y1+(y2-y1)*f+Math.cos(k*5.1+i)*2.6;
      c.beginPath();c.ellipse(px,py,4.6,2.8,Math.atan2(y2-y1,x2-x1),0,7);
      c.fillStyle=k%2?'rgba(255,244,214,.5)':'rgba(90,64,40,.45)';
      c.fill();}}
  road(3.6,'rgba(255,246,220,.95)',0,[2,13]);
  // travelled stretch glows gold
  c.strokeStyle='rgba(255,205,90,.95)';c.lineWidth=6.4;
  c.lineCap='round';c.lineJoin='round';
  roadPath(pts.slice(0,G.battlesWon+1));c.stroke();
  // V32 direction chevrons worn into every road stretch: gold where
  // the squad has marched, pale ahead — the route reads one-way
  // toward the throne at a glance, no numbers needed.
  for(let i=0;i<pts.length-1;i++){
    const[x1,y1]=pts[i],[x2,y2]=pts[i+1];
    const ang=Math.atan2(y2-y1,x2-x1);
    for(const f of[.38,.68]){
      const px=x1+(x2-x1)*f,py=y1+(y2-y1)*f;
      c.save();c.translate(px,py);c.rotate(ang);
      c.strokeStyle=i<G.battlesWon?'rgba(255,190,70,.95)':
        'rgba(255,248,228,.62)';
      c.lineWidth=3.4;c.lineCap='round';c.lineJoin='round';
      c.beginPath();c.moveTo(-5,-6);c.lineTo(4,0);c.lineTo(-5,6);c.stroke();
      c.restore();}}
  // road torches between nodes + war flags over boss gates
  for(let i=0;i<pts.length-1;i++){
    const[x1,y1]=pts[i],[x2,y2]=pts[i+1];
    const mx=(x1+x2)/2,my=(y1+y2)/2+17;
    c.fillStyle='#3a2a18';c.fillRect(mx-1.8,my-15,3.6,16);
    const fg=c.createRadialGradient(mx,my-20,1,mx,my-20,12);
    fg.addColorStop(0,'rgba(255,230,170,.95)');
    fg.addColorStop(.5,'rgba(255,150,60,.55)');
    fg.addColorStop(1,'rgba(255,120,40,0)');
    c.fillStyle=fg;c.beginPath();c.arc(mx,my-20,12,0,7);c.fill();}
  for(const n of G.nodes){if(n.kind!=='boss')continue;
    const[x,y]=nodeXY(n);
    c.fillStyle='#3a2a18';c.fillRect(x+24,y-58,3.6,44);
    c.beginPath();c.moveTo(x+28,y-58);c.lineTo(x+56,y-50);
    c.lineTo(x+28,y-41);c.closePath();c.fillStyle='#c23b4e';c.fill();
    c.fillStyle='rgba(255,240,200,.35)';
    c.beginPath();c.moveTo(x+28,y-58);c.lineTo(x+56,y-50);
    c.lineTo(x+28,y-50);c.closePath();c.fill();
    txt(c,'♛',x+38,y-49.5,11,'#ffe6b0','center','900','Verdana,sans-serif');}
  // ---- nodes: massed medallions with number pills ----
  for(const n of G.nodes){
    const[x,y]=nodeXY(n),r=n.kind==='boss'?32:23;
    // V32 special nodes burn with a kind-coloured halo so elite /
    // omen / boss stops stand out from plain battles down the road
    if(n.kind!=='battle'&&!n.done){
      const hc=n.kind==='boss'?'255,90,90':n.kind==='elite'?
        '196,150,250':'120,205,255';
      const hg=c.createRadialGradient(x,y,4,x,y,r+22);
      hg.addColorStop(0,`rgba(${hc},.55)`);hg.addColorStop(1,`rgba(${hc},0)`);
      c.fillStyle=hg;c.fillRect(x-r-22,y-r-22,(r+22)*2,(r+22)*2);}
    c.beginPath();c.ellipse(x,y+r*.72,r*1.05,r*.34,0,0,7);
    c.fillStyle='rgba(16,10,40,.45)';c.fill();
    if(n.current){const pr=r+9+3*Math.sin(t*4);
      c.beginPath();c.arc(x,y,pr,0,7);
      c.strokeStyle='#fff3d0';c.lineWidth=3.4;c.stroke();
      c.beginPath();c.arc(x,y,pr+7,0,7);
      c.strokeStyle='rgba(255,217,122,.55)';c.lineWidth=2;c.stroke();}
    const base=n.done?'#3fae62':n.current?'#ffb35c':n.kind==='boss'?'#c23b4e':
      n.kind==='elite'?'#7a4fd0':n.kind==='event'?'#2e9ad8':'#4a5578';
    const g=c.createRadialGradient(x-r*.4,y-r*.45,2,x,y,r);
    g.addColorStop(0,'#ffffff');g.addColorStop(.28,base);g.addColorStop(1,base);
    // V36 premium medallion: dark outer rim, gold ring, beaded edge,
    // domed face — a struck coin sitting on the road, not a dot
    c.beginPath();c.arc(x,y,r+3.4,0,7);c.fillStyle='#1c1644';c.fill();
    c.strokeStyle='rgba(255,217,122,.65)';c.lineWidth=1.4;c.stroke();
    for(let k=0;k<12;k++){const a=k*Math.PI/6;
      c.beginPath();c.arc(x+Math.cos(a)*(r+1.6),y+Math.sin(a)*(r+1.6),1.7,0,7);
      c.fillStyle='#ffd97a';c.fill();}
    c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=g;c.fill();
    c.strokeStyle=n.current?'#fff3d0':'#ffd97a';
    c.lineWidth=n.current?4:2.6;c.stroke();
    c.beginPath();c.arc(x,y,r-6,0,7);
    c.strokeStyle='rgba(20,14,48,.4)';c.lineWidth=1.6;c.stroke();
    c.beginPath();c.arc(x,y,r-4.5,Math.PI*1.02,Math.PI*1.62);
    c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2.2;c.stroke();
    txt(c,n.done?'✓':n.kind==='boss'?'♛':n.kind==='elite'?'★':
      n.kind==='event'?'?':'⚔',x,y+1,n.kind==='boss'?30:21,'#fff',
      'center','900','Verdana,sans-serif');
    // number pill under every node
    rr(c,x-18,y+r+3,36,20,9);c.fillStyle='rgba(20,16,48,.94)';c.fill();
    c.strokeStyle='rgba(255,217,122,.9)';c.lineWidth=1.4;c.stroke();
    txt(c,String(n.i+1),x,y+r+13,13,'#ffe6b0','center','900','Verdana,sans-serif');
    if(n.current){
      panel(c,x-40,y-r-46,80,28,'#8a3a1c','#ffb35c');
      txt(c,'▼ YOU',x,y-r-32,15,'#ffe6b0','center','900','Verdana,sans-serif');}
    else if(n.kind!=='battle'&&!n.done){
      // kind label on a dark plaque: readable over any biome/road
      const lx=x+(n.kind==='event'?20:n.kind==='elite'?-20:0);
      rr(c,lx-33,y-r-26,66,21,9);c.fillStyle='rgba(18,14,44,.92)';c.fill();
      c.strokeStyle=n.kind==='boss'?'#ff9a8a':n.kind==='elite'?'#d8b4fe':'#8fd0ff';
      c.lineWidth=1.5;c.stroke();
      txt(c,n.kind==='event'?'OMEN':n.kind.toUpperCase(),lx,y-r-15.5,12,
        n.kind==='boss'?'#ffb0a0':n.kind==='elite'?'#d8b4fe':'#a8dcff',
        'center','900','Verdana,sans-serif');}}
  // V32 foreground depth: dark hill silhouettes with lit crests along
  // the world lip + cropped corner dressing, so the land sits in
  // space instead of reading as a flat poster behind the panels.
  for(const[base,amp,col]of[[536,15,'rgba(30,44,52,.82)'],
      [546,10,'rgba(20,30,44,.92)']]){
    c.beginPath();c.moveTo(0,552);
    for(let x=0;x<=1280;x+=64)
      c.lineTo(x,base-Math.abs(Math.sin(x*.008+base))*amp);
    c.lineTo(1280,552);c.closePath();c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,232,190,.4)';c.lineWidth=1.8;c.stroke();}
  pineTree(c,20,556,1.7,'#1e6e4a','#123f2c');
  pineTree(c,52,560,1.25,'#2a8a5c','#17543a');
  for(const[ox,hh]of[[-16,64],[0,92],[16,70]]){
    c.beginPath();c.moveTo(1268+ox-11,556);c.lineTo(1268+ox,556-hh);
    c.lineTo(1268+ox+11,556);c.closePath();
    c.fillStyle='rgba(150,104,224,.95)';c.fill();
    c.beginPath();c.moveTo(1268+ox,556-hh);c.lineTo(1268+ox+11,556);
    c.lineTo(1268+ox,556);c.closePath();
    c.fillStyle='rgba(255,255,255,.38)';c.fill();
    c.strokeStyle='#4c309c';c.lineWidth=1.6;c.stroke();}
  // landmark name plaques, centres offset into road-free gaps
  for(const[px,py,label,lc]of[[132,344,'▲ EMBER PEAK','#ffb35c'],
      [646,436,'≈ DROWNED FALLS','#8fd0ff'],
      [1196,384,'♛ ECLIPSE THRONE','#d8b4fe']]){
    rr(c,px-82,py,164,25,11);c.fillStyle='rgba(18,14,44,.94)';c.fill();
    c.strokeStyle=lc;c.lineWidth=1.8;c.stroke();
    txt(c,label,px,py+12.5,13.5,lc,'center','900','Verdana,sans-serif');}
  // V36: compass removed — it collided with the Act I medallion
  // carved gold frame around the whole world
  c.strokeStyle='rgba(255,217,122,.9)';c.lineWidth=2.6;
  c.strokeRect(2,106,1276,444);
  c.strokeStyle='rgba(20,14,44,.65)';c.lineWidth=1.2;
  c.strokeRect(6,110,1268,436);
  for(const[cx,cy]of[[2,106],[1278,106],[2,550],[1278,550]])
    eclipseEmblem(c,cx,cy,9);
  c.restore();
  // ---- bottom strip: squad / next battle / enter ----
  panel(c,16,560,544,124,'#2a3568');
  const syn=schoolSynergy(G.squad);
  const synTxt=Object.entries(syn).map(([s,v])=>`${s}×${v.n} +${v.atk}ATK`).join(' · ');
  const pwr=G.squad.reduce((sum,id)=>{const cl=CLASSES.find(x=>x.id===id);
    return sum+(cl?cl.hp+cl.atk*3+cl.def*2:0);},0);
  fitTxt(c,`YOUR SQUAD · POWER ${pwr}${synTxt?' · SYNERGY '+synTxt:' · NO SYNERGY YET'}`,
    288,578,524,15.5,'#ffd97a');
  G.squad.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    const x=66+i*92;
    // V36 roster card behind each hero: school-tinted plate, gold
    // lip, so the squad reads as five hero cards, not loose circles
    rr(c,x-44,588,88,92,10);
    const cg2=c.createLinearGradient(x-44,588,x+44,680);
    cg2.addColorStop(0,`hsl(${cls.hue} 62% 34%)`);
    cg2.addColorStop(1,'#1c2450');
    c.fillStyle=cg2;c.fill();
    c.strokeStyle='rgba(255,217,122,.85)';c.lineWidth=1.6;c.stroke();
    c.fillStyle='rgba(255,246,220,.35)';c.fillRect(x-36,590,72,2.4);
    c.beginPath();c.arc(x,620,30,0,7);
    const pg=c.createRadialGradient(x-8,606,5,x,620,32);
    pg.addColorStop(0,`hsl(${cls.hue} 82% 64%)`);
    pg.addColorStop(1,`hsl(${cls.hue} 72% 30%)`);
    c.fillStyle=pg;c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=2.2;c.stroke();
    c.save();c.beginPath();c.arc(x,620,28,0,7);c.clip();
    drawUnit(c,{uid:i+2,side:'player',hue:cls.hue,sil:cls.sil},x,654,.72,t,{});
    c.restore();
    fitTxt(c,cls.name,x,658,90,13,'#ffffff');
    txt(c,`${RANKS[G.ranks[i]||0]} · ${cls.school}`,x,672,10.5,'#cdbcf5',
      'center','800','Verdana,sans-serif');});
  panel(c,576,560,388,124,'#232c58');
  txt(c,'NEXT BATTLE',770,578,14,'#ffd97a','center','900','Verdana,sans-serif');
  fitTxt(c,`BATTLE ${G.battleIdx+1} OF 24 · ${ACTS[Math.floor(G.battleIdx/8)].name.split('· ')[1]}`,
    770,601,368,20,'#ffffff');
  const isBoss=G.battleIdx%8===7;
  const boss=BOSSES[(Math.floor(G.battleIdx/8)*4+(G.seed%4))%BOSSES.length];
  txt(c,isBoss?`♛ BOSS: ${boss.name} · HP ${boss.hp} ATK ${boss.atk}`
      :'Force 6 foes · intents read exact damage',770,623,13,
    isBoss?'#ffb0a0':'#e2e8ff','center','800','Verdana,sans-serif');
  const nextRelic=RELICS[G.battleIdx%RELICS.length];
  txt(c,`Win: recruit + ${nextRelic.name} (+${nextRelic.amt} ${nextRelic.stat.toUpperCase()}) + 120 gold`,
    770,642,12,'#ffe6b0','center','700','Verdana,sans-serif');
  // terrain chips of the actual next battlefield, from the live
  // generator with the same seed newBattle will use
  const nextTer=genTerrain(mulberry(G.seed*7919+G.battleIdx*131),G.battleIdx);
  const present=TERRAINS.filter(z=>nextTer.flat().includes(z.id));
  const chipW=Math.min(44,360/present.length);
  present.forEach((z,i)=>{
    const x=770-(present.length*chipW)/2+i*chipW;
    c.fillStyle=`hsl(${z.col[0]} ${z.col[1]}% ${z.col[2]}%)`;
    rr(c,x+2,650,chipW-4,17,4);c.fill();
    c.strokeStyle='rgba(255,246,220,.85)';c.lineWidth=1.1;c.stroke();
    txt(c,z.code,x+chipW/2,658.5,10,
      z.col[2]>=46?'#241a08':'#ffffff','center','900',
      'Verdana,sans-serif');});
  txt(c,`GOLD ${G.gold} · RELICS ${G.relics.length}/${SPEC.relics} · WON ${G.battlesWon}/24`,
    770,678,11,'#8fe388','center','800','Verdana,sans-serif');
  panel(c,980,560,284,124,'#2a3568');
  eclipseEmblem(c,1014,589,13);eclipseEmblem(c,1230,589,13);
  txt(c,'THE SHADE IS MOVING',1122,580,13,'#d8b4fe','center','900','Verdana,sans-serif');
  txt(c,'Shade strike ×2 · crit 50%',1122,598,11,'#e2e8ff','center','700','Verdana,sans-serif');
  panel(c,1004,608,236,48,'#8a3a1c','#ffb35c');
  txt(c,'ENTER BATTLE ▶',1122,632,19,'#ffe6b0','center','900','Verdana,sans-serif');
  txt(c,'[ENTER]',1122,672,10,'#aab6d8','center','800','Verdana,sans-serif');
  specStrip(c);grain(c);
}
// V31 codex polish (Akmal: codex bisa dipoles lagi). Audit of v30:
// every tab carried the same eclipse glyph, every portrait the same
// sky/hills/pines recipe, heroes sat small in a 64px window, and the
// ability medallions showed no numbers. Now each tab owns a distinct
// glyph + hue, each school owns a backdrop motif (neighbours never
// read identical), heroes are bigger, and medallions carry real
// ability power. Zones unchanged: banner 54-96, tabs 112-164,
// cards 174-614, rank strip 626-660, spec 692-720 — zero overlap.
function codexGlyph(c,kind,x,y,hue){
  c.save();c.translate(x,y);
  c.fillStyle=`hsl(${hue} 92% 68%)`;c.strokeStyle='#14102a';c.lineWidth=1.8;
  c.lineJoin='round';
  if(kind==='shield'){c.beginPath();c.moveTo(0,-13);c.lineTo(10,-9);
    c.lineTo(10,2);c.quadraticCurveTo(10,10,0,14);
    c.quadraticCurveTo(-10,10,-10,2);c.lineTo(-10,-9);c.closePath();
    c.fill();c.stroke();
    c.beginPath();c.moveTo(0,-13);c.lineTo(0,14);
    c.strokeStyle='rgba(255,246,220,.8)';c.lineWidth=2;c.stroke();}
  else if(kind==='layers'){for(let k=0;k<3;k++){const oy=-9+k*8;
    c.beginPath();c.moveTo(0,oy-5);c.lineTo(13,oy);c.lineTo(0,oy+5);
    c.lineTo(-13,oy);c.closePath();
    c.fillStyle=`hsl(${hue} 92% ${74-k*12}%)`;c.fill();c.stroke();}}
  else if(kind==='star'){c.beginPath();
    for(let k=0;k<16;k++){const a=k*Math.PI/8,r=k%2?5.5:14;
      const px=Math.cos(a)*r,py=Math.sin(a)*r;
      k?c.lineTo(px,py):c.moveTo(px,py);}
    c.closePath();c.fill();c.stroke();
    c.beginPath();c.arc(0,0,4.4,0,7);c.fillStyle='#fff3d0';c.fill();}
  else if(kind==='skull'){c.beginPath();c.arc(0,-3,10.5,0,7);c.fill();c.stroke();
    c.fillRect(-6,4,12,7);c.strokeRect(-6,4,12,7);
    c.fillStyle='#14102a';
    c.beginPath();c.arc(-4.4,-3,2.9,0,7);c.fill();
    c.beginPath();c.arc(4.4,-3,2.9,0,7);c.fill();
    c.beginPath();c.moveTo(0,1);c.lineTo(2.2,5);c.lineTo(-2.2,5);
    c.closePath();c.fill();
    c.strokeStyle='#14102a';c.lineWidth=1.4;
    for(const tx of[-3.6,0,3.6]){c.beginPath();c.moveTo(tx,7.6);
      c.lineTo(tx,10.6);c.stroke();}}
  else if(kind==='crown'){c.beginPath();c.moveTo(-13,9);c.lineTo(-13,-6);
    c.lineTo(-6,2);c.lineTo(0,-12);c.lineTo(6,2);c.lineTo(13,-6);
    c.lineTo(13,9);c.closePath();c.fill();c.stroke();
    c.fillStyle='#fff3d0';
    for(const[px,py]of[[-13,-8],[0,-14],[13,-8]]){
      c.beginPath();c.arc(px,py,2.6,0,7);c.fill();c.stroke();}
    c.fillStyle='#e5484d';c.beginPath();c.arc(0,4.4,3.2,0,7);c.fill();}
  else{ // gem
    c.beginPath();c.moveTo(-11,-6);c.lineTo(11,-6);c.lineTo(6,12);
    c.lineTo(-6,12);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(-11,-6);c.lineTo(0,12);c.lineTo(11,-6);
    c.moveTo(-6,12);c.lineTo(6,12);
    c.strokeStyle='rgba(255,246,220,.85)';c.lineWidth=1.6;c.stroke();
    c.fillStyle='rgba(255,255,255,.85)';
    c.beginPath();c.moveTo(-7,-4);c.lineTo(-2,-4);c.lineTo(-5,3);
    c.closePath();c.fill();}
  c.restore();}
function schoolMotif(c,school,px,py,pw,ph,i,hue){
  c.save();c.strokeStyle='rgba(255,246,220,.58)';c.fillStyle='rgba(255,246,220,.58)';
  c.lineWidth=2.4;c.lineCap='round';
  const cx=px+pw/2+((i*17)%13)-6,cy=py+30+((i*11)%10);
  if(school==='Blade'){for(let k=-1;k<2;k++){c.beginPath();
    c.moveTo(px+8+k*16,py+ph-30);c.lineTo(px+pw-10+k*16,py+8);c.stroke();}}
  else if(school==='Bow'){for(const r of[12,20,28]){c.beginPath();
    c.arc(px+6,cy,r,-1.1,1.1);c.stroke();}
    c.beginPath();c.moveTo(px+10,cy);c.lineTo(px+pw-8,cy);c.stroke();
    c.beginPath();c.moveTo(px+pw-8,cy);c.lineTo(px+pw-16,cy-4.4);
    c.lineTo(px+pw-16,cy+4.4);c.closePath();c.fill();}
  else if(school==='Arcane'){c.beginPath();c.arc(cx,cy,17,0,7);c.stroke();
    c.beginPath();c.arc(cx,cy,11,0,7);c.stroke();
    for(let k=0;k<6;k++){const a=k*Math.PI/3+i;
      c.beginPath();c.arc(cx+Math.cos(a)*17,cy+Math.sin(a)*17,2.1,0,7);c.fill();}}
  else if(school==='Faith'){for(let k=0;k<7;k++){const a=-2.6+k*.42;
    c.beginPath();c.moveTo(cx+Math.cos(a)*9,cy+Math.sin(a)*9);
    c.lineTo(cx+Math.cos(a)*27,cy+Math.sin(a)*27);c.stroke();}
    c.beginPath();c.arc(cx,cy,7,0,7);c.fill();}
  else if(school==='Shadow'){for(const[ox,oy,r]of[[-14,2,11],[12,-8,8],[4,16,6]]){
    c.beginPath();c.arc(cx+ox,cy+oy,r,0,7);c.fill();
    c.fillStyle=`hsl(${hue} 72% 44%)`;
    c.beginPath();c.arc(cx+ox+r*.45,cy+oy-r*.3,r*.85,0,7);c.fill();
    c.fillStyle='rgba(255,246,220,.58)';}}
  else{ // Engine gear
    c.save();c.translate(cx,cy);c.rotate(i*.5);
    for(let k=0;k<8;k++){c.rotate(Math.PI/4);c.fillRect(-3,-21,6,9);}
    c.beginPath();c.arc(0,0,14,0,7);c.fill();
    c.fillStyle=`hsl(${hue} 72% 44%)`;
    c.beginPath();c.arc(0,0,6.4,0,7);c.fill();c.restore();}
  c.restore();}
export function drawCodex(c,G,t){
  cachedScene(c,['codex',G.seed,G.gold,G.relics.length,G.muted?1:0,G.codexTab||0].join('|'),
    drawCodexRaw,G,t);}
function drawCodexRaw(c,G,t){
  backdrop(c,t,true);topbar(c,G,'CODEX');
  twistBanner(c,240,54,800,'WAR CODEX — EVERY FORM FROM THE LIVE CATALOG',19);
  const tabs=[['CLASSES',SPEC.classes],['FORMS',SPEC.forms],['ABILITIES',SPEC.abilities],
    ['FOES',SPEC.foes],['BOSSES',SPEC.bosses],['RELICS',SPEC.relics]];
  const tabSub=['24 painted','×4 ranks','4 per class','4 acts deep',
    'phase II','squad-wide'];
  const tabGlyph=['shield','layers','star','skull','crown','gem'];
  const tabHue=[212,152,44,350,276,96];
  const activeTab=G.codexTab||0;
  tabs.forEach(([n,v],i)=>{const x=70+i*192;
    panel(c,x,112,178,52,i===activeTab?'#3a2c52':'#161c30',
      `hsl(${tabHue[i]} 88% ${i===activeTab?74:62}%)`);
    // V31: distinct glyph + hue per tab (was one eclipse on all six)
    c.beginPath();c.arc(x+27,138,17,0,7);
    c.fillStyle=`hsl(${tabHue[i]} 64% 26%)`;c.fill();
    c.strokeStyle=`hsl(${tabHue[i]} 92% 70%)`;c.lineWidth=2;c.stroke();
    codexGlyph(c,tabGlyph[i],x+27,138,tabHue[i]);
    txt(c,`${v}`,x+108,129,23,'#ffd97a','center','900');
    txt(c,`${n} · ${tabSub[i]}`,x+108,151,10,'#e6ecff','center','800',
      'Verdana,sans-serif');
    if(i===activeTab){rr(c,x+52,158,118,4,2);c.fillStyle='#ffd97a';c.fill();}});
  // QA v33: tabs 1-5 show their live catalog (were decorative).
  if(activeTab>0){
    const rows=
      activeTab===1?CLASSES.map(cls=>[`${cls.name} ×4`,
        RANKS.map((r,k)=>`${r} HP ${Math.round(cls.hp*(1+k*.35))}`).join(' · '),cls.hue]):
      activeTab===2?ABILITIES.filter((a,i)=>i%4===3).map(a=>{
        const cls=CLASSES.find(x=>x.id===a.cls);
        return[`${cls.name}: ${a.name}`,`${a.kind.toUpperCase()} · POWER ${a.power} · COST ${a.cost}`,cls.hue];}):
      activeTab===3?ENEMIES.filter((e,i)=>i%4===3).map(e=>
        [e.name,`HP ${e.hp} · ATK ${e.atk} · DEF ${e.def} · SPD ${e.spd}`,e.hue]):
      activeTab===4?BOSSES.map(b=>
        [b.name,`HP ${b.hp} · ATK ${b.atk} · DEF ${b.def} · PHASE II <50%`,b.hue]):
      RELICS.filter((r,i)=>i%4===0).map(r=>
        [r.name,`+${r.amt} ${r.stat.toUpperCase()} SQUAD-WIDE`,r.hue]);
    rows.slice(0,24).forEach(([name,sub,hue],i)=>{
      const x=56+(i%6)*198,y=174+Math.floor(i/6)*112,w=186,h=104;
      panel(c,x,y,w,h,'#1a2038',`hsl(${hue} 72% 62%)`);
      c.beginPath();c.arc(x+w/2,y+34,20,0,7);
      c.fillStyle=`hsl(${hue} 64% 30%)`;c.fill();
      c.strokeStyle=`hsl(${hue} 92% 70%)`;c.lineWidth=2;c.stroke();
      codexGlyph(c,tabGlyph[activeTab],x+w/2,y+34,hue);
      fitTxt(c,name.toUpperCase(),x+w/2,y+72,w-16,13,'#ffd97a');
      fitTxt(c,sub,x+w/2,y+90,w-14,10.5,'#e6ecff');});
  }else CLASSES.slice(0,18).forEach((cls,i)=>{
    // V34 (Akmal): 18 bigger cards instead of 24 small ones — 6x3,
    // card 186x140. Tab totals stay honest (24 classes in catalog);
    // rank strip says 18 of 24 shown.
    const x=56+(i%6)*198,y=174+Math.floor(i/6)*148,w=186,h=140;
    panel(c,x,y,w,h,'#1a2038',`hsl(${cls.hue} 72% 62%)`);
    // portrait scene window: class-hue sky, eclipse, hills, hero.
    // Scene seed varies per class so neighbours never read identical.
    const px=x+6,py=y+6,pw=80,ph=h-12;
    c.save();rr(c,px,py,pw,ph,8);c.clip();
    const sg=c.createLinearGradient(px,py,px,py+ph);
    sg.addColorStop(0,`hsl(${cls.hue} 84% 62%)`);
    sg.addColorStop(.55,`hsl(${(cls.hue+42)%360} 76% 46%)`);
    sg.addColorStop(1,`hsl(${cls.hue} 66% 28%)`);
    c.fillStyle=sg;c.fillRect(px,py,pw,ph);
    schoolMotif(c,cls.school,px,py,pw,ph,i,cls.hue);
    const ex=px+pw-17-((i*13)%14),ey=py+17+((i*7)%9);
    const halo=c.createRadialGradient(ex,ey,2,ex,ey,34);
    halo.addColorStop(0,'rgba(255,236,180,.95)');
    halo.addColorStop(1,'rgba(255,180,80,0)');
    c.fillStyle=halo;c.fillRect(ex-36,ey-36,72,72);
    c.beginPath();c.arc(ex,ey,10.5,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(ex-4.6,ey-2.6,9.6,0,7);
    c.fillStyle=`hsl(${cls.hue} 60% 38%)`;c.fill();
    for(const[base,amp,col]of[[py+ph-26,13,`hsla(${(cls.hue+30)%360} 52% 34% / .9)`],
        [py+ph-12,9,`hsl(${cls.hue} 58% 25%)`]]){
      c.beginPath();c.moveTo(px,py+ph);
      for(let hx=0;hx<=pw;hx+=11)
        c.lineTo(px+hx,base-Math.abs(Math.sin(hx*.09+i*1.7))*amp);
      c.lineTo(px+pw,py+ph);c.closePath();c.fillStyle=col;c.fill();
      c.strokeStyle='rgba(255,240,200,.35)';c.lineWidth=1.4;c.stroke();}
    pineTree(c,px+11,py+ph-8,.42,`hsl(${(cls.hue+90)%360} 62% 44%)`,
      `hsl(${(cls.hue+90)%360} 62% 28%)`);
    pineTree(c,px+pw-9,py+ph-6,.34,`hsl(${(cls.hue+90)%360} 62% 44%)`,
      `hsl(${(cls.hue+90)%360} 62% 28%)`);
    c.beginPath();c.ellipse(px+pw/2,py+ph-9,27,5.4,0,0,7);
    c.fillStyle='rgba(14,10,36,.55)';c.fill();
    c.beginPath();c.ellipse(px+pw/2,py+ph-9,30,6.4,0,0,7);
    c.strokeStyle='rgba(216,180,254,.85)';c.lineWidth=1.7;c.stroke();
    drawUnit(c,{uid:i+1,side:'player',hue:cls.hue,sil:cls.sil},
      px+pw/2,py+ph-8,1.08,t,{shade:i%3===0});
    c.restore();
    rr(c,px,py,pw,ph,8);c.strokeStyle='#ffd97a';c.lineWidth=1.8;c.stroke();
    // name, school + PWR, stats with mini bars, ability medallions
    const tx=x+92,tw2=w-98;
    const abAll=ABILITIES.filter(a=>a.cls===cls.id);
    const pwr=Math.round(cls.hp+cls.atk*4+cls.def*5+cls.spd*2+
      cls.move*3+cls.range*4+abAll.reduce((s,a)=>s+a.power,0));
    fitTxt(c,cls.name.toUpperCase(),tx+tw2/2,y+22,tw2,16,'#ffd97a');
    fitTxt(c,`◆ ${cls.school} · PWR ${pwr}`,tx+tw2/2,y+42,tw2,12.5,'#cdbcf5');
    const stats=[['HP',cls.hp,40],['ATK',cls.atk,20],['DEF',cls.def,10],
      ['SPD',cls.spd,14],['MOV',cls.move,7],['RNG',cls.range,5]];
    stats.forEach(([n,v,mx],j)=>{
      const sx=tx+(j%2)*45,sy=y+60+Math.floor(j/2)*20;
      txt(c,`${n} ${v}`,sx+21,sy,11.5,'#f0e8d2','center','900',
        'Verdana,sans-serif');});
    // V34: medallion icons only, bigger — the tiny power numbers
    // under them were unreadable at feed size (Akmal: perlu ga?
    // nggak). Depth reads from the tabs + PWR; icons carry kind.
    abAll.forEach((a,j)=>{const ax=tx+11+j*23;
      abilityIcon(c,ax,y+122,12,a.kind,cls.hue);});});
  // V31 rank strip: carved panel, four rank pips growing in size
  panel(c,190,626,900,34,'#161c30','#c9a24d');
  const rankNames=['RECRUIT','VETERAN','CHAMPION','LEGEND'];
  rankNames.forEach((rn,k)=>{const rx=300+k*170;
    for(let p=0;p<4;p++){c.beginPath();
      c.arc(rx-58+p*11,643,p<=k?4.6:2.8,0,7);
      c.fillStyle=p<=k?'#ffd97a':'rgba(255,240,200,.3)';c.fill();}
    txt(c,rn,rx+16,643,13,k===3?'#ffd97a':'#e6ecff','center','900',
      'Verdana,sans-serif');
    if(k<3)txt(c,'›',rx+88,643,17,'#c9a24d','center','900',
      'Verdana,sans-serif');});
  txt(c,`18 OF 24 CLASSES · 4 ABILITIES EACH`,990,643,12.5,
    '#cdbcf5','center','800','Verdana,sans-serif');
  specStrip(c);grain(c);
}
// Recruit: three big painted character cards standing in the war camp.
// Zones: title 54-96 · sub 104-132 · cards 56/465/874 x148-648 (w350,
// 59px gaps) · skip pill 656-684 · spec 692-720. Zero overlap.
export function drawDraft(c,G,t){
  cachedScene(c,['draft',G.seed,G.battleIdx,G.gold,G.squad.join(','),
    G.draft.map(d=>d.id).join(','),G.draftHover].join('|'),drawDraftRaw,G,t);}
function drawDraftRaw(c,G,t){
  // V27 zone map (Akmal: potret hero jadi kecil) — portrait grown
  // back: topbar 0-46 · banner 54-96 · cards x56/465/874 w350,
  // y124-644 (hover lift 8 -> 116, still 20 clear of banner) ·
  // bottom row 656-686 · spec 692-720. Inside each card
  // (relative): role 10-34 · portrait 40-200 (ph 160, hero 1.62,
  // clean, no chips floating over it) · POWER/SHADE bar 206-232
  // in its own zone below the portrait · name 238-264 · school
  // 271 · stats 278-334 · synergy 340-370 · abilities 374-452 ·
  // button 474-504 · pad 16. Space reclaimed from role ribbon,
  // name plate, stat/synergy/ability rows and button — nothing
  // overlaps, no duplicate lines.
  backdrop(c,t);topbar(c,G,'RECRUIT');
  twistBanner(c,240,54,800,'CHOOSE 1 OF 3 — THE SHADE NEEDS NEW BLOOD',19);
  // war-camp ground the cards stand on: tents, banners, firelight
  c.save();c.beginPath();c.rect(0,560,W,132);c.clip();
  const gg=c.createLinearGradient(0,560,0,692);
  gg.addColorStop(0,'#3e7a4a');gg.addColorStop(1,'#23402e');
  c.fillStyle=gg;c.fillRect(0,560,W,132);
  for(let i=0;i<40;i++){c.beginPath();
    c.ellipse((i*211)%1280,580+((i*67)%100),30,6,0,0,7);
    c.fillStyle=i%2?'rgba(255,255,220,.09)':'rgba(10,30,16,.16)';c.fill();}
  c.lineCap='round';
  for(let i=0;i<260;i++){const gx=(i*173)%1280,gy=568+((i*97)%118);
    c.strokeStyle=i%2?'rgba(160,240,160,.22)':'rgba(10,44,28,.36)';
    c.lineWidth=1.5;c.beginPath();c.moveTo(gx,gy);
    c.quadraticCurveTo(gx+1.6,gy-4.4,gx+3.6,gy-7.4);c.stroke();}
  // V24: no poles/tents in the card gaps or frame edges — they
  // stacked behind the cards and read as clutter (Akmal: numpuk).
  for(const bx of[]){
    c.fillStyle='rgba(8,20,14,.45)';
    c.beginPath();c.ellipse(bx-8,682,26,6,-.1,0,7);c.fill();
    c.fillStyle='#3a2a18';c.fillRect(bx-2.4,470,5,212);
    c.fillStyle='rgba(255,230,190,.35)';c.fillRect(bx+1,470,1.6,212);
    c.beginPath();c.arc(bx,464,6,0,7);c.fillStyle='#ffd97a';c.fill();
    const bc2=bx<640?'#7a2c8f':'#2c5a8f';
    c.beginPath();c.moveTo(bx+3,474);c.lineTo(bx+34,482);c.lineTo(bx+34,548);
    c.lineTo(bx+18,534);c.lineTo(bx+3,548);c.closePath();
    c.fillStyle=bc2;c.fill();
    c.beginPath();c.moveTo(bx+18,478);c.lineTo(bx+34,482);c.lineTo(bx+34,548);
    c.lineTo(bx+18,534);c.closePath();
    c.fillStyle='rgba(255,240,200,.22)';c.fill();
    c.beginPath();c.arc(bx+18,506,10,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(bx+13,502,9,0,7);c.fillStyle=bc2;c.fill();}
  for(const tx of[]){ // camp tents removed in V24 (see above)
    c.beginPath();c.ellipse(tx-12,672,54,9,-.08,0,7);
    c.fillStyle='rgba(8,20,14,.5)';c.fill();
    c.beginPath();c.moveTo(tx-50,670);c.lineTo(tx,584);c.lineTo(tx+50,670);
    c.closePath();c.fillStyle='#8a4a3a';c.fill();
    c.beginPath();c.moveTo(tx,584);c.lineTo(tx+50,670);c.lineTo(tx,670);
    c.closePath();c.fillStyle='rgba(255,220,180,.26)';c.fill();
    c.beginPath();c.moveTo(tx-50,670);c.lineTo(tx,584);c.lineTo(tx-24,670);
    c.closePath();c.fillStyle='rgba(40,16,10,.34)';c.fill();
    c.strokeStyle='rgba(60,30,18,.6)';c.lineWidth=1.6;
    for(const fx of[-32,-14,16,34]){c.beginPath();
      c.moveTo(tx+fx*.32,612);c.lineTo(tx+fx,668);c.stroke();}
    c.beginPath();c.moveTo(tx-14,670);c.lineTo(tx,620);c.lineTo(tx+14,670);
    c.closePath();c.fillStyle='#2c1a12';c.fill();
    c.fillStyle='rgba(255,180,90,.85)';
    c.beginPath();c.ellipse(tx,656,6,9,0,0,7);c.fill();
    c.fillStyle='#ffd97a';c.fillRect(tx-1.5,558,3,28);
    c.beginPath();c.moveTo(tx+1,558);c.lineTo(tx+25,564);c.lineTo(tx+1,571);
    c.closePath();c.fillStyle='#c23b6e';c.fill();
    // crates + barrel beside each tent
    const cx2=tx<640?tx+52:tx-76;
    c.fillStyle='rgba(8,20,14,.45)';
    c.beginPath();c.ellipse(cx2+12,678,26,6,0,0,7);c.fill();
    c.fillStyle='#8a6a42';c.fillRect(cx2,646,26,26);
    c.fillStyle='rgba(255,235,200,.28)';c.fillRect(cx2,646,26,5);
    c.strokeStyle='#4a3420';c.lineWidth=2;c.strokeRect(cx2,646,26,26);
    c.beginPath();c.moveTo(cx2,646);c.lineTo(cx2+26,672);
    c.moveTo(cx2+26,646);c.lineTo(cx2,672);c.stroke();
    c.fillStyle='#6e4a2e';c.beginPath();
    c.ellipse(cx2+38,660,11,14,0,0,7);c.fill();
    c.strokeStyle='#3a2816';c.lineWidth=2;
    c.beginPath();c.ellipse(cx2+38,652,11,4,0,0,7);c.stroke();
    c.beginPath();c.moveTo(cx2+27,660);c.lineTo(cx2+49,660);c.stroke();}
  c.restore();
  const roles=[['★ RECOMMENDED','#8fe388'],['FOR BURST','#ffb35c'],['FOR CONTROL','#8fd0ff']];
  G.draft.forEach((cls,i)=>{
    const hov=G.draftHover===i;
    const x=56+i*409,y=124-(hov?8:0),w=350,h=520;
    if(hov){ // hover/pick halo: the chosen card lifts off the camp
      c.save();c.shadowColor='rgba(255,217,122,.95)';c.shadowBlur=34;
      rr(c,x-4,y-4,w+8,h+8,20);c.strokeStyle='#ffd97a';c.lineWidth=4;c.stroke();
      c.restore();
      c.beginPath();c.ellipse(x+w/2,652,150,13,0,0,7);
      c.fillStyle='rgba(6,20,12,.55)';c.fill();}
    // dimensional card slab: extruded underside, textured face,
    // school emblem watermark, gold corner brackets
    c.save();c.shadowColor='rgba(8,4,32,.7)';c.shadowBlur=16;c.shadowOffsetY=9;
    rr(c,x+3,y+6,w,h,16);c.fillStyle='rgba(10,8,34,.92)';c.fill();
    c.shadowBlur=0;c.shadowOffsetY=0;
    rr(c,x,y,w,h,16);
    const cg=c.createLinearGradient(x,y,x+w*.4,y+h);
    cg.addColorStop(0,`hsl(${cls.hue} 54% 38%)`);
    cg.addColorStop(.5,'#2c376e');cg.addColorStop(1,'#1a224a');
    c.fillStyle=cg;c.fill();
    c.save();rr(c,x,y,w,h,16);c.clip();
    let cseed=(cls.hue*73856093)^(i*19349663);
    const crnd=()=>{cseed=(cseed*1664525+1013904223)>>>0;return cseed/4294967296;};
    for(let k=0;k<120;k++){const tx=x+crnd()*w,ty=y+crnd()*h;
      c.fillStyle=crnd()<.5?'rgba(255,244,214,.06)':'rgba(6,6,24,.13)';
      c.beginPath();c.ellipse(tx,ty,2+crnd()*7,1+crnd()*2.4,crnd()*.8-.4,0,7);c.fill();}
    c.strokeStyle='rgba(255,244,214,.045)';c.lineWidth=1;
    for(let k=-8;k<16;k++){c.beginPath();c.moveTo(x+k*34,y+h);
      c.lineTo(x+k*34+150,y);c.stroke();}
    // eclipse emblem watermark behind the lower card
    c.beginPath();c.arc(x+w/2,y+392,104,0,7);
    c.strokeStyle=`hsla(${cls.hue} 85% 72% / .08)`;c.lineWidth=13;c.stroke();
    c.beginPath();c.arc(x+w/2-34,y+372,92,0,7);
    c.strokeStyle='rgba(255,217,122,.05)';c.lineWidth=9;c.stroke();
    const sheen=c.createLinearGradient(x,y,x,y+210);
    sheen.addColorStop(0,'rgba(255,255,255,.20)');
    sheen.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=sheen;c.fillRect(x,y,w,210);
    c.fillStyle='rgba(255,248,224,.5)';c.fillRect(x+10,y+2,w-20,2.4);
    c.fillStyle='rgba(5,5,20,.5)';c.fillRect(x+10,y+h-4.4,w-20,2.6);
    c.restore();c.restore();
    rr(c,x,y,w,h,16);c.strokeStyle=i===0?'#8fe388':'#ffd97a';
    c.lineWidth=3;c.stroke();
    rr(c,x+5,y+5,w-10,h-10,13);
    c.strokeStyle='rgba(255,240,200,.4)';c.lineWidth=1.2;c.stroke();
    c.strokeStyle='#ffd97a';c.lineWidth=3.4;c.lineCap='round';
    for(const[bx,by,dx,dy]of[[x+9,y+9,1,1],[x+w-9,y+9,-1,1],
        [x+9,y+h-9,1,-1],[x+w-9,y+h-9,-1,-1]]){
      c.beginPath();c.moveTo(bx+dx*20,by);c.lineTo(bx,by);
      c.lineTo(bx,by+dy*20);c.stroke();}
    // role ribbon inside its own zone (was straddling the card edge)
    rr(c,x+70,y+10,210,24,9);c.fillStyle='rgba(18,14,44,.94)';c.fill();
    c.strokeStyle=roles[i][1];c.lineWidth=2;c.stroke();
    txt(c,roles[i][0],x+w/2,y+22,13,roles[i][1],'center','900','Verdana,sans-serif');
    // portrait window: a painted scene in the class's own colours
    const px=x+18,py=y+40,pw=w-36,ph=160;
    c.save();rr(c,px,py,pw,ph,12);c.clip();
    const sg=c.createLinearGradient(px,py,px,py+ph);
    sg.addColorStop(0,`hsl(${cls.hue} 78% 66%)`);
    sg.addColorStop(.45,`hsl(${(cls.hue+40)%360} 72% 50%)`);
    sg.addColorStop(.78,`hsl(${(cls.hue+18)%360} 68% 36%)`);
    sg.addColorStop(1,`hsl(${cls.hue} 62% 26%)`);
    c.fillStyle=sg;c.fillRect(px,py,pw,ph);
    // V16: vignette + star flecks so the portrait sky has depth,
    // not a flat colour wash behind the hero.
    const vg=c.createRadialGradient(px+pw/2,py+ph*.42,40,px+pw/2,py+ph*.5,pw*.72);
    vg.addColorStop(0,'rgba(255,244,214,.20)');
    vg.addColorStop(.65,'rgba(20,12,48,0)');
    vg.addColorStop(1,'rgba(14,8,38,.42)');
    c.fillStyle=vg;c.fillRect(px,py,pw,ph);
    for(let k=0;k<26;k++){
      c.globalAlpha=.25+((k*37+i*11)%10)/16;
      c.fillStyle='#fff6dc';
      c.beginPath();c.arc(px+10+((k*89+i*47)%(pw-20)),
        py+8+((k*53)%64),k%5===0?1.9:1.2,0,7);c.fill();}
    c.globalAlpha=1;
    // eclipse sun + halo in every portrait
    const halo=c.createRadialGradient(px+pw-58,py+48,4,px+pw-58,py+48,86);
    halo.addColorStop(0,'rgba(255,236,180,.98)');
    halo.addColorStop(1,'rgba(255,180,80,0)');
    c.fillStyle=halo;c.fillRect(px+pw-150,py-40,180,180);
    c.beginPath();c.arc(px+pw-58,py+48,27,0,7);c.fillStyle='#ffd97a';c.fill();
    c.beginPath();c.arc(px+pw-70,py+42,25,0,7);
    c.fillStyle=`hsl(${cls.hue} 60% 40%)`;c.fill();
    // drifting clouds with shaded bellies
    for(let k=0;k<4;k++){const cx2=px+44+((k*97+i*53)%(pw-80)),
        cy2=py+24+(k%2)*26;
      c.fillStyle='rgba(60,40,90,.30)';
      for(const[ox,r]of[[-26,13],[0,18],[27,14]]){
        c.beginPath();c.ellipse(cx2+ox,cy2+5,r*1.5,r*.52,0,0,7);c.fill();}
      c.fillStyle='rgba(255,244,230,.55)';
      for(const[ox,r]of[[-26,13],[0,18],[27,14]]){
        c.beginPath();c.ellipse(cx2+ox,cy2,r*1.5,r*.52,0,0,7);c.fill();}}
    // far mountain range, lit ridges toward the eclipse
    c.beginPath();c.moveTo(px,py+ph-16);
    for(let hx=0;hx<=pw;hx+=31)
      c.lineTo(px+hx,py+ph-16-Math.abs(Math.sin(hx*.021+i*2.2))*58-8);
    c.lineTo(px+pw,py+ph-16);c.closePath();
    c.fillStyle=`hsla(${(cls.hue+30)%360} 48% 36% / .85)`;c.fill();
    c.strokeStyle='rgba(255,232,190,.55)';c.lineWidth=2;c.stroke();
    // layered hills + ground the hero stands on
    for(const[base,amp,col]of[[py+ph-4,26,`hsla(${cls.hue} 55% 34% / .85)`],
        [py+ph+20,18,`hsl(${cls.hue} 58% 27%)`]]){
      c.beginPath();c.moveTo(px,py+ph);
      for(let hx=0;hx<=pw;hx+=26)
        c.lineTo(px+hx,base-Math.abs(Math.sin(hx*.03+i))*amp);
      c.lineTo(px+pw,py+ph);c.closePath();c.fillStyle=col;c.fill();
      c.strokeStyle='rgba(255,240,200,.28)';c.lineWidth=1.8;c.stroke();}
    // hill texture: contour arcs + grass strokes + tree clusters
    c.lineCap='round';
    for(let k=0;k<30;k++){const gx=px+8+((k*61+i*37)%(pw-16)),
        gy=py+ph-6-((k*29)%34);
      c.strokeStyle=k%2?'rgba(190,245,160,.4)':'rgba(12,44,26,.5)';
      c.lineWidth=1.6;c.beginPath();c.moveTo(gx,gy);
      c.quadraticCurveTo(gx+1.6,gy-4.6,gx+3.8,gy-7.6);c.stroke();}
    for(let k=0;k<7;k++){const tx2=px+26+((k*83+i*41)%(pw-52)),
        ty2=py+ph-26-((k*17)%20),ts=.55+((k*13)%10)/22;
      c.beginPath();c.ellipse(tx2-6*ts,ty2+3,15*ts,4*ts,-.1,0,7);
      c.fillStyle='rgba(10,26,18,.42)';c.fill();
      c.fillStyle='#2c1e12';c.fillRect(tx2-1.6,ty2-6*ts,3.4,8*ts);
      c.beginPath();c.moveTo(tx2,ty2-40*ts);c.lineTo(tx2+14*ts,ty2-4*ts);
      c.lineTo(tx2-14*ts,ty2-4*ts);c.closePath();
      c.fillStyle=`hsl(${(cls.hue+90)%360} 58% 30%)`;c.fill();
      c.beginPath();c.moveTo(tx2,ty2-40*ts);c.lineTo(tx2+14*ts,ty2-4*ts);
      c.lineTo(tx2,ty2-4*ts);c.closePath();
      c.fillStyle='rgba(255,240,200,.24)';c.fill();}
    // worn path to the hero + foreground rocks and flowers
    c.beginPath();c.moveTo(x+w/2-15,py+ph);c.lineTo(x+w/2-44,py+ph-34);
    c.lineTo(x+w/2+44,py+ph-34);c.lineTo(x+w/2+15,py+ph);c.closePath();
    c.fillStyle='rgba(196,164,110,.5)';c.fill();
    for(let k=0;k<9;k++){c.fillStyle='rgba(110,82,48,.55)';
      c.beginPath();c.ellipse(x+w/2-30+((k*37)%60),py+ph-4-((k*13)%26),
        3+(k%3)*2,1.6,0,0,7);c.fill();}
    for(const[rx,rs]of[[px+30,1],[px+pw-36,.8],[px+64,.6]]){
      c.beginPath();c.ellipse(rx-7*rs,py+ph-3,17*rs,4.4*rs,-.1,0,7);
      c.fillStyle='rgba(10,22,16,.45)';c.fill();
      c.beginPath();c.moveTo(rx-15*rs,py+ph-3);c.lineTo(rx-5*rs,py+ph-19*rs);
      c.lineTo(rx+8*rs,py+ph-23*rs);c.lineTo(rx+16*rs,py+ph-3);c.closePath();
      c.fillStyle='#5c5c92';c.fill();
      c.beginPath();c.moveTo(rx-5*rs,py+ph-19*rs);c.lineTo(rx+8*rs,py+ph-23*rs);
      c.lineTo(rx+3*rs,py+ph-3);c.lineTo(rx-7*rs,py+ph-3);c.closePath();
      c.fillStyle='rgba(255,240,200,.3)';c.fill();}
    for(let k=0;k<8;k++){
      c.fillStyle=['#ffd97a','#ff9ac2','#ffffff'][k%3];
      c.beginPath();c.arc(px+14+((k*71+i*29)%(pw-28)),py+ph-5-((k*19)%16),
        2.2,0,7);c.fill();}
    c.beginPath();c.ellipse(x+w/2,py+ph-14,86,15,0,0,7);
    c.fillStyle='rgba(14,10,36,.5)';c.fill();
    // side props per portrait so no two scenes read alike
    for(const ox of[px+34,px+pw-30]){
      c.fillStyle='#2c1e12';c.fillRect(ox-2,py+ph-40,5,26);
      c.beginPath();c.moveTo(ox,py+ph-104);c.lineTo(ox+19,py+ph-36);
      c.lineTo(ox-19,py+ph-36);c.closePath();
      c.fillStyle=`hsl(${(cls.hue+90)%360} 62% 32%)`;c.fill();
      c.beginPath();c.moveTo(ox,py+ph-104);c.lineTo(ox+19,py+ph-36);
      c.lineTo(ox,py+ph-36);c.closePath();
      c.fillStyle='rgba(255,240,200,.2)';c.fill();}
    // distant castle + school banner + foreground grass: a real place
    c.fillStyle='rgba(20,16,48,.55)';
    c.fillRect(px+18,py+ph-62,34,62);c.fillRect(px+58,py+ph-44,22,44);
    for(let k=0;k<3;k++)c.fillRect(px+18+k*12,py+ph-72,7,12);
    c.beginPath();c.moveTo(px+14,py+ph-62);c.lineTo(px+35,py+ph-90);
    c.lineTo(px+56,py+ph-62);c.closePath();c.fill();
    c.fillStyle='#ffd97a';c.fillRect(px+33,py+ph-106,3,18);
    c.beginPath();c.moveTo(px+36,py+ph-106);c.lineTo(px+58,py+ph-100);
    c.lineTo(px+36,py+ph-93);c.closePath();
    c.fillStyle=`hsl(${cls.hue} 85% 55%)`;c.fill();
    c.strokeStyle='rgba(16,40,24,.8)';c.lineWidth=2;
    for(let k=0;k<26;k++){const gx=px+8+((k*47+i*31)%(pw-16));
      c.beginPath();c.moveTo(gx,py+ph-2);
      c.quadraticCurveTo(gx+3,py+ph-14,gx+7,py+ph-18-(k%3)*4);c.stroke();}
    // shade ring the hero stands in (the twist, in the portrait too)
    c.beginPath();c.ellipse(x+w/2,py+ph-12,96,16,0,0,7);
    c.strokeStyle='rgba(216,180,254,.9)';c.lineWidth=2.6;c.stroke();
    drawUnit(c,{uid:i+3,side:'player',hue:cls.hue,sil:cls.sil},
      x+w/2,py+ph-8,1.62,t,{shade:i===1});
    c.restore();
    rr(c,px-3,py-3,pw+6,ph+6,14);c.strokeStyle='rgba(10,8,30,.8)';
    c.lineWidth=3;c.stroke();
    rr(c,px,py,pw,ph,12);c.strokeStyle='#ffd97a';c.lineWidth=2.6;c.stroke();
    rr(c,px+3,py+3,pw-6,ph-6,10);
    c.strokeStyle='rgba(255,246,220,.45)';c.lineWidth=1.2;c.stroke();
    // V26 POWER/SHADE bar (Akmal: twin-bottom chips tetap ngalangin
    // potret) — moved OUT of the portrait entirely into its own
    // measured zone below it (206-232): two equal panels, one
    // baseline, portrait left clean with no floating chips.
    // Numbers stay honest: power from real stats + ability powers,
    // shade hit is the best damage ability doubled.
    const ab0=ABILITIES.filter(a=>a.cls===cls.id);
    const power=Math.round(cls.hp+cls.atk*4+cls.def*5+cls.spd*2+
      cls.move*3+cls.range*4+ab0.reduce((s,a)=>s+a.power,0));
    const bestShade=Math.max(...ab0.filter(a=>['dmg','aoe','dot']
      .includes(a.kind)).map(a=>a.power*2));
    const pbar=(bx,label,value,fill,edge,labCol)=>{
      rr(c,bx+1.6,y+208.6,155,26,9);c.fillStyle='rgba(8,8,26,.85)';c.fill();
      rr(c,bx,y+206,155,26,9);c.fillStyle=fill;c.fill();
      c.strokeStyle=edge;c.lineWidth=1.8;c.stroke();
      c.fillStyle='rgba(255,248,224,.4)';c.fillRect(bx+8,y+208,139,2);
      txt(c,label,bx+14,y+219,11,labCol,'left','900','Verdana,sans-serif');
      txt(c,value,bx+141,y+219,18,'#ffffff','right','900','Verdana,sans-serif');};
    pbar(x+16,'POWER',`${power}`,'rgba(16,14,44,.94)','#ffd97a','#ffe6b0');
    pbar(x+179,'SHADE HIT ×2',`${bestShade}`,'rgba(58,22,96,.94)','#d8b4fe','#e6d4ff');
    // name plate on a carved band
    rr(c,x+34,y+238,w-68,26,9);
    const npg=c.createLinearGradient(x,y+238,x,y+264);
    npg.addColorStop(0,'rgba(16,14,44,.92)');npg.addColorStop(1,'rgba(30,24,66,.92)');
    c.fillStyle=npg;c.fill();
    c.strokeStyle=`hsl(${cls.hue} 85% 68%)`;c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,248,224,.45)';c.fillRect(x+42,y+240,w-84,2);
    fitTxt(c,cls.name.toUpperCase(),x+w/2,y+251,w-84,22,'#ffd97a');
    txt(c,`${cls.school} · ${cls.blurb}`,x+w/2,y+271,12,'#e2d4ff',
      'center','700','Verdana,sans-serif');
    // stat chips with bars: HP ATK DEF / SPD MOV RNG
    const stats=[['HP',cls.hp,40],['ATK',cls.atk,20],['DEF',cls.def,10],
      ['SPD',cls.spd,14],['MOV',cls.move,7],['RNG',cls.range,5]];
    const glyphs=['♥','⚔','⛨','»','➤','◎'];
    stats.forEach(([n,v,mx],j)=>{
      const cx=x+16+(j%3)*108,cy=y+278+Math.floor(j/3)*30;
      rr(c,cx+1.6,cy+2.6,102,26,8);c.fillStyle='rgba(8,8,26,.85)';c.fill();
      rr(c,cx,cy,102,26,8);
      const sg2=c.createLinearGradient(cx,cy,cx,cy+26);
      sg2.addColorStop(0,'rgba(34,38,78,.94)');sg2.addColorStop(1,'rgba(16,18,44,.94)');
      c.fillStyle=sg2;c.fill();
      c.strokeStyle='rgba(255,217,122,.6)';c.lineWidth=1.2;c.stroke();
      c.fillStyle='rgba(255,248,224,.4)';c.fillRect(cx+6,cy+1.8,88,2);
      txt(c,glyphs[j],cx+15,cy+10,12,`hsl(${cls.hue} 90% 72%)`,
        'center','900','Verdana,sans-serif');
      txt(c,`${n} ${v}`,cx+46,cy+10,13,'#ffffff','center','900','Verdana,sans-serif');
      // delta vs current squad average: recruit decision at a glance
      const key=['hp','atk','def','spd','move','range'][j];
      const avg=G.squad.reduce((s,id)=>s+(CLASSES.find(k=>k.id===id)?.[key]||0),0)
        /Math.max(1,G.squad.length);
      const d=Math.round(v-avg);
      if(d!==0)txt(c,d>0?`+${d}`:`${d}`,cx+89,cy+10,11,
        d>0?'#8fe388':'#ff9a8a','center','900','Verdana,sans-serif');
      rr(c,cx+8,cy+18,84,5,3);c.fillStyle='rgba(255,255,255,.16)';c.fill();
      const bw=84*Math.min(1,v/mx);
      rr(c,cx+8,cy+18,bw,5,3);
      const bg2=c.createLinearGradient(cx+8,cy,cx+8+bw,cy);
      bg2.addColorStop(0,`hsl(${cls.hue} 90% 52%)`);
      bg2.addColorStop(1,`hsl(${cls.hue} 95% 72%)`);
      c.fillStyle=bg2;c.fill();
      c.fillStyle='rgba(255,255,255,.45)';c.fillRect(cx+9,cy+18.8,Math.max(0,bw-2),1.8);});
    // synergy + relic preview: what this recruit actually does to the squad
    const after=schoolSynergy([...G.squad,cls.id]);
    const mine=after[cls.school];
    const relic=RELICS[G.battleIdx%RELICS.length];
    rr(c,x+17.6,y+342.6,w-32,30,9);c.fillStyle='rgba(8,8,26,.85)';c.fill();
    rr(c,x+16,y+340,w-32,30,9);
    const syg=c.createLinearGradient(x,y+340,x,y+370);
    syg.addColorStop(0,'rgba(72,40,120,.94)');syg.addColorStop(1,'rgba(40,22,78,.94)');
    c.fillStyle=syg;c.fill();
    c.strokeStyle=mine?'#8fe388':'rgba(216,180,254,.75)';c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,248,224,.4)';c.fillRect(x+24,y+342,w-48,2);
    const before=G.squad.filter(id=>
      CLASSES.find(k=>k.id===id)?.school===cls.school).length;
    fitTxt(c,mine
      ?`◆ ${cls.school} ${before}→${mine.n} · SYNERGY +${mine.atk} ATK +${mine.def} DEF`
      :`◆ ${cls.school} ${before}→${before+1} · one more unlocks synergy`,
      x+w/2,y+350,w-48,12,mine?'#b8f0a8':'#e6d4ff');
    fitTxt(c,`Win: ${relic.name} (+${relic.amt} ${relic.stat.toUpperCase()} all)`,
      x+w/2,y+363,w-48,11,'#ffe6b0');
    // ability rows: medallion per kind, cost pips, shade-doubled power
    const ab=ABILITIES.filter(a=>a.cls===cls.id);
    ab.forEach((a,j)=>{
      const ay=y+384+j*19;
      // each ability its own textured slab row
      rr(c,x+19.6,ay-8.4,w-36,17,7);c.fillStyle='rgba(8,8,26,.8)';c.fill();
      rr(c,x+18,ay-9.5,w-36,17,7);
      const ag=c.createLinearGradient(x,ay-9,x,ay+8);
      ag.addColorStop(0,`hsla(${cls.hue} 46% 34% / .92)`);
      ag.addColorStop(1,'rgba(20,24,56,.94)');
      c.fillStyle=ag;c.fill();
      c.strokeStyle='rgba(255,217,122,.42)';c.lineWidth=1.1;c.stroke();
      c.fillStyle='rgba(255,248,224,.35)';c.fillRect(x+26,ay-8,w-52,1.8);
      abilityIcon(c,x+36,ay-.5,9.5,a.kind,cls.hue);
      fitTxt(c,a.name,x+54,ay-.5,132,13,'#ffffff','left');
      for(let p=0;p<3;p++){c.beginPath();
        c.arc(x+186+p*13,ay-.5,4.6,0,7);
        c.fillStyle=p<a.cost?'#ffb35c':'rgba(255,255,255,.18)';c.fill();
        if(p<a.cost){c.beginPath();c.arc(x+184.6+p*13,ay-2.2,1.5,0,7);
          c.fillStyle='#fff3d0';c.fill();}}
      const dmgKind=['dmg','aoe','dot'].includes(a.kind);
      txt(c,dmgKind?`${a.power}→${a.power*2}`:`${a.power}`,
        x+w-72,ay-.5,14,'#ffd97a','right','900','Verdana,sans-serif');
      txt(c,a.kind.toUpperCase(),x+w-24,ay-.5,9,'#cdbcf5','right','800','Verdana,sans-serif');});
    // recruit button
    panel(c,x+55,y+h-46,240,30,i===0?'#2e6e34':'#8a3a1c',
      i===0?'#8fe388':'#ffb35c');
    txt(c,hov?`[${i+1}] CLICK TO RECRUIT`:`[${i+1}] RECRUIT`,
      x+w/2,y+h-31,hov?15:16,'#ffe6b0','center','900','Verdana,sans-serif');});
  // bottom row, one fact each (gold/relics already in the topbar)
  panel(c,56,656,444,30,'#1a224a');
  fitTxt(c,`SQUAD ${G.squad.length}/6: `+G.squad.map(id=>{
    const k=CLASSES.find(q=>q.id===id);return k?k.name:id;
  }).join(' · '),278,671,428,13,'#cdbcf5');
  panel(c,780,656,444,30,'#1a224a');
  fitTxt(c,`NEXT: BATTLE ${G.battleIdx+2}`,
    1002,671,428,13,'#ffe6b0');
  panel(c,520,656,240,30,'#2a3568');
  txt(c,'[X] SKIP FOR +60 GOLD',640,671,14,'#e2e8ff','center','900','Verdana,sans-serif');
  specStrip(c);grain(c);
}
export function drawEvent(c,G,t,shop=false){
  backdrop(c,t,true);topbar(c,G,shop?'WAR MARKET':'ECLIPSE OMEN');
  eclipseEmblem(c,W/2,84,20);
  displayText(c,shop?'THE WAR MARKET':'AN OMEN IN THE SHADE',W/2,124,34);
  panel(c,290,150,700,380,'#1a2038');
  const cls=CLASSES[shop?10:8];
  drawUnit(c,{uid:5,side:'player',hue:cls.hue,sil:cls.sil},440,430,1.9,t,{shade:true});
  const lines=shop?['Relics, elixirs, sharpened steel.','Every coin spent before','the shadow slides is a coin','that strikes twice.','',
    '[1] RELIC — 90 GOLD','[2] HEAL SQUAD — 60 GOLD','[3] LEAVE']
    :['A shrine where the shadow','never moves. The keeper offers','power, for a price paid','in blood or gold.','',
    '[1] +2 ATK SQUAD — 10 HP','[2] RELIC — 90 GOLD','[3] WALK AWAY'];
  lines.forEach((s,i)=>txt(c,s,760,206+i*36,19,i>4?'#ffd97a':'#f3e9d2','center',
    i>4?'900':'700','Verdana,sans-serif'));
  specStrip(c);grain(c);
}
// V12 END — dedicated scene sekelas title: dawn breaks (win) or the
// shade closes (lose) behind a large hero on the arena terrace,
// ledger panels with act progress pips, grade seal, final squad.
// Zones: topbar 0-46 · title 62-116 · score 124-150 · panels
// 60-420 / 860-1220 x166-566 · hero centre ground 566 · button
// 490-790x596-650 · spec 692-720. Zero overlap.
export function drawEnd(c,G,t){
  backdrop(c,t,!G.campaignWon,true);topbar(c,G,'RUN LEDGER');
  const win=G.campaignWon;
  // dawn / eclipse disc behind the hero, rays turning slow
  // V19 zones: topbar 0-46 · title 62-116 · score 124-150 · panels
  // 60-420 / 860-1220 x166-566 · sun centre 640,318 r104 · island
  // 405-875 x433-573 · heroes baseline 568 · floor 586-692 ·
  // button 490-790x596-650 · spec 692-720. Zero overlap.
  const ex=W/2,ey=318;
  const halo=c.createRadialGradient(ex,ey,24,ex,ey,300);
  halo.addColorStop(0,win?'rgba(255,240,190,.95)':'rgba(216,180,254,.8)');
  halo.addColorStop(.42,win?'rgba(255,180,90,.4)':'rgba(139,63,224,.34)');
  halo.addColorStop(1,'rgba(255,120,50,0)');
  c.fillStyle=halo;c.fillRect(ex-310,ey-310,620,620);
  c.save();c.translate(ex,ey);c.rotate(t*.06);
  for(let i=0;i<16;i++){c.rotate(Math.PI/8);
    const rg=c.createLinearGradient(104,0,272,0);
    rg.addColorStop(0,win?'rgba(255,220,140,.42)':'rgba(196,150,255,.36)');
    rg.addColorStop(1,'rgba(255,140,60,0)');
    c.fillStyle=rg;c.beginPath();
    c.moveTo(102,-10);c.lineTo(272,0);c.lineTo(102,10);
    c.closePath();c.fill();}
  c.restore();
  const sunG=c.createRadialGradient(ex-34,ey-42,12,ex,ey,106);
  if(win){sunG.addColorStop(0,'#fffbe8');sunG.addColorStop(.55,'#ffe9a8');
    sunG.addColorStop(1,'#ffb35c');}
  else{sunG.addColorStop(0,'#e9d5ff');sunG.addColorStop(.55,'#a87ee0');
    sunG.addColorStop(1,'#5e28a8');}
  c.beginPath();c.arc(ex,ey,104,0,7);c.fillStyle=sunG;c.fill();
  if(!win){c.beginPath();c.arc(ex-44,ey-21,96,0,7);
    c.fillStyle='#241a52';c.fill();}
  c.beginPath();c.arc(ex,ey,104,0,7);
  c.strokeStyle='#fff3d0';c.lineWidth=4.4;c.stroke();
  // V18 end island, same floating world as the title: shade band
  // retreated on a win, still across the meadow on a loss. Cached:
  // the island painter is heavy and the end scene must hold 60fps.
  const eKey='endIsle19b|'+(win?1:0);
  if(!_titleCache[eKey]){const[off,oc]=mkCanvas(W,H);
    _island(oc,640,484,470,!win,.5);
    pineTree(oc,462,462,.8);pineTree(oc,818,462,.8);
    _titleCache[eKey]=off;}
  c.drawImage(_titleCache[eKey],0,0,W,H);
  // floor band: opaque stage shelf under panels/heroes, so the
  // backdrop cloud sea never bleeds behind the button
  const floor=c.createLinearGradient(0,586,0,692);
  floor.addColorStop(0,'#2c2260');floor.addColorStop(1,'#170f40');
  c.fillStyle=floor;c.fillRect(0,586,W,106);
  c.fillStyle='#ffd97a';c.fillRect(0,586,W,2);
  c.fillStyle='rgba(255,217,122,.4)';c.fillRect(0,589,W,1.2);
  displayText(c,win?'THE SUN RETURNS — RUN WON':'THE SHADE CLAIMS YOU',
    W/2,92,42,'center',
    win?null:['#ffe2dc','#ff9a8a','#c23b4e']);
  const grade=G.score>9000?'S':G.score>6000?'A':G.score>3000?'B':'C';
  txt(c,`SEED ${G.seed} · SCORE ${G.score.toLocaleString()} · BATTLES ${G.battlesWon}/24 · SHADE KILLS ${G.totalShadeKills}`,
    W/2,136,18,'#fff3d0','center','900','Verdana,sans-serif');
  // grade seal badge in the centre column, clear of both panels
  c.save();c.translate(768,200);c.rotate(-.16);
  c.beginPath();c.arc(0,0,34,0,7);
  const gg=c.createRadialGradient(-10,-12,5,0,0,34);
  gg.addColorStop(0,'#fff6da');gg.addColorStop(.55,'#ffd97a');
  gg.addColorStop(1,'#b87a1e');
  c.fillStyle=gg;c.fill();
  c.strokeStyle='#8a6a24';c.lineWidth=3.2;c.stroke();
  c.beginPath();c.arc(0,0,27,0,7);
  c.strokeStyle='rgba(138,106,36,.75)';c.lineWidth=1.8;c.stroke();
  txt(c,grade,0,0,38,'#5a3c10','center','900','Georgia,serif');
  txt(c,'GRADE',0,22,9,'#5a3c10','center','900','Verdana,sans-serif');
  c.restore();
  // left ledger: campaign acts with 8 progress pips each
  panel(c,60,166,360,400,'#2a3568');
  displayText(c,'THE CAMPAIGN',240,196,21);
  ACTS.forEach((act,a)=>{
    const y=228+a*92,won=Math.max(0,Math.min(8,G.battlesWon-a*8));
    fitTxt(c,act.name,240,y,330,15,'#f3e9d2');
    for(let i=0;i<8;i++){const px=112+i*36.6;
      c.beginPath();c.arc(px,y+26,11,0,7);
      c.fillStyle=i<won?(i===7?'#ffd97a':'#3fae6e'):'rgba(255,255,255,.14)';
      c.fill();
      c.strokeStyle=i<won?'#ffe6b0':'rgba(255,246,220,.5)';
      c.lineWidth=1.6;c.stroke();
      txt(c,i===7?'♛':String(i+1),px,y+26.5,10,
        i<won?'#241a08':'#aab6d8','center','900','Verdana,sans-serif');}
    txt(c,won>=8?'BOSS BEATEN ♛':`BATTLES ${won}/8`,240,y+52,14,
      won>=8?'#ffd97a':'#8fe388','center','900','Verdana,sans-serif');});
  c.fillStyle='rgba(255,217,122,.55)';c.fillRect(92,502,296,2);
  txt(c,`BATTLES WON ${G.battlesWon}/24`,240,524,19,'#ffd97a','center','900');
  txt(c,`SHADE KILLS ${G.totalShadeKills} · GOLD ${G.gold}`,240,548,15,
    '#cdbcf5','center','900','Verdana,sans-serif');
  const hero=CLASSES.find(x=>x.id===G.squad[0]);
  // one shared baseline (568), clear of panels and the floor lip
  _hero(c,'rogue',512,568,1.05,t,{uid:2,shade:!win});
  _hero(c,'paladin',768,568,1.05,t,{uid:13});
  drawUnit(c,{uid:1,side:'player',hue:hero.hue,sil:hero.sil},
    640,568,1.9,t,{shade:!win});
  // right ledger: final squad portraits + relic count
  panel(c,860,166,360,400,'#2a3568');
  displayText(c,'FINAL SQUAD',1040,196,21);
  G.squad.slice(0,6).forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    const px=930+(i%3)*110,py=296+Math.floor(i/3)*138;
    c.beginPath();c.arc(px,py-38,34,0,7);
    const pg=c.createRadialGradient(px-10,py-52,6,px,py-38,36);
    pg.addColorStop(0,`hsl(${cls.hue} 80% 62%)`);
    pg.addColorStop(1,`hsl(${cls.hue} 70% 30%)`);
    c.fillStyle=pg;c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=2.2;c.stroke();
    c.save();c.beginPath();c.arc(px,py-38,32,0,7);c.clip();
    drawUnit(c,{uid:i+2,side:'player',hue:cls.hue,sil:cls.sil},
      px,py+2,.82,t,{});c.restore();
    fitTxt(c,cls.name,px,py+16,106,12.5,'#fff3d0');
    txt(c,cls.school.toUpperCase(),px,py+33,10,'#aab6d8','center','800',
      'Verdana,sans-serif');});
  c.fillStyle='rgba(255,217,122,.55)';c.fillRect(892,502,296,2);
  txt(c,`RELICS ${G.relics.length}/${SPEC.relics} · GOLD ${G.gold}`,1040,524,
    16,'#ffd97a','center','900','Verdana,sans-serif');
  txt(c,win?'The shadow slides on — without you.':'The shadow keeps what it catches.',
    1040,548,13,'#cdbcf5','center','800','Verdana,sans-serif');
  panel(c,490,596,300,54,'#8a3a1c','#ffb35c');
  txt(c,'▶  PRESS R — NEW RUN',640,624,19,'#ffe6b0','center','900',
    'Verdana,sans-serif');
  specStrip(c);grain(c);
}
