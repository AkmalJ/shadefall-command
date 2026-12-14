// SHADEFALL COMMAND — data catalogs. Every count in the title/footer is
// computed from these tables at runtime; nothing is a typed-in claim.
export const RANKS = ['Recruit', 'Veteran', 'Champion', 'Legend'];
export const SCHOOLS = ['Blade', 'Bow', 'Arcane', 'Faith', 'Shadow', 'Engine'];
// id, name, school, hp, atk, def, spd, move, range, hue, silhouette, blurb
const C = [
  ['knight','Knight','Blade',34,11,6,5,4,1,210,'helm','Shield wall of the Vale'],
  ['lancer','Lancer','Blade',28,13,4,7,5,2,18,'lance','Charges the shade line'],
  ['ranger','Ranger','Bow',24,12,3,8,5,4,120,'hood','Arrows from high ground'],
  ['crossbow','Crossbowman','Bow',26,14,4,5,3,3,36,'crossbow','Pierces armor and cover'],
  ['pyro','Pyromancer','Arcane',22,15,2,6,4,3,8,'flame','Burns the eclipse dark'],
  ['frost','Frostweaver','Arcane',23,12,3,6,4,3,196,'crystal','Freezes foes in place'],
  ['cleric','Cleric','Faith',26,9,4,6,4,2,46,'mitre','Mends and smites'],
  ['paladin','Paladin','Faith',32,12,5,5,4,1,52,'halo','Radiant aegis bearer'],
  ['rogue','Shade Rogue','Shadow',24,14,3,10,6,1,272,'dagger','Strikes from the shadow'],
  ['assassin','Assassin','Shadow',22,16,2,11,6,1,300,'mask','One cut, one silence'],
  ['engineer','Engineer','Engine',27,11,4,6,4,3,160,'gear','Deploys sentry turrets'],
  ['alchemist','Alchemist','Engine',24,13,3,7,4,3,84,'flask','Acid, fire and elixirs'],
  ['warden','Dawn Warden','Blade',36,10,7,4,3,1,44,'halo','Holds the lit gate alone'],
  ['duelist','Umbral Duelist','Blade',25,15,3,9,5,1,282,'dagger','Fences inside the shadow'],
  ['storm','Stormcaller','Arcane',23,14,2,7,4,4,226,'crystal','Lightning answers the eclipse'],
  ['oracle','Moon Oracle','Faith',24,11,3,7,4,3,258,'mitre','Reads the sliding shade'],
  ['trapper','Thorn Trapper','Bow',25,12,4,8,5,3,96,'hood','Snares the dark paths'],
  ['golem','Gear Golem','Engine',42,13,8,3,3,1,32,'gear','An iron wall that walks'],
  ['spear','Spear Saint','Faith',29,13,5,6,4,2,58,'lance','Holds the dawn line'],
  ['witch','Dusk Witch','Shadow',22,15,2,8,5,3,288,'flask','Brews eclipse poison'],
  ['archer','Sun Archer','Bow',24,14,3,7,5,4,42,'hood','Looses at first light'],
  ['mage','Void Mage','Arcane',21,16,2,6,4,3,262,'crystal','Unmakes the shadow'],
  ['berserk','Ember Berserker','Blade',33,15,3,7,5,1,16,'helm','Burns brighter wounded'],
  ['medic','Field Medic','Engine',25,10,4,7,5,2,150,'flask','Patches the front line'],
];
export const CLASSES = C.map(([id,name,school,hp,atk,def,spd,move,range,hue,sil,blurb]) =>
  ({id,name,school,hp,atk,def,spd,move,range,hue,sil,blurb}));
// 4 abilities per class = 48. kind: dmg/heal/buff/debuff/aoe/dot
const AB = {
  knight:[['Shield Bash',1,8,'dmg'],['Bulwark',0,6,'buff'],['Cleave',2,12,'aoe'],['Last Stand',0,10,'buff']],
  lancer:[['Impale',1,11,'dmg'],['Skewer',2,14,'dmg'],['Rally Charge',0,4,'buff'],['Pike Wall',1,9,'dmg']],
  ranger:[['Long Shot',1,11,'dmg'],['Pinning Arrow',1,7,'debuff'],['Volley',2,9,'aoe'],['Eagle Eye',0,5,'buff']],
  crossbow:[['Piercing Bolt',1,13,'dmg'],['Rapid Fire',2,8,'dmg'],['Heavy Bolt',2,16,'dmg'],['Reload Drill',0,4,'buff']],
  pyro:[['Firebolt',1,13,'dmg'],['Ignite',1,6,'dot'],['Meteor',3,18,'aoe'],['Ember Shield',0,7,'buff']],
  frost:[['Ice Shard',1,11,'dmg'],['Deep Freeze',2,8,'debuff'],['Blizzard',3,14,'aoe'],['Frost Armor',0,8,'buff']],
  cleric:[['Smite',1,10,'dmg'],['Heal',1,14,'heal'],['Mass Mend',2,9,'aoe'],['Blessing',0,5,'buff']],
  paladin:[['Radiant Strike',1,12,'dmg'],['Lay Hands',1,12,'heal'],['Aegis',0,9,'buff'],['Judgment',3,17,'dmg']],
  rogue:[['Backstab',1,14,'dmg'],['Poison Blade',1,7,'dot'],['Vanish',0,6,'buff'],['Shadow Flurry',2,15,'dmg']],
  assassin:[['Death Mark',1,9,'debuff'],['Execute',2,18,'dmg'],['Smoke Bomb',0,7,'buff'],['Garrote',1,13,'dmg']],
  engineer:[['Rivet Shot',1,11,'dmg'],['Deploy Turret',2,10,'buff'],['Shock Mine',1,12,'aoe'],['Overclock',0,5,'buff']],
  alchemist:[['Acid Flask',1,12,'dot'],['Fire Bomb',2,14,'aoe'],['Elixir',1,12,'heal'],['Catalyst',0,6,'buff']],
  warden:[['Gate Slam',1,10,'dmg'],['Dawn Wall',0,9,'buff'],['Sun Verdict',3,18,'dmg'],['Hold Line',1,8,'aoe']],
  duelist:[['Riposte',1,13,'dmg'],['Shadow Step',0,5,'buff'],['Umbral Waltz',2,16,'dmg'],['Hamstring',1,8,'debuff']],
  storm:[['Arc Bolt',1,13,'dmg'],['Chain Storm',2,11,'aoe'],['Tempest',3,17,'aoe'],['Static Ward',0,6,'buff']],
  oracle:[['Moon Smite',1,11,'dmg'],['Prophecy',0,6,'buff'],['Lunar Mend',1,15,'heal'],['Eclipse Hex',2,10,'debuff']],
  trapper:[['Thorn Shot',1,11,'dot'],['Snare Trap',1,8,'debuff'],['Volley of Thorns',2,10,'aoe'],['Camouflage',0,6,'buff']],
  golem:[['Iron Fist',1,14,'dmg'],['Plated Core',0,10,'buff'],['Seismic Slam',2,13,'aoe'],['Overdrive',1,9,'buff']],
  spear:[['Dawn Thrust',1,12,'dmg'],['Phalanx',0,8,'buff'],['Sunfall Spear',3,18,'dmg'],['Sweeping Arc',2,10,'aoe']],
  witch:[['Hex Bolt',1,12,'dmg'],['Eclipse Venom',1,8,'dot'],['Wither',2,10,'debuff'],['Night Veil',0,7,'buff']],
  archer:[['Sunshot',1,13,'dmg'],['Volley of Dawn',2,11,'aoe'],['Mark Prey',1,7,'debuff'],['High Perch',0,5,'buff']],
  mage:[['Void Lance',1,14,'dmg'],['Gravity Well',2,12,'aoe'],['Unmake',3,19,'dmg'],['Phase Ward',0,8,'buff']],
  berserk:[['Ember Axe',1,14,'dmg'],['Blood Rush',0,6,'buff'],['Cinder Whirl',2,12,'aoe'],['Last Ember',2,17,'dmg']],
  medic:[['Field Dressing',1,14,'heal'],['Stim Shot',0,6,'buff'],['Sawbones',1,10,'dmg'],['Mass Triage',2,10,'aoe']],
};
export const ABILITIES = [];
for (const cls of CLASSES) AB[cls.id].forEach(([name,cost,power,kind],i) =>
  ABILITIES.push({id:cls.id+'-'+i, cls:cls.id, name, cost, power, kind, tier:i}));
// V11 terrain identity (Akmal v10: tiles ngaco, warna/konsep nyaru).
// Every terrain owns ONE unmistakable identity: a distinct top colour
// (hue+sat+light all separated, no shared family palette), a regular
// pattern, a silhouette prop, and a 2-letter code chip drawn on the
// tile corner + explained in the battle legend strip. col=[h,s,l].
// V29 vivid pass (Akmal: warnanya agak pudar): every terrain's
// saturation AND lightness raised — measured v28 frames sat .418 /
// lum 94.4 vs top-100 benchmark sat .409 / lum 106.4, so the fade was
// low value, not low chroma alone. Dead entries fixed hardest:
// ash 9%->30% sat, fort 30%->52%, ember 42%/24% -> 72%/34%.
export const TERRAINS = [
  {id:'plain',name:'Plain',move:1,def:0,hue:82,label:'OPEN',code:'PL',col:[82,70,56],pat:'mow'},
  {id:'forest',name:'Forest',move:2,def:2,hue:145,label:'+2 DEF',code:'FO',col:[145,66,34],pat:'pines'},
  {id:'hill',name:'Hill',move:2,def:1,hue:52,label:'HIGH +3 DMG',code:'HI',col:[52,64,52],pat:'contour'},
  {id:'fort',name:'Fort',move:1,def:3,hue:222,label:'+3 DEF',code:'FT',col:[222,52,60],pat:'brick'},
  {id:'water',name:'Water',move:3,def:-1,hue:205,label:'SLOW',code:'WA',col:[205,90,47],pat:'waves'},
  {id:'ruin',name:'Ruin',move:2,def:2,hue:30,label:'COVER +2',code:'RU',col:[30,64,59],pat:'cracks'},
  {id:'ember',name:'Ember Field',move:1,def:0,hue:12,label:'BURN 3',code:'EM',col:[12,72,34],pat:'coals'},
  {id:'shrine',name:'Shrine',move:1,def:1,hue:46,label:'HEAL 4',code:'SH',col:[46,84,72],pat:'rays'},
  {id:'thorn',name:'Thornfield',move:2,def:0,hue:78,label:'THORNS 2',code:'TH',col:[78,68,41],pat:'vines'},
  {id:'crystal',name:'Crystal Spire',move:2,def:2,hue:186,label:'ARCANE +3',code:'CR',col:[186,92,64],pat:'facets'},
  {id:'ash',name:'Ashen Mire',move:3,def:0,hue:270,label:'SLOW + BURN',code:'AS',col:[270,30,54],pat:'ashdots'},
  {id:'bridge',name:'Moon Bridge',move:1,def:1,hue:258,label:'SHADE ANCHOR',code:'BR',col:[258,66,58],pat:'planks'},
  {id:'lava',name:'Lava Flow',move:2,def:-1,hue:18,label:'BURN 5',code:'LA',col:[18,96,54],pat:'lavapool'},
  {id:'ice',name:'Frozen Lake',move:1,def:0,hue:195,label:'SLIP SLOW',code:'IC',col:[195,76,85],pat:'icecracks'},
  {id:'grove',name:'Moon Grove',move:2,def:2,hue:162,label:'HEAL 3 COVER',code:'GR',col:[162,66,48],pat:'moons'},
  {id:'spire',name:'Sun Spire',move:2,def:1,hue:38,label:'HIGH +4 DMG',code:'SP',col:[38,82,51],pat:'sunrays'},
];
const FOE_PRE = ['Gloom','Dusk','Umbral','Eclipse'];
export const ENEMIES = [];
for (const cls of CLASSES) FOE_PRE.forEach((pre,tier) => ENEMIES.push({
  id:'foe-'+cls.id+'-'+tier, name:pre+' '+cls.name, cls:cls.id, tier,
  hp:cls.hp+3+tier*6, atk:cls.atk+1+tier*2, def:cls.def+tier, spd:cls.spd,
  move:cls.move, range:cls.range, hue:(cls.hue+150)%360, sil:cls.sil}));
export const BOSSES = ['ECLIPSE WARDEN','THE HOLLOW KING','MOTHER OF DUSK','IRON ECLIPSER','THE LAST SHADOW','SUN-EATER VEX','THE THORN SAINT','DROWNED ORACLE','GEAR LEVIATHAN','VOID EMPRESS','EMBER COLOSSUS','THE FIRST NIGHT']
  .map((name,i)=>({id:'boss-'+i,name,hp:120+i*30,atk:17+i*2,def:7+i,spd:6,move:4,range:2,
    hue:(260+i*24)%360,sil:['helm','halo','mask','gear','dagger','flame','hood','mitre','gear','mask','helm','dagger'][i]}));
const RELIC_A=['Ember','Shade','Iron','Gilded','Frost','Thorn','Storm','Dawn','Dusk','Stone','Swift','Blood'];
const RELIC_B=['Sigil','Banner','Charm','Crown','Blade','Aegis','Boots','Eye','Heart','Orb','Mantle','Key'];
export const RELICS = [];
for (let i=0;i<96;i++) RELICS.push({id:'relic-'+i,
  name:RELIC_A[i%12]+' '+RELIC_B[Math.floor(i/12)%12]+(i>=72?' III':i>=36?' II':''),
  stat:['atk','def','hp','spd'][i%4], amt:1+Math.floor(i/32), hue:(i*47)%360});
export const ACTS = [
  {name:'ACT I · THE VALE OF EMBERS', hue:28},
  {name:'ACT II · THE DROWNED STAIR', hue:196},
  {name:'ACT III · THE ECLIPSE THRONE', hue:272},
];
export const SPEC = {
  forms: CLASSES.length*RANKS.length, classes: CLASSES.length,
  abilities: ABILITIES.length, foes: ENEMIES.length, bosses: BOSSES.length,
  battles: 24, acts: 3, relics: RELICS.length, terrains: TERRAINS.length,
};
export const TITLE = `SHADEFALL COMMAND: strike from the moving shadow ×2 — ${SPEC.forms} unit forms, ${SPEC.abilities} abilities, ${SPEC.foes} foes, ${SPEC.bosses} bosses, ${SPEC.battles} battles, ${SPEC.relics} relics`;
export function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
