(function motion(){
  "use strict";
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const hero=$(".hero"), scene=$(".theatre"), pause=$("#still"),track=$(".marquee");
  const progress=$(".reading-progress"),body=document.body;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mouse=matchMedia('(hover:hover) and (pointer:fine)');
  const courses=all('.course'),depths=all('.depth');
  track.append(track.firstElementChild.cloneNode(true));
  let stopped=false,visible=true,frame=0,lastPaint=0,startTime=0,t=0,last=0;
  let px=0,py=0,x=0,y=0,travel=0,away=0,focusTime=0;
  const running=()=>!stopped&&!reduced.matches;
  const canPlay=()=>running()&&visible&&!document.hidden&&!document.querySelector("dialog[open]");
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function header(){
    progress.style.transform=`scaleX(${clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1)})`;
    body.classList.toggle('scrolled',scrollY>10);
    travel=clamp(scrollY/(hero.offsetHeight||1),0,1);
  }
  header();
  let ticking=false;
  addEventListener("scroll",()=>{
    if(!ticking)requestAnimationFrame(()=>{header();ticking=false});
    ticking=true;
  },{passive:true});
  addEventListener("resize",header);
  // Вертикальная инерция для колеса мыши. Тачпад и сенсорный экран сохраняют системную прокрутку.
  let wheel=0,goal=0,position=0,lastTick=0;
  function cancelWheel(){cancelAnimationFrame(wheel);wheel=0}
  function easeWheel(now){
    if(!running()||document.querySelector('dialog[open]')){cancelWheel();return}
    const dt=clamp(now-lastTick,2,42);
    lastTick=now;
    position+=(goal-position)*(1-Math.exp(-dt/86));
    if(Math.abs(goal-position)<.7){position=goal;wheel=0}
    else wheel=requestAnimationFrame(easeWheel);
    window.scrollTo({top:position,behavior:"instant"});
  }
  addEventListener('wheel',e=>{
    if(!running()||!mouse.matches||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||!e.cancelable||
       e.deltaX||(!e.deltaMode&&Math.abs(e.deltaY)<75)||document.querySelector('dialog[open]')||
       e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(!wheel||Math.abs(scrollY-position)>4){goal=position=scrollY}
    const dy=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);
    const dest=clamp(goal+dy,0,document.documentElement.scrollHeight-innerHeight);
    if(!wheel&&Math.abs(dest-scrollY)<.5)return;
    e.preventDefault();goal=dest;
    if(!wheel){lastTick=performance.now();wheel=requestAnimationFrame(easeWheel)}
  },{passive:false});
  for(const name of ["pointerdown","touchstart","keydown","hashchange","click"])addEventListener(name,cancelWheel,{passive:true,capture:true});

  // Продукты находятся на разных планах. Каждый слой сдвигается от центра и наклоняется к курсору.
  hero.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse"||!running())return;
    const b=hero.getBoundingClientRect();
    px=2*(e.clientX-b.left)/b.width-1;
    py=2*(e.clientY-b.top)/b.height-1;
  });
  hero.addEventListener("pointerleave",()=>{px=py=0});
  document.addEventListener('pointermove',e=>{
    if(!running()||e.pointerType!=='mouse')return;
    const card=e.target.closest('.card,.features button');
    if(!card)return;
    const rect=card.getBoundingClientRect();
    const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
    card.style.setProperty('--tiltx',`${(0.5-v)*7}deg`);
    card.style.setProperty('--tilty',`${(u-.5)*8}deg`);
    card.style.setProperty('--light-x',`${100*u}%`);
    card.style.setProperty('--light-y',`${100*v}%`);
  },{passive:true});
  function parallax(dt){
    const damping=1-Math.exp(-dt/165);
    x+=(px-x)*damping;y+=(py-y)*damping;away+=(travel-away)*damping;
    for(let i=0;i<courses.length;i++){
      const index=Number(courses[i].dataset.place);
      const z=[12,-15,21,16,-12][index];
      const mobile=innerWidth<701;
      const dx=x*z*1.25,dy=y*z+away*z*(mobile?1.3:2.6);
      const depth=depths[i];
      depth.style.setProperty('--dx',dx.toFixed(2)+'px');depth.style.setProperty('--dy',dy.toFixed(2)+'px');
      depth.style.setProperty('--ry',(x*z*.20).toFixed(2)+'deg');depth.style.setProperty('--rx',(-y*z*.18).toFixed(2)+'deg');
    }
  }
  // Небольшой слой углей за тарелкой. Пульсация жара и подъём искр рассчитаны по времени.
  const canvas=$('#embers'),ctx=canvas.getContext("2d");
  const sparks=Array.from({length:64},()=>({u:Math.random(),v:Math.random(),phase:Math.random(),life:2+Math.random()*4,size:.45+Math.random()*1.65}));
  // Низкое разрешение у слоя пламени позволяет сгладить края при увеличении.
  const hotLayer=document.createElement("canvas");
  const w=hotLayer.width=148,h=hotLayer.height=92;
  const burner=hotLayer.getContext("2d");
  const heatPixels=burner?.createImageData(w,h);
  const grid=Float32Array.from({length:16384},()=>Math.random());
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y);
    let u=x-ix,v=y-iy;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const k=ix+iy*128;
    const a=grid[k&16383]*(1-u)+grid[(k+1)&16383]*u;
    const b=grid[(k+128)&16383]*(1-u)+grid[(k+129)&16383]*u;
    return a+(b-a)*v;
  }
  function furnace(time){
    if(!burner)return;
    const data=heatPixels.data;
    const clock=time*1.6;
    for(let j=0;j<h;j++){
      const v=j/h;
      const rise=v*4.5+clock;
      const curl=(.85-v)*1.5;
      for(let i=0;i<w;i++){
        const u=i/w;
        const swirl=noise(u*5+clock*.12,rise)*curl;
        const streak=u*14+swirl*2;
        const n=.68*noise(streak,rise)+.24*noise(streak*2.7,rise*2.1)+.08*noise(streak*6,rise*6);
        const dome=1-(u-.5)*(u-.5)*4;
        const edge=Math.max(0,1-Math.abs(v-.64)*1.85);
        const flux=clamp((edge*dome+n*.88-.86)*1.9,0,1);
        const k=(i+j*w)*4;
        data[k]=255;data[k+1]=44+134*flux;data[k+2]=7+25*flux;
        data[k+3]=flux*flux*222*clamp((1-v)*4,0,1);
      }
    }
    burner.putImageData(heatPixels,0,0);
    const grill=hero.dataset.theme==='adana';
    ctx.drawImage(hotLayer,grill?62:96,grill?-60:23,grill?696:638,480);
  }
  function paint(time){
    if(!ctx)return;
    ctx.clearRect(0,0,820,690);
    ctx.globalCompositeOperation="lighter";
    const hot=hero.dataset.theme==='adana'||hero.dataset.theme==='pide';
    if(hot){
      ctx.save();
      const f=ctx.createRadialGradient(420,354,5,420,354,267);
      f.addColorStop(0,'rgba(255,111,12,.64)');f.addColorStop(.71,'rgba(238,66,8,.24)');f.addColorStop(1,'rgba(147,50,5,0)');
      ctx.fillStyle=f;ctx.globalAlpha=.78+Math.sin(time*4)*.1;ctx.fillRect(100,25,630,610);ctx.restore();
      furnace(time);
    }
    ctx.lineCap="round";
    for(const s of sparks){
      const k=(time/s.life+s.phase)%1;
      const angle=Math.PI*2*s.u;
      const drift=40*k*Math.sin(5*k+angle);
      const ox=410+Math.cos(angle)*(156+95*s.v+92*k)+drift;
      const oy=420+140*Math.sin(angle)-k*(210+240*s.v);
      ctx.globalAlpha=Math.sin(k*Math.PI)**1.5*.92;
      ctx.strokeStyle=s.v>.5?"#ff8b29":"#ffcb71";
      ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+Math.cos(angle)*s.size,oy-s.size*1.9);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  // Пауза при ручном выборе, прокрутке за пределы витрины и открытии корзины.
  function tick(now){
    frame=0;if(!canPlay())return;
    const dt=clamp(now-last,0,60);last=now;t+=dt;
    if(Math.abs(px-x)+Math.abs(py-y)+Math.abs(travel-away)>.001||t-startTime<1000)parallax(dt);
    if(now-lastPaint>36){paint(t*.001);lastPaint=now}
    if(hero.querySelector('.hero-actions:hover,.course:hover,.transport:hover,:focus-visible'))focusTime=t;
    if(t-Math.max(startTime,focusTime)>10500){
      hero.dispatchEvent(new Event('advance'));startTime=t;
    }
    frame=requestAnimationFrame(tick);
  }
  function reevaluate(){
    if(frame)cancelAnimationFrame(frame);frame=0;
    const play=canPlay();
    body.classList.toggle("offstage",!play);
    if(play){last=performance.now();frame=requestAnimationFrame(tick)}
    else if(!running())paint(1.43);
  }
  function toggle(){
    body.classList.toggle("still",stopped);
    pause.setAttribute("aria-pressed",stopped);
    pause.title=stopped?'Включить анимацию':'Приостановить анимацию';
    pause.setAttribute("aria-label",pause.title);
    if(!running()){
      cancelWheel();
      document.getAnimations().filter(a=>a.id==="reveal").forEach(a=>a.finish());
    }
    startTime=t;reevaluate();
  }
  pause.onclick=()=>{stopped=!stopped;toggle()};
  reduced.addEventListener('change',toggle);
  hero.addEventListener("click",()=>startTime=t);
  hero.addEventListener("touchstart",()=>startTime=t,{passive:true});
  document.addEventListener("visibilitychange",reevaluate);
  const dialogs=new MutationObserver(reevaluate);
  all('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reevaluate()},{rootMargin:'70px'}).observe(hero);
  toggle();
  function reveal(el,delay,entry=false){
    if(!running())return;
    const k=entry?27:34;
    el.animate([{opacity:0,translate:`0 ${k}px`},{opacity:1,translate:'0 0'}],{
      duration:entry?820:660,delay,easing:"cubic-bezier(.2,.72,.23,1)",fill:'backwards',id:"reveal"
    });
  }
  if(!location.hash&&scrollY<20){
    all('.hero-copy > *').forEach((el,i)=>reveal(el,i*70,true));
    reveal(scene,110,true);
  }
  const watched=new WeakSet();
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      const top=target.getBoundingClientRect().top;
      if(top<0)continue;
      const cards=target.matches('.card,.features button');
      const col=cards?Math.floor(target.offsetLeft/(target.offsetWidth+6)):0;
      reveal(target,Math.min(3,col)*70);
    }
  },{rootMargin:'0px 0px 20px 0px'});
  function watch(){
    for(const el of all('.features button,.menu-cat .section-title,.card,.terms,.zone,.footer')){
      if(!watched.has(el)){observer.observe(el);watched.add(el)}
    }
  }
  document.addEventListener('menuready',watch);
  watch();
})();