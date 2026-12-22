'use strict';

const $ = id => document.getElementById(id);
const playButton = $('play'), audioButton = $('sound');
let round, typed='', notice='', noticeUntil=0, voice=null, voiceTimeout;
let flightStart=0, transitionStart=0, flightEnd, direction=1, phaseOffset=0;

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
function refreshLabels() {
  document.documentElement.lang=language;
  canvas.setAttribute('aria-label',tr('Hit 6 of 10 ducks. Space to speak or type and press Enter.',
    'Попади в 6 из 10 уток. Пробел для ответа голосом или набери ответ и нажми Enter.'));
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
  W=Math.round(H*canvas.clientWidth/canvas.clientHeight);
  mid=Math.round(W/2);
  canvas.width=W;canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  buildLandscape();
  position(audioButton,W-34,10,24,23);
  position($('en'),10,10,26,22);
  position($('ru'),37,10,26,22);
  const end=round?.phase==='over';
  levels.forEach((id,i)=>position($(id),mid-76+i*51,end?194:114,50,21));
  if(end) position(playButton,mid-81,221,162,32);
  else position(playButton,mid-50,142,100,32);
}
new ResizeObserver(layout).observe(canvas);
function say(message,ms=1500) {
  notice=message;
  noticeUntil=performance.now()+ms;
  $('notice').textContent=message;
}
function nextFlight(now) {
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
  const x=mid+direction*(mid-54)*Math.sin(a);
  const y=145+Math.cos(2.4*age+phaseOffset)*15+Math.sin(3.1*age)*6;
  return {x,y,dir:Math.cos(a)>=0?direction:-direction};
}
function transition(now) {
  transitionStart=now;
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
  clearTimeout(voiceTimeout);
  sound.quiet(false);
  round.resume(performance.now());
  try {old.abort();} catch {}
}
function listen(){
  if (voice) return;
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {say(tr('Type your answer','Введи число'),2500);return;}
  if (!round.listen(performance.now())) return;
  typed='';
  sound.quiet(true);
  say(tr('Get ready...','Приготовься...'),10000);
  try {
    const session=new Recognition();
    voice=session;
    session.lang=tr('en-US','ru-RU');
    session.continuous=false;
    session.interimResults=false;
    session.onaudiostart=()=>{
      if(voice===session) say(tr('Speak!','Говори!'),10000);
    };
    function finish(answer,message=tr('Say it again','Повтори')) {
      if(voice!==session) return;
      stopVoice();
      if(answer===null) say(message,2200);
      else submit(answer);
    }
    session.onresult=event=>finish(numberFromSpeech(event.results[0][0].transcript));
    session.onnomatch=()=>finish(null);
    session.onerror=event=>finish(null,['no-speech','aborted'].includes(event.error)?tr('Say it again','Повтори'):tr('Type your answer','Введи число'));
    session.onend=()=>finish(null);
    voiceTimeout=setTimeout(()=>finish(null,tr('Type your answer','Введи число')),10000);
    session.start();
  } catch {
    stopVoice();
    round.resume(performance.now());sound.quiet(false);
    say(tr('Type your answer','Введи число'),2200);
  }
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if((e.target===audioButton || options.contains(e.target)) && ['Enter',' '].includes(e.key)) return;
  if([' ','Enter','Backspace','Escape'].includes(e.key)) e.preventDefault();
  if(e.repeat) return;
  if(!round || round.phase==='over'){
    if(e.key==='Enter' || e.key===' ') start();
    return;
  }
  if(round.phase!=='flying') return;
  if(e.key===' ') {listen();return;}
  if(!/^[0-9]$/.test(e.key) && !['Enter','Backspace','Escape'].includes(e.key)) return;
  stopVoice();
  say('');
  if(e.key==='Backspace') typed=typed.slice(0,-1);
  else if(e.key==='Escape') typed='';
  else if(e.key==='Enter') {
    if(typed) submit(Number(typed));
  } else typed=(typed.length===2?'':typed)+e.key;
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
  controls();
}
function hud(now){
  plaque(10,10,66,22);
  sprite(13,11,head);
  word($('progress').textContent,54,18,1,white);
  plaque(W-111,10,72,22);
  spark(W-100,21,5,gold);
  word(String(round.score).padStart(4,'0'),W-68,14,2,gold);
  const left=round.phase==='flying'?round.timeLeft(now):round.timeLeft(transitionStart);
  const color=left>5000?'#84e746':'#ff6345';
  const cx=mid-17;
  plaque(cx-54,10,108,22);
  word(Math.ceil(left/1000)+tr('S','С'),cx-38,18,1,left>5000?white:'#ff946b');
  box(cx-23,17,70,9,ink);
  box(cx-22,18,Math.ceil(68*left/15000),7,color);
  box(cx-22,18,Math.ceil(68*left/15000),2,left>5000?'#c3fc6f':'#ffbf6b');
  const q=round.question;
  const value=round.phase==='flying'?typed||'?':q.answer;
  const tokens=[String(q.a), q.op, String(q.b), '=', String(value)];
  const width=token=>token.length*25-4;
  const gap=13;
  let x=mid-Math.round((tokens.reduce((sum,t)=>sum+width(t),0)+4*gap)/2);
  for (const [i,token] of tokens.entries()) {
    const color=i!==4?white:round.phase==='hit'?'#adff62':gold;
    word(token,x+Math.floor(width(token)/2),53,4,color,3,1);
    x+=width(token)+gap;
  }
  for(let i=0;i<10;i++){
    const u=mid+(i-4.5)*12;
    panel(u-4,94,9,8,ink,1);
    const c=round.results[i]==='hit'?'#8aef53':round.results[i]==='miss'?'#fc6554':round.index===i?gold:'#6482ae';
    panel(u-3,95,7,5,c,1);
  }
  if(now<noticeUntil && notice) {
    const w=notice.length*12+16;
    plaque(mid-w/2,201,w,26);
    word(notice,mid,207,2,voice||round.phase==='hit'?gold:white);
  }
  controls();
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
  tick(now);
  const t=now/1000;
  water(t);
  if(!round) intro(t);
  else if(round.phase==='over') ending(t,(now-transitionStart)/1000);
  else {target(now,t);hud(now);}
  soundIcon();
  requestAnimationFrame(render);
}
refreshLabels();
layout();
requestAnimationFrame(render);
