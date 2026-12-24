'use strict';

// Match complete number phrases only. A partial match can turn a recognition
// error into an incorrect answer, e.g. "twenty or thirty" becoming 20.
const spokenNumbers=new Map([['нуль',0]]);
function addLanguage(units,tens,hundred,withAnd=false){
  const names=units.split(' ');
  for(const ten of tens.split(' ')){
    names.push(ten);
    for(let n=1;n<10;n++)names.push(ten+' '+names[n]);
  }
  names.forEach((name,n)=>spokenNumbers.set(name,n));
  spokenNumbers.set(hundred,100);
  for(let n=1;n<=20;n++){
    spokenNumbers.set(hundred+' '+names[n],100+n);
    if(withAnd)spokenNumbers.set(hundred+' and '+names[n],100+n);
  }
}
addLanguage('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
  'twenty thirty forty fifty sixty seventy eighty ninety','one hundred',true);
addLanguage('ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать',
  'двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто','сто');

function numberFromSpeech(transcript){
  const word=transcript.trim().toLowerCase().replace(/[.,!?]+$/,'')
    .replace(/([a-z])[-‐‑–]([a-z])/g,'$1 $2').replace(/\s+/g,' ');
  if(/^(0|[1-9]\d{0,2})$/.test(word) && Number(word)<=120)return Number(word);
  return spokenNumbers.get(word)??null;
}

function chooseScene(hits, previous, random=Math.random) {
  if (hits<6) return 'miss';
  if (hits===10) return 'fireworks';
  const scenes=['cape','dance','airlift','cup','passengers'].filter(scene=>scene!==previous);
  return scenes[Math.floor(random()*scenes.length)];
}

const pick=items=>items[Math.floor(Math.random()*items.length)];
// Form a sum once, then reverse it for subtraction. This keeps both directions
// in the same range and gives us a common identity for inverse questions.
function sumPool(kind){
  const pool=[];
  const easy=kind==='easy';
  const limit=easy?20:99;
  for(let a=easy?2:11;a<=limit-2;a++){
    for(let b=2;a+b<=limit;b++){
      if(!easy){
        if(a+b<=20 || (b>=10 && b%10!==0))continue;
        if((a%10+b%10>=10)!==(kind==='bridge'))continue;
      }
      pool.push([a,b]);
    }
  }
  return pool;
}
const smallSums=sumPool('easy');
const plainSums=sumPool('normal');
const bridgeSums=sumPool('bridge');

function times(table,min,max){
  return {op:'×',pool:Array.from({length:max-min+1},(_,i)=>[i+min,table])};
}

// Each slot is a pool of alternatives. Start with doubling or tens. On Hard
// change just three of the ten slots and space the challenges apart.
function schedule(level){
  const easy=level==='easy', hard=level==='hard';
  const double=easy?times(2,2,10):times(2,4,12);
  const tens=easy?times(10,2,9):times(10,3,12);
  const [first,second]=pick([[double,tens],[tens,double]]);
  const [opA,opB]=pick([['+','−'],['−','+']]);
  const pool=easy?smallSums:plainSums;
  const a={op:opA,pool}, b={op:opB,pool};
  if(easy)return [first,a,b,second,b,first,a,second,a,b];

  const fours=times(4,3,9);
  const threes=times(3,3,9);
  const [early,late]=pick([[threes,fours],[fours,threes]]);
  return [
    first,a,times(8,2,6),
    hard?{op:opB,pool:bridgeSums}:b,
    early,
    hard?times(8,7,9):fours,
    b,
    hard?{op:opA,pool:bridgeSums}:a,
    late,second
  ];
}

function makeQuestions(level='easy'){
  const used=new Set();
  const questions=[];
  for(const {op,pool} of schedule(level)){
    const key=(a,b)=>(op==='×'?'×':'+')+Math.min(a,b)+','+Math.max(a,b);
    const result=(a,b)=>op==='×'?a*b:op==='+'?a+b:a;
    const last=questions[questions.length-1]?.answer;
    const [a,b]=pick(pool.filter(([x,y])=>!used.has(key(x,y)) && result(x,y)!==last));
    used.add(key(a,b));
    questions.push({a:op==='−'?a+b:a,b,op,answer:result(a,b)});
  }
  return questions;
}

class Round {
  constructor(now, level) {
    this.questions = makeQuestions(level);
    this.results = [];
    this.advance(now);
  }
  get question() { return this.questions[this.index]; }
  get hits() { return this.results.filter(result => result === 'hit').length; }
  get score() { return this.hits * 100; }
  get won() { return this.hits >= 6; }
  advance(now) {
    if (this.phase && !['hit','miss'].includes(this.phase)) return;
    this.index = this.results.length;
    this.phase = this.question ? 'flying' : 'over';
    this.deadline = now + 15000;
    this.pausedAt = null;
  }
  timeLeft(now) { return Math.max(0, this.deadline - (this.pausedAt ?? now)); }
  pause(now) {
    if (this.phase !== 'flying' || !this.timeLeft(now) || this.pausedAt !== null) return false;
    this.pausedAt = now;
    return true;
  }
  resume(now) {
    if (this.pausedAt === null) return;
    this.deadline += now - this.pausedAt;
    this.pausedAt = null;
  }
  expire(now) {
    if (this.phase !== 'flying' || this.timeLeft(now)>0) return false;
    this.results.push('miss');
    this.phase = 'miss';
    return true;
  }
  submit(value, now) {
    if (this.phase !== 'flying') return null;
    this.resume(now);
    if (this.expire(now)) return 'miss';
    if (this.question.answer !== value) return 'wrong';
    this.results.push('hit');
    this.phase = 'hit';
    return 'hit';
  }
}

if (typeof module !== 'undefined') module.exports = {Round, numberFromSpeech, makeQuestions, chooseScene};
