// SHADEFALL COMMAND — game flow, input, FX.
import {CLASSES,ABILITIES,mulberry} from './data.js';
import {newBattle,currentUnit,moveRange,applyAbility,endTurn,aiAct,forecast,
  inShade,campaignMap,scoreRun,unitAt} from './state.js';
import {drawTitle,drawBattle,drawMap,drawCodex,drawDraft,drawEvent,drawEnd,iso,TW,TH} from './render.js';
import {AudioSys} from './audio.js';
import {SS} from './art.js';
const cv=document.getElementById('cv');
cv.width=1280*SS;cv.height=720*SS;
const c=cv.getContext('2d');
// V14 supersample: backing store SSx, logical stage 1280x720.
c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
const qs=new URLSearchParams(location.search);
const G={seed:+(qs.get('seed')||7),scene:'title',gold:180,relics:[],squad:['knight','ranger','pyro','cleric','rogue'],
  ranks:[0,0,0,0,0],battleIdx:0,battlesWon:0,totalShadeKills:0,campaignWon:false,score:0,
  battle:null,selected:null,target:null,ability:null,plan:'',plan2:'',draft:[],draftHover:0,nodes:campaignMap(7),
  muted:false,fxUnit:{},particles:[],floaters:[],shake:0,animating:false,log:[],
  comp:qs.get('comp')||'iso',bg:qs.get('bg')||'horizon',
  tv:qs.get('tv')||'a'};
G.codexTab=0;G.help=false;G.moved=false;
// QA v33: fresh campaign must show node 0 current, none done (the
// campaignMap staging default marked 7 done / node 7 current).
G.nodes=campaignMap(G.seed);
G.nodes.forEach(n=>{n.done=n.i<G.battlesWon;n.current=n.i===G.battlesWon;});
window.__game=G;window.__audio=AudioSys;
function startBattle(idx){
  G.battleIdx=idx;G.battle=newBattle(G.seed,idx,G.squad,G.relics);
  G.scene='battle';G.moved=false;G.selected=currentUnit(G.battle);
  if(G.selected&&G.selected.side==='enemy')G.selected=G.battle.units.find(u=>u.side==='player');
  G.ability=ABILITIES.find(a=>a.cls===G.selected.cls);
  G.target=G.battle.units.filter(u=>u.side==='enemy')
    .sort((a,b)=>Math.abs(a.x-G.selected.x)-Math.abs(b.x-G.selected.x))[0];
  updatePlan();AudioSys.intensity=.72;}
function updatePlan(){
  if(!G.selected||!G.target||!G.ability){G.plan='';return;}
  const f=forecast(G.battle,G.selected,G.target,G.ability);
  G.plan=`${G.ability.name} → ${f.dmg} DMG${f.kill?' · TARGET FALLS':''}`;
  G.plan2=f.shade?'Shade ×2 active. Counter '+f.counter+'.':'Step into shade for ×2.';}
function burst(x,y,col,n=26,pow=3){
  for(let i=0;i<n;i++){const a=Math.random()*7,v=(Math.random()*pow+.6);
    G.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.4,life:1,col,r:2+Math.random()*3});}}
function floater(x,y,s,col='#ffd97a',size=22){G.floaters.push({x,y,s,col,size,life:1});}
G.rings=[];G.slashes=[];
function ring(x,y,col,maxR=64){G.rings.push({x,y,col,r:8,maxR,life:1});}
function slash(x,y,col){G.slashes.push({x,y,col,life:1,rot:-.9+Math.random()*.5});}
function playEvents(ev){
  for(const e of ev){const[x,y]=iso(e.unit.x,e.unit.y);
    if(e.type==='hit')G.log.push(`R${G.battle.round}: ${e.from?e.from.name:'?'} → ${e.unit.name} ${e.shade?'SHADE ':''}HIT ${e.amt}${e.crit?' CRIT':''}`);
    if(e.type==='death')G.log.push(`R${G.battle.round}: ${e.unit.name} FALLEN`);
    if(e.type==='heal')G.log.push(`R${G.battle.round}: ${e.unit.name} +${e.amt} HP`);
    if(G.log.length>6)G.log.splice(0,G.log.length-6);
    if(e.type==='hit'){G.fxUnit[e.unit.uid]={dx:10,dy:0,flash:6};
      burst(x,y-46,e.shade?'#b79aff':'#ffb35c',e.shade?96:44,e.shade?5.6:3.6);
      slash(x,y-52,e.shade?'#d9c6ff':'#ffe6b0');if(e.shade)slash(x,y-44,'#b79aff');
      if(e.crit)slash(x,y-60,'#ffffff');
      ring(x,y-40,e.shade?'#b79aff':'#ffb35c',e.shade?104:60);
      if(e.shade){ring(x,y-40,'#e2d4ff',70);ring(x,y-40,'#ffd97a',44);}
      floater(x,y-104,(e.crit?'CRIT ':'')+'-'+e.amt,e.shade?'#cdbcf5':'#ffb35c',e.shade?32:24);
      if(e.shade){G.shake=10;AudioSys.sfx('shade');}else AudioSys.sfx('hit');}
    if(e.type==='heal'){burst(x,y-40,'#8fe388',46,2.6);ring(x,y-36,'#8fe388',58);
      ring(x,y-36,'#e2ffd8',38);
      floater(x,y-100,'+'+e.amt,'#8fe388');AudioSys.sfx('heal');}
    if(e.type==='buff'){ring(x,y-36,'#8fd0ff',56);ring(x,y-36,'#ffd97a',38);
      burst(x,y-46,'#8fd0ff',26,2.2);
      floater(x,y-100,'+2 DEF','#8fd0ff');AudioSys.sfx('block');}
    if(e.type==='dot'){burst(x,y-40,'#a8e063',20,2);
      floater(x,y-100,'☠ POISON+BURN','#a8e063');AudioSys.sfx('poison');}
    if(e.type==='debuff'){floater(x,y-100,'SLOWED','#cdbcf5',18);AudioSys.sfx('debuff');}
    if(e.type==='counter'){floater(x,y-100,'-'+e.amt+' COUNTER','#ff9a8a',17);AudioSys.sfx('hit');}
    if(e.type==='death'){burst(x,y-40,'#e8e2f2',52,4);floater(x,y-116,'FALLEN','#fff',24);
      G.shake=Math.max(G.shake,6);AudioSys.sfx('death');}
    if(e.type==='move')AudioSys.sfx('move');}}
function afterAction(){
  const st=G.battle;
  if(st.over==='win'){G.battlesWon=G.battleIdx+1;G.totalShadeKills+=st.shadeKills;
    G.gold+=120;G.score=scoreRun(st,G.battlesWon);AudioSys.sfx('victory');
    if(G.battleIdx>=23){G.campaignWon=true;G.scene='end';}
    else{const rng=mulberry(G.seed+G.battleIdx*17);
      G.draft=[0,1,2].map(()=>CLASSES[Math.floor(rng()*CLASSES.length)]);
      G.scene='draft';}return;}
  if(st.over==='lose'){G.score=scoreRun(st,G.battlesWon);G.scene='end';AudioSys.sfx('defeat');return;}
  const cur=currentUnit(st);
  if(cur&&cur.side==='enemy'&&!G.animating){
    G.animating=true;
    setTimeout(()=>{const ev=aiAct(st,cur);playEvents(ev);endTurn(st);
      G.animating=false;afterAction();},620);}
  else if(cur){G.selected=cur;G.moved=false;
    G.ability=ABILITIES.find(a=>a.cls===cur.cls);
    G.target=st.units.filter(u=>u.alive&&u.side==='enemy')
      .sort((a,b)=>Math.abs(a.x-cur.x)+Math.abs(a.y-cur.y)-Math.abs(b.x-cur.x)-Math.abs(b.y-cur.y))[0];
    updatePlan();}}
function doAbility(){
  const st=G.battle,sel=G.selected;
  if(!sel||sel.side!=='player'||G.animating)return;
  if(G.ability.kind==='heal'||G.ability.kind==='buff'){
    playEvents(applyAbility(st,sel,sel,G.ability));}
  else{if(!G.target)return;
    if(Math.abs(sel.x-G.target.x)+Math.abs(sel.y-G.target.y)>sel.range){
      floater(540,470,'OUT OF RANGE — MOVE CLOSER','#ff9a8a',19);AudioSys.sfx('select');return;}
    // V15 attacker lunge toward the target, decays back to anchor
    G.fxUnit[sel.uid]={dx:Math.sign(G.target.x-sel.x)*16||10,
      dy:Math.sign(G.target.y-sel.y)*5,flash:0};
    AudioSys.sfx('play');playEvents(applyAbility(st,sel,G.target,G.ability));}
  endTurn(st);afterAction();}
function tileAt(mx,my){
  let best=null,bd=1e9;
  for(let gy=0;gy<8;gy++)for(let gx=0;gx<10;gx++){const[cx,cy]=iso(gx,gy);
    const d=Math.abs(mx-cx)/(TW/2)+Math.abs(my-cy)/(TH/2);
    if(d<bd){bd=d;best=[gx,gy];}}
  return bd<1.15?best:null;}
cv.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect();
  const mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*720/r.height;
  if(G.scene==='draft'){let h=-1;
    G.draft.forEach((cls,i)=>{
      if(mx>56+i*409&&mx<406+i*409&&my>116&&my<644)h=i;});
    if(h!==G.draftHover){G.draftHover=h;
      if(h>=0)AudioSys.sfx('select');}}});
cv.addEventListener('pointerdown',e=>{
  AudioSys.start();
  const r=cv.getBoundingClientRect();
  const mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*720/r.height;
  if(G.help){G.help=false;return;}
  if(G.scene==='codex'){
    // QA v33: tabs were decorative. Tab click switches catalog;
    // click anywhere else returns to the previous scene.
    if(my>112&&my<164){const i=Math.floor((mx-70)/192);
      if(i>=0&&i<6&&mx<70+i*192+178){G.codexTab=i;AudioSys.sfx('select');return;}}
    G.scene=(G.prevScene&&G.prevScene!=='codex')?G.prevScene:(G.battle?'battle':'title');
    AudioSys.sfx('select');return;}
  if(G.scene==='event'||G.scene==='shop'){
    // QA v33: event/shop had no exit (softlock if reached).
    G.scene='map';AudioSys.sfx('map');return;}
  if(G.scene==='title'){
    // real title menu zones (render.js drawTitle): codex / sound /
    // begin; a click anywhere else also begins. First click already
    // started the music via AudioSys.start() above.
    if(mx>876&&mx<1044&&my>596&&my<652){
      G.prevScene='title';G.scene='codex';AudioSys.sfx('select');return;}
    if(mx>236&&mx<404&&my>596&&my<652){
      G.muted=AudioSys.toggleMute();return;}
    G.scene='map';AudioSys.sfx('map');return;}
  if(G.scene==='map'){
    if(mx>1004&&mx<1240&&my>600&&my<656){startBattle(G.battlesWon);return;}
    // QA v33: clicking the current campaign node also enters.
    const cur=G.nodes.find(n=>n.current);
    if(cur&&Math.hypot(mx-cur.x,my-cur.y)<34)startBattle(G.battlesWon);
    return;}
  if(G.scene==='draft'){
    // QA v33: SKIP pill was keyboard-only; make it clickable.
    if(mx>470&&mx<810&&my>652&&my<688){skipDraft();return;}
    G.draft.forEach((cls,i)=>{
    if(mx>56+i*409&&mx<406+i*409&&my>124&&my<644)recruit(i);});return;}
  if(G.scene!=='battle'||G.animating)return;
  if(mx>1012&&mx<1232&&my>654&&my<680){endTurn(G.battle);AudioSys.sfx('endturn');afterAction();return;}
  // ability cards (bottom strip zone 344..950 x 590..676)
  if(G.selected&&my>590&&my<676){const i=Math.floor((mx-344)/154);
    if(i>=0&&i<4&&mx<344+i*154+142){
      G.ability=ABILITIES.filter(a=>a.cls===G.selected.cls)[i];
      AudioSys.sfx('select');updatePlan();return;}}
  const tile=tileAt(mx,my);if(!tile)return;
  const[gx,gy]=tile;const u=unitAt(G.battle,gx,gy);
  if(u&&u.side==='enemy'){G.target=u;AudioSys.sfx('select');updatePlan();return;}
  if(u&&u.side==='player'&&currentUnit(G.battle)===u){G.selected=u;
    G.ability=ABILITIES.find(a=>a.cls===u.cls);updatePlan();return;}
  const sel=G.selected;
  if(sel&&sel.side==='player'&&moveRange(G.battle,sel).has(gx+','+gy)&&!u){
    // QA v33: one move per turn — repeated clicks re-based the
    // range each time, allowing unlimited movement.
    if(G.moved){floater(540,470,'ALREADY MOVED — ATTACK OR END TURN','#ff9a8a',19);
      AudioSys.sfx('select');return;}
    G.moved=true;
    sel.x=gx;sel.y=gy;AudioSys.sfx('move');
    burst(...iso(gx,gy),'#8fd0ff',14,2);updatePlan();}});
function skipDraft(){
  G.gold+=60;AudioSys.sfx('coin');
  G.nodes=campaignMap(G.seed);
  G.nodes.forEach(n=>{n.done=n.i<G.battlesWon;n.current=n.i===G.battlesWon;});
  G.scene='map';}
function recruit(i){
  if(G.squad.length<6){G.squad.push(G.draft[i].id);G.ranks.push(0);}
  else G.gold+=60;
  G.relics.push('relic-'+G.battleIdx);AudioSys.sfx('draft');
  G.nodes=campaignMap(G.seed);G.nodes.forEach(n=>{n.done=n.i<G.battlesWon;n.current=n.i===G.battlesWon;});
  G.scene='map';}
window.addEventListener('keydown',e=>{
  AudioSys.start();const k=e.key.toLowerCase();
  // QA v33: pause/help overlay (H, P or Escape), blocks game input.
  if(k==='h'||k==='p'||k==='escape'){G.help=!G.help;AudioSys.sfx('select');return;}
  if(G.help)return;
  if(k==='m'){G.muted=AudioSys.toggleMute();return;}
  if((G.scene==='event'||G.scene==='shop')&&(k==='enter'||k===' ')){
    G.scene='map';AudioSys.sfx('map');return;}
  if(G.scene==='title'&&(k==='enter'||k===' ')){G.scene='map';AudioSys.sfx('map');return;}
  if(G.scene==='map'&&k==='enter'){startBattle(G.battlesWon);return;}
  if(G.scene==='draft'){if(['1','2','3'].includes(k))recruit(+k-1);
    if(k==='x')skipDraft();return;}
  if(G.scene==='end'&&k==='r'){location.search='?seed='+(G.seed+1);return;}
  if(k==='c'){
    if(G.scene==='codex')G.scene=(G.prevScene&&G.prevScene!=='codex')
      ?G.prevScene:(G.battle?'battle':'title');
    else{G.prevScene=G.scene;G.scene='codex';}
    AudioSys.sfx('select');return;}
  if(G.scene!=='battle')return;
  if(k===' '){e.preventDefault();if(!G.animating){endTurn(G.battle);AudioSys.sfx('endturn');afterAction();}}
  if(['1','2','3','4'].includes(k)&&G.selected){
    G.ability=ABILITIES.filter(a=>a.cls===G.selected.cls)[+k-1];updatePlan();}
  if(k==='enter')doAbility();});
// ---- shot staging: deterministic composed scenes for screenshots ----
function stage(shot){
  G.battleIdx=7;G.battlesWon=7;G.gold=420;G.relics=['a','b','c','d','e'];
  G.nodes=campaignMap(G.seed);G.nodes.forEach(n=>{n.done=n.i<7;n.current=n.i===7;});
  if(shot==='title'){G.scene='title';return;}
  if(shot==='map'){G.scene='map';return;}
  if(shot==='codex'){G.scene='codex';return;}
  if(shot==='draft'){G.scene='draft';
    G.draft=['assassin','paladin','engineer'].map(id=>CLASSES.find(x=>x.id===id));return;}
  if(shot==='event'){G.scene='event';return;}
  if(shot==='shop'){G.scene='shop';return;}
  if(shot==='end'){G.scene='end';G.campaignWon=true;G.battlesWon=24;G.totalShadeKills=31;
    G.score=12480;G.squad=['knight','ranger','pyro','cleric','rogue','paladin'];return;}
  startBattle(shot==='boss'?7:6);
  const st=G.battle;
  // compose mid-board clash inside the shade band (sunPhase 8: x+y in 7..9)
  st.sunPhase=8;st.round=3;
  const P=st.units.filter(u=>u.side==='player'),E=st.units.filter(u=>u.side==='enemy');
  // screen-spread staging: every unit centre >=74px from its neighbour,
  // back row low enough that sprites/HP clear the banner zone (bottom 96)
  // V37 iso staging: screen-spread on the diamond, no sprite overlap
  const ppos=[[2,6],[1,4],[0,5],[2,3],[4,4]];
  P.forEach((u,i)=>{u.x=ppos[i][0];u.y=ppos[i][1];u.hp=Math.round(u.maxHp*(.72+i*.05));});
  const epos=[[6,3],[8,1],[9,3],[7,5],[9,6],[6,6],[9,1]];
  E.forEach((u,i)=>{u.x=epos[i][0];u.y=epos[i][1];u.hp=Math.round(u.maxHp*.8);});
  G.selected=P[4]; // rogue in shade at 4,4 (x+y=8)
  G.ability=ABILITIES.find(a=>a.cls==='rogue'&&a.tier===3);
  G.target=E[0];
  st.order=[P[4].uid,E[0].uid,P[1].uid,E[1].uid,P[0].uid,E[2].uid,P[2].uid,E[3].uid,P[3].uid,E[4].uid];
  st.turnIdx=0;
  const {assignIntents}=window.__state||{};
  updatePlan();
  const _f=forecast(st,G.selected,G.target,G.ability);
  G.plan=`Shadow Flurry → ${_f.dmg} DMG${_f.kill?' · TARGET FALLS':' · HP '+G.target.hp+' → '+(G.target.hp-_f.dmg)}`;
  G.plan2='Shade ×2 active. Shadow slides next round.';
  G.log=[`R3: Shade Rogue holds the shadow band`,
    `R3: ${E[0].name} intent locked — watch the forecast`];
  G.scene='battle';}
import('./state.js').then(m=>{window.__state=m;
  if(qs.get('shot')){stage(qs.get('shot'));
    if(G.battle)m.assignIntents(G.battle);}
  window.__ready=true;});
let frames=0,fpsT=performance.now();window.__fps=0;
function loop(now){
  const t=now/1000;
  c.setTransform(SS,0,0,SS,0,0);
  c.save();
  if(G.shake>0){c.translate((Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake);
    G.shake*=.86;if(G.shake<.4)G.shake=0;}
  ({title:drawTitle,battle:drawBattle,map:drawMap,codex:drawCodex,draft:drawDraft,
    event:(c,G,t)=>drawEvent(c,G,t,false),shop:(c,G,t)=>drawEvent(c,G,t,true),
    end:drawEnd}[G.scene]||drawTitle)(c,G,t);
  if(G.help){ // QA v33 pause/help overlay
    c.fillStyle='rgba(8,6,24,.78)';c.fillRect(0,0,1280,720);
    c.fillStyle='#161c30';c.strokeStyle='#c9a24d';c.lineWidth=2;
    c.beginPath();c.roundRect(340,150,600,420,18);c.fill();c.stroke();
    c.textAlign='center';c.fillStyle='#ffd97a';
    c.font='900 34px Verdana,sans-serif';c.fillText('PAUSED — HOW TO PLAY',640,205);
    c.fillStyle='#e6ecff';c.font='700 19px Verdana,sans-serif';
    ['Click a highlighted tile to move (once per turn).',
     'Click an enemy to target it — forecast shows exact damage.',
     'Strike from the violet shade band: damage ×2, crit 50%.',
     'The shade slides every round. Watch intent + turn order.',
     'Keys: 1–4 ability · Enter attack · Space end turn',
     'C codex · M mute · H/P/Esc this help · R restart (end)',
     'Draft: click a card or press 1–3 · X skip for +60 gold',
     '',
     'Press H, P, Esc or click to resume.'].forEach((s,i)=>
      c.fillText(s,640,252+i*34));}
  // particles + floaters
  G.particles=G.particles.filter(p=>p.life>0);
  for(const p of G.particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.06;p.life-=.022;
    c.globalAlpha=Math.max(0,p.life);c.fillStyle=p.col;
    // motion streak behind each particle (movement reads in video)
    c.strokeStyle=p.col;c.lineWidth=p.r*.9;c.lineCap='round';
    c.beginPath();c.moveTo(p.x-p.vx*2.6,p.y-p.vy*2.6);
    c.lineTo(p.x,p.y);c.stroke();
    c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill();}
  c.globalAlpha=1;
  G.rings=(G.rings||[]).filter(r=>r.life>0);
  for(const r of G.rings){r.r+=(r.maxR-r.r)*.22;r.life-=.045;
    c.globalAlpha=Math.max(0,r.life)*.9;c.strokeStyle=r.col;c.lineWidth=3.4;
    c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.42,0,0,7);c.stroke();}
  c.globalAlpha=1;
  G.slashes=(G.slashes||[]).filter(s=>s.life>0);
  for(const s of G.slashes){s.life-=.09;
    c.save();c.translate(s.x,s.y);c.rotate(s.rot+(1-s.life)*.7);
    c.globalAlpha=Math.max(0,s.life);c.strokeStyle=s.col;c.lineCap='round';
    c.lineWidth=7;c.beginPath();c.arc(0,0,44,-.8,.55);c.stroke();
    c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.6;
    c.beginPath();c.arc(0,0,44,-.8,.55);c.stroke();c.restore();}
  c.globalAlpha=1;
  G.floaters=G.floaters.filter(f=>f.life>0);
  for(const f of G.floaters){f.y-=.8;f.life-=.014;
    c.globalAlpha=Math.max(0,Math.min(1,f.life*1.6));
    c.font=`900 ${f.size}px Verdana,sans-serif`;c.textAlign='center';
    c.fillStyle='rgba(0,0,0,.7)';c.fillText(f.s,f.x+2,f.y+2);
    c.fillStyle=f.col;c.fillText(f.s,f.x,f.y);}
  c.globalAlpha=1;c.restore();
  for(const k in G.fxUnit){const f=G.fxUnit[k];f.dx*=.8;f.dy*=.8;if(f.flash>0)f.flash--;}
  frames++;if(now-fpsT>1000){window.__fps=Math.round(frames*1000/(now-fpsT));
    frames=0;fpsT=now;}
  requestAnimationFrame(loop);}
requestAnimationFrame(loop);
window.__act={startBattle,doAbility,recruit,
  endTurn:()=>{endTurn(G.battle);afterAction();}};
