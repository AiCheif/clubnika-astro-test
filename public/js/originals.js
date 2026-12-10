(()=>{
 const rootUrl=document.currentScript?.src?new URL('../',document.currentScript.src):new URL('./',location.href);
 const siteUrl=(path='')=>window.nikaUrl?window.nikaUrl(path):new URL(String(path).replace(/^\/+/, ''),rootUrl).href;
 const resolveAsset=val=>{const s=String(val||'').trim();return !s?'':/^(?:https?:)?\/\/|^(?:data|blob):/i.test(s)?s:siteUrl(s);};
 const extractYtId=raw=>{
  if(!raw)return '';
  try{
    const u=new URL(raw);
    if(u.hostname==='youtu.be'||u.hostname==='www.youtu.be')return u.pathname.slice(1).split('/')[0]||'';
    if(u.searchParams.get('v'))return u.searchParams.get('v')||'';
    const m=u.pathname.match(/^\/(?:live|shorts|embed)\/([^/?#]+)/);
    return m?m[1]:'';
  }catch{return '';}
 };
 const release=window.NikaSiteConfig?.release||null;
 const listenLinks=window.NikaSiteConfig?.originalSongLinks||{};
 const legacyHistory={
  'Парень удалой':{date:'16 октября 2026',datetime:'2026-10-16',description:'Релиз в сотрудничестве с музыкальным агентством «ПРО ПЕСНИ» и студией ND Media.'},
  'Казачка':{date:'31 июля 2026',datetime:'2026-07-31',description:'Премьера песни, которую мы отметили отдельным праздничным музыкальным эфиром.'},
  'Неси меня река':{date:'2024',datetime:'2024',description:'Музыка Вячеслава Титова, слова Аллы Говоровой, аранжировка Сергея Бахтина.',video:'https://www.youtube.com/watch?v=d12L4DfqzY4'},
  'Вороны':{date:'2023',datetime:'2023',description:'Одна из выпущенных в 2023 году авторских композиций.',video:'https://www.youtube.com/watch?v=SL_ZyD_ojHs'}
 };
 const sanitySongs=Array.isArray(window.NikaSiteConfig?.originalSongs)&&window.NikaSiteConfig.originalSongs.length
  ? window.NikaSiteConfig.originalSongs
  : null;
 const songs=sanitySongs||(window.NikaSiteConfig?.originalSongOrder||[])
  .filter(title=>title===release?.title||title in listenLinks||title==='Письмецо')
  .map(title=>{
   const info=legacyHistory[title];
   const premiere=title===release?.title;
   return {
    slug:title==='Письмецо'?'pismetso':'',
    title,
    isFeatured:premiere,
    pageUrl:premiere?(release?.pageUrl||siteUrl('release/')):'',
    cover:premiere?(release?.cover||''):title==='Письмецо'?'img/pismetso.png':'',
    dateLabel:info?.date||'',
    datetime:info?.datetime||'',
    description:info?.description||'',
    listenUrl:listenLinks[title]||'',
    presave:premiere?(release?.presave||''):'',
    videoUrl:info?.video||'',
    availableForOrder:true,
    hasDetailPage:premiere
   };
  });
 const youtubeClips=typeof shortsCatalog!=='undefined'?shortsCatalog.items:[];
 const grid=document.getElementById('original-grid');
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 const link=(label,href,cls='original-button')=>{const a=el('a',cls,label);a.href=href;return a};
 const buttons=[...document.querySelectorAll('[data-original-platform]')];
 const status=document.getElementById('original-platform-status');
 let renderToken=0;
 function render(clips,platform){
 grid.replaceChildren();
 const releaseOut=Boolean(window.NikaSiteConfig?.isReleaseOut?.());
 for(const song of songs){
  const title=song.title;
  const videos=clips.filter(c=>c.type==='original'&&c.song===title).sort((a,b)=>(b.views||0)-(a.views||0));
  const shortsURL=siteUrl('videos/?type=original&song='+encodeURIComponent(title));
  const premiere=Boolean(song.isFeatured&&release&&title===release.title);
  const pageUrl=song.pageUrl?resolveAsset(song.pageUrl):(premiere?resolveAsset(release.pageUrl||'release/'):'');
  const hasDetailPage=Boolean(pageUrl&&(premiere||song.hasDetailPage));
  const coverSrc=premiere?resolveAsset(release.cover||song.cover):resolveAsset(song.cover);
  const card=el('article','original-card'+(premiere?' original-premiere':''));
  if(song.slug)card.id=song.slug;
  else if(title==='Письмецо')card.id='pismetso';

  const cover=hasDetailPage
   ? link('',pageUrl,'original-cover')
   : videos.length
     ? link('',shortsURL,'original-cover')
     : el('div','original-cover','♫');

  if(coverSrc){
   if(premiere)cover.setAttribute('aria-label','О премьере песни '+title);
   else if(hasDetailPage)cover.setAttribute('aria-label','О песне '+title);
   else if(videos.length)cover.setAttribute('aria-label','Смотреть сниппеты песни '+title);
   const img=el('img');
   img.alt=premiere?'':'Обложка песни '+title;
   img.src=coverSrc;
   if(!premiere){img.loading='lazy';img.addEventListener('error',()=>img.remove());}
   cover.append(img);
  }else if(videos.length){
   if(premiere)cover.setAttribute('aria-label','О премьере песни '+title);
   else if(hasDetailPage)cover.setAttribute('aria-label','О песне '+title);
   else cover.setAttribute('aria-label','Смотреть сниппеты песни '+title);
   cover.textContent='♫';
   const img=el('img');
   img.alt='';
   img.src=resolveAsset(videos[0].thumbnail)||(platform==='vk'?siteUrl('img/vk-clips-placeholder.svg'):'https://i.ytimg.com/vi/'+videos[0].id+'/hqdefault.jpg');
   img.loading='lazy';
   img.addEventListener('error',()=>img.remove());
   cover.append(img);
  }else if(hasDetailPage){
   cover.setAttribute('aria-label',premiere?'О премьере песни '+title:'О песне '+title);
  }

  const copy=el('div','original-card-copy');
  if(premiere)copy.append(el('span','original-premiere-badge',releaseOut?'✦ Новинка':'✦ Премьера'));
  const heading=el('h3');
  if(hasDetailPage)heading.append(link(title,pageUrl,''));
  else heading.textContent=title;
  copy.append(heading);
  if(!videos.length&&!premiere&&song.availableForOrder!==false&&!song.listenUrl)copy.append(el('small','','Можно заказать на эфире'));
  if(song.dateLabel){
   const dateEl=el('time','original-date',song.dateLabel);
   if(song.datetime)dateEl.dateTime=song.datetime;
   copy.append(dateEl);
  }
  if(song.description)copy.append(el('p','original-description',song.description));

  const actions=el('div','original-card-actions');
  const listenHref=premiere?(release.listenUrl||release.platforms?.[0]?.url||song.listenUrl||''):(song.listenUrl||'');
  if(premiere){
   if(releaseOut&&listenHref){
    const listenBtn=link('Слушать песню',listenHref,'original-button primary');
    listenBtn.target='_blank';listenBtn.rel='noopener noreferrer';
    actions.append(listenBtn);
   }else if(release.presave){
    const presave=link('Поддержать премьеру',release.presave,'original-button primary');
    presave.target='_blank';presave.rel='noopener noreferrer';presave.dataset.analyticsPresave='true';
    actions.append(presave);
   }
   if(videos.length)actions.append(link('▶ Сниппеты ('+videos.length+')',shortsURL));
   if(pageUrl)actions.append(link('О премьере',pageUrl));
  }else{
   if(hasDetailPage)actions.append(link('О песне',pageUrl,'original-button primary'));
   if(videos.length)actions.append(link('▶ Сниппеты ('+videos.length+')',shortsURL));
   if(song.availableForOrder!==false)actions.append(link('♫ Заказать',siteUrl('songs/?filter=original&q='+encodeURIComponent(title)),hasDetailPage?'original-button':'original-button primary'));
   if(listenHref){
    const listen=link('Слушать',listenHref);
    listen.target='_blank';listen.rel='noopener noreferrer';
    actions.append(listen);
   }
  }
  if(song.videoUrl){
   const video=link(platform==='vk'?'Только YouTube':'Видео',song.videoUrl);
   video.target='_blank';video.rel='noopener noreferrer';
   const ytId=extractYtId(song.videoUrl);
   if(ytId)Object.assign(video.dataset,{videoId:ytId,videoPlatform:'youtube',videoType:'stream',videoTitle:title,videoPlayer:'always'});
   actions.append(video);
  }
  copy.append(actions);card.append(cover,copy);grid.append(card);
 }
 }
 async function syncPlatform(){
   const token=++renderToken;
   const platform=window.NikaVideoPreference?.get()||'youtube';
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.originalPlatform===platform)));
   const picker=document.getElementById('video-platform-picker');if(picker)picker.value=platform;
   if(platform==='youtube'){if(status)status.hidden=true;render(youtubeClips,platform);}
   else {
     if(status){status.hidden=false;status.textContent='Загрузка клипов VK…';}
     try{const clips=await window.NikaVideoPreference.loadVkClips();if(token!==renderToken)return;render(clips,platform);if(status)status.hidden=true;}
     catch{if(token!==renderToken)return;render([],platform);if(status){status.hidden=false;status.textContent='Не удалось загрузить клипы VK.';}}
   }
   const targetId=decodeURIComponent(location.hash.replace(/^#/,''));
   if(targetId)requestAnimationFrame(()=>document.getElementById(targetId)?.scrollIntoView({block:'center'}));
 }
 buttons.forEach(b=>b.addEventListener('click',()=>window.NikaVideoPreference?.set(b.dataset.originalPlatform)));
 document.addEventListener('clubnika:video-platform-change',syncPlatform);
 syncPlatform();
})();
