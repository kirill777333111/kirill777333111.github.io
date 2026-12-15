/* ЕМЕК — меню, корзина и оформление заказа.
   Меню — assets/menu.json (его же читает сервер для пересчёта цен).
   Заказы — на бэкенд window.EDAF_API (Yandex Cloud); если адрес не задан, работает как демо. */
(function () {
  'use strict';
  const API = (window.EDAF_API || '').replace(/\/$/, '');
  async function loadMenu(){
    const root=document.getElementById('menuRoot');
    root.innerHTML='<p class="loading" role="status">Загружаем меню…</p>';
    for(let n=0;n<2;n++){
      try{
        const r=await fetch('assets/menu.json?v=emek4',{cache:'no-cache'});
        if(!r.ok)throw new Error('HTTP '+r.status);
        const data=await r.json();
        if(!data.settings||!Array.isArray(data.items)||!Array.isArray(data.categories))throw new Error('menu');
        return data;
      }catch{
        if(!n)await new Promise(resolve=>setTimeout(resolve,480));
      }
    }
    root.innerHTML='<div class="menu-cat" role="alert"><p>Не удалось загрузить меню.</p><button class="link">Попробовать ещё раз</button></div>';
    root.querySelector('button').onclick=init;
  }
  async function init(){
    const data=await loadMenu();
    if(data)start(data);
  }
  init();

  function start(DATA) {
  const { settings: S, categories: CATS, items: ITEMS } = DATA;
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const KEY = 'emek-cart-v2';

  /* ---------- Время по Москве ---------- */
  function msk(d = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map(x => [x.type, x.value]));
    return { h: +p.hour, m: +p.minute };
  }
  let minutesNow,isOpen;
  function updateHours(){
    const now = msk();
    minutesNow = now.h * 60 + now.m;
    isOpen = minutesNow >= S.open * 60 && minutesNow < S.close * 60 - 30; // последний заказ за 30 мин до закрытия

  }
  /* ---------- Корзина ---------- */
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cart = {}; }
  cart=Object.fromEntries(ITEMS.filter(i=>Number.isInteger(cart[i.id])&&cart[i.id]>0&&cart[i.id]<=50).map(i=>[i.id,cart[i.id]]));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* приватный режим */ } };

  function totals() {
    const goods = Object.entries(cart).reduce((s, [id, q]) => s + byId[id].price * q, 0);
    const count = Object.values(cart).reduce((s, q) => s + q, 0);
    const delivery = goods === 0 || goods >= S.freeDeliveryFrom ? 0 : S.deliveryFee;
    const gift = Object.keys(cart).some(id => byId[id].cat === 'breakfast');
    return { goods, count, delivery, total: goods + delivery, gift, canOrder: goods >= S.minOrder };
  }

  function setQty(id, q) {
    if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 50);
    save();
    refresh();
  }


  function buyControl(id,banner=false){
    const q=cart[id]||0,i=byId[id];
    if(!q)return `<button class="${banner?'btn':'add'}" data-add="${id}" aria-label="Добавить ${i.name} в корзину">${banner?'В корзину · '+rub(i.price)+' ':''}${icon('plus')}</button>`;
    return `<span class="qty" role="group" aria-label="Количество ${i.name}"><button data-dec="${id}" aria-label="Убрать одну">−</button><output>${q}</output><button data-inc="${id}" aria-label="Ещё одну" ${q>=50?'disabled':''}>+</button></span>`;
  }

  const dishes=ITEMS.filter(i=>!i.custom);
  const icon=name=>`<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const photo=i=>`<span class="dish-photo" aria-hidden="true" style="background-image:url(assets/food/menu-${Math.floor(i.photo/6)}.webp);background-position:${i.photo%3*50}% ${i.photo%6>=3?100:0}%"></span>`;
  const getFav=()=>{try{return JSON.parse(localStorage.getItem('emek-favs'))}catch{return []}};
  const favs=new Set([].concat(getFav()).filter(id=>byId[id]));
  let mode='all';
  const tabs=[{id:'choice',name:'Выбор кухни'},...CATS];
  const short={choice:'Выбор кухни',pide:'Пиде',euro:'Европа',lunch:'Обеды и супы'};
  const drawer=$('#drawer'), detail=$('#detail'), checkout=$('#checkout');
  function popup(el){
    for(const d of $$('dialog[open]')) if(d!==el)d.close();
    if(!el.open)el.showModal();
    el.scrollTop=0;
  }
  function section(id,heading,items,note=''){
    return `<section class="menu-cat" id="cat-${id}">
      <div class="section-title"><h2>${heading}</h2>${id==='pide'?'<button class="link" data-feature="builder">Собрать пиде →</button>':''}${id==='favs'?'<button class="link" data-reset>Все блюда</button>':''}</div>
      ${note?`<p class="note">${note}</p>`:''}
      <div class="grid">${items.map(card).join('')}</div>
    </section>`;
  }
  function card(i){
    const labels={hot:'Острое',sale:'−20%',new:'Новинка',veg:'Без мяса',hit:'С гриля'};
    const badge=(i.badges||[]).find(x=>x!=='hit');
    return `<article class="card">
       <button class="ph" data-dish="${i.id}" aria-label="Подробнее о блюде ${i.name}">${photo(i)}
        ${badge?`<span class="badge ${badge}">${labels[badge]}</span>`:''}</button>
       <button class="save" data-save="${i.id}" aria-label="В избранное · ${i.name}" aria-pressed="${favs.has(i.id)}">${icon('heart')}</button>
       <div class="body">
        <h3><button data-dish="${i.id}">${i.name}</button></h3>
        <p class="weight">${i.weight}</p>
        <div class="buy"><span class="price">${rub(i.price)} ${i.old?`<s>${rub(i.old)}</s>`:''}</span><span data-buy="${i.id}">${buyControl(i.id)}</span></div>
       </div>
    </article>`;
  }
  function renderMenu(){
    let html='';
    const query=$('#q').value.trim().toLowerCase().replace(/ё/g,'е');
    if(mode==='favs'){
      const chosen=dishes.filter(i=>favs.has(i.id));
      html=section('favs','Избранное',chosen,chosen.length?'':'Нажмите на сердце рядом с блюдом, чтобы сохранить его здесь.');
    }else if(mode==='search'&&query){
      const results=dishes.filter(i=>[i.name,i.desc,CATS.find(c=>c.id===i.cat).name].join(' ').toLowerCase().replace(/ё/g,'е').includes(query));
      html=section('results','Результаты поиска',results,results.length?'':'Ничего не нашли. Попробуйте «сыр» или «кебаб».');
    }else{
      html=section('choice','Выбор кухни',['adana','pide','meze','baklava'].map(id=>byId[id]));
      html+=CATS.map(c=>section(c.id,c.name,dishes.filter(i=>i.cat===c.id),c.note)).join('');
    }
    $('#menuRoot').innerHTML=html;
    document.dispatchEvent(new Event('menuready'));
    $('#catNav').hidden=mode==='search';
    $('#searchBar').hidden=mode!=='search';
    $('#searchToggle').setAttribute('aria-expanded',mode==='search');
    $('.fav-toggle').setAttribute('aria-pressed',mode==='favs');
    syncCategory();
  }
  function switchMode(next,scroll=true){
    mode=next;
    $('#q').value='';
    renderMenu();
    if(scroll)$('#menu').scrollIntoView({behavior:reduce()?'instant':'smooth'});
    if(next==='search')$('#q').focus({preventScroll:true});
  }
  function syncCategory(){
    if(mode==='search')return;
    const edge=$('.ribbon').getBoundingClientRect().bottom+52;
    let selected=mode==='all'?'choice':null;
    for(const el of $$('.menu-cat'))if(el.getBoundingClientRect().top<=edge)selected=el.id.slice(4);
    for(const a of $$('#catNav a')){
      const active=a.dataset.cat===selected;
      if(a.classList.contains('active')===active)continue;
      a.classList.toggle('active',active);
      if(active)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
      if(active){
        const nav=$('#catNav');
        nav.scrollTo({left:a.offsetLeft-(nav.clientWidth-a.offsetWidth)/2,behavior:reduce()?'instant':'smooth'});
      }
    }
  }
  const reduce=()=>document.documentElement.dataset.motion==='off';
  $('#catNav').innerHTML=tabs.map(c=>`<a href="#cat-${c.id}" data-cat="${c.id}">${short[c.id]||c.name}</a>`).join('');
  const track=$('#catNav'),more=$('#scrollTabs');
  function showMore(){
    const available=track.clientWidth+(more.hidden?0:more.offsetWidth+parseFloat(getComputedStyle($('.tools')).columnGap));
    more.hidden=track.hidden||track.scrollWidth<=available+1;
    more.classList.toggle('at-end',track.scrollLeft+track.clientWidth>=track.scrollWidth-2);
  }
  more.onclick=()=>track.scrollTo({left:more.classList.contains('at-end')?0:track.scrollLeft+track.clientWidth*.8,behavior:reduce()?'instant':'smooth'});
  track.addEventListener('scroll',showMore,{passive:true});
  new ResizeObserver(showMore).observe(track);
  document.fonts.ready.then(showMore);
  let scheduled=false;
  window.addEventListener('scroll',()=>{
    if(!scheduled)requestAnimationFrame(()=>{scheduled=false;syncCategory()});
    scheduled=true;
  },{passive:true});
  // При смене блюда двигаем уже загруженные изображения между позициями.
  const slides=[
    ['adana','adana','Турецкая кухня','Адана-кебаб','на углях','Сочная баранина с острым перцем, печёные томаты, булгур и тёплый лаваш.'],
    ['pide_kasar','pide','Из печи','Пиде с сыром','и яйцом','Хрустящие бортики, тягучий сыр кашар и яйцо с нежным желтком.'],
    ['baklava','baklava','Восточные сладости','Баклава','с фисташкой','Слоёное тесто, сливочное масло и дроблёные фисташки. Четыре кусочка.'],
    ['cay','tea','Напитки','Турецкий чай','из Ризе','Чёрный чай с побережья Ризе. Бережно упакуем в термостакан.'],
    ['hummus','meze','Мезе','Хумус','с тахини','Нут с кунжутной пастой, оливковым маслом, лимоном и зеленью.']
  ];
  let slide=0;
  const hero=$('.hero');
  let intro=true;
  function showSlide(index){
    const value=(index+slides.length)%slides.length;
    if(!intro&&slide===value)return;
    slide=value;
    const [id,theme,tag,title,accent,desc]=slides[slide];
    hero.dataset.theme=theme;
    $$('.course').forEach((el,k)=>{
      const position=(k-slide+slides.length)%slides.length;
      el.dataset.place=position;
      el.setAttribute('aria-label',(position?'Выбрать блюдо · ':'Состав · ')+byId[slides[k][0]].name);
    });
    $('.steam').hidden=theme==='baklava'||theme==='meze';
    $('#special').textContent=tag;
    $('#heroName span').textContent=title;
    $('#heroName em').textContent=accent;
    $('#heroText').textContent=desc;
    $('#heroWeight').textContent=byId[id].weight;
    $('#heroBuy').dataset.buy=id;
    $('#heroBuy').innerHTML=buyControl(id,true);
    $$('[data-slide]').forEach((el,k)=>el.setAttribute('aria-current',k===slide));
    intro=false;
  }
  hero.addEventListener('advance',()=>showSlide(slide+1));
  hero.addEventListener('click',e=>{
    const item=e.target.closest('[data-go]');
    if(!item)return;
    const n=Number(item.dataset.go);
    if(n===slide)details(slides[slide][0]);else showSlide(n);
  });
  let touch;
  $('.hero').addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
  $('.hero').addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)showSlide(slide+(dx<0?1:-1));
    touch=null;
  });
  function details(id){
    const i=byId[id];
    $('#detailContent').innerHTML=`${photo(i)}<div class="panel"><h2 id="dtTitle">${i.name}</h2><p>${i.desc}</p><small>${i.weight}</small>
    ${id.startsWith('pide')?`<button class="link" data-feature="builder" data-base="${id}">Выбрать добавки ${icon('next')}</button>`:''}
    <button class="btn full" data-add="${id}" data-return>В корзину · ${rub(i.price)}</button></div>`;
    popup(detail);
  }
  function builder(base){
    $('#detailContent').innerHTML=`<div class="panel builder"><h2 id="dtTitle">Соберите пиде</h2>
      <p>Выберите основу и добавки</p>
      <div class="bases">${['pide','pide_kasar'].map(id=>`<label><input type="radio" name="base" value="${id}" ${base===id?'checked':''}><span>${photo(byId[id])}<b>${id==='pide'?'С говядиной':'С сыром и яйцом'}</b><small>${rub(byId[id].price)}</small></span></label>`).join('')}</div>
      <div class="ingredients">${DATA.fills.map((o,k)=>`<label><input type="checkbox" value="${1<<k}">${o.name}<small>+${o.g} г</small><b>+${rub(o.price)}</b></label>`).join('')}</div>
      <div class="sticky-buy"><button class="btn full" id="combo" data-return></button></div></div>`;
    function update(){
      const bits=$$('.ingredients :checked').reduce((s,c)=>s+Number(c.value),0);
      const id=$('.bases :checked').value+(bits?'-'+bits:'');
      const i=byId[id];
      if(!reduce()&&$('#combo').dataset.add)$('#combo').animate([{scale:'.97'},{scale:'1'}],{duration:280,easing:'ease-out'});
      $('#combo').dataset.add=id;
      $('#combo').textContent=`В корзину · ${i.weight} · ${rub(i.price)}`;
    }
    $('.builder').onchange=update;
    update();
    popup(detail);
  }
  function party(){
    $('#detailContent').innerHTML=`<div class="panel party"><h2 id="dtTitle">Кейтеринг</h2><p>Набор на компанию с доставкой к нужному времени. Порционное горячее и общие закуски к столу.</p>
    <div class="guests"><b>Гостей</b><div class="qty"><button data-delta="-1" aria-label="На одного меньше">−</button><output id="people"></output><button data-delta="1" aria-label="На одного больше">+</button></div></div>
    <div id="spread"></div><small id="each"></small><button class="btn full" id="addSet">Добавить набор</button></div>`;
    let count=4,pack;
    function update(n){
      count=Math.min(20,Math.max(4,n));
      $('#people').textContent=count;
      $('[data-delta="-1"]').disabled=count===4;
      $('[data-delta="1"]').disabled=count===20;
      pack={meze:Math.ceil(count/4),tavuk:Math.ceil(count/2),kofte:Math.floor(count/2),baklava:Math.ceil(count/4),ayran:count};
      let price=0;
      $('#spread').innerHTML=Object.entries(pack).map(([id,q])=>{
        price+=byId[id].price*q;
        return `<div>${photo(byId[id])}<span>${byId[id].name} × ${q}</span><b>${rub(byId[id].price*q)}</b></div>`;
      }).join('');
      $('#each').textContent=`Около ${rub(Math.round(price/count))} на человека`;
      $('#addSet').disabled=Object.entries(pack).some(([id,q])=>(cart[id]||0)+q>50);
      $('#addSet').textContent=$('#addSet').disabled?'Лимит 50 порций одного блюда':`В корзину · ${rub(price)}`;
    }
    $$('[data-delta]').forEach(el=>el.onclick=()=>update(count+Number(el.dataset.delta)));
    $('#addSet').onclick=()=>{
      for(const [id,q] of Object.entries(pack))cart[id]=(cart[id]||0)+q;
      save();refresh();popup(drawer);
    };
    update(4);
    popup(detail);
  }
  function initMap(){
    const map=$('#map'), pic=$('#zonePic');
    function mark(x,y){
      if(map.classList.contains('unavailable'))return;
      const km=Math.hypot((x-.5)*650,(y-.5)*450)*40075*Math.cos(55.74456*Math.PI/180)/(256*2**12);
      const pin=$('#pin');
      pin.style.left=x*100+'%';pin.style.top=y*100+'%';pin.hidden=false;
      if(!reduce())pin.animate([{scale:'.35',opacity:0},{scale:'1.38',opacity:1,offset:.55},{scale:'1'}],{duration:480,easing:'ease-out'});
      pin.classList.toggle('inside',km<=3);
      $('#zoneText').textContent=`≈ ${km.toFixed(1).replace('.',',')} км · ${km<=3?'Доставим. От 4 000 ₽ бесплатно':'За пределами доставки'}`;
    }
    map.onclick=e=>{
      const r=map.getBoundingClientRect();
      $$('[data-point]').forEach(el=>el.setAttribute('aria-pressed','false'));
      mark((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    };
    $$('[data-point]').forEach(el=>el.onclick=()=>{
      $$('[data-point]').forEach(btn=>btn.setAttribute('aria-pressed',el===btn));
      mark(...el.dataset.point.split(',').map(Number));
    });
    function offline(){
      map.classList.add('unavailable');map.hidden=true;
      $('#zoneText').textContent='Карта недоступна. Проверьте расстояние от ТЦ «Европейский» на Яндекс Картах.';
      $('#places').hidden=true;
    }
    pic.onerror=offline;
    if(pic.complete&&!pic.naturalWidth)offline();
  }
  /* ---------- Отрисовка корзины ---------- */
  function refresh() {
    const t = totals();
    $$('[data-buy]').forEach(el => { el.innerHTML = buyControl(el.dataset.buy,el.id==='heroBuy'); });
    $$('[data-cart-count]').forEach(el => { el.textContent = t.count; });
    $$('[data-cart-sum]').forEach(el => { el.textContent = t.goods ? rub(t.goods) : ''; });
    document.body.classList.toggle('has-cart', t.count > 0);

    const lines = $('#cartLines');
    if (!t.count) {
      lines.innerHTML = `<div class="empty"><b>Корзина пуста</b>Добавьте кебаб, мезе или баклаву — минимальный заказ ${rub(S.minOrder)}</div>`;
      $('#cartSummary').innerHTML = `<a class="btn btn-red" href="#menu" data-close-cart>Перейти в меню</a>`;
      return;
    }
    lines.innerHTML = Object.entries(cart).map(([id, q]) => {
      const i = byId[id];
      return `<div class="line">${photo(i)}<div><b>${i.name}</b><small>${i.weight} · ${rub(i.price)}</small></div>
        <div class="qty"><button type="button" data-dec="${id}" aria-label="Убрать одну">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Добавить ещё" ${q>=50?'disabled':''}>+</button></div></div>`;
    }).join('') + (t.gift ? `<div class="line gift">${photo(byId[S.giftTea.img])}<div><b>${S.giftTea.name}</b><small>${S.giftTea.weight}</small></div><span class="gift-tag">0 ₽</span></div>` : '');

    const left = S.minOrder - t.goods;
    const leftFree = S.freeDeliveryFrom - t.goods;
    const meter = left > 0
      ? `<div class="meter"><p>До минимального заказа — ${rub(left)}</p><div class="bar"><i style="width:${Math.min(100, t.goods / S.minOrder * 100)}%"></i></div></div>`
      : leftFree > 0
        ? `<div class="meter"><p>До бесплатной доставки — ${rub(leftFree)}</p><div class="bar"><i style="width:${t.goods / S.freeDeliveryFrom * 100}%"></i></div></div>`
        : `<div class="meter ok"><p>Доставка бесплатно</p><div class="bar"><i style="width:100%"></i></div></div>`;
    $('#cartSummary').innerHTML = `${meter}
      <div class="row"><span>Товары, ${t.count} шт.</span><span>${rub(t.goods)}</span></div>
      <div class="row"><span>Доставка</span><span>${t.delivery ? rub(t.delivery) : 'бесплатно'}</span></div>
      <div class="row total"><span>Итого</span><span>${rub(t.total)}</span></div>
      <button class="btn btn-red" type="button" id="toCheckout" ${t.canOrder ? '' : 'disabled'}>Оформить заказ</button>`;
  }

  /* ---------- Оформление ---------- */
  function slots() {
    const pad = n => String(n).padStart(2, '0');
    const out = [];
    const start = isOpen ? Math.ceil((minutesNow + 60) / 30) * 30 : (minutesNow < S.open * 60 ? S.open * 60 + 30 : null);
    const day = isOpen || minutesNow < S.open * 60 ? 'Сегодня' : null;
    if (day && start !== null) for (let m = start; m <= S.close * 60 - 30; m += 30) out.push(`${day}, ${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    for (let m = S.open * 60 + 30; m <= S.close * 60 - 30; m += 30) out.push(`Завтра, ${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    return out;
  }

  function openCheckout() {
    const t = totals();
    if (!t.canOrder) return;
    $('#coList').innerHTML = Object.entries(cart).map(([id, q]) => `<li><span>${byId[id].name} × ${q}</span><span>${rub(byId[id].price * q)}</span></li>`).join('')
      + (t.gift ? `<li><span>${S.giftTea.name}</span><span>0 ₽</span></li>` : '');
    $('#coGoods').textContent = rub(t.goods);
    $('#coDelivery').textContent = t.delivery ? rub(t.delivery) : 'бесплатно';
    $('#coTotal').textContent = rub(t.total);
    $('#payBtn').textContent = (API?'Оплатить ':'Проверить заказ · ') + rub(t.total);
    updateHours();
    $('#whenAsap').disabled=false;
    $('#asapNote').textContent='В часы работы кухни';
    $('#fSlot').innerHTML = slots().map(s => `<option>${s}</option>`).join('');
    if (!isOpen) {
      $('#whenAsap').disabled = true; $('#whenTime').checked = true;
      $('#asapNote').textContent = `Сейчас закрыто, откроемся в ${S.open}:00`;
    }
    syncWhen();
    popup(checkout);
  }
  function syncWhen() { $('#fSlot').disabled = $('#whenAsap').checked; }

  function phoneMask(e) {
    if (e.inputType && e.inputType.startsWith('delete')) return; // при стирании не переформатируем, иначе скобка не даёт удалить код
    let d = e.target.value.replace(/\D/g, '');
    if (!d) { e.target.value = ''; return; }
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    let v = '+7';
    if (p[0]) v += ' (' + p[0];
    if (p[0].length === 3) v += ')';
    if (p[1]) v += ' ' + p[1];
    if (p[2]) v += '-' + p[2];
    if (p[3]) v += '-' + p[3];
    e.target.value = v;
  }

  function submit(e) {
    e.preventDefault();
    const checks = [
      ['#fEmail', () => $('#fEmail').validity.valid],
      ['#fName', v => v.trim().length >= 2],
      ['#fPhone', v => v.replace(/\D/g, '').length === 11],
      ['#fStreet', v => v.trim().length >= 5]
    ];
    let ok = true;
    checks.forEach(([sel, test]) => {
      const good = test($(sel).value);
      $(sel).closest('.f').classList.toggle('bad', !good);
      $(sel).setAttribute('aria-invalid', String(!good));
      if (!good && ok) { $(sel).focus(); ok = false; }
    });
    const consent = $('#fConsent').checked;
    $('#consentRow').classList.toggle('bad', !consent);
    if (!consent && ok) { $('#fConsent').focus(); ok = false; }
    if (!ok) return;

    const t = totals();
    const when = $('#whenAsap').checked ? 'как можно скорее' : $('#fSlot').value.toLowerCase();
    if (!API) return showDone('E-' + (1000 + Math.floor(Math.random() * 9000)), t, when, 'demo');

    const f = $('#coForm');
    const v = n => (f.elements[n] ? f.elements[n].value : '');
    const payload = {
      items: cart, name: v('name'), phone: v('phone'), email: v('email'), street: v('street'), flat: v('flat'),
      entrance: v('entrance'), floor: v('floor'), code: v('code'), when: $('#whenAsap').checked ? 'asap' : 'time',
      slot: v('slot'), cutlery: v('cutlery'), comment: v('comment'), pay: v('pay'), consent: $('#fConsent').checked, hp: v('hp')
    };
    const btn = $('#payBtn');
    btn.disabled = true; btn.textContent = 'Отправляем заказ…'; $('#payErr').textContent = '';
    fetch(API + '/order', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(payload) })
      .then(r => r.json().catch(() => ({})).then(b => ({ ok: r.ok, b })))
      .then(({ ok, b }) => {
        if (!ok || !b.ok) throw new Error(b.error || 'Не удалось отправить заказ');
        if (b.paymentUrl) { btn.textContent = 'Переходим к оплате…'; location.href = b.paymentUrl; return; }
        showDone(b.orderId, t, when, b.demo ? 'nopay' : 'ok');
      })
      .catch(err => {
        btn.disabled = false; btn.textContent = 'Оплатить ' + rub(t.total);
        $('#payErr').textContent = err.message && err.message !== 'Failed to fetch' ? err.message : 'Нет связи с сервером. Попробуйте ещё раз';
      });
  }


  function showDone(num,t,when,kind){
    const demo=kind==='demo';
    const title=demo?'Демо-заказ оформлен':`Заказ ${num} принят`;
    $('#detailContent').innerHTML=`<div class="panel done"><div class="ok">${icon('check')}</div><h2 id="dtTitle"></h2><p></p><p class="note"></p><button class="btn" data-dismiss>Вернуться в меню</button></div>`;
    $('#dtTitle').textContent=title;
    $('.done p').textContent=`${num} · ${rub(t.total)} · ${when}`;
    $('.done .note').textContent=demo?'Это демо-версия. Заказ не отправлен на кухню, деньги не списаны.':'Проверьте уведомления об оплате.';
    $('#coForm').reset();
    cart={};save();refresh();popup(detail);
  }
  function handleReturn(){
    if(!API)return;
    const query=new URLSearchParams(location.search);
    if(!['paid','payfail','payabort'].some(k=>query.has(k)))return;
    history.replaceState(null,'',location.pathname+location.hash);
    $('#detailContent').innerHTML='<div class="panel"><h2 id="dtTitle"></h2><p></p><button class="btn" data-dismiss>Закрыть</button></div>';
    $('#dtTitle').textContent=query.has('paid')?'Возврат с оплаты':query.has('payfail')?'Оплата не прошла':'Оплата отменена';
    $('#detailContent p').textContent='Проверьте статус платежа в банке. Корзина сохранена.';
    popup(detail);
  }
  function adjust(el,id,diff){
    const host=el.closest('[data-buy],#cartLines');
    const q=cart[id]||0;
    setQty(id,q+diff);
    $('#announce').textContent=byId[id].name+' в корзине: '+(cart[id]||0);
    if(host&&el.matches('button')){
      const next=$(`[data-${diff>0?'inc':'dec'}="${id}"],[data-add="${id}"]`,host);
      if(next)next.focus({preventScroll:true});
    }
  }
  document.addEventListener('click',e=>{
    const t=e.target.closest('button,a');
    if(!t)return;
    const d=t.dataset;
    if(t.hasAttribute('data-dismiss')){t.closest('dialog').close();return;}
    if(t.hasAttribute('data-close-cart')){drawer.close();if(mode!=='all')switchMode('all',false)}
    if(t.tagName==='A'&&t.closest('#detail'))detail.close();
    if('reset' in d||d.cat){if(mode!=='all')switchMode('all',false);}
    if(t.matches('button[data-reset]'))switchMode('all');
    if('step' in d)showSlide(slide+Number(d.step));
    if('slide' in d)showSlide(Number(d.slide));
    if(d.dish)details(d.dish);
    if(d.feature==='nav'){
      $('#detailContent').replaceChildren($('#navigation').content.cloneNode(true));popup(detail);
    }
    if(d.feature==='party')party();
    if(d.feature==='builder')builder(d.base||'pide_kasar');
    if(d.feature==='tea'){
      switchMode('all',false);
      $('#cat-breakfast').scrollIntoView();
    }
    if(d.save){
      if(favs.has(d.save))favs.delete(d.save);else favs.add(d.save);
      try{localStorage.setItem('emek-favs',JSON.stringify([...favs]))}catch{}
      $$(`[data-save="${d.save}"]`).forEach(el=>el.setAttribute('aria-pressed',favs.has(d.save)));
      if(mode==='favs')renderMenu();
    }
    if(t.matches('.fav-toggle'))switchMode(mode==='favs'?'all':'favs');
    if(t.id==='searchToggle')switchMode(mode==='search'?'all':'search');
    if(t.id==='searchClear')switchMode('all');
    if(d.add||d.inc||d.dec){
      adjust(t,d.add||d.inc||d.dec,d.dec?-1:1);
      if('return' in d)popup(drawer);
    }
    if('openCart' in d)popup(drawer);
    if(t.id==='toCheckout')openCheckout();
    if(t.id==='sample'){
      $('#fName').value='Пример';
      $('#fPhone').value='+7 (000) 000-00-00';
      $('#fStreet').value='Кутузовский проспект, 2/1';
      $$('.f.bad').forEach(f=>f.classList.remove('bad'));
      $$('.f [aria-invalid]').forEach(f=>f.removeAttribute('aria-invalid'));
    }
  });
  for(const d of $$('dialog'))d.addEventListener('click',e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
  });
  $('#q').oninput=renderMenu;
  $('#q').onkeydown=e=>{if(e.key==='Escape')switchMode('all')};
  if(API){
    $('#sample').hidden=true;
    $('#coNote').textContent='Доставка в радиусе 3 км от ТЦ «Европейский».';
    $('.secure').textContent='Оплата на странице платёжного сервиса.';
    $('#demoConsent').textContent='Соглашаюсь на обработку данных для выполнения заказа.';
  }
  $('#coForm').addEventListener('submit',submit);
  $('#fPhone').addEventListener('input',phoneMask);
  $$('input[name="when"]').forEach(r=>r.addEventListener('change',syncWhen));
  $$('#coForm input').forEach(i=>i.addEventListener('input',()=>{i.closest('.f')?.classList.remove('bad');i.removeAttribute('aria-invalid')}));
  $('#fConsent').addEventListener('change',()=>$('#consentRow').classList.remove('bad'));
  showSlide(0);renderMenu();refresh();initMap();handleReturn();
  if(location.hash.startsWith('#cat-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();

  }
})();
