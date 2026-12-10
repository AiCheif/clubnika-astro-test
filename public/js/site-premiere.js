/* Карточка анонса премьеры. */
(()=>{
  const script=document.currentScript;
  const rootUrl=script?.src?new URL('../',script.src):new URL('./',location.href);
  const basePrefix=rootUrl.pathname.replace(/^\/+|\/+$/g,'');
  const stripBase=path=>{
    let p=String(path||'').trim().replace(/^\/+/,'');
    if(basePrefix){
      while(p===basePrefix||p.startsWith(basePrefix+'/'))p=p.slice(basePrefix.length).replace(/^\/+/,'');
    }
    return p;
  };
  const siteUrl=(path='')=>{const clean=stripBase(path);return window.nikaUrl?window.nikaUrl(clean):new URL(clean,rootUrl).href;};
  const resolveAsset=val=>{const s=String(val||'').trim();return !s?'':/^(?:https?:)?\/\/|^(?:data|blob):/i.test(s)?s:siteUrl(s);};
  const config=window.NikaSiteConfig;
  const release=config?.release;
  if(!release)return;
  const releaseUrl=release.pageUrl?resolveAsset(release.pageUrl):siteUrl('release/');
  script.insertAdjacentHTML('beforebegin', `<section id="news" class="home-premiere-section" aria-label="Анонс новой песни">
  <div class="premiere-banner home-premiere">
    <div class="song-decor-layer" aria-hidden="true"></div>
    <a class="premiere-details-link" href="${releaseUrl}" aria-label="О премьере песни"></a>
    <img class="premiere-cover" alt="" width="1120" height="1120">
    <div class="premiere-copy">
      <div class="premiere-status"><div class="premiere-flag">СКОРО ПРЕМЬЕРА</div><time class="premiere-date" hidden></time></div>
      <div class="premiere-subtitle">моей новой песни</div>
      <h2></h2>
      <div class="premiere-remaining" hidden></div>
    </div>
    <span class="premiere-details-hint" aria-hidden="true">Подробнее о премьере <span class="premiere-arrow">→</span></span>
    <a class="premiere-cta" hidden><span></span><span class="premiere-arrow" aria-hidden="true">↗</span></a>
  </div>
</section>`);
  const card=script.previousElementSibling.querySelector('.premiere-banner');
  if(release.slug)card.dataset.songSlug=release.slug;
  const cta=card.querySelector('.premiere-cta');
  card.querySelector('.premiere-details-link').setAttribute('aria-label','О премьере песни «'+release.title+'»');
  const image=card.querySelector('img');
  const coverUrl=resolveAsset(release.cover);
  image.src=coverUrl;
  if(coverUrl)card.style.setProperty('--premiere-cover',`url(${JSON.stringify(coverUrl)})`);
  image.alt='Обложка сингла «'+release.title+'»';
  card.querySelector('h2').textContent=release.title;
  const date=card.querySelector('.premiere-date');
  const remainingLabel=card.querySelector('.premiere-remaining');
  const releaseDate=Date.parse(release.date);
  const dateLabel=Number.isFinite(releaseDate)?new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'}).format(releaseDate):'';
  if(Number.isFinite(releaseDate)){
    date.dateTime=release.date;
    date.textContent=dateLabel;
  }
  function httpsUrl(value){
    if(!value)return null;
    try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}
  }
  function update(){
    const out=config.isReleaseOut();
    const presave=httpsUrl(release.presave);
    const listen=httpsUrl(release.listenUrl)||(release.platforms||[]).map(p=>httpsUrl(p?.url)).find(Boolean);
    const href=out?(listen||presave):null;
    const label=listen?'Слушать песню':'Страница релиза';
    card.dataset.releaseState=out?'out':'upcoming';
    date.hidden=out||!Number.isFinite(releaseDate);
    remainingLabel.hidden=date.hidden;
    if(!date.hidden){
      const remaining=Math.max(0,releaseDate-Date.now());
      const days=Math.ceil(remaining/86400000), hours=Math.ceil(remaining/3600000), minutes=Math.ceil(remaining/60000);
      const format=(n,unit)=>new Intl.NumberFormat('ru-RU',{style:'unit',unit,unitDisplay:'long'}).format(n);
      const duration=remaining>86400000?format(days,'day'):remaining>3600000?format(hours,'hour'):format(minutes,'minute');
      remainingLabel.textContent=`осталось ${duration}`;
    }
    card.querySelector('.premiere-flag').textContent=out?'ПРЕМЬЕРА СОСТОЯЛАСЬ':'СКОРО ПРЕМЬЕРА';
    card.querySelector('.premiere-subtitle').textContent=out?'моя новая песня':'моей новой песни';
    cta.hidden=!out||!href;
    if(href){cta.href=href;cta.target='_blank';cta.rel='noopener noreferrer';cta.querySelector('span').textContent=label;}
    else cta.removeAttribute('href');
  }
  update();setInterval(update,30000);
})();
