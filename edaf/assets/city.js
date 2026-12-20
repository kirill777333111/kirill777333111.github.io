/* Миниатюры зимней Москвы и Босфора */
(()=>{
  const svg=(content,box='0 0 90 76')=>'<svg viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  const actor=(index,kind='')=>'<i class="actor '+kind+'" style="background-image:url(assets/delivery/'+(index<4?'riders':'town')+'.webp);background-position:'+index%2*100+'% '+(index%4>=2?100:0)+'%"></i>';
  const bike=actor(0),walk=()=>actor(1,'walk'),car=actor(4),rover=actor(5,'robot');
  const crossing=svg('<g transform="translate(5 0)"><path d="M13 68V24" stroke="#96afd3" stroke-width="3"/><rect x="3" y="3" width="20" height="39" rx="5" fill="#0c1231" stroke="#a4bcde"/><circle class="stoplight" cx="13" cy="13" r="5" fill="#ff4840"/><circle cx="13" cy="23" r="3" fill="#feb82c"/><circle class="go" cx="13" cy="33" r="5" fill="#4dfab5"/><path d="M5 3Q10-2 21 3" stroke="#f3f9ff" stroke-width="4"/></g><path d="M30 74 40 64M45 74 55 64M60 74 70 64M75 74 85 64M90 74 100 64" stroke="#d5ddf9" stroke-width="8" opacity=".7"/>','0 0 110 76');
  const rider=(sprite,color,seconds,progress,reverse=false)=>'<div class="trip '+(reverse?'backwards':'')+'" style="--span:'+seconds+'s;--delay:-'+seconds*progress+'s;color:'+color+'">'+sprite+'</div>';
  const scenes=[
    rider(bike,'#ffcb21',17,.12)+rider(rover,'',38,.51,true)+rider(walk(),'#1fc484',31,.84),
    rider(actor(3,'walk'),'#24243e',32,.27,true)+rider(car,'#63ceff',12,.7),
    rider(actor(2),'#25bd79',16,.84,true)+rider(actor(7),'#70caff',31,.41)+rider(rover,'',36,.14),
    rider(actor(6,'walk'),'#ea4761',39,.55)+rider(car,'#262941',14,.24,true),
    rider(rover,'',35,.78)+rider(bike,'#ffca3c',18,.79,true)+rider(walk(),'#1abc80',38,.48),
    rider(actor(6,'walk'),'#6bafed',45,.27)+rider(rover,'',38,.29,true)
  ];
  const observe=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('resting',!e.isIntersecting)),{rootMargin:'90px'});
  const draw=()=>{
    document.querySelectorAll('.street').forEach((el,i)=>{
      if(el.childElementCount)return;
      el.innerHTML=(i%2===0?'<span class="cross">'+crossing+'</span>':'')+scenes[i%scenes.length];
      observe.observe(el);
    });
  };
  document.addEventListener('menuready',draw);
  const ferry=svg('<path d="M12 50H147L127 66H30Z" fill="#fbf4df"/><path d="M26 60H136L127 68H34Z" fill="#de3a46"/><path d="M28 50V32H113L128 50M43 32V22H102L111 32" fill="#fff0ce"/><path d="M33 40H113M49 28H99" stroke="#18345b" stroke-width="6" stroke-dasharray="6 4"/><path d="M67 22V10H77V22" fill="#ffbb27"/><path d="M88 22V3M11 52V22" stroke="#fff" stroke-width="2"/><path d="M11 22H0L4 29H11" fill="#ec264d"/><path d="M0 70H135M30 74H100" stroke="#8ac4fa" stroke-width="2"/>','0 0 150 76');
  const yacht=svg('<path d="M5 60H76L64 69H17Z" fill="#ffe4ae"/><path d="M39 3V57H12ZM43 13 67 57H43Z" fill="#dae9fb"/><path d="M39 17V57H26Z" fill="#87acda"/><path d="M0 71H58M32 75H68" stroke="#8fc2f6" stroke-width="2"/>');
  const sea=document.querySelector('.harbour');
  sea.innerHTML=rider(ferry,'',55,.36)+rider(yacht,'',68,.29,true)+rider(yacht,'',76,.09);
  observe.observe(sea);
  const back=document.querySelector('#zoneToCart');
  const updateCartBar=()=>document.body.classList.toggle('choosing-zone',!back.hidden&&back.getBoundingClientRect().top<innerHeight&&back.getBoundingClientRect().bottom>0);
  new IntersectionObserver(updateCartBar).observe(back);
  new MutationObserver(updateCartBar).observe(back,{attributes:true,attributeFilter:['hidden']});
})();
