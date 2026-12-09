/* SPACESAGE site behaviour: theme, animated navigation, reveal on scroll,
   hero wave (paused when off screen or when reduced motion is on), download button. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* theme */
$('#theme').addEventListener('click',()=>{const dark=matchMedia('(prefers-color-scheme: dark)').matches;
 const now=root.dataset.theme||(dark?'dark':'light');root.dataset.theme=now==='dark'?'light':'dark';draw()});

/* scroll progress and sticky header */
const bar=$('#bar'),nav=$('.nav');
function onScroll(){const p=root.scrollTop/((root.scrollHeight-root.clientHeight)||1);
 bar.style.transform='scaleX('+p+')';nav.classList.toggle('on',root.scrollTop>10)}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* animated navigation indicator and scroll spy */
const links=$$('#menu a'),ind=$('#ind');let active=null;
function mark(a){active=a;links.forEach(l=>{const on=l===a;l.classList.toggle('act',on);
 if(on)l.setAttribute('aria-current','true');else l.removeAttribute('aria-current')});
 if(a&&innerWidth>820){ind.style.width=a.offsetWidth+'px';ind.style.transform='translateX('+a.offsetLeft+'px)';ind.style.opacity=1}
 else ind.style.opacity=0}
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const l=links.find(x=>x.hash==='#'+e.target.id);if(l)mark(l)}}),{rootMargin:'-45% 0px -50% 0px'});
$$('main section[id]').forEach(s=>spy.observe(s));
addEventListener('scroll',()=>{if(scrollY<200)mark(null)},{passive:true});
addEventListener('resize',()=>mark(active));

/* mobile menu */
const burger=$('#burger'),menu=$('#menu');
const closeMenu=()=>{menu.classList.remove('open');burger.setAttribute('aria-expanded','false')};
burger.addEventListener('click',()=>{const open=menu.classList.toggle('open');burger.setAttribute('aria-expanded',String(open))});
links.forEach(l=>l.addEventListener('click',closeMenu));
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

/* reveal on scroll */
const rv=$$('.rv');
if('IntersectionObserver' in window&&!rm){const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');o.unobserve(e.target)}}),{threshold:.12});rv.forEach(e=>o.observe(e))}
else rv.forEach(e=>e.classList.add('seen'));

/* hero wave: decorative, runs only while it is on screen */
const c=$('#wave'),g=c.getContext('2d');let w=0,h=0,t=0,raf=0,visible=true;
const colour=v=>getComputedStyle(root).getPropertyValue(v).trim()||'#00807d';
function fit(){const d=Math.min(2,devicePixelRatio||1);w=c.clientWidth;h=c.clientHeight;c.width=Math.max(1,w*d);c.height=Math.max(1,h*d);g.setTransform(d,0,0,d,0,0)}
function draw(){g.clearRect(0,0,w,h);
 [[colour('--ac'),.55,.9,.012],[colour('--hot'),.4,1.3,.017],[colour('--ac2'),.3,.6,.009]].forEach(([col,al,sp,f],i)=>{
  g.beginPath();for(let x=0;x<=w;x+=6){const y=h*.55+Math.sin(x*f+t*sp+i*2)*h*.14*(1+Math.sin(x*.004+t*.3)*.6);x?g.lineTo(x,y):g.moveTo(x,y)}
  g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=2.2;g.stroke()});
 g.globalAlpha=1;t+=.02}
function frame(){raf=0;draw();if(visible&&!document.hidden&&!rm)raf=requestAnimationFrame(frame)}
function play(){if(!raf&&!rm&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
function pause(){if(raf)cancelAnimationFrame(raf);raf=0}
new IntersectionObserver(es=>{visible=es[0].isIntersecting;visible?play():pause()},{threshold:0}).observe(c);
document.addEventListener('visibilitychange',()=>{document.hidden?pause():play()});
addEventListener('resize',()=>{fit();draw()});
fit();draw();play();

/* footer logo: pause its orbit when reduced motion is on */
document.querySelectorAll('.lockup').forEach(l=>{if(rm&&l.pauseAnimations)l.pauseAnimations()});

/* download button: ZIP inside the preview, or the GitHub repo once REPO is set */
const REPO='';   /* e.g. 'https://github.com/<user>/spacesage' - set after you publish */
const SITE='https://spacesage.netlify.app';
const dl=$('#dl'),gh=$('#gh'),msg=$('#dlmsg'),box=$('#get');
const b64=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
if(window.__ZIP){dl.hidden=false;dl.addEventListener('click',async e=>{e.preventDefault();
 try{const d=window.claude&&await claude.use('downloads');
  if(!d){msg.textContent='Download is not available in this view. Use the ZIP file attached in the chat.';return}
  await d.save({filename:'spacesage.zip',data:b64(window.__ZIP)});msg.textContent='Download started. Thank you!'}
 catch(x){msg.textContent=x&&x.code==='declined'?'Download cancelled.':'Download is unavailable in this view.'}})}
else if(REPO){dl.hidden=false;dl.href=REPO+'/archive/refs/heads/main.zip';gh.hidden=false;gh.href=REPO}
else box.hidden=true;
})();
