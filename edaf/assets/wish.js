(()=>{
 const form=document.querySelector('#wishForm'), box=document.querySelector('#wish'), field=document.querySelector('#suggestion');
 const status=document.querySelector('#wishStatus'), send=document.querySelector('#sendWish'), share=document.querySelector('#shareWish');
 const live=document.documentElement.hasAttribute('data-wishes')&&location.protocol==='https:'&&['www.yemek.ru','yemek.ru'].includes(location.hostname);
 if(!live){
    document.querySelector('#wishNote').textContent='Здесь можно подготовить текст и поделиться им с тем, кто прислал ссылку. На кухню он автоматически не отправляется.';
    send.textContent='Скопировать пожелание';
    share.hidden=!navigator.share;
 }
 document.querySelectorAll('[data-wish]').forEach(button=>button.onclick=()=>{
    status.textContent='';box.showModal();
 });
 const text=()=>'Пожелание для меню YEMEK — '+field.value.trim();
 share.onclick=async()=>{
    if(!field.value.trim()||!form.reportValidity())return;
    try{await navigator.share({text:text()})}catch(e){if(e.name!=='AbortError')status.textContent='Можно скопировать текст вручную.'}
 };
 field.oninput=()=>{status.textContent=''};
 form.onsubmit=async e=>{
    e.preventDefault();
    if(field.value.trim().length<2){status.textContent='Напишите название блюда.';return}
    if(!live){
      try{await navigator.clipboard.writeText(text());status.textContent='Скопировано. Вставьте текст в сообщение.'}
      catch{field.select();status.textContent='Выделенный текст можно скопировать вручную.'}
      return;
    }
    send.disabled=true;field.readOnly=true;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
    try{
       const res=await fetch('wish.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({wish:field.value.trim(),website:document.querySelector('#verification').value}),signal:controller.signal});
       if(res.status===429){status.textContent='Подождите минуту перед следующим пожеланием.';return}
       if(res.status===422){status.textContent='Напишите пожелание без ссылок и контактных данных.';return}
       if(!res.ok||!(await res.json()).ok)throw Error();
       form.reset();status.textContent='Спасибо! Пожелание передано команде YEMEK.';
    }catch{status.textContent='Не удалось подтвердить отправку. Сохраните текст и попробуйте позже.'}
    finally{clearTimeout(timeout);send.disabled=false;field.readOnly=false}
 };
})();