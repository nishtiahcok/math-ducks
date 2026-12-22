'use strict';

const numbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');

const russian = 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать'.split(' ');

function numberFromSpeech(transcript) {
  const word = transcript.trim().toLowerCase().replace(/[.,!?]+$/, '');
  if (/^(?:[0-9]|1[0-9]|20)$/.test(word)) return Number(word);
  if (word==='нуль') return 0;
  const index = Math.max(numbers.indexOf(word), russian.indexOf(word));
  return index < 0 ? null : index;
}

function chooseScene(hits, previous, random=Math.random) {
  if (hits<6) return 'miss';
  if (hits===10) return 'fireworks';
  const scenes=['cape','dance','airlift','cup','passengers'].filter(scene=>scene!==previous);
  return scenes[Math.floor(random()*scenes.length)];
}

// Addition and its inverse use the same difficulty rule.
function makeQuestions(level='easy') {
  const pools = { '+': [], '−': [] };
  for (let a=0; a<=20; a++) {
    for (let b=0; a+b<=20; b++) {
      const sum=a+b;
      const difficulty=sum<=10 ? 'easy' : a<10 && b<10 ? 'hard' : 'normal';
      if (difficulty!==level) continue;
      if (level==='normal' && sum===20 && a!==10) continue;
      pools['+'].push({a, b, op: '+', answer:sum});
      pools['−'].push({a:sum, b, op: '−', answer:a});
    }
  }
  const draw = pool => pool.splice(Math.floor(Math.random()*pool.length), 1)[0];
  const questions = [];
  for (let i=0; i<5; i++) questions.push(draw(pools['+']), draw(pools['−']));
  return Array.from({length:10}, () => draw(questions));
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
  listen(now) {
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
