/* SPACESAGE sound engine.
   VOICES      the sound identity of each topic.
   scheduleStep() turns one time slice into notes. Live playback and the WAV export both call it,
               so the file sounds the same as the live jukebox.
   createPlayer() live playback with a lookahead scheduler (see Chris Wilson, "A Tale of Two Clocks"):
               a timer runs every 25 ms and schedules every note that starts within the next 120 ms,
               so the timing of the JavaScript timer cannot reach the sound.
   renderOffline() renders the melody faster than real time into a 16-bit stereo WAV file. */
const Engine=(()=>{
const VOICES={
wildfire:{r:110,sc:[0,3,5,7,10],st:.18,ld:{ty:'sawtooth',lp:1800,at:.005,dc:1.4,g:.2},pty:'sawtooth',plp:420,pdc:4,pg:.1,pev:4,tk:'crackle',nm:'Crackling sawtooth tones in a minor scale at a fast pulse, like fire.'},
air:{r:98,sc:[0,2,4,6,8,10],st:.32,ld:{ty:'triangle',det:9,at:.08,dc:2.6,g:.2},pty:'sine',pdc:5,pg:.2,pev:4,tk:'click',nm:'Slow, hazy tones on a whole-tone scale, with clicks for particles.'},
temp:{r:130.81,sc:[0,2,4,5,7,9,11],st:.26,ld:{ty:'triangle',vib:8,at:.04,dc:1.9,g:.25},pty:'sine',pdc:4.5,pg:.2,pev:4,tk:'tick',nm:'Warm, gently vibrating tones in a major scale at a steady pace.'},
ice:{r:261.63,sc:[0,2,4,6,7,9,11],st:.42,ld:{ty:'sine',bell:true,at:.002,dc:3.4,g:.22},pty:'sine',pdc:6,pg:.06,pev:4,poct:0,tk:'ping',nm:'Sparse, glassy bells in a bright Lydian scale, slow and high, like ice.'},
cyclone:{r:82.41,sc:[0,1,3,5,7,8,10],st:.22,ld:{ty:'sawtooth',lp:900,at:.02,dc:2,trem:6,g:.22},pnoise:true,plp:180,pdc:4.5,pg:.35,pev:4,tk:'rain',pan:'swirl',nm:'Swirling, trembling low tones that circle left and right, with rumble and rain hiss.'},
ghg:{r:87.31,sc:[0,2,4,7,9],st:.2,ld:{ty:'square',lp:1200,at:.01,dc:1.2,g:.14},pty:'sine',pdc:1.1,pg:.3,pev:1,poct:0,tk:'clock',nm:'Organ-like square tones over a steady bass pulse and a ticking clock: a rising staircase.'},
up:{r:130.81,sc:[0,2,4,7,9],st:.25,ld:{ty:'triangle',at:.03,dc:1.8,g:.25},pty:'sine',pdc:4.5,pg:.22,pev:4,tk:'tick',nm:'Soft triangle tones on a pentatonic scale.'}
};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const noiseCache=new WeakMap();
function noiseBuf(ctx){let b=noiseCache.get(ctx);if(!b){b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const x=b.getChannelData(0),rnd=mulberry32(7);for(let i=0;i<x.length;i++)x[i]=rnd()*2-1;noiseCache.set(ctx,b)}return b}
function panner(ctx,n,v){if(!ctx.createStereoPanner)return n;const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,v||0));n.connect(p);return p}
function voice(ctx,dest,pv,f,s,d,o,g){
 const out=ctx.createGain(),at=o.at||.03;let node=out;
 const add=(fq,ty,gg,det)=>{const os=ctx.createOscillator(),gn=ctx.createGain();os.type=ty;os.frequency.value=fq;os.detune.value=det||0;gn.gain.value=gg;
  if(o.vib){const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=5.5;lg.gain.value=o.vib;l.connect(lg);lg.connect(os.detune);l.start(s);l.stop(s+d+.1)}
  os.connect(gn);gn.connect(out);os.start(s);os.stop(s+d+.1)};
 if(o.bell){add(f,'sine',1);add(f*2.76,'sine',.4);add(f*5.4,'sine',.18)}else{add(f,o.ty,1);if(o.det)add(f,o.ty,.8,o.det)}
 out.gain.setValueAtTime(0,s);out.gain.linearRampToValueAtTime(g,s+at);out.gain.exponentialRampToValueAtTime(.0001,s+Math.max(d,at+.01));
 if(o.lp){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;node.connect(fl);node=fl}
 if(o.trem){const tg=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();tg.gain.value=.7;l.frequency.value=o.trem;lg.gain.value=.3;l.connect(lg);lg.connect(tg.gain);l.start(s);l.stop(s+d+.1);node.connect(tg);node=tg}
 panner(ctx,node,pv).connect(dest);
}
function noise(ctx,dest,s,d,ty,fq,g,pv){
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),e=ctx.createGain();
 src.buffer=noiseBuf(ctx);src.loop=true;f.type=ty;f.frequency.value=fq;
 e.gain.setValueAtTime(0,s);e.gain.linearRampToValueAtTime(g,s+.01);e.gain.exponentialRampToValueAtTime(.0001,s+d);
 src.connect(f);f.connect(e);panner(ctx,e,pv).connect(dest);src.start(s);src.stop(s+d+.05);
}
function hit(ctx,dest,kind,s,c,pv){
 if(kind==='crackle'){noise(ctx,dest,s,.05,'bandpass',2500,.12,pv);noise(ctx,dest,s+.03,.04,'bandpass',3800,.08,pv)}
 else if(kind==='rain')noise(ctx,dest,s,.08,'highpass',4500,.1,pv);
 else if(kind==='click')voice(ctx,dest,pv,3200,s,.02,{ty:'square',at:.001},.05);
 else if(kind==='ping')voice(ctx,dest,pv,3200,s,.25,{ty:'sine',at:.001},.08);
 else if(kind==='clock')voice(ctx,dest,pv,900,s,.03,{ty:'square',at:.001},.06);
 else voice(ctx,dest,pv,1800+c*1200,s,.06,{ty:'square',at:.001},.04);
}
/* one time slice (index i, starting at time s, lasting d seconds) */
function scheduleStep(ctx,dest,cols,p,i,s,d){
 const c=cols[i],L=p.sc.length,n=cols.length;
 const nf=(q,o)=>p.r*Math.pow(2,(Math.floor(q/L)*12+p.sc[q%L])/12+(o||0));
 const pv=p.pan==='swirl'?Math.sin(i*.9)*.85:(i/n*2-1)*.4;
 voice(ctx,dest,pv,nf(Math.round(c.w*(L*3-1))),s,d*p.ld.dc,p.ld,p.ld.g*(.25+.75*c.b));
 if(i%p.pev===0){const gg=p.pg*(.3+.7*c.ol);
  if(p.pnoise)noise(ctx,dest,s,d*p.pdc,'lowpass',p.plp,gg*1.6,0);
  else voice(ctx,dest,0,nf(Math.round(c.o*(L-1)),p.poct===undefined?-1:p.poct),s,d*p.pdc,{ty:p.pty,at:.03,lp:p.plp},gg)}
 if(i%2===0)voice(ctx,dest,-pv,nf(Math.round(c.t*(L*3-1)),1),s,d*.9,{ty:'sine',at:.02},.05*(.2+.8*c.tl));
 if(c.c>.6&&i%2===0)hit(ctx,dest,p.tk,s,c.c,pv);
}
/* live playback. h = {ctx(), bus(), speed(), onStep(i), onEnd()} */
function createPlayer(h){
 let job=null,seq=0,timer=0,on=false;
 const LOOK=.12,TICK=25;
 function run(){
  if(!on||!job)return;
  const ctx=job.ctx,horizon=ctx.currentTime+LOOK,id=job.id;
  while(job.pos<job.cols.length&&job.next<horizon){
   const i=job.pos,when=job.next,dur=job.step();
   scheduleStep(ctx,job.dest,job.cols,job.p,i,when,dur);
   setTimeout(()=>{if(id===seq&&on&&h.onStep)h.onStep(i)},Math.max(0,(when-ctx.currentTime)*1000));
   job.pos++;job.next+=dur;
  }
  if(job.pos>=job.cols.length&&!job.ending){job.ending=true;
   setTimeout(()=>{if(id===seq&&job)finish()},Math.max(0,(job.next-ctx.currentTime)*1000)+50)}
 }
 function halt(){on=false;if(timer){clearInterval(timer);timer=0}}
 function fade(j){try{j.dest.gain.setTargetAtTime(0,j.ctx.currentTime,.02);setTimeout(()=>{try{j.dest.disconnect()}catch(e){}},250)}catch(e){}}
 function finish(){halt();const j=job;job=null;if(j)fade(j);h.onEnd&&h.onEnd()}
 return{
  get isPlaying(){return on},
  play(cols,p,tempo){
   const ctx=h.ctx();if(!ctx)return false;
   if(job&&job.cols===cols&&!on){on=true;if(ctx.state==='suspended')ctx.resume();timer=setInterval(run,TICK);run();return true}
   if(job){fade(job);job=null}
   halt();seq++;
   if(ctx.state==='suspended')ctx.resume();
   const dest=ctx.createGain();dest.connect(h.bus());
   job={id:seq,ctx,dest,cols,p,pos:0,next:ctx.currentTime+.05,ending:false,step:()=>p.st*tempo/h.speed()};
   on=true;timer=setInterval(run,TICK);run();return true},
  pause(){if(!on)return;halt();if(job&&job.ctx.state==='running')job.ctx.suspend()},
  stop(){if(!job&&!on)return;halt();seq++;if(job){fade(job);job=null}}
 };
}
/* 16-bit PCM WAV (stereo or mono), normalised to about -1 dBFS */
function encodeWav(chs,sr){
 const n=chs[0].length,nch=chs.length,bytes=44+n*nch*2,buf=new ArrayBuffer(bytes),v=new DataView(buf);
 const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,bytes-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,nch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*nch*2,true);
 v.setUint16(32,nch*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*nch*2,true);
 let peak=0;chs.forEach(c=>{for(let i=0;i<n;i++){const a=Math.abs(c[i]);if(a>peak)peak=a}});
 const g=peak>0?.89/peak:1;let o=44;   /* always scale to a healthy peak, so quiet melodies are not too quiet */
 for(let i=0;i<n;i++)for(let k=0;k<nch;k++){const s=Math.max(-1,Math.min(1,chs[k][i]*g));v.setInt16(o,s<0?s*0x8000:s*0x7fff,true);o+=2}
 return new Uint8Array(buf);
}
/* the whole melody, rendered offline. Returns a Promise of WAV bytes. */
function renderOffline(cols,p,tempo){
 const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!OAC)return Promise.reject(new Error('offline audio not supported'));
 const sr=22050,step=p.st*tempo,len=Math.ceil((cols.length*step+1.5)*sr);
 const ctx=new OAC(2,len,sr),dest=ctx.createGain();dest.connect(ctx.destination);
 for(let i=0;i<cols.length;i++)scheduleStep(ctx,dest,cols,p,i,i*step,step);
 return ctx.startRendering().then(buf=>{const a=buf.getChannelData(0),b=buf.numberOfChannels>1?buf.getChannelData(1):a;return encodeWav([a,b],sr)});
}
return{VOICES,scheduleStep,createPlayer,renderOffline,encodeWav};
})();
