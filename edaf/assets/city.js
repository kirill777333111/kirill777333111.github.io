/* Миниатюры зимней Москвы и Босфора */
(()=>{
  const svg=(content,box='0 0 90 76')=>'<svg viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  const wheel=x=>'<g transform="translate('+x+' 60)"><g class="spin"><circle r="13" fill="#121434" stroke="#90acd4" stroke-width="2.6"/><path d="M-12 0H12M0-12V12M-8-8 8 8M-8 8 8-8" stroke="#aac4ee" opacity=".8"/></g></g>';
  const head='<path d="M-5 0Q-5-9 4-6L7 1 5 2Q5 9-2 6Z" fill="#ffc297"/><path d="M2 3q2 2 3 0" fill="none" stroke="#832e39"/><circle cx="3" cy="0" r=".92"/><path d="M-7 0Q-9-13 3-9L7-3Z" fill="currentColor"/><path d="M-7 0 7-3" stroke="#faf2d8" stroke-width="3"/><circle cy="-10" r="2.4" fill="#fff"/>';
  const bag='<rect x="4" y="0" width="21" height="23" rx="3" fill="currentColor" stroke="#c9dbf6"/><path d="M5 5H24M5 20H24" stroke="#0a2143" opacity=".6"/><path d="M10 9l4 4 5-4-4 6v3h-2v-3Z" fill="#fff"/>';
  function walk(guest=false){
    const foot=i=>'<g class="stride '+(i?'offset':'')+'"><path d="M32 43 32 56 33 68" stroke="'+(i?'#6178a6':'#abb9e7')+'" stroke-width="6"/><path d="M32 68l7 1" stroke="#fff1d2" stroke-width="4" stroke-linecap="round"/></g>';
    return svg(foot(0)+foot(1)+'<g class="bobber">'+(guest?'':'<g transform="translate(-1 22)">'+bag+'</g>')+'<path d="M22 44 26 24Q34 16 40 24L42 45Z" fill="currentColor" stroke="#cfe0ff"/><g transform="translate(35 13)">'+head+'</g><path d="M26 21 41 22M26 21 15 15" stroke="#f54746" stroke-width="4"/><path d="M34 27 41 36 49 30" fill="none" stroke="#cadff3" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="30" r="3" fill="#ee5254"/></g>','0 0 56 76')
  }
  const bike=svg(wheel(18)+wheel(72)+'<path d="M18 60 32 40 44 60H18M44 60 62 37H32M72 60 58 26H67M31 39 29 32H23" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linejoin="round"/><path class="pedal" d="M36 35 50 42 46 58" stroke="#98b9ea" fill="none" stroke-width="6" stroke-linecap="round"/><g class="bobber"><path d="M28 34 41 15Q52 10 54 23L41 40Z" fill="currentColor" stroke="#d7ecff"/><g transform="translate(51 12)">'+head+'</g><path d="M45 20 55 31 64 28" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/><g transform="translate(18 2) rotate(23)">'+bag+'</g></g><circle cx="69" cy="30" r="2.5" fill="#ffef82"/>');
  const car=svg('<path d="M5 64V41L16 20H57L76 40 94 46Q99 51 98 64Z" fill="currentColor" stroke="#cce4ff" stroke-width="2"/><path d="M42 25H55L70 41H42ZM10 41 19 25H36V41" fill="#1e3268"/><path d="M4 51H96" stroke="#fff" stroke-dasharray="6 4" stroke-width="3"/><rect x="90" y="47" width="10" height="6" rx="3" fill="#fff0a8"/><path d="M42 20V14H56V20" fill="#ffbe24"/>'+wheel(22)+wheel(79),'0 0 104 76');
  const rover=svg('<path d="M17 53V6" stroke="#a8bfeb" stroke-width="2"/><path d="M18 8H34L29 13 34 18H18" fill="#f94143"/><circle class="beacon" cx="17" cy="5" r="4" fill="#ff3636"/><rect x="5" y="34" width="59" height="30" rx="9" fill="#f8f6ea"/><path d="M8 38H63M8 55H63" stroke="#ffca24" stroke-width="5"/><path d="M48 40H65V52H48L43 47Z" fill="#161c39"/><circle cx="56" cy="46" r="2" fill="#c7fdfe"/><path d="M12 61H55" stroke="#24254b" stroke-width="10"/><g fill="#111631" stroke="#94a7dc" stroke-width="3"><circle cx="14" cy="65" r="8"/><circle cx="34" cy="65" r="8"/><circle cx="54" cy="65" r="8"/></g>','0 0 71 76');
  const crossing=svg('<g transform="translate(5 0)"><path d="M13 68V24" stroke="#96afd3" stroke-width="3"/><rect x="3" y="3" width="20" height="39" rx="5" fill="#0c1231" stroke="#a4bcde"/><circle class="stoplight" cx="13" cy="13" r="5" fill="#ff4840"/><circle cx="13" cy="23" r="3" fill="#feb82c"/><circle class="go" cx="13" cy="33" r="5" fill="#4dfab5"/><path d="M5 3Q10-2 21 3" stroke="#f3f9ff" stroke-width="4"/></g><path d="M30 74 40 64M45 74 55 64M60 74 70 64M75 74 85 64M90 74 100 64" stroke="#d5ddf9" stroke-width="8" opacity=".7"/>','0 0 110 76');
  const rider=(sprite,color,seconds,progress,reverse=false)=>'<div class="trip '+(reverse?'backwards':'')+'" style="--span:'+seconds+'s;--delay:-'+seconds*progress+'s;color:'+color+'">'+sprite+'</div>';
  const scenes=[
    rider(bike,'#ffcb21',17,.12)+rider(rover,'',38,.51,true)+rider(walk(),'#1fc484',31,.84),
    rider(walk(),'#24243e',32,.27,true)+rider(car,'#63ceff',12,.7),
    rider(bike,'#25bd79',16,.84,true)+rider(walk(),'#70caff',31,.41)+rider(rover,'',36,.14),
    rider(walk(true),'#ea4761',42,.55)+rider(walk(true),'#ffc344',42,.49)+rider(car,'#262941',14,.24,true),
    rider(rover,'',35,.78)+rider(bike,'#ffca3c',18,.79,true)+rider(walk(),'#1abc80',38,.48),
    rider(walk(true),'#6bafed',45,.27)+rider(walk(true),'#e65663',45,.21)+rider(rover,'',38,.29,true)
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
