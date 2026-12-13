// Procedural score + SFX, all from one D-dorian chord field.
export const AudioSys={ctx:null,master:null,muted:false,notes:0,intensity:.5,sfxLog:[],step:0,timer:null,
  start(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return;}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    this.ctx=new AC();this.master=this.ctx.createGain();
    this.master.gain.value=this.muted?0:.9;this.master.connect(this.ctx.destination);
    this.timer=setInterval(()=>this.tick(),330);},
  tick(){if(!this.ctx||this.muted)return;
    const scale=[146.83,174.61,220,261.63,293.66,349.23,440];
    const pat=[0,2,4,3,5,4,2,1];
    const f=scale[pat[this.step%8]]*(this.intensity>.62?2:1);
    this.tone(f,.32,'triangle',.05+this.intensity*.05);
    if(this.step%4===0)this.tone(73.42,.9,'sine',.09);
    if(this.step%8===4)this.tone(110,.7,'sine',.06);
    this.step++;},
  tone(freq,dur,type='sine',vol=.1,slide=0){if(!this.ctx)return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);this.notes++;},
  noise(dur=.18,vol=.12){if(!this.ctx)return;const n=this.ctx.sampleRate*dur;
    const buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const src=this.ctx.createBufferSource();src.buffer=buf;
    const g=this.ctx.createGain();g.gain.value=vol;
    src.connect(g);g.connect(this.master);src.start();this.notes++;},
  sfx(name){this.sfxLog.push(name);if(!this.ctx||this.muted)return;
    const M={move:()=>[220,.12,'sine',.05,80],select:()=>[440,.1,'triangle',.06,120],
      play:()=>[330,.16,'triangle',.09,160],hit:()=>[160,.2,'square',.08,-90],
      shade:()=>[587,.4,'triangle',.12,300],block:()=>[196,.22,'square',.07,-40],
      heal:()=>[523,.4,'sine',.09,180],death:()=>[220,.6,'sawtooth',.07,-160],
      endturn:()=>[262,.25,'triangle',.08,-60],draft:()=>[659,.35,'triangle',.09,140],
      map:()=>[392,.3,'triangle',.08,90],victory:()=>[523,.8,'triangle',.12,260],
      defeat:()=>[196,.9,'sine',.1,-90],coin:()=>[880,.18,'square',.05,220],
      poison:()=>[233,.34,'sawtooth',.06,-120],debuff:()=>[311,.3,'triangle',.07,-160]}[name];
    if(M){const[f,d,t,v,s]=M();this.tone(f,d,t,v,s);}
    if(name==='hit'||name==='shade'||name==='death')this.noise(.2,.1);},
  toggleMute(){this.muted=!this.muted;
    if(this.master)this.master.gain.value=this.muted?0:.9;return this.muted;},
  probe(){return{state:this.ctx?this.ctx.state:'none',gain:this.master?this.master.gain.value:0,
    notes:this.notes,intensity:this.intensity,sfx:this.sfxLog.slice(-12)};}
};
