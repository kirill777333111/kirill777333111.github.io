/* Миниатюры зимней Москвы. Единица расстояния в кадре равна ширине модели.
   Для каждой стороны улицы задан собственный непрерывный путь. */
(()=>{
  'use strict';
  const base='assets/delivery/';
  const mod=(a,m)=>(a%m+m)%m;
  const profiles={
    // Скорость в м/с, размер ортографического кадра и пройденный путь за цикл.
    step:[1.46,2.06,1.4],coat:[1.54,2.06,1.4],friends:[1.23,2.51,1.4],
    bike:[4.55,2.23,4*Math.PI*.347],moped:[6.5,2.17,2*Math.PI*.268],
    van:[7.1,4.42,2*Math.PI*.356],rover:[1.18,1.89,2*Math.PI*.177]
  };
  const views=[
    ['bike','step',.23,.74],['coat','van',.79,.27],
    ['moped','rover',.30,.72],['friends','bike',.74,.22],
    ['rover','coat',.24,.62],['friends','moped',.8,.29]
  ];
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const active=new Set(),records=new Map();
  let tick=0,last=0;
  const paused=()=>document.hidden||document.body.classList.contains('still')||
    document.documentElement.dataset.motion==='off'||!!document.querySelector('dialog[open]');
  function request(){
    if(!tick&&active.size&&!paused())tick=requestAnimationFrame(loop);
  }
  function loop(now){
    tick=0;
    if(paused()||!active.size){last=0;return}
    const dt=last?Math.min(.060,(now-last)/1000):0;
    last=now;
    for(const node of active)records.get(node)?.draw(dt);
    request();
  }
  const inView=new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.classList.toggle('resting',!entry.isIntersecting);
      if(entry.isIntersecting&&records.has(entry.target))active.add(entry.target);
      else active.delete(entry.target);
    }
    request();
  },{rootMargin:'60px'});
  const resize=new ResizeObserver(entries=>{
    for(const {target,contentRect:r} of entries)records.get(target)?.size(r.width,r.height);
  });
  function mount(el,record){
    records.set(el,record);resize.observe(el);inView.observe(el);
    record.size(el.clientWidth,el.clientHeight);
  }
  function sync(){
    if(paused()){cancelAnimationFrame(tick);last=tick=0}
    else request();
  }
  const changed=new MutationObserver(sync);
  changed.observe(document.body,{attributes:true,attributeFilter:['class']});
  changed.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  document.querySelectorAll('dialog').forEach(el=>changed.observe(el,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',sync);
  function street(el,index){
    const params=views[index%views.length];
    const crossing=index%2===0;
    const signal=document.createElement('span');
    signal.className='signal';
    signal.innerHTML='<i></i><i></i><i></i>';
    el.classList.toggle('junction',crossing);
    if(crossing)el.append(signal);
    const actors=params.slice(0,2).map((kind,lane)=>{
      const trip=document.createElement('div'),actor=document.createElement('i');
      trip.className='trip road-user track-'+lane+' '+kind;
      trip.dataset.vehicle=kind;
      actor.className='actor';
      actor.style.backgroundImage='url('+base+'move-'+kind+'.webp?v=parallel1)';
      trip.append(actor);
      el.appendChild(trip);
      const [mps,metres,cycle]=profiles[kind];
      const wheels=['bike','van','moped','rover'].includes(kind);
      return {actor,trip,lane,mps,metres,cycle,wheels,last:-1,
        direction:lane===0?-1:1,step:params[lane+2]*cycle,
        progress:lane===0?1-params[2]:params[3],speed:mps};
    });
    let time=index*2.7,w=0,h=0,lightX=0;
    const draw=dt=>{
      if(!w||!h)return;
      time+=dt;
      const t=mod(time,11.8);
      const status=t<7.4?'go':t<8.4?'amber':'stop';
      if(crossing&&signal.dataset.state!==status)signal.dataset.state=status;
      for(const m of actors){
        const {trip,direction,mps,metres,cycle,extent,ratio}=m;
        const span=w+extent+6;
        let position=m.progress*span;
        // Торможение до перехода, затем мягкий разгон. Педали и колёса
        // останавливаются вместе с транспортом, так как кадр зависит от пути.
        let limit=mps;
        const brake=4.2;
        const stop=(direction>0?lightX:w-lightX)-22;
        const gap=(stop-position)/ratio;
        if(status==='go'||gap<-.002)m.braking=false;
        if(crossing&&m.wheels&&status!=='go'&&gap>=-0.002){
          if(!m.braking && (status==='stop'||gap>m.speed*m.speed/(2*brake)))m.braking=true;
          if(m.braking)limit=Math.min(mps,Math.sqrt(2*brake*Math.max(0,gap)));
        }
        m.speed=clamp(limit,Math.max(0,m.speed-brake*dt),m.speed+2.55*dt);
        let move=m.speed*dt;
        if(limit<mps&&gap>=-.002&&move>=gap){move=Math.max(0,gap);m.speed=0}
        position=mod(position+move*ratio,span);
        m.progress=position/span;
        m.step=mod(m.step+move,cycle);
        const frame=Math.floor(16*m.step/cycle)%16;
        if(frame!==m.last){
          m.actor.style.backgroundPosition=(frame%4*100/3)+'% '+(Math.floor(frame/4)*100/3)+'%';
          m.last=frame;
        }
        const x=direction>0?position-extent-3:w+3-position;
        trip.style.transform='translate3d('+x.toFixed(2)+'px,0,0)';
      }
    };
    mount(el,{draw,size(width,height){
      if(!width||!height)return;
      w=width;h=height;
      lightX=.57*width;
      for(const m of actors){
        m.extent=Math.floor((height-16)/2);
        m.ratio=m.extent/m.metres;
        m.trip.style.width=m.trip.style.height=m.extent+'px';
        m.trip.style.top=(m.lane?h-m.extent-2:2)+'px';
      }
      draw(0);
    }});
  }
  function redraw(){
    for(const el of records.keys()){
      if(!el.isConnected){
        inView.unobserve(el);resize.unobserve(el);records.delete(el);active.delete(el);
      }
    }
    document.querySelectorAll('.street').forEach((el,i)=>{if(!records.has(el))street(el,i)});
  }
  document.addEventListener('menuready',redraw);
  if(document.querySelector('.menu-cat'))redraw();
  // Вода Босфора. Передний и дальний фарватеры имеют разный масштаб.
  const sea=document.querySelector('.harbour');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  sea.append(canvas);
  const ships=[
    {name:'gulet',box:[9,8,662,425],depth:.722,max:.257,ratio:.158,dir:-1,offset:.46},
    {name:'vapur',box:[9,103,662,251],depth:.932,max:.438,ratio:.270,dir:1,offset:.222},
    {name:'yali',box:[5,76,671,286],depth:.908,max:.30,ratio:.192,dir:1,offset:.722}
  ];
  let elapsed=0,passed=0,width=0,height=0,origin=0;
  function paintShip(ship,j){
    const {pic,box,depth,max,ratio,dir,offset}=ship;
    if(!pic?.naturalWidth)return;
    const sw=Math.min(width*ratio,height*max),sh=sw*box[3]/box[2];
    const t=elapsed,unit=Math.min(height*.438,width*.27);
    // Паром с яхтой держат половину оборота дистанции даже после изменения размера.
    const extra=unit*1.14;
    const progress=mod(offset+t*height*(dir>0?.067:-.038)/(width+extra),1);
    const x=progress*(width+extra)-extra/2;
    if(x<-sw||x>width+sw)return;
    const y=height*depth-origin+Math.sin(1.47*t+j*2)*sh*.012;
    const angle=Math.sin(.88*t+j*3)*.008;
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    const contact=ctx.createRadialGradient(0,0,0,0,0,sw*.54);
    contact.addColorStop(0,'rgba(0,12,32,.75)');contact.addColorStop(1,'rgba(0,16,38,0)');
    ctx.save();ctx.scale(1,.086);ctx.fillStyle=contact;
    ctx.fillRect(-sw*.57,-sw*.55,sw*1.16,sw*1.15);ctx.restore();
    // Отражение берёт оттенки самого судна и разбивается рябью по мере удаления.
    const length=sh*.41;
    for(let i=0;i<length;i+=1){
      const k=i/length,ripple=Math.sin(i*3.1+t*2.7+j)+Math.sin(i*.72-t*2.1);
      const sy=box[1]+box[3]*(.98-k*.80);
      ctx.globalAlpha=(1-k)*(.38+.105*Math.cos(i*3.83+t*3));
      ctx.drawImage(pic,box[0],sy,box[2],Math.max(1,box[3]/length),-sw*.5+ripple*(.56+k*2.3),i,sw,1.15);
    }
    ctx.globalAlpha=1;
    // Расходящийся за кормой след из бликов, без повторяющейся текстуры.
    const wake=dir>0?.50:.23;
    for(let i=0;i<54;i++){
      const life=mod(t*.41+i*.618,1);
      const px=-sw*(.42+wake*life),py=sw*(.004+Math.sin(i*13.72)*(.012+life*.033));
      const size=sw*.022*(1+life)*(.5+.32*Math.sin(i*9.3+t));
      ctx.fillStyle=i%6?'#9ac7d3':'#ffce87';
      ctx.globalAlpha=(1-life)*(.18+.13*Math.cos(i*4.8-t*3));
      ctx.beginPath();ctx.ellipse(px,py,size,Math.max(.3,size*.16),0,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;ctx.rotate(angle);
    ctx.drawImage(pic,...box,-sw*.5,-sh,sw,sh);
    ctx.restore();
  }
  function harbour(dt){
    if(!width||!height)return;
    elapsed+=dt;passed+=dt;
    if(dt&&passed<1/30-.001)return;
    passed=0;
    ctx.clearRect(0,0,width,height-origin);
    ships.forEach(paintShip);
  }
  if(ctx){
    mount(sea,{draw:harbour,size(w,h){
      const ratio=Math.min(devicePixelRatio||1,2);
      width=w;height=h;origin=h*.45;
      canvas.width=Math.round(w*ratio);canvas.height=Math.round((h-origin)*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.imageSmoothingQuality='high';
      harbour(0);
    }});
    const load=()=>ships.forEach(s=>{
      s.pic=new Image();s.pic.onload=()=>harbour(0);s.pic.src=base+s.name+'.webp';
    });
    const loader=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){loader.disconnect();load()}
    },{rootMargin:'750px'});
    loader.observe(sea);
  }
  const back=document.querySelector('#zoneToCart');
  const updateCartBar=()=>document.body.classList.toggle('choosing-zone',!back.hidden&&back.getBoundingClientRect().top<innerHeight&&back.getBoundingClientRect().bottom>0);
  new IntersectionObserver(updateCartBar).observe(back);
  new MutationObserver(updateCartBar).observe(back,{attributes:true,attributeFilter:['hidden']});
})();
