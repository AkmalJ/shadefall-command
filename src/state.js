// SHADEFALL COMMAND — pure battle/campaign logic (browser + node bot).
import {CLASSES,ABILITIES,TERRAINS,ENEMIES,BOSSES,RELICS,mulberry} from './data.js';
export const GW=10, GH=8;
export const key=(x,y)=>x+','+y;
export const inGrid=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH;
export const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
// The eclipse shadow: a diagonal band. sunPhase shifts it each round.
export function inShade(x,y,sunPhase){ const d=(x+y)-sunPhase; return d>=-1&&d<=1; }
let uid=1;
export function makeUnit(clsId,side,x,y,rank=0,foe=null,boss=null){
  const cls=CLASSES.find(c=>c.id===clsId);
  const base=boss||foe||cls;
  const hp=Math.round(base.hp*(1+rank*0.35));
  return {uid:uid++,cls:clsId,side,x,y,rank,hp,maxHp:hp,
    atk:base.atk+rank*2,def:base.def+rank,spd:base.spd+ (rank>1?1:0),
    move:base.move,range:base.range,hue:base.hue,sil:base.sil,
    name:boss?boss.name:(foe?foe.name:cls.name),boss:!!boss,
    energy:3,status:{},acted:false,alive:true,intent:null};
}
// V11 coherent terrain (Akmal v10: tile ngaco). The old generator
// rolled every cell independently from a pool that was 15/18 special,
// so water sat beside lava beside bridge — a nonsense checkerboard.
// Now a battle is a PLACE: contiguous clusters (a forest stand, a
// river bend, a hazard field), landmark tiles, themed by act.
// V12 (Akmal v11: rapih dan jelas, tapi sepi): density raised hard —
// bigger stands, a second hazard cluster per act, livelier spawn
// flanks — while every cluster stays contiguous and themed, so the
// field reads busy AND clear. Measured special-tile share went from
// ~27-34% (v11) to ~45-48% (v12) of the 80 cells; plain is now the
// connective meadow between features, never the empty majority.
export function genTerrain(rng,battleIdx=0){
  const act=Math.floor(battleIdx/8)%3;
  const t=Array.from({length:GH},()=>Array(GW).fill('plain'));
  const put=(x,y,id)=>{if(x>=2&&x<GW-2&&y>=0&&y<GH)t[y][x]=id;};
  // contiguous blob: random walk from a seed cell
  const blob=(id,n)=>{
    let x=2+Math.floor(rng()*(GW-4)),y=Math.floor(rng()*GH);
    for(let i=0;i<n;i++){put(x,y,id);
      const d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(rng()*4)];
      x=Math.max(2,Math.min(GW-3,x+d[0]));y=Math.max(0,Math.min(GH-1,y+d[1]));}};
  // river / flow: a connected vertical-ish band through mid-field
  const flow=(id)=>{
    let x=3+Math.floor(rng()*4);
    for(let y=0;y<GH;y++){put(x,y,id);if(rng()<.45)put(x+1,y,id);
      if(rng()<.5)x=Math.max(2,Math.min(GW-3,x+(rng()<.5?-1:1)));}};
  const landmark=(id)=>{ // single proud tile, never on spawn columns
    put(2+Math.floor(rng()*(GW-4)),Math.floor(rng()*GH),id);};
  if(act===0){          // Vale of Embers: pine stand, hills, ember scar, thorn
    blob('forest',14);blob('hill',8);blob('ember',7);blob('thorn',5);
    landmark('ruin');landmark('shrine');landmark('fort');
  }else if(act===1){    // Drowned Stair: river, moon grove, frozen shore, crystal
    flow('water');blob('grove',9);blob('ice',7);blob('crystal',4);
    landmark('bridge');landmark('shrine');landmark('fort');
  }else{                // Eclipse Throne: ash mire, thorn, lava, ember, sun spire
    blob('ash',9);blob('thorn',8);flow('lava');blob('ember',5);
    landmark('spire');landmark('fort');landmark('ruin');
  }
  // lively spawn flanks: forest/hill dressing around both armies
  // (safe ground — cover and high ground, never hazard under a spawn)
  for(let y=0;y<GH;y++)for(const x of[0,1,GW-2,GW-1])
    t[y][x]=rng()<.34?'forest':(rng()<.22?'hill':'plain');
  return t;
}
// School synergy is real: 2+ of one school in the squad grants that
// school's units +1 ATK and +1 DEF in battle (3+ grants +2/+1).
export function schoolSynergy(squad){
  const counts={};
  for(const id of squad){const cls=CLASSES.find(c=>c.id===id);
    if(cls)counts[cls.school]=(counts[cls.school]||0)+1;}
  const out={};
  for(const[school,n]of Object.entries(counts))
    if(n>=2)out[school]={n,atk:n>=3?2:1,def:1};
  return out;}
export function newBattle(seed=7,battleIdx=0,squad=null,relicIds=[]){
  const rng=mulberry(seed*7919+battleIdx*131);
  const terrain=genTerrain(rng,battleIdx);
  const party=squad||['knight','ranger','pyro','cleric','rogue'];
  const units=[];
  party.forEach((c,i)=>units.push(makeUnit(c,'player',1,1+i,Math.min(3,Math.floor(battleIdx/6)))));
  const syn=schoolSynergy(party);
  for(const u of units){const cls=CLASSES.find(c=>c.id===u.cls);
    const s=cls&&syn[cls.school];if(s){u.atk+=s.atk;u.def+=s.def;}}
  // relics actually apply: each owned relic buffs the whole squad
  for(const id of relicIds){const r=RELICS.find(x=>x.id===id);if(!r)continue;
    for(const u of units){if(r.stat==='hp'){u.maxHp+=r.amt*3;u.hp+=r.amt*3;}
      else u[r.stat]+=r.amt;}}
  const isBoss=(battleIdx%8===7);
  const nFoe=isBoss?5:6;
  for(let i=0;i<nFoe;i++){
    const foe=ENEMIES[Math.floor(rng()*ENEMIES.length)];
    units.push(makeUnit(foe.cls,'enemy',8,1+i,0,foe));
  }
  if(isBoss){const b=BOSSES[(Math.floor(battleIdx/8)*4+(seed%4))%BOSSES.length];
    units.push(makeUnit('knight','enemy',9,3,0,null,b));}
  const st={seed,battleIdx,terrain,units,round:1,sunPhase:4,turnIdx:0,
    order:[],log:[],over:null,kills:0,shadeKills:0,damageDealt:0,turns:0};
  st.order=computeOrder(st);
  assignIntents(st);
  return st;
}
export function computeOrder(st){
  return st.units.filter(u=>u.alive).sort((a,b)=>b.spd-a.spd||a.uid-b.uid).map(u=>u.uid);
}
export function unitAt(st,x,y){return st.units.find(u=>u.alive&&u.x===x&&u.y===y);}
export function terrainAt(st,x,y){return TERRAINS.find(t=>t.id===st.terrain[y][x]);}
export function moveRange(st,u){
  const seen=new Map([[key(u.x,u.y),0]]);const q=[[u.x,u.y,0]];
  while(q.length){const[x,y,c]=q.shift();
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;if(!inGrid(nx,ny))continue;
      const occ=unitAt(st,nx,ny);if(occ&&occ.side!==u.side)continue;
      const nc=c+terrainAt(st,nx,ny).move;
      if(nc<=u.move&&(!seen.has(key(nx,ny))||nc<seen.get(key(nx,ny)))){
        seen.set(key(nx,ny),nc);q.push([nx,ny,nc]);}}}
  return seen;
}
export function attackTiles(st,u){
  const out=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
    const d=Math.abs(x-u.x)+Math.abs(y-u.y);
    if(d>=1&&d<=u.range)out.push([x,y]);}
  return out;
}
export function forecast(st,att,def,ability){
  const shade=inShade(att.x,att.y,st.sunPhase)||st.terrain[att.y][att.x]==='bridge';
  const high=(st.terrain[att.y][att.x]==='hill'?3:0)
    +(st.terrain[att.y][att.x]==='spire'?4:0)
    +(st.terrain[att.y][att.x]==='crystal'?3:0)
    +(att.boss&&att.hp<att.maxHp/2?4:0); // boss phase II
  const cover=terrainAt(st,def.x,def.y).def;
  let dmg=Math.max(1,ability.power+att.atk-def.def-cover+high);
  if(shade)dmg*=2;
  const crit=shade?50:10;
  const counter=(def.alive&&dist(att,def)<=def.range&&dmg<def.hp)
    ?Math.max(1,Math.round((def.atk-att.def)*0.6)):0;
  return {dmg,shade,crit,high,cover,counter,kill:dmg>=def.hp};
}
export function applyAbility(st,att,def,ability,rng=Math.random){
  const ev=[];
  if(ability.kind==='heal'){const h=Math.min(def.maxHp-def.hp,ability.power+6);
    def.hp+=h;ev.push({type:'heal',unit:def,amt:h});return ev;}
  if(ability.kind==='buff'){att.def+=2;att.status.buff=2;
    ev.push({type:'buff',unit:att,amt:2});return ev;}
  const targets=ability.kind==='aoe'
    ?st.units.filter(u=>u.alive&&u.side!==att.side&&dist(u,def)<=1):[def];
  for(const t of targets){
    const f=forecast(st,att,t,ability);
    let dmg=f.dmg;const crit=rng()*100<f.crit;if(crit)dmg=Math.round(dmg*1.5);
    t.hp-=dmg;if(att.side==='player')st.damageDealt+=dmg;
    ev.push({type:'hit',unit:t,from:att,amt:dmg,crit,shade:f.shade});
    if(ability.kind==='dot'){t.status.dot=3;t.status.burn=2;ev.push({type:'dot',unit:t,amt:3});}
    if(ability.kind==='debuff'){t.status.slow=2;t.move=Math.max(1,t.move-2);
      if(att.cls==='frost')t.status.freeze=1;
      ev.push({type:'debuff',unit:t,amt:2});}
    if(t.hp<=0&&t.alive){t.alive=false;t.hp=0;
      if(att.side==='player'){st.kills++;if(f.shade)st.shadeKills++;}
      ev.push({type:'death',unit:t,from:att});}
    else if(f.counter>0&&t===def){att.hp-=f.counter;
      ev.push({type:'counter',unit:att,from:t,amt:f.counter});
      if(att.hp<=0&&att.alive){att.alive=false;att.hp=0;ev.push({type:'death',unit:att,from:t});}}
  }
  checkOver(st);return ev;
}
export function checkOver(st){
  if(!st.units.some(u=>u.alive&&u.side==='enemy'))st.over='win';
  else if(!st.units.some(u=>u.alive&&u.side==='player'))st.over='lose';
  return st.over;
}
export function assignIntents(st){
  for(const u of st.units){if(!u.alive||u.side!=='enemy')continue;
    const targets=st.units.filter(p=>p.alive&&p.side==='player');
    if(!targets.length){u.intent=null;continue;}
    const t=targets.sort((a,b)=>dist(u,a)-dist(u,b))[0];
    // QA v33: intent must quote the ability the AI actually uses
    // (strongest damaging), not tier 0 — it under-reported damage.
    const ab=ABILITIES.filter(a=>a.cls===u.cls&&a.kind!=='heal'&&a.kind!=='buff')
      .sort((a,b)=>b.power-a.power)[0];
    const f=forecast(st,u,t,ab);
    u.intent={target:t.uid,targetName:t.name,ability:ab.name,
      dmg:f.dmg,shade:f.shade,kill:f.kill};}
}
export function currentUnit(st){
  while(st.turnIdx<st.order.length){
    const u=st.units.find(x=>x.uid===st.order[st.turnIdx]);
    if(u&&u.alive)return u;st.turnIdx++;}
  return null;
}
export function endTurn(st){
  const u=currentUnit(st);if(u)u.acted=true;
  st.turnIdx++;st.turns++;
  if(st.turnIdx>=st.order.length){
    st.round++;st.sunPhase=(st.sunPhase+2)%16;st.turnIdx=0;
    for(const x of st.units){x.acted=false;x.energy=3;
      if(x.alive&&x.status.dot){x.hp-=x.status.dot;
        if(x.hp<=0){x.alive=false;x.hp=0;}}
      if(x.alive&&x.status.burn){x.hp-=2;x.status.burn--;}
      if(x.alive&&st.terrain[x.y][x.x]==='ember')x.hp-=3;
      if(x.alive&&st.terrain[x.y][x.x]==='ash')x.hp-=2;
      if(x.alive&&st.terrain[x.y][x.x]==='thorn')x.hp-=2;
      if(x.alive&&st.terrain[x.y][x.x]==='shrine')x.hp=Math.min(x.maxHp,x.hp+4);
      if(x.alive&&st.terrain[x.y][x.x]==='lava')x.hp-=5;
      if(x.alive&&st.terrain[x.y][x.x]==='ice')x.status.slow=1;
      if(x.alive&&st.terrain[x.y][x.x]==='grove')x.hp=Math.min(x.maxHp,x.hp+3);
      if(x.hp<=0)x.alive=false;}
    st.order=computeOrder(st);assignIntents(st);checkOver(st);
  }
  return currentUnit(st);
}
// Greedy AI for one enemy unit: move toward nearest player (prefer shade), attack.
export function aiAct(st,u,rng=Math.random){
  const ev=[];if(!u.alive||st.over)return ev;
  const targets=st.units.filter(p=>p.alive&&p.side!==u.side);
  if(!targets.length)return ev;
  const ab=ABILITIES.filter(a=>a.cls===u.cls&&a.kind!=='heal'&&a.kind!=='buff')
    .sort((a,b)=>b.power-a.power)[0];
  const range=moveRange(st,u);
  let best=null,bestScore=-1e9;
  for(const[k]of range){const[x,y]=k.split(',').map(Number);
    if(unitAt(st,x,y)&&unitAt(st,x,y)!==u)continue;
    const t=targets.sort((a,b)=>(Math.abs(a.x-x)+Math.abs(a.y-y))-(Math.abs(b.x-x)+Math.abs(b.y-y)))[0];
    const d=Math.abs(t.x-x)+Math.abs(t.y-y);
    let score=-d*10+(inShade(x,y,st.sunPhase)?25:0)+(st.terrain[y][x]==='hill'?8:0)
      +(d<=u.range?60:0)+terrainAt(st,x,y).def*3;
    if(score>bestScore){bestScore=score;best=[x,y];}}
  if(best&&(best[0]!==u.x||best[1]!==u.y)){u.x=best[0];u.y=best[1];ev.push({type:'move',unit:u});}
  const inRange=targets.filter(t=>dist(u,t)<=u.range)
    .sort((a,b)=>a.hp-b.hp);
  if(inRange.length)ev.push(...applyAbility(st,u,inRange[0],ab,rng));
  assignIntents(st);return ev;
}
// Bot plays a full battle greedily for the player side.
export function botBattle(seed,battleIdx){
  const rng=mulberry(seed*31+battleIdx);
  const st=newBattle(seed,battleIdx);
  let guard=0;
  while(!st.over&&guard++<400){
    const u=currentUnit(st);if(!u){endTurn(st);continue;}
    if(u.side==='enemy'){aiAct(st,u,rng);}
    else{
      const foes=st.units.filter(f=>f.alive&&f.side==='enemy');
      const ab=ABILITIES.filter(a=>a.cls===u.cls&&a.kind!=='heal'&&a.kind!=='buff')
        .sort((a,b)=>b.power-a.power)[0];
      const range=moveRange(st,u);let best=null,bs=-1e9;
      for(const[k]of range){const[x,y]=k.split(',').map(Number);
        if(unitAt(st,x,y)&&unitAt(st,x,y)!==u)continue;
        const t=foes.sort((a,b)=>(Math.abs(a.x-x)+Math.abs(a.y-y))-(Math.abs(b.x-x)+Math.abs(b.y-y)))[0];
        if(!t)break;const d=Math.abs(t.x-x)+Math.abs(t.y-y);
        let s=-d*10+(inShade(x,y,st.sunPhase)?30:0)+(d<=u.range?70:0);
        if(s>bs){bs=s;best=[x,y];}}
      if(best){u.x=best[0];u.y=best[1];}
      const inR=foes.filter(f=>dist(u,f)<=u.range).sort((a,b)=>a.hp-b.hp);
      if(inR.length)applyAbility(st,u,inR[0],ab,rng);
    }
    endTurn(st);
  }
  return {result:st.over||'timeout',rounds:st.round,kills:st.kills,shadeKills:st.shadeKills};
}
export function campaignMap(seed=7){
  const rng=mulberry(seed*104729);const nodes=[];
  for(let i=0;i<24;i++){const act=Math.floor(i/8);
    nodes.push({i,act,x:90+i*46,y:300+Math.sin(i*1.3)*120+(rng()*40-20),
      kind:i%8===7?'boss':(i%5===3?'elite':(i%5===4?'event':'battle')),
      done:i<7,current:i===7});}
  return nodes;
}
export function scoreRun(st,battlesWon){
  return battlesWon*1000+st.kills*120+st.shadeKills*200+st.damageDealt*2-st.round*15;
}
export {RELICS};
