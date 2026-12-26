import type { Campaign } from './campaign.ts';

export type Metric = 'walk' | 'drive' | 'deliveries' | 'deals' | 'cleaned' | 'captured' | 'defended' | 'heists' | 'work';
export const METRICS: Metric[] = ['walk','drive','deliveries','deals','cleaned','captured','defended','heists','work'];
export type Counters = Record<Metric, number>;
export type Reputation = {
  xp: number; totals: Counters; districts: number[]; claimed: string[];
  daily: { date: string; progress: Counters; districts: number[]; claimed: string[] };
};
export const RANKS = [
  {name:'New Arrival',xp:0}, {name:'Quarter Regular',xp:100}, {name:'Street Captain',xp:250},
  {name:'District Boss',xp:500}, {name:'Crescent Legend',xp:900}, {name:'King of New Orleans',xp:1500}
] as const;
export type Challenge = { id:string; title:string; metric:Metric|'districts'; target:number; cash:number; xp:number };
const DAILY_POOL: Challenge[] = [
  {id:'daily-walk',title:'Walk 150 meters through the city',metric:'walk',target:150,cash:150,xp:60},
  {id:'daily-drive',title:'Drive 400 meters',metric:'drive',target:400,cash:200,xp:75},
  {id:'daily-districts',title:'Visit 2 different districts',metric:'districts',target:2,cash:200,xp:75},
  {id:'daily-delivery',title:'Complete an import delivery',metric:'deliveries',target:1,cash:250,xp:100},
  {id:'daily-deal',title:'Complete a market deal',metric:'deals',target:1,cash:200,xp:75},
  {id:'daily-clean',title:'Launder $500',metric:'cleaned',target:500,cash:200,xp:80},
  {id:'daily-work',title:'Complete a city work order',metric:'work',target:1,cash:250,xp:100},
];
export const CAREER: Challenge[] = [
  {id:'career-walk',title:'Sidewalk Stories · walk 500 meters',metric:'walk',target:500,cash:300,xp:100},
  {id:'career-drive',title:'Night Driver · drive 2,000 meters',metric:'drive',target:2000,cash:500,xp:150},
  {id:'career-districts',title:'Whole Crescent · visit all 5 districts',metric:'districts',target:5,cash:600,xp:200},
  {id:'career-delivery',title:'Reliable Courier · complete 3 deliveries',metric:'deliveries',target:3,cash:500,xp:150},
  {id:'career-deals',title:'Market Regular · complete 5 deals',metric:'deals',target:5,cash:400,xp:120},
  {id:'career-clean',title:'Clean Money · launder $5,000',metric:'cleaned',target:5000,cash:750,xp:200},
  {id:'career-turf',title:'Take the Corner · capture 2 corners',metric:'captured',target:2,cash:600,xp:200},
  {id:'career-defend',title:'Stand Your Ground · win a turf defense',metric:'defended',target:1,cash:500,xp:150},
  {id:'career-heist',title:'Big Score · complete a heist',metric:'heists',target:1,cash:750,xp:200},
  {id:'career-work',title:'Honest Work · complete 3 work orders',metric:'work',target:3,cash:500,xp:150},
];
const zero=():Counters=>({walk:0,drive:0,deliveries:0,deals:0,cleaned:0,captured:0,defended:0,heists:0,work:0});
const finite=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1e9,v)):0;
export const utcDay=(now=Date.now())=>new Date(now).toISOString().slice(0,10);
function counters(v:any):Counters {const c=zero();for(const k of METRICS)c[k]=finite(v?.[k]);return c;}
function districts(v:unknown):number[]{return Array.isArray(v)?[...new Set(v.filter((n):n is number=>Number.isInteger(n)&&n>=0&&n<5))]:[];}
function ids(v:unknown,allowed:Challenge[]):string[]{return Array.isArray(v)?allowed.filter(c=>v.includes(c.id)).map(c=>c.id):[];}
export function newReputation(now=Date.now()):Reputation {
 return {xp:0,totals:zero(),districts:[],claimed:[],daily:{date:utcDay(now),progress:zero(),districts:[],claimed:[]}};
}
export function restoreReputation(v:any,now=Date.now()):Reputation {
 const r=newReputation(now);if(!v||typeof v!=='object')return r;
 r.xp=finite(v.xp);r.totals=counters(v.totals);r.districts=districts(v.districts);r.claimed=ids(v.claimed,CAREER);
 if(v.daily&&typeof v.daily.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.daily.date))
   r.daily={date:v.daily.date,progress:counters(v.daily.progress),districts:districts(v.daily.districts),claimed:ids(v.daily.claimed,DAILY_POOL)};
 return r;
}
export function dailyChallenges(date:string):Challenge[] {
 // First challenge is always accessible without owning a vehicle or completing the tutorial.
 const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000)||0;
 const rest=DAILY_POOL.slice(1);
 const a=((day%rest.length)+rest.length)%rest.length;
 const b=(a+1+(((day%3)+3)%3))%rest.length;
 return [DAILY_POOL[0]!,rest[a]!,rest[b]!];
}
export function refreshDay(r:Reputation,now=Date.now()):boolean {
 const day=utcDay(now);
 // Moving the device clock backward must not reopen previously claimed daily rewards.
 if(day<=r.daily.date)return false;
 r.daily={date:day,progress:zero(),districts:[],claimed:[]};return true;
}
export function rankOf(xp:number) {
 let index=0;for(let i=0;i<RANKS.length;i++)if(xp>=RANKS[i]!.xp)index=i;
 return {index,name:RANKS[index]!.name,next:RANKS[index+1]??null,current:RANKS[index]!.xp};
}
export function progressOf(r:Reputation,c:Challenge,daily:boolean):number {
 const value=c.metric==='districts'?(daily?r.daily.districts.length:r.districts.length):(daily?r.daily.progress[c.metric]:r.totals[c.metric]);
 return Math.min(c.target,value);
}
export function addMetric(r:Reputation,m:Metric,amount:number,now=Date.now()) {
 if(!Number.isFinite(amount)||amount<=0)return;
 refreshDay(r,now);r.totals[m]=Math.min(1e9,r.totals[m]+amount);r.daily.progress[m]=Math.min(1e9,r.daily.progress[m]+amount);
}
export function visitDistrict(r:Reputation,id:number,now=Date.now()):boolean {
 if(!Number.isInteger(id)||id<0||id>=5)return false;
 refreshDay(r,now);if(!r.daily.districts.includes(id))r.daily.districts.push(id);
 if(r.districts.includes(id))return false;
 r.districts.push(id);r.xp+=25;return true;
}
export function claimChallenge(c:Campaign,id:string,now=Date.now()):{cash:number;xp:number}|null {
 const r=c.reputation;refreshDay(r,now);
 const daily=dailyChallenges(r.daily.date).find(x=>x.id===id);
 const challenge=daily??CAREER.find(x=>x.id===id);if(!challenge)return null;
 const claimed=daily?r.daily.claimed:r.claimed;
 if(claimed.includes(id)||progressOf(r,challenge,!!daily)<challenge.target)return null;
 claimed.push(id);c.clean=Math.min(1e9,c.clean+challenge.cash);r.xp=Math.min(1e9,r.xp+challenge.xp);
 return {cash:challenge.cash,xp:challenge.xp};
}
export type ActivitySnapshot={cleaned:number;captured:number;defended:number;deals:number;heists:number;work:number};
export function activitySnapshot(c:Campaign):ActivitySnapshot {
 return {cleaned:c.stats.cleaned,captured:c.stats.captured,defended:c.stats.defended,deals:c.stats.deals,heists:c.stats.heists,work:c.lifestyle.workCompleted};
}
export function trackActivity(r:Reputation,before:ActivitySnapshot,after:ActivitySnapshot,now=Date.now()):Metric[] {
 const changed:Metric[]=[];
 for(const k of Object.keys(after) as (keyof ActivitySnapshot)[]){
   const delta=after[k]-before[k];
   if(delta>0){addMetric(r,k,delta,now);changed.push(k);}
 }
 return changed;
}
/** A short chain of successful actions. Cosmetic/feedback only; no purchased multiplier. */
export class StyleChain {
 count=0;remaining=0;
 hit():number {this.count=this.remaining>0?Math.min(5,this.count+1):1;this.remaining=60;return this.count;}
 tick(dt:number){if(this.remaining<=0)return;this.remaining=Math.max(0,this.remaining-Math.max(0,dt));if(!this.remaining)this.count=0;}
 reset(){this.count=0;this.remaining=0;}
}
