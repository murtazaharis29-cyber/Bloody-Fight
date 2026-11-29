export class AudioManager {
  constructor(){this.enabled=true;this.context=null;}
  tone(startFrequency,endFrequency,duration=.1,wave='sine',volume=.035,delay=0){
    if(!this.enabled)return;
    try{
      const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
      this.context ||= new AudioCtx();const ctx=this.context;ctx.resume?.();
      const start=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=wave;osc.frequency.setValueAtTime(startFrequency,start);osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),start+duration);
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.02);
    }catch{}
  }
  start(){this.tone(420,650,.2,'triangle',.045);this.tone(650,880,.24,'sine',.04,.16);}
  playerShot(name='AK-47'){
    if(name==='SPAS-12'||name==='M1887'){this.tone(95,38,.15,'sawtooth',.06);this.tone(380,95,.09,'triangle',.035,.015);return;}
    const pitch=name==='AK-47'?170:name==='MP5'?225:name==='UMP'?145:195;
    this.tone(pitch,48,.075,'sawtooth',name==='AK-47' ? .065 : .048);this.tone(930,250,.035,'square',.014,.006);
  }
  enemyShot(name='MP5'){const pitch=name==='SPAS-12'||name==='M1887'?100:name==='BIZON'?185:145;this.tone(pitch,55,.065,'square',.012);}
  wallHit(){this.tone(185,115,.055,'square',.016);}
  wallBreak(){this.tone(330,72,.2,'triangle',.045);}
  enemyDown(){this.tone(620,820,.11,'triangle',.045);this.tone(820,1120,.16,'sine',.04,.1);}
  playerHit(){this.tone(125,58,.16,'sawtooth',.055);}
  pickup(){this.tone(620,960,.12,'triangle',.045);}
}
