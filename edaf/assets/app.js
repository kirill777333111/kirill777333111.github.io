/* edaf — меню, корзина и оформление заказа.
   Меню — assets/menu.json (его же читает сервер для пересчёта цен).
   Заказы — на бэкенд window.EDAF_API (Yandex Cloud); если адрес не задан, работает как демо. */
(function () {
  'use strict';
  const API = (window.EDAF_API || '').replace(/\/$/, '');
  fetch('assets/menu.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(() => {
      document.getElementById('menuRoot').innerHTML = '<p class="menu-cat">Меню не загрузилось. Обновите страницу, пожалуйста.</p>';
    });

  function start(DATA) {
  const { settings: S, categories: CATS, items: ITEMS } = DATA;
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const img = id => `assets/img/${id}.webp`;
  const BADGE = { hit: ['hit', 'Хит'], hot: ['hot', 'Острое'], veg: ['veg', 'Вег'], sale: ['sale', '−20%'], new: ['new', 'Новинка'] };
  const KEY = 'edaf-cart-v1';

  /* ---------- Время по Москве ---------- */
  function msk(d = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map(x => [x.type, x.value]));
    return { h: +p.hour, m: +p.minute };
  }
  const now = msk();
  const minutesNow = now.h * 60 + now.m;
  const isOpen = minutesNow >= S.open * 60 && minutesNow < S.close * 60 - 30; // последний заказ за 30 мин до закрытия

  function renderOpenState() {
    const pill = $('#statusPill');
    if (isOpen) {
      pill.textContent = `Открыто до ${S.close}:00`;
    } else {
      pill.textContent = `Откроемся в ${S.open}:00`;
      pill.classList.add('off');
      $('#openState').innerHTML = `<span class="closed">Сейчас закрыто — оформите предзаказ, привезём с ${S.open}:00</span>`;
    }
  }

  /* ---------- Корзина ---------- */
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(id => { if (!byId[id] || cart[id] < 1) delete cart[id]; });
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

  /* ---------- Меню ---------- */
  function buyControl(id) {
    const q = cart[id] || 0;
    if (!q) return `<button class="add" type="button" data-add="${id}" aria-label="Добавить ${byId[id].name} в корзину">+ В корзину</button>`;
    return `<div class="qty" role="group" aria-label="Количество: ${byId[id].name}">
      <button type="button" data-dec="${id}" aria-label="Убрать одну">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Добавить ещё">+</button></div>`;
  }

  function renderMenu() {
    $('#catNav').innerHTML = CATS.map(c => `<a class="cat" href="#cat-${c.id}" data-cat="${c.id}">${c.name}</a>`).join('');
    $('#footCats').innerHTML = CATS.map(c => `<li><a href="#cat-${c.id}">${c.name}</a></li>`).join('');
    $('#menuRoot').innerHTML = CATS.map(c => {
      const list = ITEMS.filter(i => i.cat === c.id);
      return `<div class="menu-cat" id="cat-${c.id}">
        <h3>${c.name}</h3>${c.note ? `<p class="note">${c.note}</p>` : '<div style="height:14px"></div>'}
        <div class="grid">${list.map(card).join('')}</div></div>`;
    }).join('') + '<div style="height:24px"></div>';
  }

  function card(i) {
    const badges = (i.badges || []).map(b => `<span class="badge ${BADGE[b][0]}">${BADGE[b][1]}</span>`).join('');
    return `<article class="card">
      <div class="ph"><img src="${img(i.id)}" alt="${i.name}" loading="lazy" width="800" height="600"><div class="badges">${badges}</div></div>
      <div class="body">
        <h4>${i.name}</h4>
        <p class="desc">${i.desc}</p>
        <div class="weight">${i.weight}</div>
        <div class="buy"><span class="price">${rub(i.price)}${i.old ? `<s>${rub(i.old)}</s>` : ''}</span><span data-buy="${i.id}">${buyControl(i.id)}</span></div>
      </div></article>`;
  }

  /* ---------- Отрисовка корзины ---------- */
  function refresh() {
    const t = totals();
    $$('[data-buy]').forEach(el => { el.innerHTML = buyControl(el.dataset.buy); });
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
      return `<div class="line"><img src="${img(id)}" alt=""><div><b>${i.name}</b><small>${i.weight} · ${rub(i.price)}</small></div>
        <div class="qty"><button type="button" data-dec="${id}" aria-label="Убрать одну">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Добавить ещё">+</button></div></div>`;
    }).join('') + (t.gift ? `<div class="line gift"><img src="${img(S.giftTea.img)}" alt=""><div><b>${S.giftTea.name}</b><small>${S.giftTea.weight}</small></div><span class="gift-tag">0 ₽</span></div>` : '');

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

  /* ---------- Открытие и закрытие панелей ---------- */
  let lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    $('#drawer').classList.add('on'); $('#overlay').classList.add('on');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#drawer .x').focus();
  }
  function closeCart() {
    $('#drawer').classList.remove('on'); $('#overlay').classList.remove('on');
    $('#drawer').setAttribute('aria-hidden', 'true');
    if (lastFocus) lastFocus.focus();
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
    closeCart();
    lastFocus = document.activeElement;
    $('#coList').innerHTML = Object.entries(cart).map(([id, q]) => `<li><span>${byId[id].name} × ${q}</span><span>${rub(byId[id].price * q)}</span></li>`).join('')
      + (t.gift ? `<li><span>${S.giftTea.name}</span><span>0 ₽</span></li>` : '');
    $('#coGoods').textContent = rub(t.goods);
    $('#coDelivery').textContent = t.delivery ? rub(t.delivery) : 'бесплатно';
    $('#coTotal').textContent = rub(t.total);
    $('#payBtn').textContent = 'Оплатить ' + rub(t.total);
    $('#fSlot').innerHTML = slots().map(s => `<option>${s}</option>`).join('');
    if (!isOpen) {
      $('#whenAsap').disabled = true; $('#whenTime').checked = true;
      $('#asapNote').textContent = `Сейчас закрыто, откроемся в ${S.open}:00`;
    }
    syncWhen();
    $('#checkout').classList.add('on');
    document.body.style.overflow = 'hidden';
    $('#fName').focus();
  }
  function closeCheckout() {
    $('#checkout').classList.remove('on');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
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

  function showDone(num, t, when, kind) {
    const note = kind === 'demo'
      ? '<b>Это демо-версия.</b> В рабочей версии здесь откроется оплата Яндекс Пэй, а после оплаты заказ сразу уйдёт владельцу в Telegram.'
      : kind === 'nopay' ? '<b>Тестовый режим:</b> заказ ушёл на кухню в Telegram, онлайн-оплата подключается.' : '';
    $('#sheet').classList.add('is-done');
    $('#sheet').innerHTML = `<div class="done">
      <div class="ok" aria-hidden="true">✓</div>
      <h3>Заказ ${num} принят</h3>
      <p>${t ? rub(t.total) + ' · ' : ''}привезём ${when}.${t ? ' Курьер позвонит по номеру ' + $('#fPhone').value + '.' : ''}</p>
      ${note ? `<div class="demo-note">${note}</div>` : ''}
      <button class="btn btn-red" type="button" data-close-co>Вернуться в меню</button></div>`;
    cart = {}; save(); refresh();
  }

  /* ---------- Возврат со страницы оплаты ---------- */
  function handleReturn() {
    const q = new URLSearchParams(location.search);
    const id = q.get('paid') || q.get('payfail') || q.get('payabort');
    if (!id) return;
    history.replaceState(null, '', location.pathname + location.hash);
    const num = id.split('-').slice(0, 2).join('-');
    lastFocus = document.activeElement;
    $('#checkout').classList.add('on');
    document.body.style.overflow = 'hidden';
    if (q.get('paid')) {
      showDone(num, null, '', 'ok');
      $('#sheet h3').textContent = `Оплата прошла — заказ ${num} готовим`;
      $('#sheet .done p').textContent = 'Курьер позвонит перед доставкой. Чек придёт на почту или в SMS.';
      return;
    }
    $('#sheet').classList.add('is-done');
    $('#sheet').innerHTML = `<div class="done"><div class="ok" aria-hidden="true" style="background:var(--red)">!</div>
      <h3>${q.get('payfail') ? 'Оплата не прошла' : 'Оплата отменена'}</h3>
      <p>Заказ ${num} не оплачен, поэтому мы его не готовим. Корзина сохранена — можно попробовать ещё раз.</p>
      <button class="btn btn-red" type="button" data-close-co>Вернуться к заказу</button></div>`;
  }

  /* ---------- Подсветка категории при прокрутке ---------- */
  function scrollSpy() {
    const links = Object.fromEntries($$('.cat').map(a => [a.dataset.cat, a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id.replace('cat-', '');
        $$('.cat').forEach(a => a.classList.toggle('active', a.dataset.cat === id));
        links[id].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.menu-cat').forEach(s => io.observe(s));
    // выше меню и ниже него ни одна категория не подсвечена
    const root = $('#menuRoot');
    addEventListener('scroll', () => {
      const r = root.getBoundingClientRect();
      if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) $$('.cat.active').forEach(a => a.classList.remove('active'));
    }, { passive: true });
  }

  /* ---------- События ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-open-cart],[data-close-cart],[data-close-co],#toCheckout');
    if (!t) { if (e.target === $('#checkout')) closeCheckout(); return; }
    if (t.dataset.add) setQty(t.dataset.add, (cart[t.dataset.add] || 0) + 1);
    else if (t.dataset.inc) setQty(t.dataset.inc, cart[t.dataset.inc] + 1);
    else if (t.dataset.dec) setQty(t.dataset.dec, cart[t.dataset.dec] - 1);
    else if (t.hasAttribute('data-open-cart')) openCart();
    else if (t.hasAttribute('data-close-cart')) closeCart();
    else if (t.hasAttribute('data-close-co')) { closeCheckout(); if (t.closest('.done')) location.reload(); }
    else if (t.id === 'toCheckout') openCheckout();
  });
  $('#overlay').addEventListener('click', closeCart);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('#checkout').classList.contains('on')) closeCheckout();
    else if ($('#drawer').classList.contains('on')) closeCart();
  });
  $('#coForm').addEventListener('submit', submit);
  $('#fPhone').addEventListener('input', phoneMask);
  $$('input[name="when"]').forEach(r => r.addEventListener('change', syncWhen));
  $$('#coForm input').forEach(i => i.addEventListener('input', () => { const f = i.closest('.f'); if (f) f.classList.remove('bad'); }));
  $('#fConsent').addEventListener('change', () => $('#consentRow').classList.remove('bad'));

  renderOpenState();
  renderMenu();
  refresh();
  scrollSpy();
  handleReturn();
  } // start
})();
