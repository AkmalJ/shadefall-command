// SHADEFALL COMMAND — scenes. Fixed measured zones, zero overlap by design.
import {W,H,rr,panel,txt,fitTxt,backdrop,grain,isoTile,drawUnit,hpBar,abilityIcon} from './art.js';
import {CLASSES,ABILITIES,SPEC,ACTS,RANKS,TERRAINS} from './data.js';
import {GW,GH,inShade,moveRange,attackTiles,forecast,currentUnit,terrainAt} from './state.js';
// V6 measured zones (1280x720): topbar 0-46 · banner 16-812x54-96 ·
// turn 828-1264x54-96 · board diamond 180-1100x126-526, extrusion to 548 ·
// forecast 16-316x560-684 · abilities 332-964x560-684 · plan 980-1264x560-684 ·
// spec 692-720. Every pair of zones has a real clean gap; no side panels.
export const TW=92,TH=40,OX=594,OY=166;
export const iso=(gx,gy)=>[OX+(gx-gy)*TW/2,OY+(gx+gy)*TH/2];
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
export function drawBattle(c,G,t){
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
  // extruded board base: the field is a raised stage, not a flat grid
  const bc=[iso(-1,-1),iso(GW,-1),iso(GW,GH),iso(-1,GH)];
  c.save();
  c.beginPath();c.ellipse(640,532,440,16,0,0,7);
  c.fillStyle='rgba(20,8,50,.45)';c.fill();
  for(const[side,col]of[[[3,2],'#3a2a72'],[[1,2],'#54409e']]){
    c.beginPath();c.moveTo(bc[side[0]][0],bc[side[0]][1]);
    c.lineTo(bc[side[1]][0],bc[side[1]][1]);
    c.lineTo(bc[side[1]][0],bc[side[1]][1]+22);
    c.lineTo(bc[side[0]][0],bc[side[0]][1]+22);c.closePath();
    c.fillStyle=col;c.fill();
    c.strokeStyle='rgba(255,217,122,.9)';c.lineWidth=2.2;c.stroke();}
  c.beginPath();bc.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
  c.closePath();c.strokeStyle='#ffe6b0';c.lineWidth=3;c.stroke();
  c.restore();
  // tiles back to front
  for(let s=0;s<GW+GH-1;s++)for(let gx=0;gx<GW;gx++){const gy=s-gx;
    if(gy<0||gy>=GH)continue;
    const[cx,cy]=iso(gx,gy);
    let hl=null;
    if(moves.has(gx+','+gy))hl='rgba(0,210,255,.5)';
    if(atk.includes(gx+','+gy)&&st.units.some(u=>u.alive&&u.side==='enemy'&&u.x===gx&&u.y===gy))
      hl='rgba(255,64,64,.55)';
    isoTile(c,cx,cy,TW,TH,st.terrain[gy][gx],inShade(gx,gy,st.sunPhase),hl);}
  // eclipse beam: pulsing violet-magenta band, clipped inside the board
  // diamond so it can never spill onto a panel.
  c.save();
  c.beginPath();bc.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
  c.closePath();c.clip();
  c.globalAlpha=.44+.1*Math.sin(t*2.6);
  const b1=iso(st.sunPhase-2,-1),b2=iso(st.sunPhase+2,-1),
    b3=iso(st.sunPhase-6,9),b4=iso(st.sunPhase-10,9);
  c.beginPath();c.moveTo(b1[0],b1[1]);c.lineTo(b2[0],b2[1]);
  c.lineTo(b3[0],b3[1]);c.lineTo(b4[0],b4[1]);c.closePath();
  const bg=c.createLinearGradient(b1[0],b1[1],b3[0],b3[1]);
  bg.addColorStop(0,'#d8b4fe');bg.addColorStop(.55,'#a855f7');bg.addColorStop(1,'#ec4899');
  c.fillStyle=bg;c.fill();
  c.globalAlpha=.9;c.strokeStyle='#f3e9ff';c.lineWidth=2.4;
  c.beginPath();c.moveTo(b1[0],b1[1]);c.lineTo(b4[0],b4[1]);c.stroke();
  c.beginPath();c.moveTo(b2[0],b2[1]);c.lineTo(b3[0],b3[1]);c.stroke();
  // sparkles drifting along the shade band
  for(let i=0;i<26;i++){
    const f=((i*37+t*26)%100)/100;
    const x=b1[0]+(b2[0]-b1[0])*((i*53)%100)/100+(b4[0]-b1[0])*f;
    const y=b1[1]+(b2[1]-b1[1])*((i*53)%100)/100+(b4[1]-b1[1])*f;
    c.globalAlpha=.5+.5*Math.abs(Math.sin(t*3.4+i*1.9));
    c.fillStyle=i%3?'#f3e9ff':'#ffd97a';
    c.beginPath();c.arc(x,y,2.2,0,7);c.fill();}
  c.restore();
  // units sorted by depth
  const sorted=[...st.units].filter(u=>u.alive).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  for(const u of sorted){
    const[cx,cy]=iso(u.x,u.y);
    const isSel=sel&&sel.uid===u.uid,isTgt=G.target&&G.target.uid===u.uid;
    if(isSel||isTgt){const pr=30+3*Math.sin(t*4);
      c.beginPath();c.ellipse(cx,cy+4,pr,pr*.4,0,0,7);
      c.strokeStyle=isSel?'#ffd97a':'#ff5c7a';c.lineWidth=3.4;c.stroke();}
    const fx=G.fxUnit&&G.fxUnit[u.uid];
    // units sized to sit inside their tile (92px wide), not spill over it
    drawUnit(c,u,cx+(fx?fx.dx:0),cy+6+(fx?fx.dy:0),u.boss?.98:.82,t,
      {shade:inShade(u.x,u.y,st.sunPhase),flash:fx&&fx.flash>0});
    hpBar(c,cx,cy-(u.boss?100:88),54,u.hp,u.maxHp,u.side);
    if(u.side==='enemy'&&u.intent){
      const iy=cy-(u.uid%2?118:104);
      panel(c,cx-25,iy,50,21,'#7a1f3a','#ff9a8a');
      txt(c,`▲ ${u.intent.dmg}${u.intent.shade?' ◆':''}`,cx,iy+10.5,12,'#ffe2dc','center','900','Verdana,sans-serif');}
    if(isSel)txt(c,'▼',cx,cy-104,16,'#ffd97a','center','900');}
  bottomStrip(c,G,t);
  specStrip(c);
}
export function drawMap(c,G,t){
  backdrop(c,t,true);topbar(c,G,'CAMPAIGN MAP');
  txt(c,'24 BATTLES · 3 ACTS · THE ECLIPSE THRONE ENDS THE RUN',W/2,92,26,'#ffd97a','center','900');
  panel(c,44,118,842,500,'#1a2038');
  ACTS.forEach((act,a)=>{
    const x0=70+a*272;
    txt(c,act.name,x0+120,146,13,`hsl(${act.hue} 80% 72%)`,'center','800','Verdana,sans-serif');
    c.fillStyle=`hsla(${act.hue} 60% 50% / .14)`;c.fillRect(x0,160,244,428);});
  const nodes=G.nodes;
  c.strokeStyle='rgba(230,210,160,.55)';c.lineWidth=3;c.setLineDash([7,6]);
  c.beginPath();nodes.forEach((n,i)=>{const x=76+n.i*33,y=205+((n.y-150)/260)*330;
    i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();c.setLineDash([]);
  nodes.forEach(n=>{
    const x=76+n.i*33,y=205+((n.y-150)/260)*330;
    c.beginPath();c.arc(x,y,n.kind==='boss'?24:17,0,7);
    c.fillStyle=n.done?'#3fae62':n.current?'#ffb35c':n.kind==='boss'?'#c23b4e':
      n.kind==='elite'?'#7a4fd0':n.kind==='event'?'#2e7ab8':'#39415e';c.fill();
    c.strokeStyle=n.current?'#fff3d0':'#c9a24d';c.lineWidth=n.current?4:2;c.stroke();
    txt(c,n.kind==='boss'?'♛':n.kind==='elite'?'★':n.kind==='event'?'?':'⚔',
      x,y+1,n.kind==='boss'?22:15,'#fff','center','900','Verdana,sans-serif');
    if(n.current)txt(c,'YOU',x,y-36,13,'#ffd97a','center','900','Verdana,sans-serif');});
  panel(c,906,118,330,500,'#161c30');
  txt(c,'NEXT BATTLE',1071,150,17,'#c9a24d','center','900','Verdana,sans-serif');
  txt(c,`BATTLE ${G.battleIdx+1} OF 24`,1071,186,24,'#ffd97a','center','900');
  txt(c,'Win: recruit + relic + gold',1071,224,15,'#e8dfc8','center','700','Verdana,sans-serif');
  txt(c,'Boss every 8th battle',1071,252,15,'#ff9a8a','center','700','Verdana,sans-serif');
  txt(c,'Final boss ends the run',1071,280,15,'#cdbcf5','center','700','Verdana,sans-serif');
  txt(c,'SQUAD',1071,330,15,'#c9a24d','center','900','Verdana,sans-serif');
  G.squad.forEach((id,i)=>{const cls=CLASSES.find(x=>x.id===id);
    txt(c,`${cls.name} · ${RANKS[G.ranks[i]||0]}`,1071,362+i*30,15,'#f3e9d2','center','700','Verdana,sans-serif');});
  txt(c,`GOLD ${G.gold} · RELICS ${G.relics.length}/${SPEC.relics}`,1071,508,14,'#ffd97a','center','800','Verdana,sans-serif');
  txt(c,'⚔ battle · ★ elite · ? omen · ♛ boss',465,646,14,'#cfd8ea','center','800','Verdana,sans-serif');
  panel(c,966,528,210,56,'#5a2c1c','#ffb35c');
  txt(c,'ENTER BATTLE ▶',1071,556,18,'#ffe6b0','center','900','Verdana,sans-serif');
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
export function drawDraft(c,G,t){
  backdrop(c,t);topbar(c,G,'RECRUIT');
  txt(c,'CHOOSE 1 OF 3 — THE SHADE NEEDS NEW BLOOD',W/2,96,28,'#ffd97a','center','900');
  txt(c,`Squad ${G.squad.length}/6 · Battle ${G.battleIdx+1} won · +120 gold`,W/2,128,16,'#e8dfc8','center','700','Verdana,sans-serif');
  G.draft.forEach((cls,i)=>{
    const x=190+i*310,y=158,w=280,h=430;
    panel(c,x,y,w,h,'#1a2038',i===0?'#8fe388':'#c9a24d');
    txt(c,['RECOMMENDED','FOR BURST','FOR CONTROL'][i],x+w/2,y+28,13,
      i===0?'#8fe388':'#cfd8ea','center','900','Verdana,sans-serif');
    drawUnit(c,{uid:i+3,side:'player',hue:cls.hue,sil:cls.sil},x+w/2,y+186,1.15,t,{shade:i===1});
    fitTxt(c,cls.name.toUpperCase(),x+w/2,y+228,w-16,26,'#ffd97a');
    txt(c,`${cls.school} · HP ${cls.hp} · ATK ${cls.atk} · DEF ${cls.def}`,x+w/2,y+262,15,'#e8dfc8','center','700','Verdana,sans-serif');
    txt(c,`SPD ${cls.spd} · MOVE ${cls.move} · RANGE ${cls.range}`,x+w/2,y+288,15,'#cfd8ea','center','700','Verdana,sans-serif');
    const ab=ABILITIES.filter(a=>a.cls===cls.id);
    ab.forEach((a,j)=>txt(c,`${a.name} — ${a.power} ${a.kind.toUpperCase()}`,
      x+w/2,y+314+j*22,13,'#cdbcf5','center','700','Verdana,sans-serif'));
    txt(c,`[${i+1}] RECRUIT`,x+w/2,y+h-24,16,'#ffe6b0','center','900','Verdana,sans-serif');});
  txt(c,'[X] SKIP FOR +60 GOLD',W/2,646,16,'#cfd8ea','center','800','Verdana,sans-serif');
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
