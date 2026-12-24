'use strict';
// Local Web Audio effects. Sound is activated only by a user gesture.
const sound = (() => {
  let ac, bus, musicBus, song, backing;
  let muted=false, quiet=false, paused=false;
  function volume() {
    if (!bus) return;
    bus.gain.setTargetAtTime(muted || paused ? 0 : quiet ? .035 : .45, ac.currentTime, .015);
    musicBus.gain.setTargetAtTime(quiet || document.hidden ? 0 : 1, ac.currentTime, .035);
  }
  function unlock() {
    if (!window.AudioContext) return;
    if (!ac) {
      ac=new AudioContext();
      bus=ac.createGain();
      bus.connect(ac.destination);
      musicBus=ac.createGain();
      musicBus.connect(bus);
      document.addEventListener('visibilitychange', volume);
      volume();
    }
    if(ac.state==='suspended' || ac.state==='interrupted') ac.resume().catch(()=>{});
  }
  // A soft eight-bar loop. Synthesize once at a fixed sample rate so looping
  // stays on the beat regardless of frame rate or timer throttling.
  function compose() {
    const rate=22050, step=6000; // eighth note at 110.25 BPM
    const bars=[
      [48,55,64, [76,0,79,81,0,79,0,72]],
      [43,50,59, [74,0,71,0,0,74,0,0]],
      [45,52,60, [72,0,76,79,0,76,72,0]],
      [41,48,57, [69,0,0,72,0,0,0,0]],
      [48,55,64, [76,0,79,0,81,79,0,76]],
      [45,52,60, [72,0,0,69,0,72,76,0]],
      [41,48,57, [77,0,76,72,0,69,0,0]],
      [43,50,59, [71,0,74,0,79,0,0,0]]
    ];
    const buffer=ac.createBuffer(1,bars.length*8*step,rate);
    const data=buffer.getChannelData(0);
    function pluck(at,note,length,level) {
      const omega=2*Math.PI*440*2**((note-69)/12)/rate;
      const count=Math.floor(length*step);
      for(let i=0;i<count;i++){
        const phase=i*omega;
        const envelope=Math.min(1,i/160)*(1-i/count)**2;
        data[at*step+i]+=level*envelope*(Math.sin(phase)+.15*Math.sin(phase*3));
      }
    }
    bars.forEach(([root,fifth,high,melody],bar)=>{
      const start=bar*8;
      pluck(start,root,3.8,.075);
      pluck(start+4,fifth,3.5,.055);
      for(const beat of [2,6]){
        pluck(start+beat,high,1.8,.034);
        pluck(start+beat,fifth+12,1.6,.02);
      }
      melody.forEach((note,i)=>{
        if(note) pluck(start+i,note,melody[i+1] || i===7 ? .95 : 1.95,.069);
      });
    });
    return buffer;
  }
  function playMusic() {
    if(!ac || backing) return;
    song ??= compose();
    backing=ac.createBufferSource();
    backing.buffer=song;
    backing.loop=true;
    backing.connect(musicBus);
    backing.start();
  }
  function tone(start,end,duration,level,delay=0,kind='square') {
    if(!ac || muted) return;
    const node=ac.createOscillator(), gain=ac.createGain(), t=ac.currentTime+delay;
    node.type=kind;
    node.frequency.setValueAtTime(start,t);
    node.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(level,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    node.connect(gain);gain.connect(bus);
    node.start(t);node.stop(t+duration);
  }
  function rustle(duration,hz,level,delay=0) {
    if(!ac || muted) return;
    const buffer=ac.createBuffer(1,Math.floor(ac.sampleRate*duration),ac.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*(1-i/samples.length)**3;
    const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
    filter.frequency.value=hz;
    gain.gain.value=level;
    source.buffer=buffer;source.connect(filter);filter.connect(gain);gain.connect(bus);
    source.start(ac.currentTime+delay);
  }
  return {
    unlock, playMusic,
    get muted(){return muted;},
    toggle(){ muted=!muted; volume(); if(!muted) tone(660,880,.13,.14); },
    quiet(value){ quiet=value; volume(); },
    pause(value){ paused=value; volume(); if(!paused && ac) unlock(); },
    launch(){rustle(.25,1200,.65);rustle(.18,1700,.45,.15);tone(690,340,.16,.12,.02,'sawtooth');},
    hit(){
      rustle(.27,3200,.95);
      tone(200,40,.21,.6,0,'triangle');
      tone(780,780,.14,.16,.11);
      tone(1180,1180,.32,.13,.21);
    },
    miss(){tone(480,240,.3,.1);tone(340,160,.32,.09,.19);},
    retry(){tone(260,175,.12,.11);},
    finish(won){
      if(backing){
        backing.stop();
        backing=null;
      }
      (won?[523,659,784,1046]:[587,494,392]).forEach((hz,i)=>tone(hz,hz,.4,.12,i*.115));
    }
  };
})();
