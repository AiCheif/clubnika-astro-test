/* Shared next-stream panel (Cloudflare Durable Object WebSocket + Sanity settings). */
(()=>{
const script=document.currentScript;
if(!script)return;

const rootUrl=script.src?new URL('../',script.src):new URL('./',location.href);
const cssHref=new URL('css/site-live-panel.css?v=8',rootUrl).href;
if(!Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(l=>l.href.split('?')[0]===cssHref.split('?')[0])){
  const linkEl=document.createElement('link');
  linkEl.rel='stylesheet';
  linkEl.href=cssHref;
  document.head.appendChild(linkEl);
}

const site=window.NikaSiteConfig;
if(!site||!site.liveDefaults||!Array.isArray(site.platforms))return;
const defaults=site.liveDefaults;
const streamSection=site.platforms.find(section=>section&&section.id==='stream-platforms');
const platforms=Array.isArray(streamSection?.links)?streamSection.links:[];

const hosts={youtube:['youtube.com','youtu.be'],twitch:['twitch.tv'],vkLive:['vkvideo.ru','vk.ru','vk.com']};
const replayHosts={youtube:['youtube.com','youtu.be'],vkVideo:['vkvideo.ru','vk.ru','vk.com'],vk:['vk.ru','vk.com','vkvideo.ru']};
const canOrder=script.hasAttribute('data-show-order');
const COMMENT_URL=new URL('support/',rootUrl).href;
const ORDER_URL=new URL('songs/',rootUrl).href;
const LIVE_JSON_URL=new URL('data/live.json',rootUrl).href;
const STREAMS_JSON_URL=new URL('data/streams.json',rootUrl).href;
const PROMPTS_JSON_URL=new URL('data/comment-prompts.json',rootUrl).href;

const LIVE_API_URL=(
  (typeof site.livePanel?.liveApiUrl==='string'&&site.livePanel.liveApiUrl.trim())||
  (typeof site.liveApiUrl==='string'&&site.liveApiUrl.trim())||
  'https://clubnika-admin.aicheif.workers.dev/api/live-state'
);
const LIVE_WS_URL=LIVE_API_URL
  ?LIVE_API_URL.replace(/^http/i,'ws').replace(/\/api\/live-state\/?$/,'/api/live-ws')
  :'';

const GRACE_MIN=45,SOON_MIN=5;
const YT_ID_RE=/^[a-zA-Z0-9_-]{11}$/;
const DATA_IMG_RE=/^data:image\/(?:jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/i;

const FALLBACK_PROMPTS=[
  'Какая песня сегодня попала прямо в настроение — и почему?',
  'Какой момент эфира вызвал улыбку или мурашки?',
  'С каким чувством вы закрыли трансляцию?',
  'Какую песню хочется услышать на следующем вечере?'
];

const links=platforms.map(link=>{
  const match=typeof link?.attrs==='string'?link.attrs.match(/data-live-platform="([^"]+)"/):null;
  if(!match)return '';
  const key=match[1];
  const label=link.text||key;
  const html=typeof link.html==='string'?link.html.replace('platform-mark','site-live-icon'):'';
  return `<a class="site-live-link" id="watch-${key}" href="${link.href}" aria-label="Смотреть на ${label}" title="${label}" ${link.attrs}>${html}</a>`;
}).join('');

if(!document.getElementById('live-announce-inline-style')){
  const styleEl=document.createElement('style');
  styleEl.id='live-announce-inline-style';
  styleEl.textContent=
    '.live-announce-preview{margin:0 0 12px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04)}'+
    '.live-announce-cover{position:relative;aspect-ratio:16/9;max-height:240px;overflow:hidden;background:rgba(0,0,0,.25)}'+
    '.live-announce-cover img{width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .25s ease}'+
    '.live-announce-cover img.is-loaded{opacity:1}'+
    '.live-announce-topic{margin:0;padding:10px 14px;font-weight:600;font-size:.98rem;line-height:1.35}'+
    '.live-replay-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}'+
    '.live-replay-btn[hidden]{display:none!important}'+
    '.live-replay-btn.is-vk-post .live-replay-icon svg path{fill:#0077ff}';
  document.head.appendChild(styleEl);
}

script.insertAdjacentHTML(
  'beforebegin',
  `<section class="site-live-panel is-loading" id="live-panel" aria-label="Ближайший эфир">`+
    `<div class="eyebrow site-live-label" id="live-label" hidden>● ПРЯМОЙ ЭФИР</div>`+
    `<div class="site-live-heading">`+
      `<h2 id="live-title"><span class="live-beacon" aria-hidden="true"></span><span></span></h2>`+
      `<div class="site-live-links" aria-label="Площадки трансляций" hidden>${links}</div>`+
    `</div>`+
    `<div class="site-live-body">`+
      `<div class="live-announce-preview" id="live-announce-preview" hidden>`+
        `<div class="live-announce-cover" id="live-announce-cover" hidden>`+
          `<img id="live-announce-img" alt="">`+
        `</div>`+
        `<p class="live-announce-topic" id="live-announce-topic" hidden></p>`+
      `</div>`+
      `<div class="site-live-clock" id="live-clock" role="timer" aria-live="off" hidden></div>`+
      `<div class="live-replay-actions" id="live-replay-actions" hidden>`+
        `<a class="live-replay-btn is-yt" id="live-replay-yt" href="https://www.youtube.com/@nikamoiseeva/streams" target="_blank" rel="noopener noreferrer">`+
          `<div class="live-replay-cover" id="live-replay-yt-cover" hidden>`+
            `<img id="live-replay-yt-img" alt="">`+
            `<span class="live-replay-play" aria-hidden="true">▶</span>`+
          `</div>`+
          `<div class="live-replay-main">`+
            `<span class="live-replay-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="5" fill="#fff"/><path d="m10 8 6 4-6 4z" fill="#e0002a"/></svg></span>`+
            `<span class="live-replay-copy">`+
              `<span class="live-replay-stream-title" id="live-replay-yt-title" hidden></span>`+
              `<strong>Комментарий на YouTube</strong>`+
              `<small>Пишите под видео (не в чате эфира) →</small>`+
            `</span>`+
          `</div>`+
        `</a>`+
        `<a class="live-replay-btn is-vk" id="live-replay-vkvideo" href="https://vkvideo.ru/@nikamoiseevaa" target="_blank" rel="noopener noreferrer">`+
          `<div class="live-replay-cover" id="live-replay-vkvideo-cover" hidden>`+
            `<img id="live-replay-vkvideo-img" alt="">`+
            `<span class="live-replay-play" aria-hidden="true">▶</span>`+
          `</div>`+
          `<div class="live-replay-main">`+
            `<span class="live-replay-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M7 5.5a2 2 0 0 1 3-.2l9 5.2a1.8 1.8 0 0 1 0 3l-9 5.2a2 2 0 0 1-3-1.7z" fill="#fff"/><path d="m8 5 5 3-5 9z" fill="#0077ff"/></svg></span>`+
            `<span class="live-replay-copy">`+
              `<span class="live-replay-stream-title" id="live-replay-vkvideo-title" hidden></span>`+
              `<strong>Комментарий в VK Видео</strong>`+
              `<small>На VK Видео Live комментариев нет — переходите сюда →</small>`+
            `</span>`+
          `</div>`+
        `</a>`+
        `<a class="live-replay-btn is-vk is-vk-post" id="live-replay-vk" href="https://vk.ru/nikamoiseevaa" target="_blank" rel="noopener noreferrer">`+
          `<div class="live-replay-cover" id="live-replay-vk-cover" hidden>`+
            `<img id="live-replay-vk-img" alt="">`+
            `<span class="live-replay-play" aria-hidden="true">▶</span>`+
          `</div>`+
          `<div class="live-replay-main">`+
            `<span class="live-replay-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#fff"/><path d="M12.7 16.5c-4.5 0-7.1-3.1-7.2-8.2h2.3c.1 3.7 1.7 5.3 3 5.6V8.3h2.1v3.2c1.3-.1 2.7-1.6 3.1-3.2h2.1c-.4 2-1.9 3.5-3 4.1 1.1.5 2.8 1.8 3.5 4.1h-2.3c-.5-1.6-1.8-2.8-3.4-3v3h-.2z" fill="#0077ff"/></svg></span>`+
            `<span class="live-replay-copy">`+
              `<span class="live-replay-stream-title" id="live-replay-vk-title" hidden></span>`+
              `<strong>Комментарий ВКонтакте</strong>`+
              `<small>Оставьте отзыв под записью в сообществе ВК →</small>`+
            `</span>`+
          `</div>`+
        `</a>`+
      `</div>`+
      `<div class="live-prompt-carousel" id="live-prompt-carousel" hidden>`+
        `<div class="live-prompt-head">`+
          `<span class="live-prompt-tag">💡 Не знаете, что написать? Идея для отзыва:</span>`+
          `<button type="button" class="live-prompt-next" id="live-prompt-next" title="Следующая тема" aria-label="Показать другую тему">↻</button>`+
        `</div>`+
        `<p class="live-prompt-text" id="live-prompt-text"></p>`+
      `</div>`+
      `<p id="live-date" hidden></p>`+
    `</div>`+
    `<a class="site-live-order is-comment-cta" id="live-cta" href="${COMMENT_URL}" hidden>✎ Оставить комментарий</a>`+
  `</section>`
);

const el=id=>document.getElementById(id);
const panel=el('live-panel'),clockEl=el('live-clock'),dateEl=el('live-date'),ctaEl=el('live-cta'),labelEl=el('live-label'),titleTextEl=el('live-title')?.querySelector('span:last-child');
const announceBoxEl=el('live-announce-preview'),announceCoverEl=el('live-announce-cover'),announceImgEl=el('live-announce-img'),announceTopicEl=el('live-announce-topic');
const carouselEl=el('live-prompt-carousel'),promptTextEl=el('live-prompt-text'),promptNextBtn=el('live-prompt-next');
const replayBoxEl=el('live-replay-actions');
if(!panel||!clockEl||!dateEl||!ctaEl||!labelEl||!titleTextEl)return;

function syncPreferredPlatform(){
  const vk=window.NikaVideoPreference?.get()==='vk';
  const liveLinks=panel.querySelector('.site-live-links');
  const preferred=el(vk?'watch-vkLive':'watch-youtube');
  if(preferred&&liveLinks)liveLinks.prepend(preferred);
  if(replayBoxEl){
    if(vk){
      const vkPost=el('live-replay-vk');
      const vkVid=el('live-replay-vkvideo');
      if(vkPost)replayBoxEl.prepend(vkPost);
      if(vkVid)replayBoxEl.prepend(vkVid);
    }else{
      const yt=el('live-replay-yt');
      if(yt)replayBoxEl.prepend(yt);
    }
  }
}
document.addEventListener('clubnika:video-platform-change',syncPreferredPlatform);
syncPreferredPlatform();

const fmtDayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
const fmtLocalDayKey=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'});
const fmtMskDateOnly=new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Moscow'});
const fmtMskTimeOnly=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
const fmtLocalTime=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit'});
const fmtLocalWeekday=new Intl.DateTimeFormat('ru-RU',{weekday:'short'});

let config={},streamsData={},hubSettings={},promptsList=[...FALLBACK_PROMPTS],loaded=false;
let refreshTimer=null,refreshIntervalMs=60000,refreshSeq=0,lastRefreshAt=0;
let ws=null,wsConnected=false,wsRetryMs=2000,wsRetryTimer=null,wsPingTimer=null;
let lastLinksKey='',lastDateKey='',lastCtaMode='',lastReplayKey='',lastCarouselPoolKey='',lastAnnounceKey='';
let promptIndex=0,carouselTimer=null;
const prevVals={d:null,h:null,m:null,s:null};
const UNIT_ORDER=['d','h','m','s'];

function setTitleText(text){if(titleTextEl.textContent!==text)titleTextEl.textContent=text;}

function validURL(value,allowed){
  if(typeof value!=='string'||!value.trim()||!Array.isArray(allowed))return null;
  try{
    const u=new URL(value.trim());
    const host=u.hostname.toLowerCase();
    return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&allowed.some(h=>host===h||host.endsWith('.'+h))?u.href:null;
  }catch{return null}
}

function validCoverURL(value){
  if(typeof value!=='string')return null;
  const trimmed=value.trim();
  if(!trimmed||trimmed.startsWith('//'))return null;
  if(DATA_IMG_RE.test(trimmed))return trimmed;
  if(/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)){
    try{const u=new URL(trimmed);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null}
  }
  if(/(?:^|\/)\.\.(?:\/|$)/.test(trimmed))return null;
  try{
    const u=new URL(trimmed,rootUrl);
    const sameOrigin=u.origin===rootUrl.origin||(rootUrl.protocol==='file:'&&u.protocol==='file:');
    return sameOrigin&&/\.(?:jpg|jpeg|png|webp|avif)$/i.test(u.pathname)?u.href:null;
  }catch{return null}
}

function extractYouTubeId(urlStr){
  try{
    const u=new URL(urlStr);
    const host=u.hostname.toLowerCase();
    let id=u.searchParams.get('v');
    if(!id&&(host==='youtu.be'||host.endsWith('.youtu.be')))id=u.pathname.slice(1).split('/')[0]||null;
    if(!id){const m=u.pathname.match(/^\/(?:live|shorts|embed)\/([^/?#]+)/);id=m?m[1]:null;}
    return id&&YT_ID_RE.test(id)?id:null;
  }catch{return null}
}

async function fetchYouTubeTitle(videoId){
  try{
    const res=await fetch('https://www.youtube.com/oembed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+videoId)+'&format=json');
    if(!res.ok)return null;
    const json=await res.json();
    return typeof json.title==='string'&&json.title.trim()?json.title.trim():null;
  }catch{return null}
}

function timestamp(value){
  if(typeof value!=='string')return NaN;
  const trimmed=value.trim();
  return /T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed)?Date.parse(trimmed):NaN;
}

function getScheduleConfig(){
  const lp=window.NikaSiteConfig?.livePanel||{};
  const days=Array.isArray(lp.scheduleDays)&&lp.scheduleDays.length
    ?lp.scheduleDays.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6)
    :[2,6];
  const hourMsk=Number.isInteger(lp.scheduleHourMsk)&&lp.scheduleHourMsk>=0&&lp.scheduleHourMsk<=23?lp.scheduleHourMsk:19;
  const minuteMsk=Number.isInteger(lp.scheduleMinuteMsk)&&lp.scheduleMinuteMsk>=0&&lp.scheduleMinuteMsk<=59?lp.scheduleMinuteMsk:30;
  return {days:days.length?days:[2,6],hourMsk,minuteMsk};
}

function getVkMode(){
  const previewMode=location.search.includes('sanity-preview=')?window.NikaSiteConfig?.livePanel?.afterStreamVkMode:'';
  const raw=previewMode||hubSettings.afterStreamVkMode||config.vkMode||window.NikaSiteConfig?.livePanel?.afterStreamVkMode||'both';
  return (raw==='vkVideo'||raw==='vk'||raw==='both')?raw:'both';
}

function lpText(key,fallback){
  const v=window.NikaSiteConfig?.livePanel?.[key];
  return typeof v==='string'&&v.trim()?v.trim():fallback;
}

function regularNext(now){
  const {days,hourMsk,minuteMsk}=getScheduleConfig();
  const moscow=new Date(now+3*3600000);
  for(let i=0;i<=7;i++){
    const mskDay=new Date(Date.UTC(moscow.getUTCFullYear(),moscow.getUTCMonth(),moscow.getUTCDate()+i,hourMsk,minuteMsk));
    const ts=mskDay.getTime()-3*3600000;
    if(days.includes(mskDay.getUTCDay())&&ts>now)return ts;
  }
  return null;
}

function regularPrev(now){
  const {days,hourMsk,minuteMsk}=getScheduleConfig();
  const moscow=new Date(now+3*3600000);
  for(let i=0;i>=-7;i--){
    const mskDay=new Date(Date.UTC(moscow.getUTCFullYear(),moscow.getUTCMonth(),moscow.getUTCDate()+i,hourMsk,minuteMsk));
    const ts=mskDay.getTime()-3*3600000;
    if(days.includes(mskDay.getUTCDay())&&ts<=now)return ts;
  }
  return null;
}

function plural(n,forms){
  const a=n%100,b=n%10;
  return forms[a>=11&&a<=14?2:b===1?0:b>=2&&b<=4?1:2];
}

function animEnabled(){
  const mode=document.documentElement.dataset.anim;
  if(mode==='off')return false;
  if(mode==='full'||mode==='soft')return true;
  return !(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function stopNumAnim(numEl){
  if(!numEl)return;
  if(numEl._introRaf){cancelAnimationFrame(numEl._introRaf);numEl._introRaf=0;}
  if(numEl._rollTimer){clearTimeout(numEl._rollTimer);numEl._rollTimer=0;}
}

function rollIntro(numEl,from,to,duration,delay){
  stopNumAnim(numEl);
  if(!animEnabled()||from===to){numEl.textContent=String(to);return;}
  const start=performance.now()+delay;
  function frame(now){
    if(now<start){numEl._introRaf=requestAnimationFrame(frame);return;}
    const t=Math.min((now-start)/duration,1);
    const eased=1-Math.pow(1-t,5);
    numEl.textContent=String(Math.round(from+(to-from)*eased));
    if(t<1){numEl._introRaf=requestAnimationFrame(frame);}
    else{numEl._introRaf=0;numEl.textContent=String(to);}
  }
  numEl.textContent=String(from);
  numEl._introRaf=requestAnimationFrame(frame);
}

function rollStep(numEl,from,to){
  stopNumAnim(numEl);
  if(!animEnabled()||from===to){numEl.textContent=String(to);return;}
  numEl.innerHTML=`<span class="clock-roll-track"><span class="clock-roll-old" aria-hidden="true">${from}</span><span class="clock-roll-new">${to}</span></span>`;
  numEl._rollTimer=setTimeout(()=>{numEl._rollTimer=0;if(numEl.isConnected)numEl.textContent=String(to);},860);
}

function insertPartInOrder(partEl,key){
  const targetIdx=UNIT_ORDER.indexOf(key);
  const existing=Array.from(clockEl.children);
  const nextSibling=existing.find(node=>UNIT_ORDER.indexOf(node.dataset.unit)>targetIdx);
  if(nextSibling)clockEl.insertBefore(partEl,nextSibling);
  else clockEl.appendChild(partEl);
}

function syncPart(key,value,forms,delay){
  let partEl=clockEl.querySelector(`[data-unit="${key}"]`);
  if(!partEl){
    partEl=document.createElement('span');
    partEl.className='clock-part';
    partEl.dataset.unit=key;
    partEl.innerHTML=`<strong class="clock-num">${value}</strong><span class="clock-unit">${plural(value,forms)}</span>`;
    insertPartInOrder(partEl,key);
    prevVals[key]=null;
  }
  const numEl=partEl.querySelector('.clock-num');
  const unitEl=partEl.querySelector('.clock-unit');
  const unitText=plural(value,forms);
  if(unitEl.textContent!==unitText)unitEl.textContent=unitText;
  if(prevVals[key]===null){
    if(key==='s'){stopNumAnim(numEl);numEl.textContent=String(value);}
    else{const startVal=value>0?Math.max(0,value-Math.min(value,15)):0;rollIntro(numEl,startVal,value,2300,delay);}
    prevVals[key]=value;
  }else if(prevVals[key]!==value){
    rollStep(numEl,prevVals[key],value);
    prevVals[key]=value;
  }
}

function clearClock(){
  clockEl.querySelectorAll('.clock-num').forEach(stopNumAnim);
  if(clockEl.children.length)clockEl.innerHTML='';
  clockEl.hidden=true;
  clockEl.removeAttribute('aria-label');
  prevVals.d=prevVals.h=prevVals.m=prevVals.s=null;
}

function hideAnnouncePreview(){
  if(!announceBoxEl)return;
  announceBoxEl.hidden=true;
  lastAnnounceKey='';
}

function showAnnouncePreview(){
  if(!announceBoxEl||!announceCoverEl||!announceImgEl||!announceTopicEl)return;
  const coverUrl=validCoverURL(config.cover)||validCoverURL(streamsData.cover);
  const topicText=typeof config.title==='string'?config.title.trim():'';
  if(!coverUrl&&!topicText){hideAnnouncePreview();return;}
  const sig=`${coverUrl||''}\0${topicText}`;
  announceBoxEl.hidden=false;
  if(sig===lastAnnounceKey)return;
  lastAnnounceKey=sig;

  announceTopicEl.textContent=topicText;
  announceTopicEl.hidden=!topicText;

  if(coverUrl){
    const resolvedUrl=coverUrl.startsWith('data:')?coverUrl:new URL(coverUrl,location.href).href;
    announceImgEl.alt=topicText||'Анонс ближайшего эфира';
    announceCoverEl.hidden=false;
    if(announceImgEl.getAttribute('src')!==resolvedUrl){
      announceImgEl.classList.remove('is-loaded');
      announceImgEl.onload=()=>{announceImgEl.classList.add('is-loaded')};
      announceImgEl.onerror=()=>{announceImgEl.classList.remove('is-loaded');announceImgEl.removeAttribute('src');announceCoverEl.hidden=true;};
      announceImgEl.src=resolvedUrl;
      if(announceImgEl.complete&&announceImgEl.naturalWidth>0)announceImgEl.classList.add('is-loaded');
    }
  }else{
    announceCoverEl.hidden=true;
    announceImgEl.classList.remove('is-loaded');
    announceImgEl.removeAttribute('src');
  }
}

function getCarouselPool(){
  const customQ=(typeof streamsData.question==='string'&&streamsData.question.trim())
    ?streamsData.question.trim()
    :(typeof config.question==='string'&&config.question.trim()?config.question.trim():'');
  if(!customQ)return promptsList;
  return [customQ,...promptsList.filter(q=>q!==customQ)];
}

function showPrompt(step=0,animate=true){
  const pool=getCarouselPool();
  if(!pool.length)return;
  promptIndex=(promptIndex+step+pool.length)%pool.length;
  const text=pool[promptIndex];
  clearTimeout(promptTextEl._swapTimer);
  promptTextEl._swapTimer=0;
  if(!animate||!animEnabled()){
    promptTextEl.classList.remove('is-switching');
    promptTextEl.textContent=`«${text}»`;
    return;
  }
  promptTextEl.classList.add('is-switching');
  promptTextEl._swapTimer=setTimeout(()=>{
    promptTextEl._swapTimer=0;
    promptTextEl.textContent=`«${text}»`;
    promptTextEl.classList.remove('is-switching');
  },220);
}

function startCarousel(){
  const pool=getCarouselPool();
  const poolKey=pool.join('\0');
  const wasHidden=carouselEl.hidden;
  if(!wasHidden&&carouselTimer&&poolKey===lastCarouselPoolKey)return;
  carouselEl.hidden=false;
  if(wasHidden||poolKey!==lastCarouselPoolKey){
    lastCarouselPoolKey=poolKey;
    promptIndex=0;
    showPrompt(0,false);
  }
  clearInterval(carouselTimer);
  carouselTimer=setInterval(()=>showPrompt(1,true),6500);
}

function stopCarousel(){
  carouselEl.hidden=true;
  clearInterval(carouselTimer);
  carouselTimer=null;
  clearTimeout(promptTextEl._swapTimer);
  promptTextEl._swapTimer=0;
  promptTextEl.classList.remove('is-switching');
  promptIndex=0;
  lastCarouselPoolKey='';
}

promptNextBtn?.addEventListener('click',()=>{
  showPrompt(1,true);
  if(carouselTimer){clearInterval(carouselTimer);carouselTimer=setInterval(()=>showPrompt(1,true),6500);}
});

function setReplayCardCover(key,coverUrl,altText){
  const coverBox=el(`live-replay-${key}-cover`);
  const img=el(`live-replay-${key}-img`);
  if(!coverBox||!img)return;
  if(!coverUrl){
    coverBox.hidden=true;img.classList.remove('is-loaded');img.removeAttribute('src');img.alt='';return;
  }
  const resolvedUrl=coverUrl.startsWith('data:')?coverUrl:new URL(coverUrl,location.href).href;
  img.alt=altText||'';
  coverBox.hidden=false;
  if(img.getAttribute('src')&&img.src===resolvedUrl){
    if(img.complete&&img.naturalWidth>0)img.classList.add('is-loaded');
    return;
  }
  img.classList.remove('is-loaded');
  img.onload=()=>{img.classList.add('is-loaded')};
  img.onerror=()=>{img.classList.remove('is-loaded');img.removeAttribute('src');coverBox.hidden=true;};
  img.src=resolvedUrl;
  if(img.complete&&img.naturalWidth>0)img.classList.add('is-loaded');
}

function setReplayCardTitle(key,titleText){
  const titleEl=el(`live-replay-${key}-title`);
  if(!titleEl)return;
  titleEl.textContent=titleText||'';
  titleEl.hidden=!titleText;
}

function updateReplayButtons(){
  const vkMode=getVkMode();
  const fallbackCover=validCoverURL(streamsData.cover)||validCoverURL(config.cover);
  const sig=JSON.stringify({
    vkMode,
    yt:streamsData.youtube||'',
    vkVideo:streamsData.vkVideo||'',
    vk:streamsData.vk||'',
    title:streamsData.title||config.title||'',
    cover:fallbackCover||''
  });
  if(sig===lastReplayKey)return;
  lastReplayKey=sig;

  const ytBtn=el('live-replay-yt');
  const vkVidBtn=el('live-replay-vkvideo');
  const vkPostBtn=el('live-replay-vk');
  if(vkVidBtn)vkVidBtn.hidden=vkMode==='vk';
  if(vkPostBtn)vkPostBtn.hidden=vkMode==='vkVideo';

  const commonTitle=(typeof streamsData.title==='string'&&streamsData.title.trim())||(typeof config.title==='string'?config.title.trim():'');

  const cards=[
    {dom:'yt',field:'youtube',hostKey:'youtube',fallback:'https://www.youtube.com/@nikamoiseeva/streams'},
    {dom:'vkvideo',field:'vkVideo',hostKey:'vkVideo',fallback:'https://vkvideo.ru/@nikamoiseevaa'},
    {dom:'vk',field:'vk',hostKey:'vk',fallback:'https://vk.ru/nikamoiseevaa'}
  ];

  for(const c of cards){
    const btn=el(`live-replay-${c.dom}`);
    if(!btn||btn.hidden)continue;
    const rawUrl=streamsData[c.field]||(c.dom==='yt'?config.links?.youtube:'');
    const url=validURL(rawUrl,replayHosts[c.hostKey]);
    if(!url){
      btn.href=c.fallback;
      btn.classList.remove('has-preview');
      setReplayCardTitle(c.dom,commonTitle);
      setReplayCardCover(c.dom,fallbackCover,commonTitle);
      continue;
    }

    btn.href=url;
    btn.classList.add('has-preview');
    setReplayCardTitle(c.dom,commonTitle);

    let coverUrl=fallbackCover;
    if(c.dom==='yt'){
      const videoId=extractYouTubeId(url);
      if(videoId){
        if(!coverUrl)coverUrl=`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`;
        if(!commonTitle){
          const expectedSig=sig;
          fetchYouTubeTitle(videoId).then(ytTitle=>{
            if(ytTitle&&lastReplayKey===expectedSig&&ytBtn?.classList.contains('has-preview')){
              setReplayCardTitle('yt',ytTitle);
            }
          });
        }
      }
    }
    setReplayCardCover(c.dom,coverUrl,commonTitle);
  }
}

function updateLinks(live){
  const sig=live+':'+Object.keys(defaults).map(k=>config.links?.[k]||'').join('|');
  if(sig===lastLinksKey)return;
  lastLinksKey=sig;
  for(const key of Object.keys(defaults)){
    const href=(live?validURL(config.links?.[key],hosts[key]):null)||defaults[key];
    const link=el('watch-'+key);
    if(link){link.href=href;link.hidden=false;}
    document.querySelectorAll('[data-live-platform="'+key+'"]').forEach(other=>other.href=href);
  }
}

function updateCta(mode){
  if(mode==='hidden'){ctaEl.hidden=true;lastCtaMode='hidden';return;}
  ctaEl.hidden=false;
  if(mode===lastCtaMode)return;
  lastCtaMode=mode;
  if(mode==='order'){
    ctaEl.href=ORDER_URL;
    ctaEl.textContent=lpText('orderButtonLabel','♫ Заказать песню');
    ctaEl.classList.remove('is-comment-cta');
  }else{
    ctaEl.href=COMMENT_URL;
    ctaEl.textContent='✎ Оставить комментарий';
    ctaEl.classList.add('is-comment-cta');
  }
}

function formatStreamDateHTML(ts,isToday){
  const iso=new Date(ts).toISOString();
  const mskTime=fmtMskTimeOnly.format(ts);
  const localTime=fmtLocalTime.format(ts);
  const sameDay=fmtLocalDayKey.format(ts)===fmtDayKey.format(ts);
  let localSuffix='';
  if(localTime!==mskTime||!sameDay){
    const localLabel=sameDay?localTime:`${fmtLocalWeekday.format(ts)}, ${localTime}`;
    localSuffix=` <span class="live-date-local">· у вас ${localLabel}</span>`;
  }
  if(isToday)return `<time datetime="${iso}">${fmtMskDateOnly.format(ts)}<span class="live-date-time">, около ${mskTime} МСК</span></time>${localSuffix}`;
  return `<time datetime="${iso}">${fmtMskDateOnly.format(ts)}<span class="live-date-time"> в ${mskTime} (МСК)</span></time>${localSuffix}`;
}

function setRefreshRate(ms){
  if(refreshIntervalMs===ms&&refreshTimer)return;
  refreshIntervalMs=ms;
  clearInterval(refreshTimer);
  refreshTimer=setInterval(refresh,ms);
}

function render(){
  const now=Date.now();
  window.__nikaLiveConfig=config;
  window.__nikaLiveHubData={live:config,streams:streamsData,settings:hubSettings};
  window.dispatchEvent(new CustomEvent('nika:live-state',{detail:config}));

  let status=config.status||'scheduled';
  if(status==='ended_pending'||status==='replay_ready')status='after_stream';

  const until=timestamp(config.liveUntil);
  const afterUntil=timestamp(config.afterStreamUntil);
  const cancelUntil=timestamp(config.cancelledUntil);

  if(status==='after_stream'&&Number.isFinite(afterUntil)&&afterUntil<=now)status='scheduled';
  if(status==='cancelled'&&Number.isFinite(cancelUntil)&&cancelUntil<=now)status='scheduled';

  const live=status==='live'&&Number.isFinite(until)&&until>now;
  const afterStream=status==='after_stream';
  const announced=status==='announced';
  const cancelled=status==='cancelled';
  const explicit=timestamp(config.nextStart);

  panel.classList.toggle('is-live',live);
  panel.classList.toggle('is-post-stream',afterStream);
  panel.querySelector('.site-live-links').hidden=!loaded||afterStream;
  labelEl.hidden=!loaded||!live;
  updateLinks(live);

  if(!loaded)return;
  panel.classList.remove('is-loading');

  if(afterStream){
    clearClock();
    hideAnnouncePreview();
    panel.classList.remove('is-today','is-late','is-announced');
    setTitleText('Спасибо за эфир! Поделитесь впечатлениями');
    updateReplayButtons();
    replayBoxEl.hidden=false;
    startCarousel();
    const afterMsg='Пишите отзыв именно в комментариях под записью (прокрутите под плеер), а не в чате трансляции — сообщения из чата после эфира пропадают.';
    if(lastDateKey!=='after_stream'){
      lastDateKey='after_stream';
      dateEl.textContent=afterMsg;
    }
    dateEl.hidden=false;
    updateCta('hidden');
    setRefreshRate(60000);
    return;
  }

  stopCarousel();
  replayBoxEl.hidden=true;

  const prev=regularPrev(now);
  const lastStart=Number.isFinite(explicit)?(explicit>now?null:Math.max(explicit,prev??0)):prev;
  const late=status!=='live'&&!cancelled&&lastStart!==null&&(now-lastStart)<GRACE_MIN*60000;
  const lateMin=late?Math.floor((now-lastStart)/60000):0;

  const selectedStart=!live&&!cancelled&&!late
    ?(Number.isFinite(explicit)&&explicit>now?explicit:regularNext(now))
    :null;

  const today=selectedStart!==null&&fmtDayKey.format(selectedStart)===fmtDayKey.format(now);
  const isStreamDay=live||late||today;
  const showAnnounced=announced&&!live&&!late&&selectedStart!==null;

  panel.classList.toggle('is-today',today||late);
  panel.classList.toggle('is-late',late);
  panel.classList.toggle('is-announced',showAnnounced);
  updateCta((canOrder&&isStreamDay)?'order':'hidden');
  setRefreshRate(late&&!wsConnected?20000:60000);

  if(live){
    clearClock();
    hideAnnouncePreview();
    setTitleText(lpText('titleOnline','Сейчас в эфире!'));
    const liveMsg=(typeof config.title==='string'&&config.title.trim())||lpText('onlineSubtitle','Присоединяйтесь к музыкальному вечеру!');
    if(lastDateKey!=='live:'+liveMsg){lastDateKey='live:'+liveMsg;dateEl.textContent=liveMsg;}
    dateEl.hidden=false;
    return;
  }

  if(late){
    clearClock();
    hideAnnouncePreview();
    const isSoon=lateMin<SOON_MIN;
    setTitleText(isSoon?'Эфир вот-вот начнётся!':'Чуть задерживаемся');
    const lateMsg=isSoon
      ?'Заходите на любую площадку — старт с минуты на минуту.'
      :'Небольшая техническая пауза, скоро начнём. Новости в Telegram.';
    if(lastDateKey!=='late:'+isSoon){lastDateKey='late:'+isSoon;dateEl.textContent=lateMsg;}
    dateEl.hidden=false;
    return;
  }

  if(!selectedStart){
    clearClock();
    hideAnnouncePreview();
    setTitleText(lpText('titleDefault','До нашего эфира'));
    const emptyMsg=(cancelled&&typeof config.telegramReminder==='string'&&config.telegramReminder.trim())
      ?config.telegramReminder.trim()
      :lpText('cancelFallback','Следите за анонсами ближайшего эфира в Telegram.');
    if(lastDateKey!=='empty:'+emptyMsg){lastDateKey='empty:'+emptyMsg;dateEl.textContent=emptyMsg;}
    dateEl.hidden=false;
    return;
  }

  if(showAnnounced){
    showAnnouncePreview();
    setTitleText(today?`${lpText('titleToday','Сегодня поём!')} Анонс эфира`:'Анонс ближайшего эфира');
  }else{
    hideAnnouncePreview();
    setTitleText(today?lpText('titleToday','Сегодня поём!'):lpText('titleDefault','До нашего эфира'));
  }

  clockEl.hidden=false;
  dateEl.hidden=false;

  const diffMs=Math.max(0,selectedStart-now);
  const totalSec=Math.ceil(diffMs/1000);
  const underHour=totalSec<3600;

  let items;
  if(underHour){
    const m=Math.floor(totalSec/60);
    const s=totalSec%60;
    items=[
      m?{key:'m',val:m,forms:['минута','минуты','минут']}:null,
      {key:'s',val:s,forms:['секунда','секунды','секунд']}
    ].filter(Boolean);
  }else{
    const totalMin=Math.ceil(diffMs/60000);
    const d=Math.floor(totalMin/1440);
    const h=Math.floor((totalMin%1440)/60);
    const m=totalMin%60;
    items=[
      d?{key:'d',val:d,forms:['день','дня','дней']}:null,
      (d||h)?{key:'h',val:h,forms:['час','часа','часов']}:null,
      {key:'m',val:m,forms:['минута','минуты','минут']}
    ].filter(Boolean);
  }

  const activeKeys=new Set(items.map(it=>it.key));
  clockEl.querySelectorAll('.clock-part').forEach(node=>{
    if(!activeKeys.has(node.dataset.unit)){
      stopNumAnim(node.querySelector('.clock-num'));
      prevVals[node.dataset.unit]=null;
      node.remove();
    }
  });

  items.forEach((it,idx)=>syncPart(it.key,it.val,it.forms,idx*240));
  const ariaLabel='До начала эфира: '+items.map(it=>`${it.val} ${plural(it.val,it.forms)}`).join(', ');
  if(clockEl.getAttribute('aria-label')!==ariaLabel)clockEl.setAttribute('aria-label',ariaLabel);

  const dateKey=`${selectedStart}:${today}`;
  if(dateKey!==lastDateKey){
    lastDateKey=dateKey;
    dateEl.innerHTML=formatStreamDateHTML(selectedStart,today);
  }
}

function applyHubPayload(data){
  if(!data||typeof data!=='object')return;
  if(data.live&&typeof data.live==='object')config=data.live;
  if(data.streams&&typeof data.streams==='object')streamsData=data.streams;
  if(data.settings&&typeof data.settings==='object')hubSettings=data.settings;
  ++refreshSeq;
  loaded=true;
  render();
}

function connectWebSocket(){
  if(!LIVE_WS_URL||!window.WebSocket||document.hidden)return;
  if(ws&&(ws.readyState===0||ws.readyState===1))return;
  clearTimeout(wsRetryTimer);
  try{
    ws=new WebSocket(LIVE_WS_URL);
    ws.onopen=()=>{
      wsConnected=true;
      wsRetryMs=2000;
      clearInterval(wsPingTimer);
      wsPingTimer=setInterval(()=>{
        if(ws&&ws.readyState===1&&!document.hidden)ws.send('ping');
      },45000);
    };
    ws.onmessage=(event)=>{
      if(event.data==='pong')return;
      try{applyHubPayload(JSON.parse(event.data));}catch{}
    };
    ws.onclose=()=>{
      wsConnected=false;
      clearInterval(wsPingTimer);
      if(!document.hidden){
        wsRetryTimer=setTimeout(connectWebSocket,wsRetryMs);
        wsRetryMs=Math.min(wsRetryMs*2,30000);
      }
    };
    ws.onerror=()=>{wsConnected=false;};
  }catch{
    wsConnected=false;
  }
}

async function readJsonObject(res){
  if(!res||!res.ok)return null;
  try{
    const data=await res.json();
    return data&&typeof data==='object'&&!Array.isArray(data)?data:null;
  }catch{return null}
}

async function loadPrompts(){
  try{
    const res=await fetch(PROMPTS_JSON_URL,{cache:'no-store'});
    if(!res.ok)return;
    const list=await res.json();
    if(Array.isArray(list)){
      const cleaned=list.filter(q=>typeof q==='string'&&q.trim()).map(q=>q.trim());
      if(cleaned.length){
        promptsList=cleaned;
        if(loaded&&!carouselEl.hidden)startCarousel();
      }
    }
  }catch{}
}

async function refresh(){
  if(wsConnected&&loaded)return;
  const seq=++refreshSeq;
  lastRefreshAt=Date.now();
  try{
    if(LIVE_API_URL){
      const hubData=await readJsonObject(await fetch(LIVE_API_URL,{cache:'no-store'}).catch(()=>null));
      if(seq===refreshSeq&&hubData&&hubData.live){
        applyHubPayload(hubData);
        return;
      }
    }
    const [liveRes,streamsRes]=await Promise.all([
      fetch(LIVE_JSON_URL,{cache:'no-store'}).catch(()=>null),
      fetch(STREAMS_JSON_URL,{cache:'no-store'}).catch(()=>null)
    ]);
    const [liveData,nextStreamsData]=await Promise.all([
      readJsonObject(liveRes),
      readJsonObject(streamsRes)
    ]);
    if(seq!==refreshSeq||(wsConnected&&loaded))return;
    if(liveData)config=liveData;
    if(nextStreamsData)streamsData=nextStreamsData;
  }finally{
    if(seq===refreshSeq){
      loaded=true;
      render();
    }
  }
}

loadPrompts();
refresh();
connectWebSocket();
setInterval(render,1000);
setRefreshRate(60000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    render();
    connectWebSocket();
    if(!wsConnected&&Date.now()-lastRefreshAt>=5000)refresh();
  }
});
window.__nikaLivePanelRefresh=()=>{
  lastCtaMode='';
  lastDateKey='';
  lastReplayKey='';
  render();
};
})();
