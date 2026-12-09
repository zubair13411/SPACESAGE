/* SPACESAGE Earth Jukebox – turns an image into sound (left→right scan, pentatonic scale).
   Put real NASA EIC images in /images (wildfire.jpg, air.jpg, temp.jpg, ice.jpg).
   If a file is missing, a synthetic sample scene is drawn instead. */
const $=s=>document.querySelector(s),W=320,H=160,N=48;
const cv=$('#cv'),cx=cv.getContext('2d',{willReadFrequently:true});const DW=960,DH=540;cv.width=DW;cv.height=DH;const an=document.createElement('canvas');an.width=W;an.height=H;const ax=an.getContext('2d',{willReadFrequently:true});
const cl=v=>Math.max(0,Math.min(1,v)),mx=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),
hash=(x,y)=>{const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s)},
ramp=(st,v)=>{const t=cl(v)*(st.length-1),i=Math.min(st.length-2,Math.floor(t));return mx(st[i],st[i+1],t-i)};

/* ---------- Text (English) ---------- */
const T={en:{tag:'NASA Space Apps Challenge 2026 – hear Earth instead of just seeing it. Color and brightness are scanned left to right and played as music.',
pick:'Choose a visual',s_wildfire:'Wildfires',s_air:'Air quality',s_temp:'Temperature',s_ice:'Sea ice',s_cyclone:'Cyclones',s_ghg:'Greenhouse gases',s_up:'My own image',
upload:'Upload a NASA EIC image:',speed:'Speed',volume:'Volume',play:'▶ Play',pause:'⏸ Pause',
descH:'What the image shows (text description)',audH:'Pre-generated audio (made with Python)',rulesH:'How an image becomes sound',
r1:'The image is cut into 48 vertical slices and played from left to right.',
r2:'Warm colors (reddish) = higher pitch, cool colors (bluish) = lower pitch. Notes follow a pentatonic scale so it sounds pleasant.',
r3:'Brightness = loudness and the deep background tone.',
r4:'Strong color contrast inside a slice adds a small percussive tick.',
note:'Keyboard: press Space to play or pause.',
credit:'Image sources and credits: see SOURCES.md. Imagery: NASA. This project is not endorsed by NASA.',
sample:'(This is a synthetic sample scene for illustration, not real NASA data.)',
cors:'Could not analyze the image. Open the site from a local server (python -m http.server) or Netlify, not by double-clicking the file.',
l_play:'Playing…',l_stop:'Paused.',l_done:'Finished. Press Play to listen again.',l_need:'Choose an image with the button below first.',l_load:'Image loaded.',feel_ok:'Vibration is on. You will feel each slice of the melody.',feel_none:'This browser did not vibrate. Vibration works in Android Chrome on the website itself (not inside a preview window), with touch vibration on in phone settings.',feel_off:'Vibration is off.',err:'Could not read this file. Please choose a JPG or PNG image.',story_btn:'▶ Play the whole story',export_btn:'⬇ Export as WAV',speak_btn:'🔊 Describe aloud',feel_label:'Feel the melody (Android vibration)',sig_legend:'Teal: melody (middle band). Blue: bass (bottom band). Orange: shimmer (top band). White dots: sharp contrast. Red line: the slice playing now.',l_export:'Preparing the WAV file…',l_saved:'WAV file ready. Check your downloads.',l_cancel:'Download cancelled.',err_export:'This browser cannot export the melody. Try a recent Chrome, Edge, Firefox or Safari.',err_audio:'Audio is not available in this browser.',story_done:'Story finished. Choose any topic to explore it.',err:'Could not read this file. Please choose a JPG or PNG image.',
s1:'Sound summary: left to right the melody ',s2:'; loudness and depth ',up:'rises',down:'falls',same:'stays about the same',bu:'increase',bd:'fade',bs:'stay about the same'}};

/* ---------- Scenes (edit descriptions when you add real images) ---------- */
const S={
wildfire:{cap:{en:"Wildfires: each bar is one year of burned land. As the bars climb, so does the melody."},imgs:[{id:"wildfire-1",src:"images/wildfire-1.jpg",d:{en:"Bars show the acres burned by US wildfires each year from 1983 to 2025, from the National Interagency Fire Center. The tallest bars reach about 10 million acres."}},
{id:"wildfire-2",src:"images/wildfire-2.jpg",d:{en:"The Palisades wildfire near Los Angeles on 9 January 2025. Its black-carbon plume glows pale yellow over the fire and fades to orange and red as it drifts south-west over the Pacific. The panel on the left shows NASA's EIC fire-monitor readings."}}],
alt:{en:'Wildfire map'},
d:{en:'Bright orange-yellow dots on a dark background are active fires. Toward the right (later in time) the dots become denser.'},
px:(x,y)=>{const c=Math.max(0,Math.sin(x*.045+1)*Math.sin(y*.08+.5)),u=x/W,p=.01+.07*u*u+.05*c*u;
if(hash(x,y)<p)return mx([255,120,20],[255,230,120],hash(y,x));const g=12+10*Math.max(0,Math.sin(x*.03)*Math.sin(y*.05+1));return[g,g+4,g+10]}},
air:{cap:{en:"Air quality: red marks the highest pollution, mostly over busy urban and industrial regions. The scan follows geography, not time."},imgs:[{id:"air-1",src:"images/air-1.jpg",d:{en:"A world map of air pollution. Pale areas are low, yellow and orange are medium, and red marks the highest levels, mostly over busy industrial and urban regions such as the eastern United States, Europe, eastern China, Japan and Korea."}},
{id:"air-2",src:"images/air-2.jpg",d:{en:"Average nitrogen dioxide (NO2) over the north-eastern United States for March 2015 to 2019. Blue is low. The scale runs through orange and purple to black, and the darkest core sits over the New York area."}}],
alt:{en:'Air quality map'},
d:{en:'Green means clean air, yellow and red mean more pollution, purple means very high. Toward the right the polluted areas grow larger and darker.'},
px:(x,y)=>{const c=Math.max(0,Math.sin(x*.04+.5)*Math.sin(y*.06+1));
return ramp([[40,170,80],[240,210,60],[210,40,40],[110,30,140]],.15+.45*c*(.4+.9*x/W)+.08*Math.sin(x*.11-y*.07))}},
temp:{cap:{en:"Temperature: NASA's record starts in 1880, and 2023, 2024 and 2025 are its three warmest years."},imgs:[{id:"temp-1",src:"images/temp-1.jpg",d:{en:"NASA's global temperature map for 2023, shown as the difference from a baseline average. Dark red is much warmer, yellow slightly warmer and blue cooler. A timeline from 1880 to 2020 runs along the bottom."}},
{id:"temp-2",src:"images/temp-2.jpg",d:{en:"Average surface temperature for 2018 to 2022, compared with the 1951 to 1980 average. Deep red covers the Arctic and northern Eurasia, most of the rest is yellow, and only small patches of ocean and Antarctica are cooler."}}],
alt:{en:'Temperature map'},
d:{en:'Blue means relatively cool, red means warmer. It is warmest near the top and bottom edges (polar regions) and toward the right (later in time).'},
px:(x,y)=>{const l=Math.abs(y/H-.5)*2,n=Math.sin(x*.07+y*.11)*.1+Math.sin(x*.19-y*.05)*.07;
return ramp([[30,70,200],[238,236,225],[200,35,30]],.3+.3*l*l+n+x/W*.25)}},
ice:{cap:{en:"Sea ice: bright ice reflects sunlight, and its loss speeds up warming. The bells mark the ice; on a map the melody moves less than the loss."},imgs:[{id:"ice-1",src:"images/ice-1.jpg",d:{en:"The Arctic seen from above the North Pole in 2020: a white cap of sea ice over dark blue ocean, with Greenland on the right."}},
{id:"ice-2",src:"images/ice-2.jpg",d:{en:"The yearly Arctic sea-ice minimum (the smallest ice area each year) from 1979 to 2021, in millions of square kilometres. The red line falls from about 7 million in the early 1980s to about 3 to 4 million in recent years, with a low near 2012."}}],
alt:{en:'Sea ice'},
d:{en:'Left to right over time, the sea ice (white) shrinks and dark blue ocean takes its place.'},
px:(x,y)=>{const t=H*(.75-.5*x/W)+Math.sin(x*.12)*8+hash(x,y)*3;return y<t?[235,245,255]:mx([8,35,95],[20,70,140],y/H)}},
cyclone:{cap:{en:"Storms: the 1970 Bhola cyclone is the deadliest tropical cyclone on record, with 300,000 to 500,000 estimated deaths."},imgs:[{id:"cyclone-1",src:"images/cyclone-1.jpg",d:{en:"Hurricane Laura on 27 August 2020, near the US Gulf Coast. On the right, green and yellow show lighter rain and red shows the heaviest. The left half is shaded blue and purple."}}],
alt:{en:'Hurricane or cyclone from space'},
d:{en:'A hurricane or cyclone seen from space: spiral bands of cloud and rain wrap around a calmer central eye. Colors shift from deep ocean blue through white cloud to yellow and red where rain is heaviest.'},
px:(x,y)=>{const dx=x-W/2,dy=(y-H/2)*1.6,r=Math.hypot(dx,dy),th=Math.atan2(dy,dx),v=r<9?.05:cl((.5+.5*Math.sin(3*th+r*.11))*Math.exp(-r/85)*1.5+.05*hash(x,y));
return ramp([[10,30,70],[50,120,190],[240,240,250],[250,200,60],[220,50,40]],v)}},
ghg:{cap:{en:"Greenhouse gases: each year's bar is taller, and the staircase of notes rises with it."},imgs:[{id:"ghg-1",src:"images/ghg-1.jpg",crop:[0,.69],d:{en:"NOAA's Annual Greenhouse Gas Index, from 1980 onward. Stacked bars grow every year: carbon dioxide (red) at the base, then methane (purple), nitrous oxide (blue) and other gases (yellow). The donut chart shows carbon dioxide has the largest share of warming."}},
{id:"ghg-2",src:"images/ghg-2.jpg",d:{en:"Global atmospheric methane on 27 December 2017, shown as an orange haze around the globe. Deeper red patches mark higher methane, for example over the Arabian Peninsula and central Africa."}}],
alt:{en:'Greenhouse gas levels rising over time'},
d:{en:'Stacked bars show greenhouse gas levels rising year after year, with carbon dioxide in red at the base and methane and other gases stacked above. Each bar is taller than the one before.'},
px:(x,y)=>{const n=43,i=Math.floor(x/(W/n)),g=(x%(W/n))<(W/n)*.25,h=H*(.22+.7*Math.pow(i/(n-1),1.2));
if(g||H-y>h)return[14,22,34];const f=(H-y)/h;return f<.62?[205,45,45]:f<.82?[135,65,165]:f<.93?[60,125,205]:[240,150,50]}},
up:{alt:{en:'Uploaded image'},d:{en:'Your uploaded image. The music was generated from its colors and brightness.'}}};

/* ---------- State ---------- */
let L='en',cur='wildfire',vi=0,cols=[],stats={mw:0,mb:.5,mc:.1},tr={dw:0,db:0},fp='',tk=0,real=false,err=false,upImg=null,upUrl='',sigPos=-1,storyIdx=-1,storyTok=0,audioCtx=null,bus=null;
const STORY=['wildfire','air','temp','ice','cyclone','ghg'];
const t=k=>T[L][k];
function vk(){if(cur!=='up')return cur;const v=$('#voice').value;return v==='auto'?Analysis.autoKey(stats):v}
const voiceNow=()=>Engine.VOICES[vk()]||Engine.VOICES.up;
const tempoNow=()=>cur==='up'?Math.max(.7,Math.min(1.3,1.3-2*stats.mc)):1;
function sumText(){const f=(v,u,d,s)=>Math.abs(v)<.06?t(s):v>0?t(u):t(d);
 return t('s1')+f(tr.dw,'up','down','same')+t('s2')+(Math.abs(tr.db)<.06?t('bs'):tr.db>0?t('bu'):t('bd'))+'.'}

/* ---------- Audio: one AudioContext, one player ---------- */
function getCtx(){
 if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  audioCtx=new AC();bus=audioCtx.createGain();bus.gain.value=volNow();bus.connect(audioCtx.destination)}
 if(audioCtx.state==='suspended')audioCtx.resume();
 return audioCtx}
/* the sliders are read defensively: a bad value must never stop the player (NaN timing would silence it) */
const speedNow=()=>{const v=+$('#spd').value;return v>0&&v<=4?v:1};
const volNow=()=>{const v=+$('#vol').value;return v>=0&&v<=1?v:.6};
const player=Engine.createPlayer({ctx:getCtx,bus:()=>bus,speed:speedNow,onStep:showStep,onEnd:playbackEnded});
function setPlayLabel(){const b=$('#play');b.textContent=t(player.isPlaying?'pause':'play');b.setAttribute('aria-pressed',String(player.isPlaying))}
function togglePlay(){if(!cols.length)return;
 if(player.isPlaying){player.pause();$('#live').textContent=t('l_stop');setPlayLabel();return}
 if(!player.play(cols,voiceNow(),tempoNow())){$('#live').textContent=t('err_audio');return}
 $('#live').textContent=t('l_play');setPlayLabel()}
function stopPlayback(){player.stop();sigPos=-1;$('#ph').style.display='none';drawSig();setPlayLabel()}
/* ---------- Vibration (Android Chrome; the phone must allow it) ---------- */
let feelBlocked=false;   /* set when the browser refuses; stops repeated calls until the user ticks the box again */
function buzz(ms){
 if(!('vibrate' in navigator))return null;
 try{return !!navigator.vibrate(ms)}catch(e){return false}
}
function setFeelMsg(k){$('#feelmsg').textContent=k?t(k):''}
$('#feel').onchange=()=>{
 feelBlocked=false;
 if(!$('#feel').checked){setFeelMsg('feel_off');return}
 const ok=buzz(120);                       /* a test buzz, so the user knows at once whether it works */
 if(ok){setFeelMsg('feel_ok')}else{feelBlocked=true;setFeelMsg('feel_none')}
};
function showStep(i){sigPos=i;const ph=$('#ph');ph.style.left=(i/N*100)+'%';ph.style.display='block';drawSig();
 if($('#feel').checked&&!feelBlocked&&cols[i]){
  /* longer pulses (25 to 60 ms) so each slice can be felt; brighter slices pulse longer */
  if(!buzz(Math.round(25+35*cols[i].b))){feelBlocked=true;setFeelMsg('feel_none')}
 }}
function playbackEnded(){sigPos=-1;$('#ph').style.display='none';drawSig();
 if(storyIdx>=0){runStory(storyIdx+1,storyTok);return}
 $('#live').textContent=t('l_done');setPlayLabel()}

/* ---------- Story mode: the six topics, one after another ---------- */
function startStory(){getCtx();storyTok++;storyIdx=-1;runStory(0,storyTok)}
function stopStory(){storyTok++;storyIdx=-1}
function runStory(idx,tok){
 if(tok!==storyTok)return;
 if(idx>=STORY.length){stopStory();stopPlayback();$('#story').hidden=false;$('#story').textContent=t('story_done');return}
 storyIdx=idx;const k=STORY[idx];
 $('#story').hidden=false;$('#story').textContent=(idx+1)+' / '+STORY.length+' · '+S[k].cap.en;
 stopPlayback();
 selectTopic(k,0,true).then(ok=>{
  if(tok!==storyTok)return;
  if(!ok){runStory(idx+1,tok);return}
  if(!player.play(cols,voiceNow(),tempoNow())){stopStory();$('#live').textContent=t('err_audio')}
  setPlayLabel()})}
function userAction(){stopStory();$('#story').hidden=true;stopPlayback()}

/* ---------- Pictures and topics ---------- */
const sampleCache={};   /* each sample picture is computed once, then reused, so repeat clicks are instant */
function paint(k){if(!sampleCache[k]){const p=S[k].px,im=ax.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=p(x,y),i=(y*W+x)*4;im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=255}
 sampleCache[k]=im}
 ax.putImageData(sampleCache[k],0,0);cx.drawImage(an,0,0,DW,DH)}
function drawReal(im){ax.drawImage(im,0,0,W,H);
 const s=Math.min(DW/im.naturalWidth,DH/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;
 cx.fillStyle='#000';cx.fillRect(0,0,DW,DH);cx.drawImage(im,(DW-w)/2,(DH-h)/2,w,h)}
/* measure() reads the analysis canvas right after the current picture was drawn into it */
function measure(){let d;try{d=ax.getImageData(0,0,W,H).data}catch(e){err=true;return}
 err=false;
 const crop=(real&&cur!=='up'&&S[cur].imgs)?S[cur].imgs[vi].crop:null;
 const r=Analysis.analyze(d,crop||[0,1],cur==='up');cols=r.cols;stats=r.stats;
 const third=N/3|0,avg=a=>a.reduce((x,y)=>x+y,0)/a.length,f=k=>avg(cols.map(c=>c[k])).toFixed(2);
 tr={dw:avg(cols.slice(-third).map(c=>c.w))-avg(cols.slice(0,third).map(c=>c.w)),db:avg(cols.slice(-third).map(c=>c.b))-avg(cols.slice(0,third).map(c=>c.b))};
 fp='Measured colour (warm = high): top '+f('t')+' · middle '+f('w')+' · bottom '+f('o')+' · busyness '+stats.mc.toFixed(2)}
function vars(){const b=$('#vars');b.innerHTML='';const l=(cur!=='up'&&S[cur].imgs)||[];b.hidden=l.length<2;
 l.forEach((x,i)=>{const e=document.createElement('button');e.type='button';e.className='chip'+(i===vi?' on':'');e.textContent='Image '+(i+1);e.setAttribute('aria-pressed',String(i===vi));e.onclick=()=>{userAction();selectTopic(cur,i,true)};b.appendChild(e)})}
function loadAudio(id){const a=$('#aud');a.preload='metadata';
 a.onloadedmetadata=()=>{$('#audbox').hidden=false};a.onerror=()=>{$('#audbox').hidden=true};a.src='audio/'+id+'.wav'}
/* shows a NASA topic; resolves true when its real picture is measured, false on error or when superseded */
function selectTopic(k,v,withAudio){
 cur=k;vi=v;real=false;err=false;const my=++tk;
 $('#audbox').hidden=true;paint(k);measure();vars();ui();drawSig();
 const it=S[k].imgs[v];
 if(withAudio)loadAudio(it.id);
 return new Promise(res=>{const im=new Image();
  im.onload=()=>{if(my!==tk){res(false);return}drawReal(im);real=true;measure();vars();ui();drawSig();res(true)};
  im.onerror=()=>{if(my!==tk){res(false);return}err=true;ui();res(false)};
  im.src=it.src})}
function showUpload(){if(!upImg)return false;cur='up';vi=0;real=true;err=false;tk++;
 $('#audbox').hidden=true;drawReal(upImg);measure();vars();ui();drawSig();return true}

/* ---------- Signal view: the three layers and the playhead ---------- */
const sig=$('#sig'),sg=sig.getContext('2d');
function fitSig(){const d=Math.min(2,devicePixelRatio||1),w=sig.clientWidth||600,h=sig.clientHeight||110;
 sig.width=Math.round(w*d);sig.height=Math.round(h*d);sg.setTransform(d,0,0,d,0,0);drawSig()}
function drawSig(){const w=sig.clientWidth||600,h=sig.clientHeight||110;sg.clearRect(0,0,w,h);if(!cols.length)return;
 const x=i=>2+i/(N-1)*(w-4),y=v=>h-6-(h-12)*v;
 [['w','#4fd1c5'],['o','#7db4ff'],['t','#fb923c']].forEach(([k,col])=>{sg.beginPath();
  cols.forEach((c,i)=>{if(i)sg.lineTo(x(i),y(c[k]));else sg.moveTo(x(i),y(c[k]))});sg.strokeStyle=col;sg.lineWidth=2;sg.stroke()});
 sg.fillStyle='rgba(255,255,255,.75)';cols.forEach((c,i)=>{if(c.c>.6&&i%2===0)sg.fillRect(x(i)-1,h-3,2,2)});
 if(sigPos>=0){sg.fillStyle='#d9480f';sg.fillRect(x(sigPos)-1,0,2,h)}}

/* ---------- Text and controls ---------- */
function setLive(k){$('#live').textContent=t(k)}
function ui(){
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 setPlayLabel();
 cv.setAttribute('aria-label',S[cur].alt.en);
 const own=real&&cur!=='up'&&!!S[cur].imgs;
 $('#desc').textContent=(own?S[cur].imgs[vi].d.en:S[cur].d.en)+(!real&&cur!=='up'?' '+t('sample'):'')+(err?' '+t('cors'):'');
 $('#sum').textContent=sumText();
 $('#fp').textContent=fp;
 $('#vbox').hidden=cur!=='up';
 const v=vk();
 $('#snd').textContent='Sound design'+(cur==='up'&&$('#voice').value==='auto'?' (auto-picked: '+v+')':'')+': '+Engine.VOICES[v].nm;
 $('#export').disabled=!cols.length}

/* ---------- Export and speech ---------- */
async function saveFile(name,bytes,mime){
 if(window.claude&&claude.use){try{const d=await claude.use('downloads');if(d){await d.save({filename:name,data:bytes});return true}}catch(e){if(e&&e.code==='declined')return false}}
 const url=URL.createObjectURL(new Blob([bytes],{type:mime})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);return true}
async function exportWav(){if(!cols.length)return;const b=$('#export');b.disabled=true;setLive('l_export');
 try{const bytes=await Engine.renderOffline(cols,voiceNow(),tempoNow());
  const name=(cur==='up'?'my-image':cur+'-'+(vi+1))+'-spacesage.wav';
  setLive((await saveFile(name,bytes,'audio/wav'))?'l_saved':'l_cancel')}
 catch(e){setLive('err_export')}
 finally{b.disabled=false}}
function speak(){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance($('#desc').textContent+' '+$('#sum').textContent);u.lang='en-US';u.rate=.95;speechSynthesis.speak(u)}

/* ---------- Events ---------- */
$('#play').onclick=togglePlay;
$('#story-btn').onclick=()=>{userAction();startStory()};
$('#export').onclick=exportWav;
$('#speak').onclick=speak;
$('#vol').oninput=e=>{if(bus&&audioCtx)bus.gain.setTargetAtTime(volNow(),audioCtx.currentTime,.02)};
$('#voice').onchange=()=>{userAction();measure();ui();drawSig()};
document.querySelectorAll('input[name=sc]').forEach(r=>r.onchange=()=>{userAction();
 if(r.value==='up'){if(!showUpload()){setLive('l_need');$('#f').focus()}return}
 selectTopic(r.value,0,true)});
$('#f').onchange=e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;
 const url=URL.createObjectURL(fl),im=new Image();
 im.onload=()=>{if(upUrl)URL.revokeObjectURL(upUrl);upUrl=url;upImg=im;userAction();$('#rup').checked=true;showUpload();setLive('l_load')};
 im.onerror=()=>{URL.revokeObjectURL(url);setLive('err')};
 im.src=url};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!/^(BUTTON|INPUT|SELECT|TEXTAREA|A|SUMMARY)$/.test(e.target.tagName)){e.preventDefault();togglePlay()}});

/* ---------- Start ---------- */
$('#speak').hidden=!('speechSynthesis' in window);
/* the control appears only on a phone-like touch screen that can vibrate (a desktop never shows it) */
$('#feelbox').hidden=!('vibrate' in navigator)||!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
$('#export').hidden=!(window.OfflineAudioContext||window.webkitOfflineAudioContext);
ui();fitSig();addEventListener('resize',fitSig);
selectTopic('wildfire',0,false);
