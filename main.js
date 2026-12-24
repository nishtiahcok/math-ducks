'use strict';

const $ = id => document.getElementById(id);
const playButton = $('play'), audioButton = $('sound');
let round, typed='', notice='', noticeUntil=0, voice=null, voiceTimeout;
let flightStart=0, transitionStart=0, transitionLeft=0, flightEnd, direction=1, phaseOffset=0;

const levels=['easy','normal','hard'];
const locales=['en','ru'];
const options=$('options');
function recall(key, values, fallback) {
  try {
    const saved=localStorage.getItem('ducks.'+key);
    if(values.includes(saved)) return saved;
  } catch {} // File previews and private windows may disable storage.
  return fallback;
}
let language=recall('lang',locales,'en'), level=recall('level',levels,'easy');
let scene, previousWin;
const tr=(en,ru)=>language==='ru'?ru:en;
const levelLabel=id=>tr(id,['легко','средне','сложно'][levels.indexOf(id)]);
const inputs=$('inputs'), pad=$('pad'), speak=$('speak'), togglePad=$('togglePad');
const warning=$('warning'), proceed=$('continueKeys'), rotate=$('rotate');
const keys=['1','2','3','4','5','6','7','8','9','Backspace','0','Enter'];
const keyButtons=keys.map(key=>{
  const button=document.createElement('button');
  button.id=key==='Enter'?'ok':key==='Backspace'?'erase':'digit'+key;
  button.setAttribute('aria-label',key);
  button.addEventListener('click',()=>enterKey(key));
  pad.append(button);
  return button;
});
const recognition=()=>window.SpeechRecognition || window.webkitSpeechRecognition;
const touch=matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && !matchMedia('(hover: hover)').matches);
let keysOnly=false, pausedAt=null, away=false;
const blocked=()=>away || document.hidden || !rotate.hidden || !warning.hidden;
const fieldMid=()=>mid-(pad.hidden?0:72);

function showPad(open){
  pad.hidden=!open;
  togglePad.setAttribute('aria-expanded',String(open));
  togglePad.setAttribute('aria-label',open?tr('Hide keypad','Скрыть клавиатуру'):tr('Show keypad','Открыть клавиатуру'));
  layoutInputs();
}
function layoutInputs(){
  const cx=fieldMid();
  position(speak,cx-86,211,116,48);
  position(togglePad,keysOnly?cx-26:cx+36,211,52,48);
  keyButtons.forEach((button,i)=>position(button,W-141+i%3*44,55+Math.floor(i/3)*50,44,50));
  position(proceed,mid-137,163,274,46);
}
function inputBar(){
  const cx=fieldMid();
  if(!speak.hidden){
    const y=arcadeKey(speak,cx-86,211,116,48,voice?'#9df372':gold);
    micIcon(cx-65,y,ink);
    word(voice?tr('ON','ВКЛ'):tr('SPEAK','ГОЛОС'),cx-20,y-7,2,ink);
    if(voice) for(let j=0;j<3;j++){
      const h=4+Math.round(4*Math.sin(performance.now()/90+j));
      box(cx+4+j*5,y-h,3,2*h+2,ink);
    }
  }
  const kx=keysOnly?cx:cx+62;
  const ky=arcadeKey(togglePad,kx-26,211,52,48,pad.hidden?'#bceaff':'#97dbfe');
  keyboardIcon(kx,ky,ink);
  if(pad.hidden)return;
  plaque(W-145,51,140,208);
  keys.forEach((key,i)=>{
    const x=W-141+i%3*44;
    const y=arcadeKey(keyButtons[i],x+1,56+Math.floor(i/3)*50,42,48,
      key==='Enter'?'#9aef63':key==='Backspace'?'#ffa270':white);
    if(key==='Backspace')eraseIcon(x+22,y);
    else if(key==='Enter')word('OK',x+22,y-7,2,ink,0,1);
    else word(key,x+22,y-10,3,ink,0,1);
  });
}
function offerKeys(denied=false){
  const title=denied?tr('Microphone blocked','Нет доступа к микрофону'):tr('Voice unavailable','Голос недоступен');
  const hint=denied?tr('Check microphone permissions','Проверь доступ в настройках'):tr('For voice try Chrome or Safari','Для голоса попробуй Chrome или Safari');
  const action=tr('Play with keyboard','Играть с клавиатурой');
  $('message').textContent=title+'. '+hint;
  proceed.setAttribute('aria-label',action);
  warning.hidden=false;
  for(const el of [options,playButton,inputs,audioButton])el.inert=true;
  syncPause();
  proceed.focus({preventScroll:true});
}
function drawWarning(){
  box(0,0,W,H,'rgba(12,21,52,.65)');
  plaque(mid-154,45,308,179);
  micIcon(mid,72,white);
  line(mid-13,60,mid+11,84,'#ff694d',3);
  const [title,hint]=$('message').textContent.split('. ');
  word(title,mid,99,2,gold);
  word(hint,mid,130,1,white);
  const y=arcadeKey(proceed,mid-137,163,274,46,gold);
  word(proceed.getAttribute('aria-label'),mid,y-7,2,ink);
}
function useKeyboard(){
  if(warning.hidden || !rotate.hidden)return;
  warning.hidden=true;
  for(const el of [options,playButton,inputs,audioButton])el.inert=false;
  keysOnly=true;
  syncPause();
  if(!round || round.phase==='over')start();
  else {
    speak.hidden=true;
    showPad(true);
    say(tr('Type your answer','Введи число'));
  }
}
function syncPause(){
  const portrait=touch && window.innerHeight>window.innerWidth;
  rotate.hidden=!portrait;
  document.querySelector('main').inert=portrait;
  const now=performance.now();
  if(blocked()){
    if(pausedAt!==null)return;
    if(voice){stopVoice();say('');}
    pausedAt=now;
    round?.pause(now);
    sound.pause(true);
  }else if(pausedAt!==null){
    const duration=now-pausedAt;
    flightStart+=duration;
    transitionStart+=duration;
    noticeUntil+=duration;
    round?.resume(now);
    pausedAt=null;
    sound.pause(false);
  }
}
document.addEventListener('visibilitychange',syncPause);
window.addEventListener('pagehide',()=>{away=true;syncPause();});
window.addEventListener('pageshow',()=>{away=false;syncPause();});
window.addEventListener('resize',()=>{syncPause();layout();});
proceed.addEventListener('click',useKeyboard);
togglePad.addEventListener('click',()=>{
  if(blocked() || round?.phase!=='flying')return;
  stopVoice();
  say('');
  showPad(pad.hidden);
});
speak.addEventListener('click',listen);
inputs.addEventListener('click',e=>e.target.blur());

function refreshLabels() {
  document.documentElement.lang=language;
  rotate.textContent=tr('Rotate your phone','Поверни телефон');
  speak.setAttribute('aria-label',tr('Speak','Говорить'));
  $('erase').setAttribute('aria-label',tr('Erase','Стереть'));
  $('ok').setAttribute('aria-label','OK');
  canvas.setAttribute('aria-label',tr('Hit 6 of 10 ducks. Use the microphone or keypad.',
    'Попади в 6 из 10 уток. Нажми микрофон или введи ответ.'));
  $('scoreLabel').textContent=tr('Score','Очки');
  audioButton.setAttribute('aria-label',sound.muted?tr('Unmute','Включить звук'):tr('Mute','Выключить звук'));
  playButton.setAttribute('aria-label',round?tr('Play again','Ещё раз'):tr('Start','Старт'));
  for(const id of levels) $(id).setAttribute('aria-label',levelLabel(id));
  for(const id of [...levels,...locales]) $(id).setAttribute('aria-pressed',String(id===language||id===level));
  if(round?.phase==='over') $('problem').textContent=round.won?tr('You win!','Победа!'):tr('Nice try!','Почти!');
}
options.addEventListener('click',e=>{
  const id=e.target.id;
  if(locales.includes(id)) language=id;
  else if(levels.includes(id)) level=id;
  else return;
  try {
    localStorage.setItem('ducks.lang',language);
    localStorage.setItem('ducks.level',level);
  } catch {}
  refreshLabels();
  e.target.blur();
});
function position(el,x,y,w,h) {
  Object.assign(el.style,{left:100*x/W+'%',top:100*y/H+'%',width:100*w/W+'%',height:100*h/H+'%'});
}
function layout(){
  if(!canvas.clientHeight)return;
  W=Math.max(346,Math.round(H*canvas.clientWidth/canvas.clientHeight));
  mid=Math.round(W/2);
  canvas.width=W;canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  buildLandscape();
  layoutInputs();
  position(audioButton,W-40,4,38,35);
  position($('en'),8,4,28,34);
  position($('ru'),36,4,29,34);
  const end=round?.phase==='over';
  levels.forEach((id,i)=>position($(id),mid-76+i*51,end?191:110,50,30));
  if(end) position(playButton,mid-81,221,162,32);
  else position(playButton,mid-50,142,100,32);
}
if(window.ResizeObserver)new ResizeObserver(layout).observe(canvas);
function say(message,ms=1500) {
  notice=message;
  noticeUntil=performance.now()+ms;
  $('notice').textContent=message;
}
function nextFlight(now) {
  inputs.hidden=false;
  typed='';
  say('');
  flightStart=now;
  phaseOffset=Math.random()*Math.PI*2;
  direction=round.index%2 ? -1 : 1;
  $('progress').textContent=(round.index+1)+'/10';
  const {a,op,b}=round.question;
  $('problem').textContent=a+' '+op+' '+b+' = ?';
  sound.launch();
}
function start() {
  if(blocked() || (round && round.phase!=='over'))return;
  if(!keysOnly && !recognition()){offerKeys();return;}
  document.body.classList.add('playing');
  speak.hidden=keysOnly;
  showPad(keysOnly);
  layout();
  sound.unlock();
  sound.playMusic();
  options.hidden=true;
  playButton.hidden=true;
  const now=performance.now();
  round=new Round(now,level);
  $('score').textContent='0';
  nextFlight(now);
}
playButton.addEventListener('click',start);
audioButton.addEventListener('click',()=>{
  sound.unlock();
  sound.toggle();
  refreshLabels();
  audioButton.blur();
});
function flight(now) {
  const age=(now-flightStart)/1000;
  const a=age*1.03-Math.PI/2;
  const cx=fieldMid();
  const x=cx+direction*(cx-54)*Math.sin(a);
  const y=145+Math.cos(2.4*age+phaseOffset)*15+Math.sin(3.1*age)*6;
  return {x,y,dir:Math.cos(a)>=0?direction:-direction};
}
function transition(now) {
  inputs.hidden=true;
  transitionStart=now;
  transitionLeft=round.timeLeft(now);
  flightEnd=flight(now);
  typed='';
  const hit=round.phase==='hit';
  say(hit?'+100':tr('Time up!','Время!'),650);
  $('score').textContent=String(round.score);
  if(hit) sound.hit(); else sound.miss();
}
function submit(value) {
  const now=performance.now();
  const outcome=round.submit(value,now);
  typed='';
  if (outcome==='wrong') {
    sound.retry();
    say(tr('Try again!','Ещё раз!'));
  } else if(outcome) transition(now);
}

// Session identity also guards against late results arriving after a typed answer.
function stopVoice() {
  if(!voice) return;
  const old=voice;
  voice=null;
  speak.setAttribute('aria-pressed','false');
  clearTimeout(voiceTimeout);
  sound.quiet(false);
  round.resume(performance.now());
  try {old.abort();} catch {}
}
function listen(){
  if(blocked() || voice || round?.phase!=='flying')return;
  if(keysOnly){showPad(true);return;}
  const Recognition=recognition();
  if(!Recognition){offerKeys();return;}
  if(!round.pause(performance.now()))return;
  sound.unlock();
  typed='';
  sound.quiet(true);
  say(tr('Get ready...','Приготовься...'),10000);
  try {
    const session=new Recognition();
    voice=session;
    speak.setAttribute('aria-pressed','true');
    session.lang=tr('en-US','ru-RU');
    session.continuous=false;
    session.interimResults=false;
    session.onaudiostart=session.onstart=()=>{
      if(voice===session)say(tr('Speak!','Говори!'),10000);
    };
    function finish(answer,error){
      if(voice!==session)return;
      stopVoice();
      if(answer!==null){submit(answer);return;}
      if(['not-allowed','service-not-allowed','audio-capture','language-not-supported'].includes(error)){
        say('');
        offerKeys(error==='not-allowed');
      }else if(error && !['no-speech','aborted'].includes(error)){
        showPad(true);
        say(tr('Type your answer','Введи число'),2200);
      }else say(tr('Say it again','Повтори'),2200);
    }
    session.onresult=event=>{
      const result=event.results?.[event.resultIndex??0];
      if(result?.isFinal===false)return;
      finish(numberFromSpeech(result?.[0]?.transcript??''));
    };
    session.onnomatch=session.onend=()=>finish(null);
    session.onerror=event=>finish(null,event.error);
    voiceTimeout=setTimeout(()=>finish(null,'timeout'),10000);
    session.start();
  } catch(error) {
    stopVoice();
    round.resume(performance.now());
    sound.quiet(false);
    say('');
    offerKeys(error.name==='NotAllowedError');
  }
}
function enterKey(key){
  if(blocked() || round?.phase!=='flying')return;
  if(key===' '){listen();return;}
  if(!/^[0-9]$/.test(key) && !['Enter','Backspace','Escape'].includes(key))return;
  stopVoice();
  sound.unlock();
  say('');
  if(key==='Backspace')typed=typed.slice(0,-1);
  else if(key==='Escape')typed='';
  else if(key==='Enter'){
    if(typed)submit(Number(typed));
  }else typed=(typed.length===3?'':typed)+key;
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey || blocked())return;
  const submitting=e.key==='Enter' && typed;
  if(e.target instanceof HTMLButtonElement && ['Enter',' '].includes(e.key) && !submitting)return;
  if([' ','Enter','Backspace','Escape'].includes(e.key))e.preventDefault();
  if(e.repeat)return;
  if(!round || round.phase==='over'){
    if(e.key==='Enter'||e.key===' ')start();
    return;
  }
  enterKey(e.key);
});
function tick(now) {
  if(!round) return;
  if(round.phase==='flying'){
    if(round.expire(now)) transition(now);
  } else if(round.phase!=='over' && now-transitionStart>=1850) {
    round.advance(now);
    if(round.phase==='over'){
      transitionStart=now;
      scene=chooseScene(round.hits,previousWin);
      if(round.won && scene!=='fireworks') previousWin=scene;
      document.body.classList.remove('playing');
      options.hidden=false;
      playButton.hidden=false;
      refreshLabels();
      layout();
      say('');
      sound.finish(round.won);
    } else nextFlight(now);
  }
}

function plaque(x,y,w,h){
  panel(x,y+1,w,h,ink,3);
  panel(x+1,y+1,w-2,h-2,'#496493',2);
  panel(x+2,y+2,w-4,h-4,'#202d55',2);
}
function soundIcon(){
  const x=W-34,y=10;
  plaque(x,y,24,22);
  const c=audioButton.matches(':hover')?gold:white;
  box(x+5,y+9,4,5,c);
  for(let i=0;i<4;i++) box(x+8+i,y+9-i,1,5+i*2,c);
  if(sound.muted){
    line(x+14,y+9,x+18,y+13,c);line(x+14,y+13,x+18,y+9,c);
  } else {
    box(x+14,y+9,1,5,c);box(x+17,y+8,1,7,c);
    box(x+16,y+7,1,1,c);box(x+16,y+15,1,1,c);
  }
}
function button(label,y,w) {
  const x=mid-w/2;
  const pressed=playButton.matches(':active'), hover=playButton.matches(':hover');
  if(pressed)y+=2;
  panel(x,y,w,pressed?30:32,ink,4);
  panel(x+2,y+2,w-4,pressed?25:27,'#952b49',3);
  panel(x+2,y+2,w-4,23,'#ffb151',3);
  panel(x+3,y+4,w-6,21,hover?'#ff6840':'#f44332',2);
  box(x+5,y+23,w-10,2,'#d72e30');
  box(x+6,y+3,10,1,'#ffeb98');
  for(let i=0;i<8;i++)box(x+12+i,y+8+Math.floor(i*.75),1,13-Math.floor(i*.75)*2,white);
  word(label,mid+7,y+9,2,'#b73135',0,1);
  word(label,mid+7,y+7,2,white,0,1);
}
function choices(y){
  function choice(id,x,top,width,label,selected){
    plaque(x,top,width,20);
    const hover=$(id).matches(':hover');
    if(selected || hover) panel(x+2,top+2,width-4,16,selected?gold:'#476795',2);
    word(label,x+width/2,top+6,1,selected?ink:white);
  }
  locales.forEach((id,i)=>choice(id,10+i*27,10,26,id,id===language));
  levels.forEach((id,i)=>choice(id,mid-76+i*51,y,50,levelLabel(id),id===level));
}
function controls(){
  const y=238;
  plaque(mid-116,y,232,23);
  function key(label,x,w){
    panel(mid+x,y+5,w,14,'#8fa6c3',1);
    panel(mid+x,y+5,w,12,white,1);
    word(label,mid+x+w/2,y+7,1,ink);
  }
  key(tr('SPACE','ПРОБЕЛ'),-108,42);
  word(tr('SPEAK','ГОЛОС'),mid-44,y+8);
  box(mid-21,y+5,1,13,'#53648d');
  key('0-9',-13,24);word('+',mid+17,y+8);key('ENTER',23,36);
  word(tr('TYPE','ВВОД'),mid+84,y+8);
}
function intro(t) {
  sparkleField(t);
  const spread=Math.min(122,mid-40);
  duck(mid-spread,84+4*Math.sin(t*2.7),t,1,1.5);
  duck(mid+spread,76+5*Math.sin(t*2.1),t+.16,-1,1.5);
  title(30);
  const x=mid-Math.min(mid-62,112);
  dog(x,231,t,1.14,Math.sin(t*2)>.12?'sniff':'happy');
  choices(114);
  button(tr('START','СТАРТ'),142,100);
  plaque(mid-65,178,130,18);
  word(tr('HIT 6 OF 10 DUCKS','СБЕЙ 6 ИЗ 10 УТОК'),mid,183);
  if(touch){
    plaque(mid-105,238,210,23);
    word(tr('TAP THE MIC OR USE THE KEYPAD','НАЖМИ МИКРОФОН ИЛИ КЛАВИАТУРУ'),mid,246);
  }else controls();
}
function hud(now){
  plaque(10,10,66,22);
  sprite(13,11,head);
  word($('progress').textContent,54,18,1,white);
  plaque(W-111,10,72,22);
  spark(W-100,21,5,gold);
  word(String(round.score).padStart(4,'0'),W-68,14,2,gold);
  const left=round.phase==='flying'?round.timeLeft(now):transitionLeft;
  const color=left>5000?'#84e746':'#ff6345';
  const cx=mid-17;
  plaque(cx-54,10,108,22);
  word(Math.ceil(left/1000)+tr('S','С'),cx-38,18,1,left>5000?white:'#ff946b');
  box(cx-23,17,70,9,ink);
  box(cx-22,18,Math.ceil(68*left/15000),7,color);
  box(cx-22,18,Math.ceil(68*left/15000),2,left>5000?'#c3fc6f':'#ffbf6b');
  const center=fieldMid();
  const q=round.question;
  const value=round.phase==='flying'?typed||'?':q.answer;
  const tokens=[String(q.a), q.op, String(q.b), '=', String(value)];
  const scale=center<136?3:4;
  const width=part=>part.length*(6*scale+1)-scale;
  const gap=scale===3?9:13;
  let x=center-Math.round((tokens.reduce((sum,t)=>sum+width(t),0)+4*gap)/2);
  for (const [i,token] of tokens.entries()) {
    const color=i!==4?white:round.phase==='hit'?'#adff62':gold;
    word(token,x+Math.floor(width(token)/2),53,scale,color,3,1);
    x+=width(token)+gap;
  }
  for(let i=0;i<10;i++){
    const u=center+(i-4.5)*12;
    panel(u-4,94,9,8,ink,1);
    const c=round.results[i]==='hit'?'#8aef53':round.results[i]==='miss'?'#fc6554':round.index===i?gold:'#6482ae';
    panel(u-3,95,7,5,c,1);
  }
  if(now<noticeUntil && notice) {
    const size=notice.length*12+16>center*2-8?1:2;
    const w=notice.length*6*size+16;
    plaque(center-w/2,179,w,26);
    word(notice,center,192-size*3, size,voice||round.phase==='hit'?gold:white);
  }
  if(!inputs.hidden)inputBar();
}
function target(now,t){
  if(round.phase==='flying') {
    const p=flight(now);
    const jump=Math.max(0,now-flightStart)/650;
    if(round.index===0 && jump<1){
      const x=mid-Math.min(mid-62,112)+34*jump;
      dog(x,231-37*Math.sin(Math.PI*jump)+90*jump**4,t,1.14,'run');
      bush(x,242,t);
    }
    duck(p.x,p.y,t,p.dir,1.7);
    return;
  }
  const elapsed=(now-transitionStart)/1000;
  const {x,y,dir}=flightEnd;
  if(round.phase==='hit' && elapsed<.65) {
    for(let i=0;i<9;i++){
      const radius=12+elapsed*75, angle=i*2*Math.PI/9;
      if(elapsed<.58) spark(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,Math.ceil(4-elapsed*6),i%2?white:gold);
    }
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,W,230);ctx.clip();
    ctx.translate(x+dir*elapsed*16,y+350*elapsed*elapsed-32*elapsed);
    ctx.rotate(dir*elapsed*4);
    duck(0,0,t,dir,1.7,'hit');
    ctx.restore();
  } else if(round.phase==='miss' && elapsed<.85) {
    duck(x+dir*elapsed*110,y-elapsed*250,t*1.4,dir,1.7-elapsed);
  }
  retrieve(x,elapsed,t,round.phase==='hit');
}
function ending(t,age){
  finale(scene,t,age);
  plaque(mid-98,137,196,51);
  word($('problem').textContent,mid,144,3,gold,0,1);
  word(round.hits+'/10 '+tr('HITS','ПОПАДАНИЙ')+'   '+tr('SCORE','ОЧКИ')+' '+round.score,mid,173,1);
  choices(194);
  button(tr('PLAY AGAIN','ЕЩЁ РАЗ'),221,162);
}
function render(now){
  requestAnimationFrame(render);
  if(!rotate.hidden || document.hidden || away || !W)return;
  if(pausedAt===null)tick(now);
  else now=pausedAt;
  const t=now/1000;
  water(t);
  if(!round) intro(t);
  else if(round.phase==='over') ending(t,(now-transitionStart)/1000);
  else {target(now,t);hud(now);}
  soundIcon();
  if(!warning.hidden)drawWarning();
}
refreshLabels();
syncPause();
layout();
requestAnimationFrame(render);
