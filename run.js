/* SPACESAGE test suite. Run from the project root:  node tests/run.js
   No browser is needed: the page scripts run in a sandbox with a fake DOM, a fake audio clock and fake timers. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const tests=[];const test=(name,fn)=>tests.push({name,fn});
const expect=(c,msg)=>{if(!c)throw new Error(msg)};

/* ---------- sandbox: fake DOM, timers, audio clock ---------- */
function makeTimers(){
 const T={now:0,q:[],id:0};
 const add=(fn,ms,rep)=>{const e={at:T.now+Math.max(0,ms||0)/1000,fn,rep:rep?Math.max(1,ms||0)/1000:0,id:++T.id,dead:false};T.q.push(e);return e.id};
 const del=id=>{const e=T.q.find(x=>x.id===id);if(e)e.dead=true};
 const advance=sec=>{const end=T.now+sec;for(;;){T.q=T.q.filter(e=>!e.dead);let nx=null;
  for(const e of T.q)if(e.at<=end&&(!nx||e.at<nx.at||(e.at===nx.at&&e.id<nx.id)))nx=e;
  if(!nx)break;T.now=nx.at;if(nx.rep)nx.at+=nx.rep;else nx.dead=true;nx.fn()}
  T.now=end};
 return{T,add,del,advance};
}
const pattern=(kind)=>{const d=new Uint8ClampedArray(320*160*4);
 for(let y=0;y<160;y++)for(let x=0;x<320;x++){const j=(y*320+x)*4;let r,g,b;
  if(kind==='upload'){r=255*y/160;g=90;b=255-255*y/160}
  else if(kind==='real'){r=120;g=200+20*Math.sin(x/9);b=60}
  else{r=255*x/320;g=80;b=255-255*x/320}
  d[j]=r;d[j+1]=g;d[j+2]=b;d[j+3]=255}return d};
function makeNode(){const n={connect(x){return x||n},disconnect(){},
 gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}};return n}
function makeCtx2D(){return{setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},fillText(){},drawImage(){},fillStyle:'',strokeStyle:'',lineWidth:1}}
function makeEnv(){
 const tm=makeTimers(),env={tm,kind:'real',autoLoad:false,starts:[],blobs:[],anchors:[],IMGS:[]};
 const els={};const el=id=>els[id]||(els[id]={id,value:id==='spd'?'1':id==='vol'?'0.6':'auto',checked:false,hidden:false,disabled:false,textContent:'',innerHTML:'',
  style:{},dataset:{},files:[],className:'',preload:'',src:'',clientWidth:0,clientHeight:0,classList:{add(){},remove(){},toggle(){return false}},setAttribute(){},removeAttribute(){},focus(){},appendChild(){},
  addEventListener(){},getContext:()=>makeCtx2D(),remove(){}});
 env.radios=['wildfire','air','temp','ice','cyclone','ghg','up'].map(v=>({value:v,checked:false,onchange:null}));
 const axMock=Object.assign(makeCtx2D(),{st:'preset',drawImage(src){if(src&&src.__kind)this.st=src.__kind},
  putImageData(){this.st='preset'},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
  getImageData(){return{data:pattern(this.st)}}});
 const makeCanvas=()=>({width:0,height:0,getContext:()=>axMock,remove(){}});
 class FakeAudioContext{constructor(){this.sampleRate=22050;this.state='running';this.destination=makeNode();this._sus=0;this._paused=0}
  get currentTime(){return (this.state==='suspended'?this._sus:tm.T.now)-this._paused}
  suspend(){if(this.state!=='suspended'){this.state='suspended';this._sus=tm.T.now}}
  resume(){if(this.state==='suspended'){this._paused+=tm.T.now-this._sus;this.state='running'}}
  createGain(){return makeNode()}createBiquadFilter(){const n=makeNode();n.frequency={value:0};n.type='';return n}
  createStereoPanner(){const n=makeNode();n.pan={value:0};return n}
  createOscillator(){const o=makeNode();o.frequency={value:0};o.detune={value:0};o.type='';o.start=s=>env.starts.push(s);o.stop=()=>{};return o}
  createBufferSource(){const n=makeNode();n.loop=false;n.start=s=>env.starts.push(s);n.stop=()=>{};return n}
  createBuffer(ch,len){return{getChannelData:()=>new Float32Array(len)}}}
 class FakeOfflineAudioContext extends FakeAudioContext{constructor(ch,len,sr){super();this.length=len;this.sampleRate=sr}
  startRendering(){const n=this.length,d=[new Float32Array(n),new Float32Array(n)];
   for(let i=0;i<n;i++){d[0][i]=Math.sin(i*.01)*.2;d[1][i]=Math.cos(i*.013)*.2}
   return Promise.resolve({numberOfChannels:2,getChannelData:c=>d[c]})}}
 function FakeImage(){this.naturalWidth=1024;this.naturalHeight=576;this.__kind=env.kind;this.onload=null;this.onerror=null;let s='';
  Object.defineProperty(this,'src',{get(){return s},set:v=>{s=v;env.IMGS.push(this);if(env.autoLoad)tm.add(()=>this.onload&&this.onload(),5,false)}})}
 let urlSeq=0;
 const sandbox={console,Blob,Promise,Uint8Array,ArrayBuffer,DataView,Float32Array,Uint8ClampedArray,Math,JSON,Object,Array,Number,String,Error,
  setTimeout:(fn,ms)=>tm.add(fn,ms,false),clearTimeout:id=>tm.del(id),setInterval:(fn,ms)=>tm.add(fn,ms,true),clearInterval:id=>tm.del(id),
  requestAnimationFrame:fn=>tm.add(fn,16,false),cancelAnimationFrame:id=>tm.del(id),
  document:{documentElement:{classList:{add(){}},scrollTop:0,scrollHeight:1000,clientHeight:800},body:{appendChild(){}},hidden:false,
   querySelector:s=>el(s.replace(/^[#.]/,'')),querySelectorAll:s=>s==='input[name=sc]'?env.radios:[],
   createElement:tag=>{if(tag==='canvas')return makeCanvas();const e=el('__tmp'+(++urlSeq));if(tag==='a')env.anchors.push(e);return e},
   addEventListener(){}},
  navigator:{},devicePixelRatio:1,innerWidth:1000,scrollY:0,addEventListener(){},
  matchMedia:()=>({matches:false}),getComputedStyle:()=>({getPropertyValue:()=>''}),
  IntersectionObserver:class{observe(){}unobserve(){}},
  AudioContext:FakeAudioContext,OfflineAudioContext:FakeOfflineAudioContext,Image:FakeImage,
  URL:{createObjectURL:b=>{env.blobs.push(b);return 'blob:spacesage/'+(++urlSeq)},revokeObjectURL(){}}};
 sandbox.window=sandbox;sandbox.globalThis=sandbox;
 // the canvas used for display is created with $('#cv') and $('#sig'); the analysis canvas with createElement('canvas')
 env.sandbox=sandbox;env.el=el;env.FakeAudioContext=FakeAudioContext;
 return env;
}
function boot(env){
 const ctx=vm.createContext(env.sandbox);
 ['js/boot.js','js/analysis.js','js/engine.js','js/app.js','js/site.js'].forEach(f=>vm.runInContext(read(f),ctx,{filename:f}));
 env.ctx=ctx;return env;
}
const g=(env,expr)=>vm.runInContext(expr,env.ctx);
/* a browser runs promise callbacks between events; the tests do the same by yielding after each clock step */
const flush=()=>new Promise(r=>setImmediate(r));
const advanceAsync=async(env,sec)=>{env.tm.advance(sec);await flush();await flush()};
const widths=env=>g(env,'cols.map(c=>c.w)');
const fakeImg=env=>env.IMGS[env.IMGS.length-1];
const wavHeader=bytes=>{const v=new DataView(bytes.buffer||bytes,bytes.byteOffset||0,bytes.byteLength);
 const s=o=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));
 return{riff:s(0),wave:s(8),fmt:s(12),channels:v.getUint16(22,true),rate:v.getUint32(24,true),bits:v.getUint16(34,true),dataBytes:v.getUint32(40,true),total:bytes.byteLength,
  peak:(()=>{let p=0;for(let o=44;o+1<bytes.byteLength;o+=2){const a=Math.abs(v.getInt16(o,true));if(a>p)p=a}return p})()}};

/* ---------- 1. analysis ---------- */
test('analysis matches the Python pipeline on the same picture', ()=>{
 const env=boot(makeEnv());const fx=JSON.parse(read('tests/fixtures/python-features.json'));
 const r=g(env,'Analysis').analyze(pattern('pattern'),[0,1],true);
 // the pattern used for the fixture is the formula below, not the page's own patterns
 const d=new Uint8ClampedArray(320*160*4);
 for(let y=0;y<160;y++)for(let x=0;x<320;x++){const j=(y*320+x)*4;d[j]=(x*7+y*3)%256;d[j+1]=(x*y)%256;d[j+2]=(x+2*y)%256;d[j+3]=255}
 const js=g(env,'Analysis').analyze(d,[0,1],true);
 let worst=0;for(let i=0;i<48;i++)for(const k of ['w','t','o','b','c','tl','ol'])worst=Math.max(worst,Math.abs(js.cols[i][k]-fx.cols[i][k]));
 expect(worst<1e-6,'largest difference '+worst);
});
test('an upside-down picture now changes the bass and shimmer layers', ()=>{
 const env=boot(makeEnv());const A=g(env,'Analysis');
 const mk=(top,bot)=>{const d=new Uint8ClampedArray(320*160*4);for(let y=0;y<160;y++)for(let x=0;x<320;x++){const j=(y*320+x)*4,c=y<80?top:bot;d[j]=c[0];d[j+1]=c[1];d[j+2]=c[2];d[j+3]=255}return d};
 const a=A.analyze(mk([230,40,30],[30,60,200])).cols,b=A.analyze(mk([30,60,200],[230,40,30])).cols;
 const diff=k=>a.filter((c,i)=>Math.abs(c[k]-b[i][k])>1e-9).length;
 expect(diff('o')>=40,'bass differs in only '+diff('o')+' slices');
 expect(diff('t')>=40,'shimmer differs in only '+diff('t')+' slices');
});

/* ---------- 2. playback: lookahead scheduler ---------- */
test('live playback plays all 48 slices in order, on time, and ends once', ()=>{
 const env=boot(makeEnv());const E=g(env,'Engine');const ctx=new env.FakeAudioContext();
 const cols=g(env,'Analysis').analyze(pattern('preset')).cols,p=E.VOICES.temp,steps=[];let ends=0;
 const pl=E.createPlayer({ctx:()=>ctx,bus:()=>ctx.destination,speed:()=>1,onStep:i=>steps.push([i,env.tm.T.now]),onEnd:()=>ends++});
 pl.play(cols,p,1);env.tm.advance(48*p.st+2);
 expect(steps.length===48,'steps played: '+steps.length);
 expect(steps.every((s,k)=>s[0]===k),'slices out of order');
 for(let k=1;k<48;k++)expect(Math.abs((steps[k][1]-steps[k-1][1])-p.st)<0.01,'slice '+k+' timing off by '+(steps[k][1]-steps[k-1][1]-p.st).toFixed(4));
 expect(ends===1,'onEnd called '+ends+' times');
 expect(!pl.isPlaying,'still marked as playing');
});
test('pause keeps the place and resume continues from it', ()=>{
 const env=boot(makeEnv());const E=g(env,'Engine');const ctx=new env.FakeAudioContext();
 const cols=g(env,'Analysis').analyze(pattern('preset')).cols,p=E.VOICES.air,steps=[];
 const pl=E.createPlayer({ctx:()=>ctx,bus:()=>ctx.destination,speed:()=>1,onStep:i=>steps.push(i),onEnd:()=>{}});
 pl.play(cols,p,1);env.tm.advance(2);pl.pause();const at=steps.length;env.tm.advance(6);
 expect(steps.length===at,'slices played while paused: '+(steps.length-at));
 pl.play(cols,p,1);env.tm.advance(48*p.st+3);
 expect(steps.length===48,'after resume: '+steps.length);
 expect(steps.every((s,k)=>s===k),'duplicate or missing slice after resume');
});
test('stop halts playback immediately and does not report the end', ()=>{
 const env=boot(makeEnv());const E=g(env,'Engine');const ctx=new env.FakeAudioContext();
 const cols=g(env,'Analysis').analyze(pattern('preset')).cols,p=E.VOICES.ice,steps=[];let ends=0;
 const pl=E.createPlayer({ctx:()=>ctx,bus:()=>ctx.destination,speed:()=>1,onStep:i=>steps.push(i),onEnd:()=>ends++});
 pl.play(cols,p,1);env.tm.advance(1);pl.stop();const at=steps.length;env.tm.advance(12);
 expect(steps.length===at,'slices after stop');expect(ends===0,'end reported after stop');
});

/* ---------- 3. WAV export ---------- */
test('export writes a valid 16-bit stereo WAV file of the right length', async ()=>{
 const env=boot(makeEnv());const E=g(env,'Engine');
 const cols=g(env,'Analysis').analyze(pattern('preset')).cols,p=E.VOICES.wildfire;
 const bytes=await E.renderOffline(cols,p,1);
 const h=wavHeader(bytes);
 expect(h.riff==='RIFF'&&h.wave==='WAVE'&&h.fmt==='fmt ','bad RIFF header');
 expect(h.channels===2&&h.rate===22050&&h.bits===16,'format '+h.channels+'ch '+h.rate+'Hz '+h.bits+'bit');
 expect(h.dataBytes===h.total-44,'data size does not match the file');
 expect(h.peak>0.8*32767&&h.peak<=32767,'peak level '+h.peak);
});

/* ---------- 4. the page itself: upload, topics, story, export ---------- */
test('an uploaded picture is kept: switching topics and back shows the same measurement', ()=>{
 const env=boot(makeEnv());
 env.kind='upload';const fe=env.el('f');fe.files=[{name:'mine.jpg'}];fe.onchange({target:fe});
 fakeImg(env).onload();const s1=JSON.stringify(widths(env));
 env.kind='real';env.radios[2].onchange();fakeImg(env).onload();
 env.radios[6].onchange();const s3=JSON.stringify(widths(env));
 expect(s1===s3,'uploaded picture was replaced by a topic picture after switching back');
 env.kind='upload';fe.onchange({target:fe});fakeImg(env).onload();
 expect(JSON.stringify(widths(env))===s1,'re-picking the same file changed the measurement');
});
test('story mode plays the six topics in order and then finishes', async ()=>{
 const env=boot(makeEnv());env.autoLoad=true;env.kind='real';
 env.el('story-btn').onclick();
 const seen=[];let last='';
 for(let i=0;i<600&&!seen.some(s=>s.includes('Story finished'));i++){await advanceAsync(env,.5);
  const txt=env.el('story').textContent;if(txt&&txt!==last){seen.push(txt);last=txt}}
 const caps=seen.filter(s=>/^\d \/ 6/.test(s));
 expect(caps.length===6,'captions shown: '+caps.length);
 expect(caps.map(c=>c[0]).join('')==='123456','order: '+caps.map(c=>c[0]).join(''));
 expect(seen[seen.length-1].includes('Story finished'),'no finish message');
});
test('choosing a topic during the story stops the story', async ()=>{
 const env=boot(makeEnv());env.autoLoad=true;env.kind='real';
 env.el('story-btn').onclick();await advanceAsync(env,3);
 env.radios[1].onchange();
 const before=env.el('story').textContent;await advanceAsync(env,60);
 expect(env.el('story').hidden===true,'caption still visible');
 expect(env.el('story').textContent===before,'story kept running');
});
test('export offers the WAV file with the topic name', async ()=>{
 const env=boot(makeEnv());env.autoLoad=true;env.kind='real';
 env.radios[1].onchange();env.tm.advance(1);
 await env.el('export').onclick();
 const b=env.blobs[env.blobs.length-1];
 expect(b&&b.type==='audio/wav','blob type '+(b&&b.type));
 const a=env.anchors[env.anchors.length-1];
 expect(a&&a.download==='air-1-spacesage.wav','file name '+(a&&a.download));
 const h=wavHeader(new Uint8Array(await b.arrayBuffer()));
 expect(h.riff==='RIFF'&&h.dataBytes>0,'exported file is not a WAV');
});
test('features are switched off when the browser cannot do them', ()=>{
 const env=boot(makeEnv());
 expect(env.el('speak').hidden===true,'speak button shown without speech support');
 expect(env.el('feelbox').hidden===true,'vibration control shown without vibration support');
 expect(env.el('export').hidden===false,'export hidden although offline audio exists');
});

test('vibration control stays hidden on a desktop, even where the browser has a vibrate function', ()=>{
 const env=makeEnv();env.sandbox.navigator.vibrate=()=>false;env.sandbox.matchMedia=q=>({matches:false});
 boot(env);
 expect(env.el('feelbox').hidden===true,'control shown on a desktop');
});
test('vibration: a test buzz confirms it, pulses are long enough to feel, and a refusal is reported once', async ()=>{
 const env=makeEnv();const calls=[];let allow=true;
 env.sandbox.navigator.vibrate=ms=>{calls.push(ms);return allow};   /* a phone that can vibrate */
 env.sandbox.matchMedia=q=>({matches:/coarse/.test(q)});   /* a touch screen */
 boot(env);
 expect(env.el('feelbox').hidden===false,'vibration control hidden on a phone that can vibrate');
 env.el('feel').checked=true;env.el('feel').onchange();
 expect(calls[calls.length-1]===120,'no test buzz when the box is ticked');
 expect(env.el('feelmsg').textContent.includes('Vibration is on'),'no confirmation message');
 calls.length=0;env.el('play').onclick();env.tm.advance(4);await flush();
 const pulses=calls.filter(ms=>ms!==120);
 expect(pulses.length>=5,'too few pulses during playback: '+pulses.length);
 expect(pulses.every(ms=>ms>=25&&ms<=60),'pulse lengths outside 25 to 60 ms: '+pulses.join(','));
 env.el('play').onclick();
 allow=false;env.el('feel').checked=false;env.el('feel').onchange();
 env.el('feel').checked=true;env.el('feel').onchange();
 expect(env.el('feelmsg').textContent.includes('did not vibrate'),'refusal not reported');
 calls.length=0;env.el('play').onclick();env.tm.advance(4);await flush();
 expect(calls.length<=1,'kept calling after the phone refused: '+calls.length);
});

/* ---------- 5. structure and safety ---------- */
test('every link, script and translation key on the page resolves', ()=>{
 const h=read('index.html');const ids=new Set([...h.matchAll(/id="([\w-]+)"/g)].map(m=>m[1]));
 const js=['js/app.js','js/site.js','js/engine.js'].map(read).join('\n');
 const used=[...js.matchAll(/\$\('#([\w-]+)'\)/g)].map(m=>m[1]).concat([...js.matchAll(/getElementById\('([\w-]+)'\)/g)].map(m=>m[1]));
 const missing=[...new Set(used)].filter(id=>!ids.has(id));
 expect(missing.length===0,'ids used by scripts but missing: '+missing.join(', '));
 const anchors=[...h.matchAll(/href="#([\w-]+)"/g)].map(m=>m[1]).filter(a=>!ids.has(a));
 expect(anchors.length===0,'broken anchors: '+anchors.join(', '));
 const keys=[...new Set([...h.matchAll(/data-t="(\w+)"/g)].map(m=>m[1]))];
 const en=js.slice(js.indexOf('en:{'),js.indexOf('/* ---------- Scenes'));
 const nokey=keys.filter(k=>!new RegExp('[{,\\s]'+k+':').test(en));
 expect(nokey.length===0,'translation keys missing: '+nokey.join(', '));
 const order=['js/boot.js','js/analysis.js','js/engine.js','js/app.js','js/site.js'].map(f=>h.indexOf('src="'+f+'"'));
 expect(order.every((p,i)=>p>0&&(i===0||p>order[i-1])),'script order is wrong');
});
test('no inline event handlers and nothing loaded from outside the site', ()=>{
 const h=read('index.html');
 expect(!/\son[a-z]+="/i.test(h),'inline event handler found');
 const external=[...h.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m=>m[1]);
 expect(external.length===0,'external resource: '+external[0]);
});
test('security headers are set for Netlify and Vercel', ()=>{
 const n=read('netlify.toml'),v=JSON.parse(read('vercel.json'));
 expect(n.includes('Content-Security-Policy')&&n.includes("script-src 'self'"),'Netlify CSP missing');
 const vh=JSON.stringify(v);expect(vh.includes('Content-Security-Policy')&&vh.includes("script-src 'self'"),'Vercel CSP missing');
});
test('without JavaScript the content is visible (reveal animations only with the js class)', ()=>{
 const c=read('style.css');
 expect(/\.js \.rv\{opacity:0/.test(c),'reveal is not gated by the js class');
 expect(!/(^|\})\.rv\{opacity:0/.test(c),'reveal still hides content without js');
});
test('every topic has a caption, a sound identity and an image', ()=>{
 const env=boot(makeEnv());
 for(const k of ['wildfire','air','temp','ice','cyclone','ghg']){
  expect(g(env,'S.'+k+'.cap.en').length>20,'no caption for '+k);
  expect(g(env,'Engine.VOICES.'+k+'.nm').length>10,'no voice for '+k);
  expect(fs.existsSync(path.join(ROOT,g(env,'S.'+k+'.imgs[0].src'))),'missing image for '+k);
 }
});

/* ---------- 6. speed ---------- */
test('the first screen is small: gzip size of everything needed to show the page', ()=>{
 const files=['index.html','style.css','js/boot.js','js/analysis.js','js/engine.js','js/app.js','js/site.js'];
 const total=files.reduce((s,f)=>s+zlib.gzipSync(read(f)).length,0);
 console.log('        first screen: '+(total/1024).toFixed(1)+' KB gzip for '+files.length+' files');
 expect(total<60*1024,'too large: '+(total/1024).toFixed(1)+' KB');
});
test('a picture costs little to load and to analyse', ()=>{
 const dir=path.join(ROOT,'images');const sizes=fs.readdirSync(dir).filter(f=>f.endsWith('.jpg')).map(f=>fs.statSync(path.join(dir,f)).size);
 const max=Math.max(...sizes);console.log('        largest picture: '+(max/1024).toFixed(0)+' KB, '+sizes.length+' pictures');
 expect(max<120*1024,'a picture is '+(max/1024).toFixed(0)+' KB');
});
test('starting the page does its work in a few milliseconds', ()=>{
 const t0=process.hrtime.bigint();const env=boot(makeEnv());
 const ms=Number(process.hrtime.bigint()-t0)/1e6;console.log('        start-up script time: '+ms.toFixed(1)+' ms');
 expect(ms<2000,'start-up took '+ms.toFixed(0)+' ms');
});

/* ---------- runner ---------- */
(async()=>{
 let passed=0,failed=0;
 for(const t of tests){
  try{await t.fn();passed++;console.log('  PASS  '+t.name)}
  catch(e){failed++;console.log('  FAIL  '+t.name+'\n        '+String(e.message||e).split('\n')[0])}
 }
 console.log('\n'+passed+' passed, '+failed+' failed');
 process.exitCode=failed?1:0;
})();
