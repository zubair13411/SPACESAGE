/* SPACESAGE analysis: measures a picture as 48 time slices, each split into three bands (top, middle, bottom).
   Pure functions, no DOM, so the same rules can be tested in Node and match python/analyze.py. */
const Analysis=(()=>{
const W=320,H=160,N=48;
const cl=v=>Math.max(0,Math.min(1,v));
/* d: RGBA pixels (W*H*4). crop: [start,end] share of the width. custom: true for your own picture. */
function analyze(d,crop=[0,1],custom=false){
 const cols=[];let S1=0,Q1=0,M1=0;
 for(let i=0;i<N;i++){
  const a=Math.floor((crop[0]+(crop[1]-crop[0])*i/N)*W),b=Math.max(a+1,Math.floor((crop[0]+(crop[1]-crop[0])*(i+1)/N)*W));
  const bw=[0,0,0],bl=[0,0,0],bc=[0,0,0];let s=0,q=0,n=0;
  for(let x=a;x<b;x++)for(let y=0;y<H;y++){
   const j=(y*W+x)*4,r=d[j],g=d[j+1],bb=d[j+2],Lm=(r*.3+g*.59+bb*.11)/255,k=y<H/3?0:y<2*H/3?1:2;
   bw[k]+=(r-bb)/255;bl[k]+=Lm;bc[k]++;s+=Lm;q+=Lm*Lm;n++}
  const m=s/n;
  cols.push({bw:bw.map((v,k)=>v/bc[k]),bl:bl.map((v,k)=>v/bc[k]),b:m,c:Math.sqrt(Math.max(0,q/n-m*m))});
  S1+=s;Q1+=q;M1+=n}
 const all=[];cols.forEach(c=>all.push(...c.bw));
 const lo=Math.min(...all),hi=Math.max(...all),sp=(hi-lo)||1;
 const nz=v=>custom?cl(.6*cl(.5+v*1.5)+.4*(v-lo)/sp):cl(.35*(.5+.5*v)+.65*(v-lo)/sp);
 cols.forEach(c=>{c.t=nz(c.bw[0]);c.w=nz(c.bw[1]);c.o=nz(c.bw[2]);c.tl=c.bl[0];c.ol=c.bl[2]});
 const cs=cols.map(c=>c.c),cmn=Math.min(...cs),cmx=Math.max(...cs);
 cols.forEach(c=>{c.c=(c.c-cmn)/((cmx-cmn)||1)});
 const mean=S1/M1,sd=Math.sqrt(Math.max(0,Q1/M1-mean*mean));
 return{cols,stats:{mw:all.reduce((x,y)=>x+y,0)/all.length,mb:mean,mc:cl(sd/.3)}};
}
/* the automatic voice for your own picture (same thresholds as python/analyze.py) */
function autoKey(s){if(s.mw>.12&&s.mb<.5)return'wildfire';if(s.mw<-.05&&s.mb>.55)return'ice';if(s.mw<-.05)return'cyclone';if(s.mw>.06)return'temp';return s.mc>.2?'ghg':'air'}
return{W,H,N,cl,analyze,autoKey};
})();
