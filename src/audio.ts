import {radioPattern} from './city-atmosphere.ts';
import type { SfxName } from './world.ts';
export type AudioSettings = { music: number; ambient: number; sfx: number; muted: boolean };
// Procedural audio: no unavailable external clips, one context and three independent volume buses.
export class AudioController {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<'music' | 'ambient' | 'sfx', GainNode>;
  private settings: AudioSettings = { music: .35, ambient: .35, sfx: .7, muted: false };
  private noise!: AudioBuffer;
  private engineOsc!: OscillatorNode;
  private engineGain!: GainNode;
  private tireGain!:GainNode;
  private impactAt=-10;
  private ambience!: BiquadFilterNode;
  private sirenWanted = false;
  private beat = 0;
  private action=0;
  private actionTarget=0;
  private night=false;
  private radio:'jazz'|'bounce'|'news'|'off'='jazz';
  private district=0;
  private worldPlaying=false;
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor(signal: AbortSignal) { signal.addEventListener('abort', () => this.dispose(), { once: true }); }
  private suspended=false;
  private voices=0;
  private lastEngine:number|null|undefined=undefined;
  private lastTires=NaN;
  private lastEnvironment=NaN;
  suspend(paused:boolean){
    this.suspended=paused;
    if(!this.ctx)return;
    if(paused)void this.ctx.suspend().catch(()=>{});
    else void this.ctx.resume().catch(()=>{});
  }
  uiCue(kind:'tap'|'reward'|'chain'){
    if(!this.ctx||this.suspended||this.ctx.state!=='running'||this.voices>=28)return;
    if(kind==='tap'){this.tone(this.buses.sfx,520,600,.045,.035,'sine');return;}
    const notes=kind==='reward'?[392,494,587,784,988]:[587,740,880];
    notes.forEach((f,i)=>{
      const c=this.ctx!;const t=c.currentTime+i*.065;
      const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.075,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.24);
      o.connect(g).connect(this.buses.sfx);o.start(t);o.stop(t+.26);o.onended=()=>{o.disconnect();g.disconnect();};
    });
  }
  start() {
    if (this.ctx) { if(!this.suspended)void this.ctx.resume().catch(()=>{}); return; }
    try { const Audio = window.AudioContext || (window as any).webkitAudioContext; this.ctx = new Audio(); } catch { return; }
    const c = this.ctx;
    const limiter = c.createDynamicsCompressor();
    this.master = c.createGain(); this.master.connect(limiter).connect(c.destination);
    this.buses = { music: c.createGain(), ambient: c.createGain(), sfx: c.createGain() };
    Object.values(this.buses).forEach(g => g.connect(this.master));
    this.configure(this.settings);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const street = c.createBufferSource(); street.buffer = this.noise; street.loop = true;
    this.ambience = c.createBiquadFilter(); this.ambience.type = 'lowpass'; this.ambience.frequency.value = 450;
    const ambientGain = c.createGain(); ambientGain.gain.value = .09;
    street.connect(this.ambience).connect(ambientGain).connect(this.buses.ambient); street.start();
    this.engineOsc = c.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 450;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.buses.sfx); this.engineOsc.start();
    const tire=c.createBufferSource();tire.buffer=this.noise;tire.loop=true;const tireFilter=c.createBiquadFilter();tireFilter.type='bandpass';tireFilter.frequency.value=1800;tireFilter.Q.value=1.8;this.tireGain=c.createGain();this.tireGain.gain.value=0;tire.connect(tireFilter).connect(this.tireGain).connect(this.buses.sfx);tire.start();
    // Sparse jazz-like bass and chord voicings; interval is disposed on page teardown.
    this.timer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running'||!this.worldPlaying) return;
      this.action+=(this.actionTarget-this.action)*.3;
      if(this.action>.03&&this.radio!=='off'&&this.radio!=='news'){const bass=this.beat%2?82.41:65.41;this.tone(this.buses.music,bass,bass*.5,.16,.1*this.action,'sawtooth');this.tone(this.buses.music,120,35,.12,.15*this.action,'sine');if(this.beat%2===0)this.tone(this.buses.music,329.63,392,.12,.06*this.action,'square');}
      if(this.night&&this.beat%4===0)this.tone(this.buses.ambient,2600,2300,.08,.025,'sine');
      for(const note of radioPattern(this.radio,this.beat))this.tone(this.buses.music,note.frequency,note.frequency,note.duration,note.volume*(1-this.action*.6),note.shape);
      if(this.beat%16===0){const pitch=[520,190,680,115,320][Math.max(0,Math.min(4,this.district))]!;this.tone(this.buses.ambient,pitch,pitch*.8,.22,.018,'sine');}
      if (this.sirenWanted) this.tone(this.buses.sfx, this.beat % 2 ? 660 : 880, this.beat % 2 ? 880 : 660, .35, .1, 'sine');
      if (this.beat % 8 === 0 && this.ambience.frequency.value > 700) this.tone(this.buses.ambient, 1800, 1200, .15, .025, 'sine');
      this.beat++;
    }, 225);
    void c.resume().catch(()=>{});
  }
  world(active:boolean){this.worldPlaying=active;}
  station(radio:'jazz'|'bounce'|'news'|'off',district:number){this.radio=radio;this.district=district;}
  intensity(active:boolean,night:boolean){this.actionTarget=active?1:0;this.night=night;}
  nitro(){if(this.ctx){this.tone(this.buses.sfx,140,1100,.35,.14,'sawtooth');}}
  configure(settings: AudioSettings) {
    this.settings = { ...settings };
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(settings.muted ? 0 : .8, this.ctx.currentTime, .05);
    for (const key of ['music', 'ambient', 'sfx'] as const) this.buses[key].gain.setTargetAtTime(Math.max(0, Math.min(1, settings[key])), this.ctx.currentTime, .05);
  }
  environment(bayou: boolean, rain = false) {
   if(!this.ctx||!this.ambience)return;
   const frequency=rain?1800:bayou?1000:450;
   if(frequency===this.lastEnvironment)return;this.lastEnvironment=frequency;
   this.ambience.frequency.setTargetAtTime(frequency,this.ctx.currentTime,1);
  }
  tires(skid:boolean,speed=0){
   if(!this.ctx||!this.tireGain)return;
   const value=skid?Math.round(Math.min(.12,Math.abs(speed)*.003)*1000)/1000:0;
   if(value===this.lastTires)return;this.lastTires=value;
   this.tireGain.gain.setTargetAtTime(value,this.ctx.currentTime,.07);
  }
  collision(speed:number){if(!this.ctx||this.ctx.currentTime-this.impactAt<.4)return;this.impactAt=this.ctx.currentTime;this.sfx('bump',Math.min(1,Math.abs(speed)/20));this.tone(this.buses.sfx,70,28,.23,.2,'triangle');}
  engine(speed: number | null) {
    if(speed===null)this.tires(false);
    if (!this.ctx) return;
    const value=speed===null?null:Math.round(speed*100)/100;
    if(value===this.lastEngine)return;this.lastEngine=value;
    this.engineGain.gain.setTargetAtTime(value === null ? 0 : .04 + Math.min(1, value) * .1, this.ctx.currentTime, .12);
    this.engineOsc.frequency.setTargetAtTime(38 + (value ?? 0) * 110, this.ctx.currentTime, .1);
  }
  siren(on: boolean) { this.sirenWanted = on; }
  private tone(out: AudioNode, from: number, to: number, duration: number, volume: number, shape: OscillatorType) {
    const c = this.ctx!; const t = c.currentTime;
    if(this.suspended||c.state!=='running'||this.voices>=32)return;
    this.voices++;
    const oscillator = c.createOscillator(); oscillator.type = shape;
    oscillator.frequency.setValueAtTime(from, t); oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    const gain = c.createGain(); gain.gain.setValueAtTime(.0001, t); gain.gain.linearRampToValueAtTime(volume, t + .008); gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    oscillator.connect(gain).connect(out); oscillator.start(); oscillator.stop(t + duration + .03);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect();this.voices=Math.max(0,this.voices-1); };
  }
  missionCue(kind:'contact'|'success'|'failure'){
    if(!this.ctx)return;const frequencies=kind==='success'?[523,659,784]:kind==='failure'?[294,220]:[440,554];
    frequencies.forEach((frequency,i)=>{this.tone(this.buses.sfx,frequency,kind==='failure'?frequency*.8:frequency,.12+i*.08,.09,'triangle');});
  }
  sfx(name: SfxName, volume = 1) {
    if (!this.ctx||this.suspended||this.ctx.state!=='running'||this.voices>=32) return;
    const bus = this.buses.sfx;
    const combat = ['pistol', 'smg', 'shotgun', 'enemyShot', 'bump'].includes(name);
    if (combat) {
      const c = this.ctx; const source = c.createBufferSource(); source.buffer = this.noise;
      const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = name === 'shotgun' ? 1800 : 3200;
      const gain = c.createGain(); gain.gain.setValueAtTime(.3 * volume, c.currentTime); gain.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .18);
      source.connect(filter).connect(gain).connect(bus); source.start(0, 0, .2);
      this.voices++;
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect();this.voices=Math.max(0,this.voices-1); };
      this.tone(bus, 140, 40, .13, .2 * volume, 'sine'); return;
    }
    const bad = ['hurt', 'death', 'deny', 'wanted'].includes(name);
    const cash = ['cash', 'buy', 'capture', 'job'].includes(name);
    this.tone(bus, bad ? 220 : cash ? 660 : 950, bad ? 80 : cash ? 1320 : 700, name === 'click' ? .04 : .22, .15 * volume, bad ? 'sawtooth' : 'triangle');
  }
  dispose() { if (this.timer) clearInterval(this.timer); void this.ctx?.close(); this.ctx = null; }
}
export const createSound = (signal: AbortSignal) => new AudioController(signal);
