import type {Campaign} from './campaign.ts';

export type FrontId='hood-bodega'|'hood-stash'|'hood-pawn'|'hood-barber'|'hood-warehouse'|'hood-body';
export const FRONTS:Record<FrontId,{name:string;price:number;income:number;rep:number;upgrade:string;upgradePrice:number}>={
 'hood-bodega':{name:'Claiborne Corner Bodega',price:150,income:30,rep:10,upgrade:'Neighborhood lookout',upgradePrice:200},
 'hood-stash':{name:'Magnolia Street Stash House',price:100,income:0,rep:0,upgrade:'Reinforced stash',upgradePrice:150},
 'hood-barber':{name:'Dryades Fade & Lounge',price:350,income:55,rep:25,upgrade:'Private back-room lounge',upgradePrice:300},
 'hood-pawn':{name:'St. Claude Pawn & Gear',price:450,income:65,rep:35,upgrade:'Armored supply locker',upgradePrice:350},
 'hood-body':{name:'Bywater Body Shop',price:600,income:80,rep:45,upgrade:'Chop-shop crew',upgradePrice:400},
 'hood-warehouse':{name:'Algiers Dockside Warehouse',price:900,income:120,rep:60,upgrade:'Riverfront distribution',upgradePrice:600}
};
export function isFront(id:string):id is FrontId{return Object.prototype.hasOwnProperty.call(FRONTS,id);}
export type StoryStep={
 chapter:number;title:string;speaker:string;line:string;objective:string;
 location:FrontId;kind:'visit'|'pickup'|'deliver'|'buy'|'turf';
 reward:number;rep:number;completion:string;
};
export const CHAPTERS_STORY=[
 'Nothing but the Levee',
 'Small Favors, Big Debts',
 'A Key of Your Own',
 'Night Freight',
 'Blood on the Neutral Ground',
 'The River Remembers',
 'Crescent City Kingpin'
];
export const STORY_STEPS:StoryStep[]=[
 {chapter:0,title:CHAPTERS_STORY[0]!,speaker:'Mama Nola Baptiste',location:'hood-bodega',kind:'visit',reward:60,rep:10,
  objective:'Meet Mama Nola inside Claiborne Corner Bodega',
  line:'Rain took your apartment, and Victor Savoie took your crew. You got nothing left but your name. Sweep my back room and I’ll put some cash in your hand.',
  completion:'Mama Nola pays you $60 for the favor. She knows somebody in Dryades who needs a runner.'},
 {chapter:1,title:CHAPTERS_STORY[1]!,speaker:'Mama Nola Baptiste',location:'hood-bodega',kind:'pickup',reward:0,rep:0,
  objective:'Collect the sealed package at Claiborne Corner Bodega',
  line:'Take this package to Miss Celeste at the Dryades lounge. Don’t open it, and don’t let the Claiborne Kings see you carrying it.',
  completion:'You tuck the sealed package under your jacket.'},
 {chapter:1,title:CHAPTERS_STORY[1]!,speaker:'Miss Celeste Arceneaux',location:'hood-barber',kind:'deliver',reward:180,rep:15,
  objective:'Deliver the package to Dryades Fade & Lounge',
  line:'Nola still sending runners through my back door? Good. Savoie thinks this city belongs to him because he owns the river. Let’s prove him wrong.',
  completion:'Celeste pays $180 and tells you the Claiborne bodega is for sale.'},
 {chapter:2,title:CHAPTERS_STORY[2]!,speaker:'Mama Nola Baptiste',location:'hood-bodega',kind:'buy',reward:100,rep:15,
  objective:'Buy Claiborne Corner Bodega',
  line:'A runner gets paid once. An owner gets paid every day. Buy this bodega, and use its register to wash your dirty money clean.',
  completion:'The Claiborne bodega is yours. Your first front now earns and launders cash.'},
 {chapter:3,title:CHAPTERS_STORY[3]!,speaker:'Andre “Ducky” Thibodeaux',location:'hood-stash',kind:'pickup',reward:0,rep:0,
  objective:'Pick up contraband at Magnolia Street Stash House',
  line:'Ducky here. I kept one last shipment out of Savoie’s hands. Load it up and get it to Rosalie at St. Claude Pawn.',
  completion:'Contraband loaded. St. Claude Pawn is waiting in the Lower Ninth Ward.'},
 {chapter:3,title:CHAPTERS_STORY[3]!,speaker:'Rosalie Guidry',location:'hood-pawn',kind:'deliver',reward:500,rep:20,
  objective:'Deliver contraband to St. Claude Pawn & Gear',
  line:'Five minutes late, cher. Still, anything that makes Victor lose sleep is welcome in my shop.',
  completion:'Rosalie pays $500 and opens her gear counter to you.'},
 {chapter:3,title:CHAPTERS_STORY[3]!,speaker:'Miss Celeste Arceneaux',location:'hood-barber',kind:'buy',reward:150,rep:15,
  objective:'Buy Dryades Fade & Lounge',
  line:'My landlord works for Savoie. Buy the lounge before he shuts my doors, and every musician in Dryades will carry your messages.',
  completion:'Dryades Fade & Lounge is yours. Celeste’s contacts spread your name.'},
 {chapter:4,title:CHAPTERS_STORY[4]!,speaker:'Andre “Ducky” Thibodeaux',location:'hood-stash',kind:'turf',reward:450,rep:25,
  objective:'Clear the Claiborne Kings from Central City',
  line:'Savoie’s boys are taxing every porch in Central City. Run them out, and these blocks will stand behind you.',
  completion:'Central City is under your control. You are now a Neighborhood Boss.'},
 {chapter:4,title:CHAPTERS_STORY[4]!,speaker:'Tante Odile Fontenot',location:'hood-body',kind:'buy',reward:200,rep:15,
  objective:'Buy Bywater Body Shop',
  line:'I can make a stolen sedan look like it came straight from church. Buy my shop and your cars will never lead the police home.',
  completion:'Bywater Body Shop is yours, expanding your territory east.'},
 {chapter:5,title:CHAPTERS_STORY[5]!,speaker:'Rosalie Guidry',location:'hood-pawn',kind:'buy',reward:200,rep:15,
  objective:'Buy St. Claude Pawn & Gear',
  line:'Savoie sent men to break my windows. Put your name on the deed and I’ll arm your people.',
  completion:'St. Claude Pawn & Gear joins your empire.'},
 {chapter:5,title:CHAPTERS_STORY[5]!,speaker:'Captain Eli Marchand',location:'hood-warehouse',kind:'pickup',reward:0,rep:0,
  objective:'Recover the river shipment at Algiers Dockside Warehouse',
  line:'Last boat before dawn. Savoie’s ledger is inside that shipment. Bring it to Nola, and we can take his whole operation apart.',
  completion:'You recover Savoie’s ledger and the river shipment.'},
 {chapter:5,title:CHAPTERS_STORY[5]!,speaker:'Mama Nola Baptiste',location:'hood-bodega',kind:'deliver',reward:1000,rep:25,
  objective:'Bring Savoie’s ledger to Claiborne Corner Bodega',
  line:'Lord have mercy. Every judge, every dockhand, every payment. This is how we finish it.',
  completion:'The ledger earns you $1,000 from the merchants Savoie exploited.'},
 {chapter:6,title:CHAPTERS_STORY[6]!,speaker:'Captain Eli Marchand',location:'hood-warehouse',kind:'buy',reward:0,rep:20,
  objective:'Buy Algiers Dockside Warehouse',
  line:'Buy the warehouse and you control the river freight. That’s the one thing Victor can’t afford to lose.',
  completion:'The riverfront warehouse is yours.'},
 {chapter:6,title:CHAPTERS_STORY[6]!,speaker:'Victor Savoie',location:'hood-warehouse',kind:'turf',reward:1500,rep:50,
  objective:'Defeat Victor Savoie’s crew at Algiers Levee',
  line:'You came off that levee with empty pockets. I’ll send you back into the river the same way.',
  completion:'Victor Savoie’s crew falls. From the levee to Claiborne Avenue, New Orleans answers to you.'}
];

export type EmpireStory={
 step:number;rep:number;carrying:boolean;owned:FrontId[];upgrades:FrontId[];
 stash:number[];collected:string[];income:number;laundered:number;
 turfs:string[];log:string[];freeRoam:boolean;sideJobs:number;favor?:StreetFavor|null;
};
export function newEmpireStory():EmpireStory{
 return {step:0,rep:0,carrying:false,owned:[],upgrades:[],stash:[0,0,0,0],collected:[],income:0,laundered:0,turfs:[],log:[],freeRoam:false,sideJobs:0};
}
export function restoreEmpireStory(value:unknown):EmpireStory|undefined{
 if(!value||typeof value!=='object')return undefined;
 const v=value as Record<string,any>,s=newEmpireStory();
 const n=(x:unknown,max=1e9)=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,Math.min(max,x)):0;
 s.step=Math.floor(n(v.step,STORY_STEPS.length));s.rep=Math.floor(n(v.rep));s.carrying=v.carrying===true;
 s.owned=Array.isArray(v.owned)?[...new Set<FrontId>(v.owned.filter((x:unknown):x is FrontId=>typeof x==='string'&&isFront(x)))]:[];
 s.upgrades=Array.isArray(v.upgrades)?[...new Set<FrontId>(v.upgrades.filter((x:unknown):x is FrontId=>typeof x==='string'&&isFront(x)&&s.owned.includes(x)))]:[];
 s.stash=[0,1,2,3].map(i=>Math.floor(n(v.stash?.[i],10000)));
 s.collected=Array.isArray(v.collected)?v.collected.filter((x:unknown):x is string=>typeof x==='string'&&isFront(x)).slice(0,6):[];
 s.income=n(v.income);s.laundered=n(v.laundered);
 s.turfs=Array.isArray(v.turfs)?v.turfs.filter((x:unknown):x is string=>typeof x==='string').slice(0,20):[];
 s.log=Array.isArray(v.log)?v.log.filter((x:unknown):x is string=>typeof x==='string').slice(-30).map((x:string)=>x.slice(0,400)):[];
 if(v.favor&&typeof v.favor==='object'&&isFront(v.favor.destination)){
  s.favor={title:v.favor.illegal===true?'Contraband run':'Neighborhood favor',destination:v.favor.destination,reward:Math.floor(n(v.favor.reward,1000)),illegal:v.favor.illegal===true};
 }
 s.freeRoam=v.freeRoam===true;s.sideJobs=Math.floor(n(v.sideJobs));
 return s;
}
export function storyState(c:Campaign):EmpireStory{return c.empireStory??(c.empireStory=newEmpireStory());}
export function currentStory(c:Campaign):StoryStep|null{return c.empireStory?STORY_STEPS[c.empireStory.step]??null:null;}
export function storyRank(c:Campaign):string{
 const s=c.empireStory;if(!s)return 'Broke Street Runner';
 if(s.step>=STORY_STEPS.length)return 'Crescent City Kingpin';
 if(s.turfs.length>0||s.owned.length>=3)return 'Neighborhood Boss';
 return s.owned.length?'Rising Hustler':'Broke Street Runner';
}
export function wallet(c:Campaign){return Math.max(0,c.clean)+Math.max(0,c.dirty);}
export function pay(c:Campaign,amount:number):boolean{
 if(amount<0||wallet(c)<amount)return false;
 const dirty=Math.min(c.dirty,amount);c.dirty-=dirty;c.clean-=amount-dirty;return true;
}
export type StoryResult={ok:boolean;message:string;completed?:StoryStep;fight?:FrontId};
export function advanceStory(c:Campaign):StoryStep|null{
 const s=storyState(c),step=STORY_STEPS[s.step];if(!step)return null;
 s.step++;s.rep+=step.rep;c.dirty+=step.reward;
 if(step.kind==='pickup')s.carrying=true;
 if(step.kind==='deliver')s.carrying=false;
 if(step.kind==='turf'&&!s.turfs.includes(step.location))s.turfs.push(step.location);
 s.log.push(step.completion);if(s.log.length>30)s.log.shift();
 return step;
}
export function buyFront(c:Campaign,id:FrontId):StoryResult{
 const s=storyState(c),f=FRONTS[id];
 if(s.owned.includes(id)){
  const step=currentStory(c);
  if(step?.kind==='buy'&&step.location===id){advanceStory(c);return {ok:true,message:step.completion,completed:step};}
  return {ok:false,message:'You already own '+f.name+'.'};
 }
 if(s.rep<f.rep)return {ok:false,message:'Requires '+f.rep+' Street Rep.'};
 if(!pay(c,f.price))return {ok:false,message:'You need $'+f.price+' to buy '+f.name+'.'};
 s.owned.push(id);
 const step=currentStory(c);
 if(step?.kind==='buy'&&step.location===id){advanceStory(c);return {ok:true,message:step.completion,completed:step};}
 return {ok:true,message:'Purchased '+f.name+'.'};
}
/** Called only after the player physically reaches the interior story contact. */
export function storyInteractAt(c:Campaign,id:string):StoryResult{
 const step=currentStory(c);
 if(!step||step.location!==id)return {ok:false,message:'No story objective here.'};
 if(step.kind==='buy')return buyFront(c,step.location);
 if(step.kind==='turf')return {ok:false,message:'Leave the building and fight for this neighborhood.',fight:step.location};
 if(step.kind==='deliver'&&!storyState(c).carrying)return {ok:false,message:'You are not carrying the delivery.'};
 advanceStory(c);
 return {ok:true,message:step.completion,completed:step};
}
export function tickFronts(c:Campaign,dt:number){
 const s=c.empireStory;if(!s||!Number.isFinite(dt)||dt<=0)return;
 let rate=0;
 for(const id of s.owned)rate+=FRONTS[id].income*(s.upgrades.includes(id)?1.5:1);
 s.income=Math.min(20000,s.income+rate*Math.min(dt,.05)/60);
}
export function collectFrontIncome(c:Campaign):number{
 const s=storyState(c),amount=Math.floor(s.income);if(amount<=0)return 0;
 s.income-=amount;c.dirty+=amount;return amount;
}
export function launderFront(c:Campaign,id:FrontId):number{
 const s=storyState(c);if(!s.owned.includes(id))return 0;
 const amount=Math.floor(c.dirty);if(amount<=0)return 0;
 const clean=Math.floor(amount*(s.upgrades.includes(id)?.95:.9));
 c.dirty-=amount;c.clean+=clean;c.stats.cleaned+=clean;s.laundered+=clean;return clean;
}
export function upgradeFront(c:Campaign,id:FrontId):StoryResult{
 const s=storyState(c),f=FRONTS[id];
 if(!s.owned.includes(id))return {ok:false,message:'Buy this business first.'};
 if(s.upgrades.includes(id))return {ok:false,message:'Upgrade already installed.'};
 if(!pay(c,f.upgradePrice))return {ok:false,message:'Upgrade costs $'+f.upgradePrice+'.'};
 s.upgrades.push(id);return {ok:true,message:f.upgrade+' installed.'};
}
export function stashGoods(c:Campaign,withdraw=false,cap=20):number{
 const s=storyState(c);let moved=0;
 for(let i=0;i<4;i++){
  if(withdraw){
   const room=Math.max(0,cap-c.inventory.reduce((a,b)=>a+b,0));
   const n=Math.min(room,s.stash[i]??0);s.stash[i]!-=n;c.inventory[i]=(c.inventory[i]??0)+n;moved+=n;
  }else{const n=c.inventory[i]??0;s.stash[i]=(s.stash[i]??0)+n;c.inventory[i]=0;moved+=n;}
 }
 return moved;
}
export function sellGoods(c:Campaign):number{
 const values=[85,150,240,110];let total=0;
 for(let i=0;i<c.inventory.length;i++){total+=(c.inventory[i]??0)*(values[i]??70);c.inventory[i]=0;}
 c.dirty+=total;if(total>0)c.stats.deals++;return total;
}
export function buyGoods(c:Campaign,cap=20):boolean{
 if(c.inventory.reduce((a,b)=>a+b,0)>=cap||!pay(c,40))return false;
 c.inventory[0]=(c.inventory[0]??0)+1;return true;
}
export function collectInteriorCash(c:Campaign,id:FrontId):number{
 const s=storyState(c);if(s.collected.includes(id))return 0;
 s.collected.push(id);c.dirty+=50;return 50;
}
/** Repeatable street favor, available between missions. */
export function streetFavor(c:Campaign,id:FrontId):string{
 const s=storyState(c);s.sideJobs++;
 const reward=70+Math.min(80,s.owned.length*20);
 c.dirty+=reward;s.rep+=3;c.heat=Math.min(100,c.heat+4);
 return 'Street favor completed for '+FRONTS[id].name+': +$'+reward+' dirty, +3 Street Rep.';
}

export type StreetFavor={title:string;destination:FrontId;reward:number;illegal:boolean};
export function acceptFavor(c:Campaign,id:FrontId):string{
 const s=storyState(c);
 if(s.favor)return 'Finish your current street job first.';
 const ids=(Object.keys(FRONTS) as FrontId[]).filter(f=>f!==id&&(s.rep>=FRONTS[f].rep||f==='hood-stash'));
 const destination=ids[s.sideJobs%ids.length]??(id==='hood-stash'?'hood-bodega':'hood-stash');
 const illegal=s.sideJobs%2===1;
 s.favor={title:illegal?'Contraband run':'Neighborhood favor',destination,reward:(illegal?150:90)+Math.min(100,s.owned.length*20),illegal};
 return s.favor.title+': deliver to '+FRONTS[destination].name+'.';
}
export function completeFavor(c:Campaign,id:string):string|null{
 const s=c.empireStory,f=s?.favor;if(!s||!f||f.destination!==id)return null;
 c.dirty+=f.reward;s.rep+=f.illegal?5:3;s.sideJobs++;s.favor=null;
 if(f.illegal)c.heat=Math.min(100,c.heat+8);
 const message=f.title+' completed: +$'+f.reward+' dirty.';
 s.log.push(message);if(s.log.length>30)s.log.shift();return message;
}
export function beginEmpireStory(c:Campaign){
 c.empireStory=newEmpireStory();c.clean=0;c.dirty=0;c.inventory=[0,0,0,0];c.legacy.tutorial=3;
}
