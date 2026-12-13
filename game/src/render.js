// SHADEFALL COMMAND — scenes. Fixed measured zones, zero overlap by design.
import {W,H,rr,panel,txt,fitTxt,backdrop,grain,isoTile,drawUnit,hpBar,abilityIcon,TER_HUE} from './art.js';
import {CLASSES,ABILITIES,SPEC,ACTS,RANKS,TERRAINS,RELICS,BOSSES} from './data.js';
import {GW,GH,inShade,moveRange,attackTiles,forecast,currentUnit,terrainAt,schoolSynergy} from './state.js';
// V8 measured zones (1280x720): topbar 0-46 · banner 16-812x54-96 ·
// turn 828-1264x54-96 · WORLD STAGE 0-1280x104-552 · forecast
// 16-316x560-684 · abilities 332-964x560-684 · plan 980-1264x560-684 ·
// spec 692-720. Clean gaps between every zone, board inside its own.
export let TW=104,TH=52,OX=168,OY=144,BOARD='arena';
// Board candidates judged head to head in v8 (Akmal: v7 board still odd):
//  arena — rectangular tactics field, slight top-down, stone rim, scenery
//          outside a hard boundary (Fire-Emblem-readable)
//  calm  — isometric diamond but one meadow palette, no rainbow checker
//  persp — square grid in gentle perspective, rows widen toward viewer
//  wide  — low wide isometric, tiles stretched horizontally
//  a/b/c — v7 valley / crop / terrace, kept for comparison
function setComp(comp){
  BOARD=comp||'arena';
  if(BOARD==='arena'){TW=100;TH=48;OX=190;OY=172;}
  else if(BOARD==='persp'){TW=104;TH=52;OX=640;OY=140;}
  else if(BOARD==='wide'){TW=104;TH=32;OX=640;OY=190;}
  else if(BOARD==='b'){TW=124;TH=54;OX=640;OY=112;}
  else{TW=92;TH=40;OX=594;OY=166;}}
// Cell centre in screen space for the active board projection.
export function iso(gx,gy){
  if(BOARD==='arena')return[OX+gx*TW,OY+gy*TH];
  if(BOARD==='persp'){
    const f=gy/(GH-1),cw=84+f*30,ch=40+f*16;
    let y=OY;for(let r=0;r<gy;r++)y+=40+(r/(GH-1))*16;
    return[640+(gx-(GW-1)/2)*cw,y+ch/2];}
  return[OX+(gx-gy)*TW/2,OY+(gx+gy)*TH/2];}
// Outer boundary polygon of the playable field (cell edges, not centres).
function boardCorners(){
  if(BOARD==='arena'){const x0=OX-TW/2,y0=OY-TH/2;
    return[[x0,y0],[x0+GW*TW,y0],[x0+GW*TW,y0+GH*TH],[x0,y0+GH*TH]];}
  if(BOARD==='persp'){
    const top=iso(0,0),topR=iso(GW-1,0),bot=iso(0,GH-1),botR=iso(GW-1,GH-1);
    return[[top[0]-42,top[1]-20],[topR[0]+42,topR[1]-20],
      [botR[0]+57,botR[1]+28],[bot[0]-57,bot[1]+28]];}
  return[iso(-1,-1),iso(GW,-1),iso(GW,GH),iso(-1,GH)];}
function cellSize(gy){
  if(BOARD==='persp'){const f=gy/(GH-1);return[84+f*30,40+f*16];}
  return[TW,TH];}
export function specStrip(c,y=706){
  c.save();c.fillStyle='rgba(24,20,64,.96)';c.fillRect(0,y-14,W,28);
  c.fillStyle='#ffd97a';c.fillRect(0,y-14,W,2);
  txt(c,`${SPEC.forms} UNIT FORMS · ${SPEC.abilities} ABILITIES · ${SPEC.foes} FOES · ${SPEC.bosses} BOSSES · ${SPEC.battles} BATTLES · ${SPEC.relics} RELICS · ${SPEC.terrains} TERRAINS · SHADE STRIKE ×2`,
    W/2,y,14,'#f0d9a0','center','800','Verdana,sans-serif');c.restore();}
function topbar(c,G,label){
  c.save();c.fillStyle='rgba(24,20,64,.96)';c.fillRect(0,0,W,46);
  c.fillStyle='#ffd97a';c.fillRect(0,44,W,2);
  txt(c,'SHADEFALL COMMAND',18,23,21,'#ffd97a','left','900');
  txt(c,label,430,23,15,'#fff3d0','left','700','Verdana,sans-serif');
  txt(c,`SEED ${G.seed} · GOLD ${G.gold} · RELICS ${G.relics.length}/${SPEC.relics} · [M] ${G.muted?'UNMUTE':'SOUND'}`,
    1262,23,13,'#e2e8ff','right','700','Verdana,sans-serif');c.restore();}
export function drawTitle(c,G,t){
  backdrop(c,t);
  // foreground terrace
  c.fillStyle='#2c2a6e';c.fillRect(0,560,W,160);
  c.fillStyle='#ffd97a';c.fillRect(0,560,W,3);
  for(let i=0;i<16;i++){c.fillStyle=i%2?'#37377e':'#45459e';
    c.beginPath();c.moveTo(i*80,720);c.lineTo(i*80+40,560);c.lineTo(i*80+120,560);c.lineTo(i*80+80,720);c.fill();}
  txt(c,'THE ECLIPSE MOVES. STRIKE FROM ITS SHADOW.',W/2,84,19,'#ffe6b0','center','800','Verdana,sans-serif');
  txt(c,'SHADEFALL',W/2,150,84,'#ffd97a','center','900');
  txt(c,'C O M M A N D',W/2,212,40,'#f3e9d2','center','900');
  panel(c,340,238,600,64,'#1d2438');
  txt(c,'Every round the eclipse shadow slides across the grid.',W/2,258,17,'#f3e9d2','center');
  txt(c,'Units standing in shade strike ×2 with 50% crit. Plan the shadow.',W/2,282,17,'#cdbcf5','center');
  // hero squad lineup on terrace
  const squad=['knight','ranger','pyro','rogue','paladin'];
  squad.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    drawUnit(c,{uid:i+1,side:'player',hue:cls.hue,sil:cls.sil},430+i*105,548,1.25,t,
      {shade:i===3});});
  const foe=CLASSES.find(x=>x.id==='assassin');
  drawUnit(c,{uid:9,side:'enemy',hue:300,sil:foe.sil,boss:true},1010,548,1.35,t,{shade:true});
  panel(c,430,596,420,52,'#5a2c1c','#ffb35c');
  txt(c,'▶  ENTER — BEGIN THE CAMPAIGN',W/2,622,21,'#ffe6b0','center','900','Verdana,sans-serif');
  txt(c,'Click unit → blue tiles move → red tiles strike · 1-4 abilities · Space end turn · C codex',
    W/2,672,14,'#cfd8ea','center','700','Verdana,sans-serif');
  specStrip(c);grain(c);
}
function turnOrder(c,G,t){
  const st=G.battle;panel(c,828,54,436,42,'#2a3568');
  txt(c,'TURN',842,75,11,'#ffd97a','left','800','Verdana,sans-serif');
  st.order.slice(0,10).forEach((uid,i)=>{
    const u=st.units.find(x=>x.uid===uid);if(!u)return;
    const x=896+i*36,y=75,cur=currentUnit(st)&&currentUnit(st).uid===uid;
    c.beginPath();c.arc(x,y,cur?15:13,0,7);
    c.fillStyle=u.side==='player'?'#274a34':'#5a2430';c.fill();
    c.strokeStyle=cur?'#ffd97a':(inShade(u.x,u.y,st.sunPhase)?'#b79aff':'#5a6484');
    c.lineWidth=cur?3:2;c.stroke();
    c.save();c.beginPath();c.arc(x,y,12,0,7);c.clip();
    drawUnit(c,u,x,y+21,.34,t,{});c.restore();
    txt(c,String(u.spd),x+11,y+11,9,'#ffe6b0','center','800','Verdana,sans-serif');});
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
// Bottom strip zones: forecast 16-316 · abilities 332-964 · plan 980-1264,
// all y560-684, 16px clean gaps between panels, 12px below the board base.
function bottomStrip(c,G,t){
  const st=G.battle,sel=G.selected,target=G.target;
  panel(c,16,560,300,124,'#2a3568');
  if(sel){
    fitTxt(c,`FORECAST · ${sel.name.toUpperCase()}`,166,578,276,15,'#ffd97a');
    txt(c,`HP ${sel.hp}/${sel.maxHp} · ATK ${sel.atk} DEF ${sel.def} SPD ${sel.spd} MOV ${sel.move} RNG ${sel.range}`,
      166,598,11,'#e2e8ff','center','700','Verdana,sans-serif');
  }
  if(sel&&target&&G.ability){
    const f=forecast(st,sel,target,G.ability);
    fitTxt(c,`${f.dmg} DMG · ${target.name} HP ${target.hp} → ${Math.max(0,target.hp-f.dmg)}${f.kill?' ☠':''}`,
      166,626,282,27,f.shade?'#e2d4ff':'#ffb35c');
    txt(c,`CRIT ${f.crit}% · COVER −${f.cover} · HIGH +${f.high} · COUNTER ${f.counter}`,
      166,650,11,'#e2e8ff','center','700','Verdana,sans-serif');
    txt(c,f.shade?'◆ SHADE ×2 APPLIED ◆':'MOVE INTO SHADE FOR ×2',166,668,12,
      f.shade?'#d8b4fe':'#aab6d8','center','900','Verdana,sans-serif');
  }else txt(c,'Select a unit, then a foe',166,630,14,'#aab6d8','center','700','Verdana,sans-serif');
  panel(c,332,560,632,124,'#232c58');
  if(sel){
    const abs=ABILITIES.filter(a=>a.cls===sel.cls);
    const cls=CLASSES.find(z=>z.id===sel.cls);
    const shadeOn=inShade(sel.x,sel.y,st.sunPhase);
    abs.forEach((ab,i)=>{
      const x=344+i*154,y=572,w=142,h=100;
      const active=G.ability&&G.ability.id===ab.id;
      panel(c,x,y,w,h,active?'#5e3a9e':'#2f3a78',active?'#d8b4fe':'#ffd97a');
      c.fillStyle=`hsl(${cls?cls.hue:260} 90% 62%)`;c.fillRect(x+8,y+6,w-16,5);
      abilityIcon(c,x+w/2,y+32,21,ab.kind,cls?cls.hue:260);
      c.beginPath();c.arc(x+20,y+22,13,0,7);c.fillStyle='#ffb35c';c.fill();
      c.strokeStyle='#8a5a18';c.lineWidth=2;c.stroke();
      txt(c,String(ab.cost),x+20,y+22,14,'#241a08','center','900','Verdana,sans-serif');
      txt(c,String(i+1),x+w-15,y+22,12,'#cdd6f4','center','800','Verdana,sans-serif');
      fitTxt(c,ab.name.toUpperCase(),x+w/2,y+62,w-12,14,'#ffd97a');
      txt(c,ab.kind==='heal'?`HEAL ${ab.power+6}`:ab.kind==='buff'?'+2 DEF':`${ab.power} PWR`,
        x+w/2,y+80,17,'#ffffff','center','900');
      txt(c,shadeOn&&['dmg','aoe','dot'].includes(ab.kind)
        ?`◆ ×2 → ${ab.power*2} PWR`
        :ab.kind.toUpperCase()+(ab.kind==='aoe'?' · SPLASH':ab.kind==='dot'?' · BURN+POISON':ab.kind==='debuff'?' · SLOW':''),
        x+w/2,y+94,10,shadeOn?'#e2d4ff':'#cdd6f4','center','800','Verdana,sans-serif');});
  }
  panel(c,980,560,284,124,'#2a3568');
  txt(c,'PLAN THIS TURN',1122,578,14,'#ffd97a','center','900','Verdana,sans-serif');
  fitTxt(c,G.plan||'Move into shade, strike ×2,',1122,600,260,14,'#ffffff');
  fitTxt(c,G.plan2||'end turn before the shadow slides.',1122,620,260,14,'#e2d4ff');
  const foes=st.units.filter(u=>u.alive&&u.side==='enemy');
  txt(c,`FORCE ${foes.length} · KILLS ${st.kills} · SHADE KILLS ${st.shadeKills}`,
    1122,638,10,'#8fe388','center','800','Verdana,sans-serif');
  panel(c,1012,648,220,30,'#8a3a1c','#ffb35c');
  txt(c,'END TURN  [SPACE]',1122,663,15,'#ffe6b0','center','900','Verdana,sans-serif');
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
function squareTile(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
  const key=[BOARD,terrain,shade?1:0,highlight||'',gx,gy,cw,ch].join('|');
  if(!_sqCache[key]){const off=document.createElement('canvas');
    off.width=cw+4;off.height=ch+52;
    const oc=off.getContext('2d');
    oc.translate(-(cx-cw/2)+2,-(cy-ch/2)+50);
    _squareTileRaw(oc,gx,gy,terrain,shade,highlight);
    _sqCache[key]=off;}
  c.drawImage(_sqCache[key],cx-cw/2-2,cy-ch/2-50);}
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
  else if(terrain==='fort'||terrain==='ruin'){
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
// V9: every cell is a raised slab. Elevation per terrain, a textured
// front face with strata, per-cell seeded surface texture (grass blades,
// stone blocks, water foam, lava cracks), props casting shadows.
// One light: eclipse sun upper right, shadows fall down-left.
export const TER_LIFT={plain:3,forest:7,grove:7,thorn:6,hill:15,spire:19,
  fort:13,ruin:10,shrine:11,crystal:9,bridge:9,ember:5,lava:5,ash:5,
  water:1,ice:2};
function _squareTileRaw(c,gx,gy,terrain,shade,highlight){
  const[cx,cy]=iso(gx,gy),[cw,ch]=cellSize(gy);
  const x=cx-cw/2,y=cy-ch/2,lift=TER_LIFT[terrain]??3,ty=y-lift;
  let seed=(gx*73856093)^(gy*19349663)^(terrain.length*83492791);
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const base=terrain==='water'||terrain==='ice'?202:
    terrain==='fort'||terrain==='ruin'||terrain==='bridge'?222:
    terrain==='ember'||terrain==='lava'||terrain==='ash'?24:
    terrain==='crystal'?190:terrain==='shrine'||terrain==='spire'?46:104;
  const fam=['water','ice'].includes(terrain)?'water':
    ['fort','ruin','bridge','spire','shrine'].includes(terrain)?'stone':
    ['ember','lava','ash'].includes(terrain)?'ember':
    terrain==='crystal'?'crystal':'grass';
  // cast shadow of the slab onto the cell below-left
  c.fillStyle='rgba(8,18,14,.34)';
  c.fillRect(x-6,ty+ch-2,cw,ch*.42);
  // front face: earth/stone strata, darker with depth
  const fg=c.createLinearGradient(x,ty+ch,x,y+ch);
  fg.addColorStop(0,`hsl(${base} 34% 30%)`);
  fg.addColorStop(.45,`hsl(${base} 30% 20%)`);
  fg.addColorStop(1,`hsl(${base} 28% 13%)`);
  c.fillStyle=fg;c.fillRect(x,ty+ch,cw,lift);
  c.strokeStyle='rgba(255,240,210,.20)';c.lineWidth=1.2;
  for(let i=1;i<3;i++){const sy=ty+ch+lift*i/3;
    c.beginPath();c.moveTo(x+3,sy);
    for(let px=x+3;px<x+cw-3;px+=16)c.lineTo(px,sy+Math.sin(px*.4+gx)*1.4);
    c.stroke();}
  for(let i=0;i<9;i++){c.fillStyle=i%2?'rgba(255,240,210,.14)':'rgba(0,0,0,.25)';
    c.beginPath();c.ellipse(x+6+rnd()*(cw-12),ty+ch+2+rnd()*Math.max(2,lift-3),
      2.6+rnd()*3.4,1.2+rnd()*1.4,0,0,7);c.fill();}
  c.fillStyle='rgba(255,246,220,.5)';c.fillRect(x,ty+ch,cw,1.6);
  // top face
  const sat=fam==='grass'?44:fam==='water'?58:32;
  const lv=50+rnd()*7+((gx+gy)%2?2.5:-2.5);
  const g=c.createLinearGradient(x,ty,x+cw*.4,ty+ch);
  g.addColorStop(0,`hsl(${base} ${sat}% ${lv+9}%)`);
  g.addColorStop(.55,`hsl(${base} ${sat-4}% ${lv}%)`);
  g.addColorStop(1,`hsl(${base} ${sat-8}% ${lv-11}%)`);
  c.beginPath();
  if(BOARD==='persp'){const inset=(cellSize(Math.max(0,gy-1))[0]-cw)/2;
    c.moveTo(x-inset*.4,ty);c.lineTo(x+cw+inset*.4,ty);
    c.lineTo(x+cw,ty+ch);c.lineTo(x,ty+ch);}
  else c.rect(x,ty,cw,ch);
  c.closePath();c.fillStyle=g;c.fill();
  c.save();c.clip();
  if(fam==='grass'){
    for(let i=0;i<11;i++){const px=x+rnd()*cw,py=ty+rnd()*ch;
      c.beginPath();c.ellipse(px,py,9+rnd()*20,4+rnd()*7,rnd()*.7-.35,0,7);
      c.fillStyle=rnd()<.55?'rgba(18,64,30,.30)':'rgba(190,240,140,.20)';c.fill();}
    c.lineCap='round';
    for(let i=0;i<38;i++){const px=x+4+rnd()*(cw-8),py=ty+5+rnd()*(ch-7);
      c.strokeStyle=rnd()<.5?'rgba(16,70,34,.42)':'rgba(170,235,130,.42)';
      c.lineWidth=1.5;c.beginPath();c.moveTo(px,py);
      c.quadraticCurveTo(px+1.6,py-4.4,px+3.4+rnd()*2.4,py-7-rnd()*3);c.stroke();}
    for(let i=0;i<7;i++){c.fillStyle='rgba(96,70,40,.5)';
      c.beginPath();c.ellipse(x+rnd()*cw,ty+rnd()*ch,2.6+rnd()*3.6,1.4+rnd()*1.6,0,0,7);c.fill();}
    if(rnd()<.75)for(let i=0;i<4;i++){
      c.fillStyle=['#ffd97a','#ff9ac2','#ffffff'][i%3];
      c.beginPath();c.arc(x+8+rnd()*(cw-16),ty+7+rnd()*(ch-14),2.1,0,7);c.fill();}}
  else if(fam==='stone'){
    const bh=ch/3;
    for(let r=0;r<3;r++){const off=r%2?cw/6:0;
      for(let bx=-1;bx<3;bx++){const px=x+bx*cw/3+off,py=ty+r*bh;
        c.fillStyle=`hsla(${base} 26% ${44+rnd()*16}% / .55)`;
        c.fillRect(px+1.6,py+1.6,cw/3-3.2,bh-3.2);
        c.fillStyle='rgba(255,246,220,.20)';c.fillRect(px+1.6,py+1.6,cw/3-3.2,2.2);
        c.fillStyle='rgba(8,10,26,.28)';c.fillRect(px+1.6,py+bh-3.8,cw/3-3.2,2.2);}}
    c.strokeStyle='rgba(10,12,30,.5)';c.lineWidth=1.4;
    for(let i=0;i<3;i++){let px=x+rnd()*cw,py=ty+rnd()*ch*.5;
      c.beginPath();c.moveTo(px,py);
      for(let k=0;k<4;k++){px+=(rnd()-.5)*22;py+=5+rnd()*7;c.lineTo(px,py);}c.stroke();}
    for(let i=0;i<6;i++){c.beginPath();
      c.ellipse(x+rnd()*cw,ty+rnd()*ch,6+rnd()*12,3+rnd()*4,0,0,7);
      c.fillStyle='rgba(70,150,80,.30)';c.fill();}}
  else if(fam==='water'){
    for(let i=0;i<8;i++){const py=ty+5+rnd()*(ch-10),px=x+rnd()*cw*.6;
      c.strokeStyle=rnd()<.5?'rgba(225,248,255,.75)':'rgba(20,70,140,.45)';
      c.lineWidth=2.1;c.beginPath();c.moveTo(px,py);
      c.quadraticCurveTo(px+13,py-4.6,px+27,py);
      c.quadraticCurveTo(px+40,py+4.6,px+52,py);c.stroke();}
    c.fillStyle='rgba(255,255,255,.5)';
    for(let i=0;i<16;i++){c.beginPath();
      c.arc(x+rnd()*cw,ty+rnd()*ch,1.3+rnd()*1.7,0,7);c.fill();}
    const rg=c.createLinearGradient(x,ty,x+cw,ty+ch);
    rg.addColorStop(0,'rgba(255,230,170,0)');rg.addColorStop(.72,'rgba(255,230,170,.20)');
    rg.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=rg;
    c.fillRect(x,ty,cw,ch);}
  else if(fam==='ember'){
    for(let i=0;i<9;i++){const px=x+rnd()*cw,py=ty+rnd()*ch;
      c.beginPath();c.moveTo(px,py);
      for(let k=0;k<5;k++){const a=k/5*6.28;
        c.lineTo(px+Math.cos(a)*(9+rnd()*15),py+Math.sin(a)*(4+rnd()*6));}
      c.closePath();c.fillStyle=rnd()<.5?'rgba(40,22,20,.55)':'rgba(120,66,44,.45)';c.fill();}
    c.lineCap='round';
    for(let i=0;i<4;i++){let px=x+6+rnd()*cw*.5,py=ty+6+rnd()*(ch-12);
      c.strokeStyle=i%2?'#ff8a3c':'#ffc46b';c.lineWidth=2.4;
      c.shadowColor='#ff7a2e';c.shadowBlur=5;
      c.beginPath();c.moveTo(px,py);
      for(let k=0;k<4;k++){px+=11+rnd()*12;py+=(rnd()-.5)*11;c.lineTo(px,py);}
      c.stroke();c.shadowBlur=0;}
    c.fillStyle='#ffd97a';
    for(let i=0;i<10;i++){c.beginPath();
      c.arc(x+rnd()*cw,ty+rnd()*ch,1.4+rnd()*1.6,0,7);c.fill();}}
  else{ // crystal facets
    for(let i=0;i<9;i++){const px=x+rnd()*cw,py=ty+rnd()*ch;
      c.beginPath();c.moveTo(px,py-8-rnd()*9);
      c.lineTo(px+12+rnd()*16,py);c.lineTo(px,py+7+rnd()*6);
      c.lineTo(px-12-rnd()*14,py);c.closePath();
      c.fillStyle=rnd()<.5?'rgba(220,248,255,.34)':'rgba(40,110,170,.30)';c.fill();
      c.strokeStyle='rgba(235,250,255,.5)';c.lineWidth=1.1;c.stroke();}}
  // bevel light: lit top edge, shaded bottom/right inner edges
  c.fillStyle='rgba(255,248,224,.42)';c.fillRect(x,ty,cw,2.6);
  c.fillStyle='rgba(255,248,224,.20)';c.fillRect(x,ty,2.6,ch);
  c.fillStyle='rgba(8,12,20,.30)';c.fillRect(x,ty+ch-3.4,cw,3.4);
  c.fillStyle='rgba(8,12,20,.22)';c.fillRect(x+cw-3.4,ty,3.4,ch);
  if(shade){c.fillStyle='rgba(109,40,217,.52)';c.fillRect(x,ty,cw,ch);
    const sg=c.createLinearGradient(x,ty,x+cw,ty+ch);
    sg.addColorStop(0,'rgba(216,180,254,.30)');sg.addColorStop(1,'rgba(88,28,180,.12)');
    c.fillStyle=sg;c.fillRect(x,ty,cw,ch);}
  if(highlight){c.fillStyle=highlight;c.fillRect(x,ty,cw,ch);}
  c.restore();
  c.strokeStyle=shade?'rgba(233,213,255,.95)':'rgba(22,30,26,.6)';
  c.lineWidth=shade?2.2:1.5;c.strokeRect(x,ty,cw,ch);
  if(highlight){c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=2.6;
    c.strokeRect(x+1.6,ty+1.6,cw-3.2,ch-3.2);}
  // terrain props with mass + cast shadow, standing on the raised top
  c.save();c.translate(cx,cy+ch*.30-lift);c.scale(.85,.85);
  c.beginPath();c.ellipse(-9,4,30,7,-.1,0,7);
  c.fillStyle='rgba(10,16,14,.38)';c.fill();
  if(terrain==='forest'||terrain==='grove'){
    for(const[ox,s]of[[-24,.9],[0,1.15],[24,.85]]){
      c.fillStyle='#3a2a18';c.fillRect(ox-2,-7*s,5,9*s);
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
        c.fillStyle='rgba(6,34,20,.28)';c.fill();}}}
  else if(terrain==='fort'||terrain==='ruin'){
    c.fillStyle='#7e90c8';c.fillRect(-26,-30,52,30);
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-26,-30,16,30);
    c.fillStyle='rgba(10,14,34,.30)';c.fillRect(14,-30,12,30);
    c.strokeStyle='rgba(20,26,54,.55)';c.lineWidth=1.4;
    for(const ly of[-20,-10]){c.beginPath();c.moveTo(-26,ly);c.lineTo(26,ly);c.stroke();}
    for(const lx of[-9,8]){c.beginPath();c.moveTo(lx,-30);c.lineTo(lx,0);c.stroke();}
    c.fillStyle='#39415e';for(let i=0;i<5;i++)c.fillRect(-26+i*11,-38,7,9);
    c.fillStyle='rgba(255,246,220,.5)';
    for(let i=0;i<5;i++)c.fillRect(-26+i*11,-38,7,2);
    c.fillStyle='#141830';c.fillRect(-6,-18,12,18);
    c.strokeStyle='#ffd97a';c.lineWidth=1.6;c.strokeRect(-26,-30,52,30);}
  else if(terrain==='hill'||terrain==='spire'){
    c.beginPath();c.moveTo(-36,3);c.lineTo(-12,-16);c.lineTo(0,-32);
    c.lineTo(16,-14);c.lineTo(36,3);c.closePath();
    c.fillStyle=terrain==='spire'?'#a87e3e':'#6e9e4e';c.fill();
    c.beginPath();c.moveTo(0,-32);c.lineTo(16,-14);c.lineTo(36,3);
    c.lineTo(0,3);c.closePath();c.fillStyle='rgba(255,240,200,.28)';c.fill();
    c.beginPath();c.moveTo(-36,3);c.lineTo(-12,-16);c.lineTo(0,-32);
    c.lineTo(0,3);c.closePath();c.fillStyle='rgba(16,40,20,.30)';c.fill();
    c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.6;
    c.beginPath();c.moveTo(-20,-6);c.lineTo(0,-20);c.lineTo(20,-6);c.stroke();
    if(terrain==='spire'){c.beginPath();c.arc(0,-38,6.5,0,7);
      c.fillStyle='#ffd97a';c.fill();
      c.strokeStyle='#c9a24d';c.lineWidth=2;c.stroke();}}
  else if(terrain==='water'||terrain==='ice'){
    c.strokeStyle='rgba(220,245,255,.92)';c.lineWidth=2.6;
    for(const oy of[-14,-2]){c.beginPath();c.moveTo(-30,oy);
      c.quadraticCurveTo(-12,oy-6,4,oy);
      c.quadraticCurveTo(20,oy+6,32,oy);c.stroke();}}
  else if(terrain==='ember'||terrain==='lava'){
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
    c.fillStyle='#cbb27e';c.fillRect(-13,-6,26,7);
    c.fillStyle='#e8d9ae';c.fillRect(-4,-34,8,29);
    c.fillStyle='rgba(120,90,40,.45)';c.fillRect(1,-34,3,29);
    c.beginPath();c.arc(0,-41,9.5,0,7);c.fillStyle='#ffd97a';c.fill();
    c.strokeStyle='#c9a24d';c.lineWidth=2.2;c.stroke();
    c.beginPath();c.arc(-3,-44,3,0,7);c.fillStyle='#fff3d0';c.fill();}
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
    c.strokeStyle='#8a6fd0';c.lineWidth=7;
    c.beginPath();c.moveTo(-36,3);c.quadraticCurveTo(0,-25,36,3);c.stroke();
    c.strokeStyle='#cdbcf5';c.lineWidth=3.4;
    c.beginPath();c.moveTo(-36,1);c.quadraticCurveTo(0,-26,36,1);c.stroke();
    c.strokeStyle='rgba(230,210,255,.9)';c.lineWidth=2.2;
    for(const ox of[-24,-8,8,24]){c.beginPath();
      c.moveTo(ox,-2);c.lineTo(ox,-15);c.stroke();}}
  c.restore();}
// Living scenery OUTSIDE the hard field boundary: dusk meadow, river,
// pines, torches. The field boundary stays tegas against it.
const _sceneryCache={};
function drawScenery(c,t){
  if(_sceneryCache[BOARD]){c.drawImage(_sceneryCache[BOARD],0,0);return;}
  const off=document.createElement('canvas');off.width=W;off.height=H;
  _drawSceneryRaw(off.getContext('2d'),t);
  _sceneryCache[BOARD]=off;c.drawImage(off,0,0);}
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
export function drawBattle(c,G,t){
  setComp(G.comp||'arena');
  backdrop(c,t,true);
  const st=G.battle;
  topbar(c,G,`BATTLE ${G.battleIdx+1}/${SPEC.battles} · ${ACTS[Math.floor(G.battleIdx/8)].name}`);
  panel(c,16,54,796,42,'#4a2f8f','#d8b4fe');
  txt(c,`◆ ROUND ${st.round} · STRIKE FROM THE MOVING SHADOW — DMG ×2 · CRIT 50% ◆`,
    414,75,18,'#f3e9ff','center','900','Verdana,sans-serif');
  turnOrder(c,G,t);
  const sel=G.selected;
  const moves=sel&&sel.side==='player'?moveRange(st,sel):new Map();
  const atk=sel?attackTiles(st,sel).map(([x,y])=>x+','+y):[];
  // scenery outside a hard boundary; v7 valley kept only for comp a/b/c
  const square=BOARD==='arena'||BOARD==='persp';
  // static board layer cache: scenery+rim+tiles+shade, keyed by state
  const boardKey=[BOARD,st.sunPhase,st.terrain.flat().join(','),
    [...moves.keys()].join(';'),atk.join(';')].join('|');
  const realC=c;let boardOff=null;
  if(_boardCache[boardKey])c.drawImage(_boardCache[boardKey],0,0);
  else{boardOff=document.createElement('canvas');
    boardOff.width=W;boardOff.height=H;c=boardOff.getContext('2d');
  // ---- static board layer (skipped on cache hit) ----
  if(square||BOARD==='calm'||BOARD==='wide')drawScenery(c,t);
  else drawValley(c,G,t,G.comp||'a');
  const bc=boardCorners();
  // field boundary: stone rim + gold war-line, tegas against scenery.
  // Arena gets a raised stone frame with corner posts.
  c.save();
  if(BOARD==='arena'){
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
          2.6,1.2,0,0,7);c.fill();}};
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
      c.fillStyle='rgba(255,205,110,.95)';c.fillRect(px-3,py-16,6,9);}}
  c.beginPath();bc.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
  c.closePath();
  c.strokeStyle='rgba(24,18,54,.85)';c.lineWidth=9;c.stroke();
  c.strokeStyle='#ffd97a';c.lineWidth=3;c.stroke();
  c.strokeStyle='rgba(255,246,220,.85)';c.lineWidth=1.2;c.stroke();
  // boundary torches at the four corners of the field
  for(const[px,py]of bc){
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
    if(moves.has(gx+','+gy))hl='rgba(0,210,255,.5)';
    if(atk.includes(gx+','+gy)&&st.units.some(u=>u.alive&&u.side==='enemy'&&u.x===gx&&u.y===gy))
      hl='rgba(255,64,64,.55)';
    if(square)squareTile(c,gx,gy,st.terrain[gy][gx],
      inShade(gx,gy,st.sunPhase),hl);
    else isoTile(c,cx,cy,TW,TH,st.terrain[gy][gx],
      inShade(gx,gy,st.sunPhase),hl,BOARD==='calm'||BOARD==='wide'?'calm':'vivid');}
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
  if(!square){ // iso: band edges hug tile edges, fill the strip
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
      const lf=TER_LIFT[st.terrain[gy][gx]]??3;
      c.globalAlpha=.30+.12*Math.sin(t*2.6+gx*.7);
      c.fillStyle='#a855f7';
      c.fillRect(cx-cw/2+2,cy-ch/2-lf+2,cw-4,ch-4);
      c.globalAlpha=.95;c.strokeStyle='#e9d5ff';c.lineWidth=2.4;
      c.strokeRect(cx-cw/2+2,cy-ch/2-lf+2,cw-4,ch-4);}}
  // sparkles on shade cells only
  for(let gy=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++){
    if(!inShade(gx,gy,sp))continue;
    const[px,py]=gp(gx,gy);
    c.globalAlpha=.45+.5*Math.abs(Math.sin(t*3.4+gx*1.9+gy));
    c.fillStyle=(gx+gy)%3?'#f3e9ff':'#ffd97a';
    c.beginPath();c.arc(px+((gx*29)%40)-20,py-6+((gy*17)%14),2.2,0,7);c.fill();}
  c.restore();
  if(boardOff){_boardCache[boardKey]=boardOff;
    realC.drawImage(boardOff,0,0);c=realC;}}
  // ---- end static board layer ----
  // units sorted by depth
  const sorted=[...st.units].filter(u=>u.alive).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  for(const u of sorted){
    const[cx,cy]=iso(u.x,u.y);
    const isSel=sel&&sel.uid===u.uid,isTgt=G.target&&G.target.uid===u.uid;
    if(isSel||isTgt){const pr=30+3*Math.sin(t*4);
      c.beginPath();c.ellipse(cx,cy+4,pr,pr*.4,0,0,7);
      c.strokeStyle=isSel?'#ffd97a':'#ff5c7a';c.lineWidth=3.4;c.stroke();}
    const fx=G.fxUnit&&G.fxUnit[u.uid];
    // units sized to sit inside their cell, feet planted in the square
    const us=square?(u.boss?.86:.72):(u.boss?.98:.82)*(TW/92);
    const ulift=square?(TER_LIFT[st.terrain[u.y][u.x]]??3):0;
    drawUnit(c,u,cx+(fx?fx.dx:0),cy+(square?16-ulift:6)+(fx?fx.dy:0),us,t,
      {shade:inShade(u.x,u.y,st.sunPhase),flash:fx&&fx.flash>0});
    const hpY=cy-(square?72+ulift:(u.boss?100:88));
    hpBar(c,cx,hpY,54,u.hp,u.maxHp,u.side);
    if(u.side==='enemy'&&u.intent){
      // intent chip beside the HP bar: never climbs into the banner
      const ix=cx>1000?cx-76:cx+30;
      panel(c,ix,hpY-6,46,21,'#7a1f3a','#ff9a8a');
      txt(c,`▲${u.intent.dmg}${u.intent.shade?'◆':''}`,ix+23,hpY+4.5,12,
        '#ffe2dc','center','900','Verdana,sans-serif');}
    if(isSel)txt(c,'▼',cx,hpY-14,16,'#ffd97a','center','900');}
  bottomStrip(c,G,t);
  specStrip(c);
}
// Campaign world map: three living biomes, a dimensional war-road,
// landmarks, massed labelled nodes. Zones: title 54-96 · world
// 0-1280x104-552 · squad 16-560x560-684 · next 576-964x560-684 ·
// enter 980-1264x560-684 · spec 692-720. No overlap anywhere.
const nodeXY=n=>[64+n.i*50,200+((n.y-160)/280)*290];
function mapLandmark(c,kind,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);
  if(kind==='volcano'){
    c.beginPath();c.moveTo(-70,0);c.lineTo(-18,-86);c.lineTo(14,-86);
    c.lineTo(72,0);c.closePath();
    const g=c.createLinearGradient(-70,0,72,0);
    g.addColorStop(0,'#6e3a5e');g.addColorStop(.55,'#9e4a4a');g.addColorStop(1,'#5e2c44');
    c.fillStyle=g;c.fill();
    c.beginPath();c.ellipse(-2,-86,17,6,0,0,7);c.fillStyle='#ffb35c';c.fill();
    c.strokeStyle='#ff8a3c';c.lineWidth=5;c.lineCap='round';
    c.beginPath();c.moveTo(-6,-82);c.quadraticCurveTo(-16,-40,-8,-4);c.stroke();
    c.beginPath();c.moveTo(8,-82);c.quadraticCurveTo(20,-46,30,-8);c.stroke();
    c.fillStyle='rgba(255,220,180,.5)';
    for(let i=0;i<5;i++){c.beginPath();
      c.arc(-14+i*9,-102-i*13,9+i*2.4,0,7);c.fill();}}
  else if(kind==='falls'){
    c.fillStyle='#3a5a96';c.fillRect(-58,-96,116,96);
    c.fillStyle='#4a74b8';c.fillRect(-58,-96,40,96);
    for(let i=0;i<4;i++){c.fillStyle=i%2?'#8fd0ff':'#c8ecff';
      c.fillRect(-38+i*22,-92,13,84);}
    c.beginPath();c.ellipse(0,4,66,13,0,0,7);
    c.fillStyle='rgba(160,220,255,.9)';c.fill();
    c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2.4;
    c.beginPath();c.ellipse(0,4,48,8,0,0,7);c.stroke();
    c.fillStyle='#2e7a52';
    for(const px of[-72,64]){c.beginPath();c.moveTo(px,-64);
      c.lineTo(px+15,-8);c.lineTo(px-15,-8);c.closePath();c.fill();}}
  else{ // eclipse throne castle
    c.fillStyle='#2c2458';
    c.fillRect(-52,-118,104,118);c.fillRect(-78,-84,30,84);c.fillRect(48,-84,30,84);
    c.fillStyle='#40357a';c.fillRect(-52,-118,36,118);
    for(const[bx,bw,by]of[[-52,104,-118],[-78,30,-84],[48,30,-84]])
      for(let i=0;i<bw;i+=16)c.fillRect(bx+i,by-13,9,13);
    c.beginPath();c.moveTo(-58,-118);c.lineTo(0,-168);c.lineTo(58,-118);
    c.closePath();c.fillStyle='#5e2c8f';c.fill();
    c.strokeStyle='#d8b4fe';c.lineWidth=2.4;c.stroke();
    c.fillStyle='#ffd97a';c.fillRect(-2,-196,4,30);
    c.beginPath();c.moveTo(2,-196);c.lineTo(30,-188);c.lineTo(2,-180);
    c.closePath();c.fillStyle='#c23b6e';c.fill();
    c.fillStyle='rgba(255,205,110,.95)';
    for(const[wx,wy]of[[-34,-92],[22,-92],[-64,-56],[60,-56],[-6,-64]])
      c.fillRect(wx,wy,9,13);
    c.beginPath();c.moveTo(-15,0);c.lineTo(-15,-34);
    c.quadraticCurveTo(0,-50,15,-34);c.lineTo(15,0);c.closePath();
    c.fillStyle='#17122e';c.fill();
    c.strokeStyle='#ffd97a';c.lineWidth=2.4;c.stroke();}
  c.restore();}
const _sceneCache={};
function cachedScene(c,key,raw,G,t){
  if(_sceneCache[key]){c.drawImage(_sceneCache[key],0,0);return;}
  const off=document.createElement('canvas');off.width=W;off.height=H;
  raw(off.getContext('2d'),G,t);_sceneCache[key]=off;c.drawImage(off,0,0);}
export function drawMap(c,G,t){
  cachedScene(c,['map',G.seed,G.battlesWon,G.battleIdx,G.gold,
    G.squad.join(','),G.relics.length].join('|'),drawMapRaw,G,t);}
function drawMapRaw(c,G,t){
  backdrop(c,t,true);topbar(c,G,'CAMPAIGN MAP');
  panel(c,16,54,796,42,'#4a2f8f','#d8b4fe');
  txt(c,'24 BATTLES · 3 ACTS · THE ECLIPSE THRONE ENDS THE RUN',414,75,18,
    '#f3e9ff','center','900','Verdana,sans-serif');
  panel(c,828,54,436,42,'#2a3568');
  txt(c,'⚔ BATTLE · ★ ELITE · ? OMEN · ♛ BOSS',1046,75,15,'#ffe6b0',
    'center','900','Verdana,sans-serif');
  // ---- the world, edge to edge ----
  c.save();c.beginPath();c.rect(0,104,W,448);c.clip();
  const biomes=[
    {x1:452,top:'#7ac74e',mid:'#4e9e4a',bot:'#2e6e44',name:'ACT I · THE VALE OF EMBERS',nc:'#fff3d0'},
    {x1:876,top:'#4ab8d8',mid:'#2e7ab8',bot:'#1e4a86',name:'ACT II · THE DROWNED STAIR',nc:'#e2f4ff'},
    {x1:1280,top:'#8a5ac8',mid:'#5e3a9e',bot:'#38245e',name:'ACT III · THE ECLIPSE THRONE',nc:'#f3e9ff'}];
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
  // landmarks behind the road
  mapLandmark(c,'volcano',150,252,.92);
  mapLandmark(c,'falls',652,258,.95);
  mapLandmark(c,'throne',1146,316,.94);
  // dressing: pines, palms of the stair, crystals of the throne
  for(let i=0;i<64;i++){
    const x=24+((i*173)%1232),y=150+((i*131)%376);
    if(G.nodes.some(n=>{const[nx,ny]=nodeXY(n);
      return Math.abs(nx-x)<34&&Math.abs(ny-y)<34;}))continue;
    if(x<452){c.fillStyle='#3a2a18';c.fillRect(x-2,y-7,5,9);
      c.beginPath();c.moveTo(x,y-44);c.lineTo(x+15,y-5);c.lineTo(x-15,y-5);
      c.closePath();c.fillStyle=i%2?'#1e7a46':'#2fae5c';c.fill();
      c.beginPath();c.moveTo(x,y-44);c.lineTo(x+15,y-5);c.lineTo(x,y-5);
      c.closePath();c.fillStyle='rgba(255,240,200,.2)';c.fill();}
    else if(x<876){c.strokeStyle='#2e6e52';c.lineWidth=4;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y-24,x+12,y-36);c.stroke();
      c.strokeStyle='#3ec97e';c.lineWidth=3.4;
      for(const a of[-2.6,-1.9,-1.2,-.5]){c.beginPath();c.moveTo(x+12,y-36);
        c.quadraticCurveTo(x+12+Math.cos(a)*20,y-36+Math.sin(a)*14-6,
          x+12+Math.cos(a)*30,y-36+Math.sin(a)*20+8);c.stroke();}}
    else{c.beginPath();c.moveTo(x-8,y);c.lineTo(x,y-38-(i%3)*8);
      c.lineTo(x+8,y);c.closePath();
      c.fillStyle='rgba(216,180,254,.92)';c.fill();
      c.strokeStyle='#7a4fd0';c.lineWidth=1.6;c.stroke();}}
  // living sky: drifting clouds, birds, act gates where biomes meet
  for(let i=0;i<7;i++){const cx=((i*263+t*14)%1400)-60,cy=150+(i%3)*38;
    c.fillStyle='rgba(255,244,230,.34)';
    for(const[ox,r]of[[-34,17],[0,24],[36,18]]){
      c.beginPath();c.ellipse(cx+ox,cy,r*1.5,r*.55,0,0,7);c.fill();}}
  c.strokeStyle='rgba(24,18,48,.75)';c.lineWidth=2.2;c.lineCap='round';
  for(let i=0;i<9;i++){const bx=90+((i*157+t*22)%1120),
      by=176+((i*53)%110)+Math.sin(t*3+i)*4,fl=Math.sin(t*9+i*2)*4;
    c.beginPath();c.moveTo(bx-9,by+fl);c.quadraticCurveTo(bx-3,by-4,bx,by);
    c.quadraticCurveTo(bx+3,by-4,bx+9,by+fl);c.stroke();}
  // act name banners planted in their lands
  biomes.forEach((b,i)=>{
    const cx=[226,664,1078][i];
    panel(c,cx-168,116,336,30,i===0?'rgba(46,80,34,.92)':
      i===1?'rgba(24,58,96,.92)':'rgba(52,32,96,.94)','#ffd97a');
    txt(c,b.name,cx,131,14,b.nc,'center','900','Verdana,sans-serif');});
  // ---- the war-road: shadow, stone bed, lit centre line ----
  const pts=G.nodes.map(nodeXY);
  const road=(wd,col,dy=0,dash=null)=>{c.strokeStyle=col;c.lineWidth=wd;
    c.setLineDash(dash||[]);c.beginPath();
    pts.forEach(([x,y],i)=>i?c.lineTo(x,y+dy):c.moveTo(x,y+dy));c.stroke();
    c.setLineDash([]);};
  road(17,'rgba(20,14,44,.5)',6);
  road(15,'#8a6a4a');road(11,'#c8a878');
  road(3,'rgba(255,246,220,.95)',0,[2,13]);
  // travelled stretch glows gold
  c.strokeStyle='rgba(255,205,90,.95)';c.lineWidth=5;c.beginPath();
  pts.slice(0,G.battlesWon+1).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.stroke();
  // ---- nodes: massed medallions with number pills ----
  for(const n of G.nodes){
    const[x,y]=nodeXY(n),r=n.kind==='boss'?27:20;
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
    c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=g;c.fill();
    c.strokeStyle=n.current?'#fff3d0':'#ffd97a';
    c.lineWidth=n.current?4:2.6;c.stroke();
    c.beginPath();c.arc(x,y,r-4.5,Math.PI*1.02,Math.PI*1.62);
    c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2.2;c.stroke();
    txt(c,n.done?'✓':n.kind==='boss'?'♛':n.kind==='elite'?'★':
      n.kind==='event'?'?':'⚔',x,y+1,n.kind==='boss'?25:18,'#fff',
      'center','900','Verdana,sans-serif');
    // number pill under every node
    rr(c,x-15,y+r+3,30,17,8);c.fillStyle='rgba(20,16,48,.92)';c.fill();
    c.strokeStyle='rgba(255,217,122,.8)';c.lineWidth=1.2;c.stroke();
    txt(c,String(n.i+1),x,y+r+11.5,11,'#ffe6b0','center','900','Verdana,sans-serif');
    if(n.current){
      panel(c,x-34,y-r-40,68,24,'#8a3a1c','#ffb35c');
      txt(c,'▼ YOU',x,y-r-28,13,'#ffe6b0','center','900','Verdana,sans-serif');}
    else if(n.kind!=='battle'&&!n.done)
      txt(c,n.kind.toUpperCase(),x,y-r-12,10,
        n.kind==='boss'?'#ffb0a0':n.kind==='elite'?'#d8b4fe':'#a8dcff',
        'center','900','Verdana,sans-serif');}
  c.restore();
  // ---- bottom strip: squad / next battle / enter ----
  panel(c,16,560,544,124,'#2a3568');
  const syn=schoolSynergy(G.squad);
  const synTxt=Object.entries(syn).map(([s,v])=>`${s}×${v.n} +${v.atk}ATK`).join(' · ');
  const pwr=G.squad.reduce((sum,id)=>{const cl=CLASSES.find(x=>x.id===id);
    return sum+(cl?cl.hp+cl.atk*3+cl.def*2:0);},0);
  fitTxt(c,`YOUR SQUAD · POWER ${pwr}${synTxt?' · SYNERGY '+synTxt:' · NO SYNERGY YET'}`,
    288,578,524,14,'#ffd97a');
  G.squad.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    const x=66+i*92;
    drawUnit(c,{uid:i+2,side:'player',hue:cls.hue,sil:cls.sil},x,646,.52,t,{});
    fitTxt(c,cls.name,x,664,88,11,'#ffffff');
    txt(c,RANKS[G.ranks[i]||0],x,678,9,'#cdbcf5','center','800','Verdana,sans-serif');});
  panel(c,576,560,388,124,'#232c58');
  txt(c,'NEXT BATTLE',770,578,14,'#ffd97a','center','900','Verdana,sans-serif');
  fitTxt(c,`BATTLE ${G.battleIdx+1} OF 24 · ${ACTS[Math.floor(G.battleIdx/8)].name.split('· ')[1]}`,
    770,606,368,20,'#ffffff');
  const isBoss=G.battleIdx%8===7;
  const boss=BOSSES[(Math.floor(G.battleIdx/8)*4+(G.seed%4))%BOSSES.length];
  txt(c,isBoss?`♛ BOSS: ${boss.name} · HP ${boss.hp} ATK ${boss.atk}`
      :'Force 6 foes · intents read exact damage',770,632,13,
    isBoss?'#ffb0a0':'#e2e8ff','center','800','Verdana,sans-serif');
  const nextRelic=RELICS[G.battleIdx%RELICS.length];
  txt(c,`Win: recruit + ${nextRelic.name} (+${nextRelic.amt} ${nextRelic.stat.toUpperCase()}) + 120 gold`,
    770,654,12,'#ffe6b0','center','700','Verdana,sans-serif');
  txt(c,`GOLD ${G.gold} · RELICS ${G.relics.length}/${SPEC.relics} · WON ${G.battlesWon}/24`,
    770,674,12,'#8fe388','center','800','Verdana,sans-serif');
  panel(c,980,560,284,124,'#2a3568');
  txt(c,'THE SHADE IS MOVING',1122,580,13,'#d8b4fe','center','900','Verdana,sans-serif');
  txt(c,'Shade strike ×2 · crit 50%',1122,598,11,'#e2e8ff','center','700','Verdana,sans-serif');
  panel(c,1004,608,236,48,'#8a3a1c','#ffb35c');
  txt(c,'ENTER BATTLE ▶',1122,632,19,'#ffe6b0','center','900','Verdana,sans-serif');
  txt(c,'[ENTER]',1122,672,10,'#aab6d8','center','800','Verdana,sans-serif');
  specStrip(c);grain(c);
}
export function drawCodex(c,G,t){
  backdrop(c,t,true);topbar(c,G,'CODEX');
  txt(c,'WAR CODEX — EVERY FORM READ FROM THE LIVE CATALOG',W/2,90,25,'#ffd97a','center','900');
  const tabs=[['CLASSES',SPEC.classes],['FORMS',SPEC.forms],['ABILITIES',SPEC.abilities],
    ['FOES',SPEC.foes],['BOSSES',SPEC.bosses],['RELICS',SPEC.relics]];
  tabs.forEach(([n,v],i)=>{const x=70+i*192;
    panel(c,x,112,178,52,i===0?'#3a2c52':'#161c30',i===0?'#b79aff':'#c9a24d');
    txt(c,`${v}`,x+89,132,20,'#ffd97a','center','900');
    txt(c,n,x+89,152,11,'#cfd8ea','center','800','Verdana,sans-serif');});
  CLASSES.forEach((cls,i)=>{
    const x=56+(i%6)*198,y=174+Math.floor(i/6)*112,w=186,h=104;
    panel(c,x,y,w,h,'#1a2038');
    c.fillStyle=`hsl(${cls.hue} 65% 48%)`;c.fillRect(x+6,y+6,5,h-12);
    drawUnit(c,{uid:i+1,side:'player',hue:cls.hue,sil:cls.sil},x+42,y+80,.44,t,{shade:i%3===0});
    fitTxt(c,cls.name.toUpperCase(),x+128,y+24,110,13,'#ffd97a');
    txt(c,cls.school,x+128,y+44,11,'#cdbcf5','center','700','Verdana,sans-serif');
    txt(c,`HP ${cls.hp} ATK ${cls.atk} DEF ${cls.def}`,x+128,y+64,11,'#e8dfc8','center','700','Verdana,sans-serif');
    txt(c,`SPD ${cls.spd} MOV ${cls.move} RNG ${cls.range}`,x+128,y+82,11,'#cfd8ea','center','700','Verdana,sans-serif');
    fitTxt(c,cls.blurb,x+w/2,y+96,w-10,9,'#8a94b0');});
  txt(c,`4 RANKS EACH: RECRUIT → VETERAN → CHAMPION → LEGEND · 4 ABILITIES EACH · ${SPEC.terrains} TERRAINS`,
    W/2,646,15,'#cdbcf5','center','800','Verdana,sans-serif');
  specStrip(c);grain(c);
}
// Recruit: three big painted character cards standing in the war camp.
// Zones: title 54-96 · sub 104-132 · cards 56/465/874 x148-648 (w350,
// 59px gaps) · skip pill 656-684 · spec 692-720. Zero overlap.
export function drawDraft(c,G,t){
  cachedScene(c,['draft',G.seed,G.battleIdx,G.gold,G.squad.join(','),
    G.draft.map(d=>d.id).join(',')].join('|'),drawDraftRaw,G,t);}
function drawDraftRaw(c,G,t){
  backdrop(c,t);topbar(c,G,'RECRUIT');
  panel(c,240,54,800,42,'#4a2f8f','#d8b4fe');
  txt(c,'CHOOSE 1 OF 3 — THE SHADE NEEDS NEW BLOOD',640,75,19,'#f3e9ff',
    'center','900','Verdana,sans-serif');
  txt(c,`Squad ${G.squad.length}/6 · Battle ${G.battleIdx+1} won · +120 gold · every recruit strikes ×2 from shade`,
    640,118,15,'#ffe6b0','center','800','Verdana,sans-serif');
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
  // banner poles in the gaps between cards, cloth with a lit fold
  for(const bx of[436,845]){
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
  for(const tx of[16,1218]){ // massed camp tents at the frame edges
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
    const x=56+i*409,y=148,w=350,h=500;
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
    for(let k=0;k<260;k++){const tx=x+crnd()*w,ty=y+crnd()*h;
      c.fillStyle=crnd()<.5?'rgba(255,244,214,.06)':'rgba(6,6,24,.13)';
      c.beginPath();c.ellipse(tx,ty,2+crnd()*7,1+crnd()*2.4,crnd()*.8-.4,0,7);c.fill();}
    c.strokeStyle='rgba(255,244,214,.045)';c.lineWidth=1;
    for(let k=-8;k<16;k++){c.beginPath();c.moveTo(x+k*34,y+h);
      c.lineTo(x+k*34+150,y);c.stroke();}
    // eclipse emblem watermark behind the lower card
    c.beginPath();c.arc(x+w/2,y+392,104,0,7);
    c.strokeStyle=`hsla(${cls.hue} 85% 72% / .16)`;c.lineWidth=13;c.stroke();
    c.beginPath();c.arc(x+w/2-34,y+372,92,0,7);
    c.strokeStyle='rgba(255,217,122,.10)';c.lineWidth=9;c.stroke();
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
    // role ribbon
    rr(c,x+70,y-1,210,34,9);c.fillStyle='rgba(18,14,44,.94)';c.fill();
    c.strokeStyle=roles[i][1];c.lineWidth=2;c.stroke();
    txt(c,roles[i][0],x+w/2,y+16,15,roles[i][1],'center','900','Verdana,sans-serif');
    // portrait window: a painted scene in the class's own colours
    const px=x+18,py=y+42,pw=w-36,ph=152;
    c.save();rr(c,px,py,pw,ph,12);c.clip();
    const sg=c.createLinearGradient(px,py,px,py+ph);
    sg.addColorStop(0,`hsl(${cls.hue} 82% 62%)`);
    sg.addColorStop(.55,`hsl(${(cls.hue+40)%360} 76% 48%)`);
    sg.addColorStop(1,`hsl(${cls.hue} 64% 30%)`);
    c.fillStyle=sg;c.fillRect(px,py,pw,ph);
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
    c.beginPath();c.moveTo(px,py+104);
    for(let hx=0;hx<=pw;hx+=31)
      c.lineTo(px+hx,py+104-Math.abs(Math.sin(hx*.021+i*2.2))*52-8);
    c.lineTo(px+pw,py+104);c.closePath();
    c.fillStyle=`hsla(${(cls.hue+30)%360} 48% 36% / .85)`;c.fill();
    c.strokeStyle='rgba(255,232,190,.55)';c.lineWidth=2;c.stroke();
    // layered hills + ground the hero stands on
    for(const[base,amp,col]of[[py+116,24,`hsla(${cls.hue} 55% 34% / .85)`],
        [py+140,18,`hsl(${cls.hue} 58% 27%)`]]){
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
    c.fillRect(px+18,py+62,34,58);c.fillRect(px+58,py+80,22,40);
    for(let k=0;k<3;k++)c.fillRect(px+18+k*12,py+52,7,12);
    c.beginPath();c.moveTo(px+14,py+62);c.lineTo(px+35,py+34);
    c.lineTo(px+56,py+62);c.closePath();c.fill();
    c.fillStyle='#ffd97a';c.fillRect(px+33,py+18,3,18);
    c.beginPath();c.moveTo(px+36,py+18);c.lineTo(px+58,py+24);
    c.lineTo(px+36,py+31);c.closePath();
    c.fillStyle=`hsl(${cls.hue} 85% 55%)`;c.fill();
    c.strokeStyle='rgba(16,40,24,.8)';c.lineWidth=2;
    for(let k=0;k<26;k++){const gx=px+8+((k*47+i*31)%(pw-16));
      c.beginPath();c.moveTo(gx,py+ph-2);
      c.quadraticCurveTo(gx+3,py+ph-14,gx+7,py+ph-18-(k%3)*4);c.stroke();}
    // shade ring the hero stands in (the twist, in the portrait too)
    c.beginPath();c.ellipse(x+w/2,py+ph-12,96,16,0,0,7);
    c.strokeStyle='rgba(216,180,254,.9)';c.lineWidth=2.6;c.stroke();
    drawUnit(c,{uid:i+3,side:'player',hue:cls.hue,sil:cls.sil},
      x+w/2,py+ph-14,1.52,t,{shade:i===1});
    c.restore();
    rr(c,px-3,py-3,pw+6,ph+6,14);c.strokeStyle='rgba(10,8,30,.8)';
    c.lineWidth=3;c.stroke();
    rr(c,px,py,pw,ph,12);c.strokeStyle='#ffd97a';c.lineWidth=2.6;c.stroke();
    rr(c,px+3,py+3,pw-6,ph-6,10);
    c.strokeStyle='rgba(255,246,220,.45)';c.lineWidth=1.2;c.stroke();
    // name plate on a carved band
    rr(c,x+34,y+202,w-68,34,9);
    const npg=c.createLinearGradient(x,y+202,x,y+236);
    npg.addColorStop(0,'rgba(16,14,44,.92)');npg.addColorStop(1,'rgba(30,24,66,.92)');
    c.fillStyle=npg;c.fill();
    c.strokeStyle=`hsl(${cls.hue} 85% 68%)`;c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,248,224,.45)';c.fillRect(x+42,y+204,w-84,2);
    fitTxt(c,cls.name.toUpperCase(),x+w/2,y+219,w-84,26,'#ffd97a');
    txt(c,`${cls.school} · ${cls.blurb}`,x+w/2,y+247,13,'#e2d4ff',
      'center','700','Verdana,sans-serif');
    // stat chips with bars: HP ATK DEF / SPD MOV RNG
    const stats=[['HP',cls.hp,40],['ATK',cls.atk,20],['DEF',cls.def,10],
      ['SPD',cls.spd,14],['MOV',cls.move,7],['RNG',cls.range,5]];
    const glyphs=['♥','⚔','⛨','»','➤','◎'];
    stats.forEach(([n,v,mx],j)=>{
      const cx=x+18+(j%3)*108,cy=y+258+Math.floor(j/3)*35;
      rr(c,cx+1.6,cy+2.6,100,31,8);c.fillStyle='rgba(8,8,26,.85)';c.fill();
      rr(c,cx,cy,100,31,8);
      const sg2=c.createLinearGradient(cx,cy,cx,cy+31);
      sg2.addColorStop(0,'rgba(34,38,78,.94)');sg2.addColorStop(1,'rgba(16,18,44,.94)');
      c.fillStyle=sg2;c.fill();
      c.strokeStyle='rgba(255,217,122,.6)';c.lineWidth=1.2;c.stroke();
      c.fillStyle='rgba(255,248,224,.4)';c.fillRect(cx+6,cy+1.8,88,2);
      txt(c,glyphs[j],cx+15,cy+11,12,`hsl(${cls.hue} 90% 72%)`,
        'center','900','Verdana,sans-serif');
      txt(c,`${n} ${v}`,cx+56,cy+11,13,'#ffffff','center','900','Verdana,sans-serif');
      rr(c,cx+8,cy+20,84,6,3);c.fillStyle='rgba(255,255,255,.16)';c.fill();
      const bw=84*Math.min(1,v/mx);
      rr(c,cx+8,cy+20,bw,6,3);
      const bg2=c.createLinearGradient(cx+8,cy,cx+8+bw,cy);
      bg2.addColorStop(0,`hsl(${cls.hue} 90% 52%)`);
      bg2.addColorStop(1,`hsl(${cls.hue} 95% 72%)`);
      c.fillStyle=bg2;c.fill();
      c.fillStyle='rgba(255,255,255,.45)';c.fillRect(cx+9,cy+20.8,Math.max(0,bw-2),1.8);});
    // synergy + relic preview: what this recruit actually does to the squad
    const after=schoolSynergy([...G.squad,cls.id]);
    const mine=after[cls.school];
    const relic=RELICS[G.battleIdx%RELICS.length];
    rr(c,x+19.6,y+331.6,w-36,34,9);c.fillStyle='rgba(8,8,26,.85)';c.fill();
    rr(c,x+18,y+329,w-36,34,9);
    const syg=c.createLinearGradient(x,y+329,x,y+363);
    syg.addColorStop(0,'rgba(72,40,120,.94)');syg.addColorStop(1,'rgba(40,22,78,.94)');
    c.fillStyle=syg;c.fill();
    c.strokeStyle=mine?'#8fe388':'rgba(216,180,254,.75)';c.lineWidth=1.8;c.stroke();
    c.fillStyle='rgba(255,248,224,.4)';c.fillRect(x+26,y+331,w-52,2);
    fitTxt(c,mine
      ?`◆ SYNERGY ${cls.school}×${mine.n}: +${mine.atk} ATK +${mine.def} DEF squad-wide`
      :`◆ ${cls.school}: pair with another ${cls.school} for synergy`,
      x+w/2,y+341,w-48,12,mine?'#b8f0a8':'#e6d4ff');
    fitTxt(c,`Win relic: ${relic.name} (+${relic.amt} ${relic.stat.toUpperCase()} all) · shade strike ×2`,
      x+w/2,y+355,w-48,11,'#ffe6b0');
    // ability rows: medallion per kind, cost pips, shade-doubled power
    const ab=ABILITIES.filter(a=>a.cls===cls.id);
    ab.forEach((a,j)=>{
      const ay=y+378+j*21;
      // each ability its own textured slab row
      rr(c,x+19.6,ay-9.4,w-36,19,7);c.fillStyle='rgba(8,8,26,.8)';c.fill();
      rr(c,x+18,ay-10.5,w-36,19,7);
      const ag=c.createLinearGradient(x,ay-10,x,ay+9);
      ag.addColorStop(0,`hsla(${cls.hue} 46% 34% / .92)`);
      ag.addColorStop(1,'rgba(20,24,56,.94)');
      c.fillStyle=ag;c.fill();
      c.strokeStyle='rgba(255,217,122,.42)';c.lineWidth=1.1;c.stroke();
      c.fillStyle='rgba(255,248,224,.35)';c.fillRect(x+26,ay-9,w-52,1.8);
      abilityIcon(c,x+36,ay-.5,10.5,a.kind,cls.hue);
      fitTxt(c,a.name,x+54,ay-.5,132,14,'#ffffff','left');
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
    panel(c,x+55,y+h-44,240,36,i===0?'#2e6e34':'#8a3a1c',
      i===0?'#8fe388':'#ffb35c');
    txt(c,`[${i+1}] RECRUIT`,x+w/2,y+h-26,17,'#ffe6b0','center','900','Verdana,sans-serif');});
  panel(c,520,656,240,30,'#2a3568');
  txt(c,'[X] SKIP FOR +60 GOLD',640,671,14,'#e2e8ff','center','900','Verdana,sans-serif');
  specStrip(c);grain(c);
}
export function drawEvent(c,G,t,shop=false){
  backdrop(c,t,true);topbar(c,G,shop?'WAR MARKET':'ECLIPSE OMEN');
  txt(c,shop?'THE WAR MARKET':'AN OMEN IN THE SHADE',W/2,110,34,'#ffd97a','center','900');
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
export function drawEnd(c,G,t){
  backdrop(c,t);topbar(c,G,'RUN LEDGER');
  const win=G.campaignWon;
  txt(c,win?'THE SUN RETURNS — RUN WON':'THE SHADE CLAIMS YOU',W/2,96,40,
    win?'#ffd97a':'#ff9a8a','center','900');
  txt(c,`SEED ${G.seed} · SCORE ${G.score.toLocaleString()} · GRADE ${G.score>9000?'S':G.score>6000?'A':'B'}`,
    W/2,136,19,'#e8dfc8','center','800','Verdana,sans-serif');
  panel(c,60,166,360,400,'#161c30');
  txt(c,'THE CAMPAIGN',240,196,17,'#c9a24d','center','900','Verdana,sans-serif');
  ACTS.forEach((act,a)=>{txt(c,act.name,240,240+a*64,15,'#f3e9d2','center','800','Verdana,sans-serif');
    txt(c,G.battlesWon>(a+1)*8-1?'BOSS BEATEN ♛':`BATTLES ${Math.max(0,Math.min(8,G.battlesWon-a*8))}/8`,
      240,268+a*64,14,'#8fe388','center','700','Verdana,sans-serif');});
  txt(c,`BATTLES WON ${G.battlesWon}/24`,240,470,20,'#ffd97a','center','900');
  txt(c,`SHADE KILLS ${G.totalShadeKills}`,240,508,20,'#cdbcf5','center','900');
  const hero=CLASSES.find(x=>x.id===G.squad[0]);
  drawUnit(c,{uid:1,side:'player',hue:hero.hue,sil:hero.sil},640,520,2.1,t,{shade:!win});
  panel(c,860,166,360,400,'#161c30');
  txt(c,'FINAL SQUAD',1040,196,17,'#c9a24d','center','900','Verdana,sans-serif');
  G.squad.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    drawUnit(c,{uid:i+2,side:'player',hue:cls.hue,sil:cls.sil},930+(i%3)*110,300+Math.floor(i/3)*130,.95,t,{});
    fitTxt(c,cls.name,930+(i%3)*110,338+Math.floor(i/3)*130,104,12,'#e8dfc8');});
  txt(c,`RELICS ${G.relics.length} · GOLD ${G.gold}`,1040,520,16,'#ffd97a','center','800','Verdana,sans-serif');
  panel(c,490,596,300,54,'#5a2c1c','#ffb35c');
  txt(c,'PRESS R — NEW RUN',640,623,19,'#ffe6b0','center','900','Verdana,sans-serif');
  specStrip(c);grain(c);
}
