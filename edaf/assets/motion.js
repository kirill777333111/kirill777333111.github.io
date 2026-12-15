(function motion(){
  "use strict";
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const hero=$(".hero"), scene=$(".theatre"), pause=$("#still"),track=$(".marquee");
  const progress=$(".reading-progress"),body=document.body;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const courses=all('.course'),depths=all('.depth');
  const stoppedKey='emek-motion-v4';
  const query=new URLSearchParams(location.search);
  let pref=query.get('motion');
  if(pref!=='on'&&pref!=='off'){
    try{pref=localStorage.getItem(stoppedKey)}catch{}
  }
  let stopped=pref==='off'||(pref!=='on'&&reduced.matches);
  let visible=true,frame=0,lastPaint=-100,last=0,t=0,startTime=0;
  let px=0,py=0,x=0,y=0,travel=0,away=0,flash=0;
  const running=()=>!stopped;
  const canPlay=()=>running()&&visible&&!document.hidden&&!document.querySelector("dialog[open]");
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const root=document.documentElement;
  const strip=$('.flavours');
  const topLink=$('.back-top');
  let oldY=scrollY,stamp=performance.now(),speed=0,loop=0,span=1,stripVisible=true,offset=0,at=0;
  function fitStrip(){
    span=parseFloat(getComputedStyle(track.firstElementChild).width);
    if(!span){span=1;return}
    const copies=clamp(Math.ceil(strip.clientWidth/span)+1,2,12);
    while(track.childElementCount<copies)track.append(track.firstElementChild.cloneNode(true));
    while(track.childElementCount>copies)track.lastElementChild.remove();
    offset%=span;
  }
  fitStrip();
  new ResizeObserver(fitStrip).observe(track.firstElementChild);
  function ribbon(now){
    const dt=clamp(now-at,0,66);at=now;
    speed*=Math.exp(-dt/310);
    offset=(offset+(innerWidth<=700?66:103)*(1+speed)*dt/1000)%span;
    track.style.transform='translate3d('+(-offset).toFixed(2)+'px,0,0)';
    loop=requestAnimationFrame(ribbon);
  }
  function playRibbon(){
    cancelAnimationFrame(loop);
    if(!stripVisible||stopped||document.hidden||document.querySelector('dialog[open]'))return;
    at=performance.now();loop=requestAnimationFrame(ribbon);
  }
  new IntersectionObserver(([e])=>{stripVisible=e.isIntersecting;playRibbon()},{rootMargin:'96px'}).observe(strip);
  function header(){
    const now=performance.now(),sy=Math.max(0,scrollY);
    const v=Math.abs(sy-oldY)/Math.max(4,now-stamp);
    speed=Math.max(speed,Math.min(v*1.3,2.4));
    oldY=sy;stamp=now;
    const maxY=Math.max(1,root.scrollHeight-innerHeight);
    travel=clamp(sy/(hero.offsetHeight||1),0,1);
    body.classList.toggle('scrolled',sy>10);
    topLink.hidden=sy<innerHeight*1.2;
    progress.style.transform='scaleX('+clamp(sy/maxY,0,1)+')';
  }
  header();
  let ticking=false;
  addEventListener("scroll",()=>{
    if(!ticking)requestAnimationFrame(()=>{header();ticking=false});
    ticking=true;
  },{passive:true});
  addEventListener("resize",()=>{header();fitStrip();cancelWheel()});
  // Две ступени сглаживания. Импульсы накапливаются, смена направления сразу гасит старый ход.
  let wheel=0,goal=0,position=0,lead=0,lastTick=0,direction=0,previousWheel=-100,precise=false;
  const limit=()=>Math.max(0,root.scrollHeight-innerHeight);
  function cancelWheel(){cancelAnimationFrame(wheel);wheel=0;direction=0}
  function easeWheel(now){
    if(stopped||document.hidden||document.querySelector('dialog[open]')||Math.abs(scrollY-position)>3){cancelWheel();return}
    const dt=clamp(now-lastTick,0,48);
    lastTick=now;
    lead+=(goal-lead)*(1-Math.exp(-dt/(precise?23:68)));
    position+=(lead-position)*(1-Math.exp(-dt/(precise?68:181)));
    if(Math.abs(goal-position)<.55){position=goal;cancelWheel()}
    else wheel=requestAnimationFrame(easeWheel);
    window.scrollTo({top:position,behavior:"instant"});
  }
  addEventListener('wheel',e=>{
    if(stopped||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||!e.cancelable||!e.deltaY||
       Math.abs(e.deltaX)>=Math.abs(e.deltaY)||document.querySelector('dialog[open]')||
       e.target.closest('input,textarea,select,[contenteditable],dialog,[data-native-scroll]')){
      cancelWheel();return;
    }
    const now=performance.now();
    if(wheel&&!direction)cancelWheel();
    const dy=e.deltaY*(e.deltaMode===1?36:e.deltaMode===2?innerHeight:1);
    if(!wheel||direction!==Math.sign(dy)||Math.abs(scrollY-position)>3)goal=lead=position=scrollY;
    precise=!e.deltaMode&&Math.abs(dy)<50&&now-previousWheel<40;
    previousWheel=now;
    direction=Math.sign(dy);
    const end=limit();
    const dest=clamp(goal+dy,0,end);
    if(!wheel&&Math.abs(dest-scrollY)<.01)return;
    e.preventDefault();
    goal=clamp(dest,Math.max(0,scrollY-innerHeight*2.7),scrollY+innerHeight*2.7);
    if(!wheel){lastTick=now;wheel=requestAnimationFrame(easeWheel)}
  },{passive:false});
  for(const name of ["pointerdown","touchstart","keydown","hashchange","click"])addEventListener(name,cancelWheel,{passive:true,capture:true});
  window.addEventListener('blur',cancelWheel);
  window.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||stopped)return;
    const dest=document.getElementById(a.hash.slice(1));
    if(!dest)return;
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    const pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0;
    const gap=parseFloat(getComputedStyle(dest).scrollMarginTop)||0;
    const y=a.hash==='#top'?0:dest.getBoundingClientRect().top+scrollY-pad-gap;
    const from=scrollY,to=clamp(y,0,limit()),len=to-from;
    if(Math.abs(len)<2)return;
    if(e.detail===0){dest.tabIndex=-1;dest.focus({preventScroll:true})}
    const start=performance.now(),ms=clamp(390+Math.sqrt(Math.abs(len))*11,400,1150);
    const animate=now=>{
      const u=clamp((now-start)/ms,0,1);
      const f=u<.5?4*u*u*u:1-Math.pow(2-2*u,3)/2;
      position=from+len*f;
      window.scrollTo({top:position,behavior:'instant'});
      if(u<1)wheel=requestAnimationFrame(animate);else cancelWheel();
    };
    position=scrollY;wheel=requestAnimationFrame(animate);
  });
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
    scene.style.setProperty('--shift',(-x*16).toFixed(2)+'px');
    scene.style.setProperty('--lift',(-y*14+away*28).toFixed(2)+'px');
    for(let i=0;i<courses.length;i++){
      const index=Number(courses[i].dataset.place);
      const z=[16,-24,24,20,-21][index];
      const mobile=innerWidth<701;
      const dx=x*z*1.44,dy=y*z*.92+away*z*(mobile ? .86:1.55);
      const depth=depths[i];
      depth.style.setProperty('--dx',dx.toFixed(2)+'px');depth.style.setProperty('--dy',dy.toFixed(2)+'px');
      depth.style.setProperty('--ry',(x*z*.20).toFixed(2)+'deg');depth.style.setProperty('--rx',(-y*z*.18).toFixed(2)+'deg');
    }
  }
  // Небольшой слой углей за тарелкой. Пульсация жара и подъём искр рассчитаны по времени.
  const canvas=$('#embers'),ctx=canvas.getContext("2d");
  const sparks=Array.from({length:92},()=>({u:Math.random(),v:Math.random(),phase:Math.random(),life:2+Math.random()*4,size:.45+Math.random()*1.65}));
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
    const clock=time*2.15;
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
    const breath=14*Math.sin(time*2.35)+8*Math.sin(time*5.4)+42*flash;
    ctx.drawImage(hotLayer,grill?37:80,(grill?-93:-12)-breath,grill?746:666,495+breath);
    ctx.save();
    ctx.globalAlpha=.44;
    ctx.drawImage(hotLayer,35,135-breath*.4,728,460);
    ctx.restore();
  }
  function paint(time){
    if(!ctx)return;
    ctx.clearRect(0,0,820,690);
    ctx.globalCompositeOperation="lighter";
    flash*=.91;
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
      ctx.globalAlpha=Math.min(1,Math.sin(k*Math.PI)**1.5*(.86+flash));
      ctx.strokeStyle=s.v>.5?"#ff8b29":"#ffcb71";
      ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+Math.cos(angle)*s.size,oy-s.size*(2.2+5*flash));ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  const dotBar=$('.dots');
  let active=hero.dataset.theme;
  const hover=matchMedia('(hover:hover) and (pointer:fine)');
  const pausedOnItem=()=>hero.querySelector(':focus-visible')||(hover.matches&&hero.querySelector('.hero-actions:hover,.course:hover,.transport:hover'));
  let elapsed=0;
  function reset(){
    startTime=t;elapsed=0;
    dotBar.style.setProperty('--elapsed','0%');
  }
  function tick(now){
    frame=0;if(!canPlay())return;
    const dt=clamp(now-last,0,64);last=now;t+=dt;
    if(Math.abs(px-x)+Math.abs(py-y)+Math.abs(travel-away)>.001||t-startTime<1400)parallax(dt);
    if(now-lastPaint>32){
      paint(t*.001);lastPaint=now;
      dotBar.style.setProperty('--elapsed',Math.min(100,elapsed/79)+'%');
    }
    if(!pausedOnItem())elapsed+=dt;
    if(elapsed>=7900){hero.dispatchEvent(new Event('advance'));reset()}
    frame=requestAnimationFrame(tick);
  }
  function reevaluate(){
    if(frame)cancelAnimationFrame(frame);frame=0;
    const play=canPlay();
    body.classList.toggle("offstage",!play);
    if(play){last=performance.now();frame=requestAnimationFrame(tick)}
    else if(stopped)paint(1.43);
    playRibbon();
    if(document.hidden||document.querySelector('dialog[open]'))cancelWheel();
  }
  function toggle(){
    root.dataset.motion=stopped?'off':'on';
    body.classList.toggle("still",stopped);
    pause.setAttribute("aria-pressed",stopped);
    pause.title=stopped?'Включить анимацию и плавную прокрутку':'Приостановить анимацию и плавную прокрутку';
    pause.setAttribute("aria-label",pause.title);
    pause.querySelector('span').innerHTML=stopped?'Включить<span class="wide"> эффекты</span>':'Пауза';
    if(stopped){
      cancelWheel();
      document.getAnimations().filter(a=>a.id==="reveal").forEach(a=>a.finish());
    }
    reevaluate();
  }
  pause.onclick=()=>{
    stopped=!stopped;pref=stopped?'off':'on';
    try{localStorage.setItem(stoppedKey,pref)}catch{}
    if(query.has('motion')){
      query.delete('motion');
      history.replaceState(null,'',location.pathname+(query.size?'?'+query:'')+location.hash);
    }
    toggle();
  };
  reduced.addEventListener('change',()=>{if(!pref){stopped=reduced.matches;toggle()}});
  hero.addEventListener('click',e=>{if(!e.target.closest('#still'))reset()});
  hero.addEventListener('touchstart',reset,{passive:true});
  new MutationObserver(()=>{
    if(active===hero.dataset.theme)return;
    active=hero.dataset.theme;reset();flash=1;
    if(stopped){paint(1.43);return}
    const opts={duration:770,easing:'cubic-bezier(.15,.7,.25,1)',id:'reveal',fill:'backwards'};
    for(const [i,el] of all('#heroName span,#heroName em,#heroText,.hero .eyebrow').entries()){
      el.getAnimations().filter(a=>a.id==='reveal').forEach(a=>a.cancel());
      el.animate([{opacity:0,translate:'0 25px',clipPath:'inset(0 0 90% 0)'},{opacity:1,translate:'0 0',clipPath:'inset(0 0 -12% 0)'}],{...opts,delay:(i%3)*80});
    }
    $('.heat').animate([{scale:'.84',opacity:.6},{scale:'1.14',opacity:1,offset:.46},{scale:'1',opacity:1}],{...opts,duration:1160});
  }).observe(hero,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener("visibilitychange",reevaluate);
  const dialogs=new MutationObserver(reevaluate);
  all('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reevaluate()},{rootMargin:'70px'}).observe(hero);
  toggle();
  // Короткое подтверждение именно у нажатой кнопки и у корзины.
  document.addEventListener('click',e=>{
    if(stopped)return;
    const button=e.target.closest('[data-add],[data-inc],[data-save]');
    if(!button)return;
    const host=button.closest('[data-buy],.save');
    const bag=button.hasAttribute('data-save')?$('.fav-toggle'):$('.cart-btn');
    const pop=el=>el?.animate([{scale:'.85'},{scale:'1.12',offset:.45},{scale:'1'}],{duration:380,easing:'ease-out',id:'reveal'});
    pop(host);pop(bag);
    const card=button.closest('.card');
    if(!card||!button.hasAttribute('data-add')||innerWidth<701)return;
    const rect=button.getBoundingClientRect(),to=bag.getBoundingClientRect();
    const chip=document.createElement('span');
    chip.className='order-chip';
    chip.append(card.querySelector('.dish-photo').cloneNode());
    body.append(chip);
    const x=rect.left+rect.width/2-26,y=rect.top-22;
    const dx=to.left+to.width/2-26,dy=to.top+to.height/2-26;
    const path=[];
    for(let i=0;i<=18;i++){
      const u=i/18;
      path.push({transform:'translate3d('+(x+(dx-x)*u)+'px,'+(y+(dy-y)*u-95*Math.sin(Math.PI*u))+'px,0) scale('+(1-.72*u)+')',opacity:Math.min(1,u*7,(1-u)*7)});
    }
    chip.animate(path,{duration:640,easing:'cubic-bezier(.26,.65,.38,1)',id:'reveal'}).onfinish=()=>chip.remove();
  },true);
  function reveal(el,delay,entry=false){
    if(!running())return;
    const k=entry?34:44;
    el.animate([{opacity:0,translate:`0 ${k}px`},{opacity:1,translate:'0 0'}],{
      duration:entry?880:790,delay,easing:"cubic-bezier(.2,.72,.23,1)",fill:'backwards',id:"reveal"
    });
  }
  if(!location.hash&&scrollY<20){
    all('.hero-copy > *').forEach((el,i)=>reveal(el,i*70,true));
    reveal(scene,40,true);
    if(running())courses.forEach((c,i)=>{
      const sign=i===3||i===4?-1:1;
      c.animate([{opacity:0,translate:(sign*(i?58:14))+'px '+(i%2?-58:64)+'px',scale:i?'.62':'.86',rotate:sign*12+'deg'},
                 {opacity:1,translate:'0 0',scale:'1',rotate:'0deg'}],
                {duration:1050,delay:i*73,easing:'cubic-bezier(.15,.72,.24,1)',fill:'backwards',id:'reveal'});
    });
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
      reveal(target,Math.min(3,col)*85);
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