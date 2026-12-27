import * as THREE from 'three';
import type {Campaign} from './campaign.ts';
import {CAREER,RANKS,StyleChain,activitySnapshot,addMetric,claimChallenge,dailyChallenges,progressOf,rankOf,refreshDay,trackActivity,visitDistrict,type Challenge} from './reputation.ts';
import {CosmeticStore,PRODUCTS,THEMES,canUseTheme,nativeBilling,type ThemeId} from './billing.ts';

export type HubContext={
 x:number;z:number;driving:boolean;indoor:boolean;dead:boolean;hp:number;
 district:number;districtName:string;active:boolean;practice:boolean;
};
export type HubHooks={
 campaign:Campaign;scene:THREE.Scene;
 open:(fromPause:boolean)=>boolean;
 close:(returnTo:'start'|'pause')=>void;
 save:()=>void;
 cue:(kind:'tap'|'reward'|'chain')=>void;
 haptic:(pattern:number|number[])=>void;
 audioChanged:()=>void;
 context:()=>HubContext;
};
type Tab='career'|'style'|'settings'|'games';
type Prefs={haptics:boolean;reducedMotion:boolean;leftHanded:boolean|null;theme:ThemeId;largeControls:boolean};
const PREF_KEY='cck.preferences.v3';
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''):HTMLElementTagNameMap[K]{
 const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
}
function button(text:string,fn:()=>void,cls=''):HTMLButtonElement{
 const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;
}
const base='./';
export function mountLevel29Hub(h:HubHooks){
 const C=h.campaign;
 let storage:Storage|null=null;try{storage=window.localStorage;}catch{}
 const prefs:Prefs={haptics:true,reducedMotion:false,leftHanded:null,theme:'classic',largeControls:false};
 try{
  const p=JSON.parse(storage?.getItem(PREF_KEY)??'{}');
  if(typeof p.haptics==='boolean')prefs.haptics=p.haptics;
  if(typeof p.reducedMotion==='boolean')prefs.reducedMotion=p.reducedMotion;
  if(typeof p.leftHanded==='boolean')prefs.leftHanded=p.leftHanded;
  if(typeof p.largeControls==='boolean')prefs.largeControls=p.largeControls;
  if(THEMES.some(t=>t.id===p.theme))prefs.theme=p.theme;
 }catch{}
 const savePrefs=()=>{try{storage?.setItem(PREF_KEY,JSON.stringify(prefs));}catch{}};
 const store=new CosmeticStore(nativeBilling(window),storage);
 const chain=new StyleChain();
 let previous=activitySnapshot(C);
 let last:{x:number;z:number;indoor:boolean}|null=null;
 let accumulator=0;
 let returnTo:'start'|'pause'='start';
 let tab:Tab='career';
 let opener:HTMLElement|null=null;
 let notice='';
 const dialog=el('section','','overlay');dialog.id='level29Hub';dialog.hidden=true;
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','level29Title');
 const panel=el('div','','l29-panel');
 const header=el('header','','l29-header');
 const logo=()=>{const i=el('img');i.src=base+'brand/level29-logo.png';i.alt='Level 29 ENT';i.width=64;i.height=77;return i;};
 const title=el('h2','CRESCENT CITY HUB');title.id='level29Title';
 const closeButton=button('Close',()=>close(),'l29-secondary');closeButton.id='level29Close';
 header.append(logo(),title,closeButton);
 const nav=el('nav','','l29-tabs');nav.setAttribute('aria-label','Hub sections');
 const content=el('div','','l29-content');
 const status=el('p','','l29-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const footer=el('footer','','l29-footer');
 const privacy=el('a','Privacy Policy');privacy.href=base+'privacy.html';privacy.target='_blank';privacy.rel='noopener noreferrer';
 const site=el('a','Level 29 Entertainment');site.href='https://level29ent.com/';site.target='_blank';site.rel='noopener noreferrer';
 footer.append(el('span','No ads · No advertising ID'),privacy,site);
 panel.append(header,nav,status,content,footer);dialog.append(panel);document.body.append(dialog);

 const fx=el('div');fx.id='l29Effects';fx.setAttribute('aria-hidden','true');document.body.append(fx);
 const low=el('div');low.id='l29LowHealth';low.setAttribute('aria-hidden','true');document.body.append(low);
 const chainBadge=el('div');chainBadge.id='l29Chain';chainBadge.hidden=true;document.body.append(chainBadge);
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const reduced=()=>prefs.reducedMotion||media.matches;
 const auraMaterial=new THREE.MeshBasicMaterial({color:0xe9a23a,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false});
 const aura=new THREE.Mesh(new THREE.RingGeometry(.62,.76,40),auraMaterial);
 aura.rotation.x=-Math.PI/2;aura.visible=false;aura.name='cosmetic-player-aura';h.scene.add(aura);

 function applyPrefs(){
  const rank=rankOf(C.reputation.xp).index;
  if(!canUseTheme(prefs.theme,rank,store.entitlements()))prefs.theme='classic';
  document.body.dataset.l29Theme=prefs.theme;
  document.body.classList.toggle('l29-reduced',reduced());
  document.body.classList.toggle('l29-supporter',store.entitlements().includes(PRODUCTS[2].id));
  auraMaterial.color.setHex(THEMES.find(t=>t.id===prefs.theme)!.color);
  if(prefs.leftHanded!==null)C.living.controls.leftHanded=prefs.leftHanded;
 }
 function burst(text:string,kind:'reward'|'chain'|'info'='info'){
  const item=el('div',text,'l29-burst l29-'+kind);fx.append(item);
  while(fx.childElementCount>3)fx.firstElementChild?.remove();
  if(!reduced()&&kind==='reward'){
   for(let i=0;i<12;i++){
    const s=el('i','','l29-spark');const angle=i/12*Math.PI*2;
    s.style.setProperty('--sx',Math.cos(angle)*110+'px');s.style.setProperty('--sy',Math.sin(angle)*80+'px');
    s.style.background=['#ffd34d','#9b5de5','#35d0c0'][i%3]!;item.append(s);
   }
  }
  setTimeout(()=>item.remove(),2200);
 }
 function card(name:string,body=''):HTMLElement{const c=el('article','','l29-card');c.append(el('h3',name));if(body)c.append(el('p',body));content.append(c);return c;}
 function setNotice(s:string){notice=s;status.textContent=s;}
 function challengeCard(c:Challenge,daily:boolean){
  const r=C.reputation,value=progressOf(r,c,daily),claimed=(daily?r.daily.claimed:r.claimed).includes(c.id);
  const box=card(c.title,'Reward: $'+c.cash+' clean cash · '+c.xp+' reputation XP');
  const progress=el('progress');progress.max=c.target;progress.value=value;progress.setAttribute('aria-label',c.title);
  const row=el('div','','l29-row');
  const b=button(claimed?'Claimed':value>=c.target?'Claim reward':'In progress',()=>{
   if(h.context().practice){setNotice('Rewards are unavailable during practice.');return;}
   const before=rankOf(C.reputation.xp).index;
   const reward=claimChallenge(C,c.id);
   if(!reward){setNotice('This reward is not available.');render();return;}
   h.save();h.cue('reward');
   const after=rankOf(C.reputation.xp);
   burst(after.index>before?'RANK UP · '+after.name:'+$'+reward.cash+' · +'+reward.xp+' XP','reward');
   setNotice('Claimed $'+reward.cash+' clean cash and '+reward.xp+' reputation XP.'+(after.index>before?' New rank: '+after.name+'.':''));
   applyPrefs();render();
  });
  b.disabled=claimed||value<c.target||h.context().practice;b.dataset.challenge=c.id;
  row.append(el('span',Math.floor(value).toLocaleString()+' / '+c.target.toLocaleString()+(c.metric==='walk'||c.metric==='drive'?' m':'')),b);
  box.append(progress,row);
 }
 function toggle(parent:HTMLElement,label:string,checked:boolean,change:(v:boolean)=>void){
  const row=el('label','','l29-toggle');const input=el('input');input.type='checkbox';input.checked=checked;
  input.onchange=()=>{change(input.checked);savePrefs();applyPrefs();};
  row.append(el('span',label),input);parent.append(row);
 }
 function purchaseButton(id:typeof PRODUCTS[number]['id']){
  const price=store.prices.get(id);
  const b=button(price?'Buy · '+price:'Mobile app only',()=>{
   b.disabled=true;void store.buy(id).then(s=>{setNotice(s);applyPrefs();render();});
  });
  b.disabled=!store.available||!price;b.dataset.product=id;return b;
 }
 function render(){
  const scroll=content.scrollTop;
  nav.replaceChildren();content.replaceChildren();status.textContent=notice;
  for(const [id,label] of [['career','Career'],['style','Style & Store'],['settings','Settings'],['games','More Games']] as [Tab,string][]){
   const b=button(label,()=>{tab=id;notice='';render();content.scrollTop=0;});
   b.setAttribute('aria-pressed',String(tab===id));b.dataset.hubTab=id;nav.append(b);
  }
  if(tab==='career'){
   refreshDay(C.reputation,Date.now());
   const rank=rankOf(C.reputation.xp);
   const summary=card(rank.name,rank.next?Math.floor(C.reputation.xp)+' / '+rank.next.xp+' XP · Next rank: '+rank.next.name:Math.floor(C.reputation.xp)+' XP · Highest rank reached');
   const p=el('progress');p.max=rank.next?rank.next.xp-rank.current:1;p.value=rank.next?C.reputation.xp-rank.current:1;p.setAttribute('aria-label','Rank progress');summary.append(p);
   summary.append(el('p',C.reputation.districts.length+'/5 districts explored. Chain successful actions within 60 seconds to build a style chain.'));
   if(store.entitlements().includes(PRODUCTS[2].id))summary.append(el('p','★ Level 29 Supporter'));
   if(h.context().practice)content.append(el('p','Practice replay: career progress and rewards are disabled.'));
   content.append(el('h3','Daily challenges','l29-section'),el('p','New challenges every day at 00:00 UTC.','l29-note'));
   for(const c of dailyChallenges(C.reputation.daily.date))challengeCard(c,true);
   content.append(el('h3','Career challenges','l29-section'));
   for(const c of CAREER)challengeCard(c,false);
  }else if(tab==='style'){
   content.append(el('p','All purchases are optional, one-time cosmetics. They do not change money, weapons, combat, or progression. Every theme can also be earned through career ranks. No ads, loot boxes, or subscriptions.'));
   const rank=rankOf(C.reputation.xp).index;
   for(const t of THEMES){
    const available=canUseTheme(t.id,rank,store.entitlements());
    const box=card(t.name,available?'Unlocked':'Earn at '+RANKS[t.rank]!.name+(t.product?' or unlock now with an optional purchase':'')+'.');
    const swatch=el('span','','l29-swatch');swatch.style.background='#'+t.color.toString(16).padStart(6,'0');box.prepend(swatch);
    const row=el('div','','l29-actions');
    if(available){const b=button(prefs.theme===t.id?'Equipped':'Equip',()=>{prefs.theme=t.id;savePrefs();applyPrefs();h.cue('tap');render();});b.disabled=prefs.theme===t.id;row.append(b);}
    if(t.product&&!available)row.append(purchaseButton(t.product));
    box.append(row);
   }
   const supporter=PRODUCTS[2];
   const box=card(supporter.name,supporter.description);
   if(store.entitlements().includes(supporter.id))box.append(el('p','Owned · Thank you!'));else box.append(purchaseButton(supporter.id));
   const restore=button('Restore Purchases',()=>{void store.sync(true).then(s=>{setNotice(s);applyPrefs();render();});},'l29-secondary');
   restore.id='l29Restore';restore.disabled=!store.available;content.append(restore);
   content.append(el('p',store.available?'Payment is processed by '+(store.platform==='ios'?'Apple App Store':'Google Play')+'. Prices are provided by the store in your local currency.':'In-app purchases are only available through the App Store or Google Play in the mobile apps. The web game is fully playable for free.','l29-note'));
  }else if(tab==='settings'){
   const audio=card('Audio');
   for(const key of ['music','ambient','sfx'] as const){
    const row=el('label','','l29-toggle');const input=el('input');input.type='range';input.min='0';input.max='100';input.value=String(Math.round(C.audio[key]*100));input.setAttribute('aria-label',key+' volume');
    input.oninput=()=>{C.audio[key]=Number(input.value)/100;h.audioChanged();};
    input.onchange=()=>h.save();
    row.append(el('span',key==='sfx'?'Sound effects':key==='music'?'Music':'City ambience'),input);audio.append(row);
   }
   toggle(audio,'Mute all audio',C.audio.muted,v=>{C.audio.muted=v;h.audioChanged();h.save();});
   const controls=card('Mobile & accessibility');
   toggle(controls,'Haptic feedback',prefs.haptics,v=>{prefs.haptics=v;if(v)h.haptic(15);});
   toggle(controls,'Reduce motion and camera shake',prefs.reducedMotion,v=>prefs.reducedMotion=v);
   toggle(controls,'Left-handed touch controls',C.living.controls.leftHanded,v=>{prefs.leftHanded=v;C.living.controls.leftHanded=v;h.save();});
   toggle(controls,'Larger touch controls',prefs.largeControls,v=>{prefs.largeControls=v;C.living.controls.scale=v?1.15:1;h.save();});
   const offline=card('Offline play','After the first successful load, the web game caches itself for offline play. Progress stays on this device.');
   offline.append(el('p',navigator.onLine?'You are online.':'You are offline.','l29-offline'));
   if(installPrompt)offline.append(button('Install game',()=>{const p=installPrompt;installPrompt=null;void p?.prompt();render();}));
  }else{
   content.append(el('p','More games from Level 29 Entertainment in Houston, TX. These links open external pages and need an internet connection.'));
   const games=[
    ['Jester Rush','Race, dodge sabotage, and take on the boss.','https://jesterrush.app/'],
    ['Blood in the Bayou','Explore the bayou in this action adventure.','https://bloodinthebayougame.com/'],
    ['La Familia','Another Level 29 crime story.','https://la-familia-38e.pages.dev/'],
    ['Godlight','Discover the world of Godlight.','https://godlight.app/'],
    ['Cargo Quest 2','Take on a new cargo adventure.','https://cargo-quest-2.pages.dev/'],
    ['All Level 29 games','See the full collection and beta playtests at level29ent.com/beta.','https://level29ent.com/beta'],
   ];
   for(const [name,desc,url] of games){const box=card(name!,desc);const a=el('a','Open '+name+' ↗','l29-link');a.href=url!;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
  }
  content.scrollTop=scroll;
 }
 function open(fromPause=false,initial:Tab='career'){
  if(!dialog.hidden||!h.open(fromPause))return;
  returnTo=fromPause?'pause':'start';
  opener=document.activeElement as HTMLElement|null;
  tab=initial;notice='';dialog.hidden=false;document.body.classList.add('l29-open');render();closeButton.focus();
  if(store.available)void store.loadProducts().then(()=>{if(!dialog.hidden)render();}).catch(()=>setNotice('Store prices are unavailable right now.'));
 }
 function close(){
  if(dialog.hidden)return;
  dialog.hidden=true;document.body.classList.remove('l29-open');h.close(returnTo);opener?.focus?.();
 }
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close();return;}
  if(e.key==='Tab'){
   const items=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select')).filter(x=>x.getClientRects().length>0);
   if(!items.length)return;
   const first=items[0]!,lastItem=items[items.length-1]!;
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastItem.focus();}
   else if(!e.shiftKey&&document.activeElement===lastItem){e.preventDefault();first.focus();}
  }
 });
 const start=document.getElementById('start')!;
 const brand=el('div','','l29-brand');brand.append(logo(),el('span','LEVEL 29 ENT PRESENTS'));start.prepend(brand);
 const actions=el('nav','','l29-start-actions');actions.setAttribute('aria-label','Career, settings and more games');
 for(const [id,label] of [['career','Career'],['style','Style & Store'],['settings','Settings'],['games','More Games']] as [Tab,string][]){
  const b=button(label,()=>open(false,id),'l29-secondary');b.dataset.openHub=id;actions.append(b);
 }
 const go=document.getElementById('go')!;
 const paragraphs=Array.from(start.querySelectorAll<HTMLParagraphElement>(':scope > p')).filter(p=>p.id!=='graphicsStatus');
 const controls=paragraphs[1];
 if(controls){
  const details=el('details','','l29-controls');details.append(el('summary','How to play · controls'),controls);
  start.insertBefore(details,start.querySelector('label[for="quality"]'));
 }
 if(paragraphs[0])paragraphs[0].after(go);
 document.getElementById('customize')!.after(actions);
 const startPrivacy=privacy.cloneNode(true) as HTMLAnchorElement;startPrivacy.className='l29-start-privacy';start.append(startPrivacy);
 const pauseActions=el('div','','l29-pause-actions');
 for(const [id,label] of [['career','CAREER & CHALLENGES'],['style','STYLE & STORE'],['settings','SETTINGS'],['games','MORE LEVEL 29 GAMES']] as [Tab,string][]){
  const b=button(label,()=>open(true,id),'l29-secondary');b.dataset.pauseHub=id;pauseActions.append(b);
 }
 document.getElementById('resumeRun')!.after(pauseActions);

 const touch=document.getElementById('touchControls')!;
 const moreButton=button('MORE',()=>{
  const expanded=!touch.classList.contains('l29-expanded');
  touch.classList.toggle('l29-expanded',expanded);moreButton.textContent=expanded?'LESS':'MORE';
  moreButton.setAttribute('aria-expanded',String(expanded));
 });
 moreButton.id='l29MoreControls';moreButton.setAttribute('aria-expanded','false');moreButton.setAttribute('aria-label','Show more touch controls');
 touch.querySelector('.touchActions')!.append(moreButton);
 for(const code of ['wheel','shoulder','cover','takedown','distract','KeyL'])touch.querySelector('[data-control="'+code+'"]')?.classList.add('l29-extra');

 let installPrompt:(Event&{prompt:()=>Promise<void>})|null=null;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e as Event&{prompt:()=>Promise<void>};});
 media.addEventListener('change',applyPrefs);

 function success(label:string){
  const n=chain.hit();
  if(n>1){burst(label+' · STYLE ×'+n,'chain');h.cue('chain');}
  else burst(label,'info');
  chainBadge.textContent='STYLE CHAIN ×'+n;chainBadge.hidden=n<2;
 }
 function delivery(){if(h.context().practice)return;addMetric(C.reputation,'deliveries',1);success('DELIVERY COMPLETE');}
 function died(){chain.reset();chainBadge.hidden=true;last=null;}
 function update(dt:number){
  const ctx=h.context();
  low.classList.toggle('active',ctx.active&&!ctx.dead&&ctx.hp>0&&ctx.hp<30);
  aura.visible=ctx.active&&!ctx.indoor&&!ctx.driving&&!ctx.dead&&prefs.theme!=='classic';
  if(aura.visible)aura.position.set(ctx.x,.08,ctx.z);
  if(!ctx.active){chainBadge.hidden=true;last={x:ctx.x,z:ctx.z,indoor:ctx.indoor};return;}
  chain.tick(dt);chainBadge.hidden=chain.count<2;
  if(ctx.practice){previous=activitySnapshot(C);last=null;return;}
  if(!ctx.dead){
   if(last&&last.indoor===ctx.indoor&&!ctx.indoor){
    const d=Math.hypot(ctx.x-last.x,ctx.z-last.z);
    // Ignore teleports, respawns and checkpoint restoration.
    if(d>0&&d<Math.max(3,dt*80))addMetric(C.reputation,ctx.driving?'drive':'walk',d);
   }
   last={x:ctx.x,z:ctx.z,indoor:ctx.indoor};
  }else last=null;
  accumulator+=dt;if(accumulator<.25)return;accumulator=0;
  const r=C.reputation;refreshDay(r);
  const all=()=>[...dailyChallenges(r.daily.date).map(c=>[c,true] as const),...CAREER.map(c=>[c,false] as const)];
  const before=new Set(all().filter(([c,d])=>progressOf(r,c,d)>=c.target).map(([c])=>c.id));
  if(!ctx.indoor&&!ctx.dead&&visitDistrict(r,ctx.district)){burst('DISCOVERED · '+ctx.districtName+' · +25 XP','info');h.cue('chain');}
  const after=activitySnapshot(C);
  const changed=trackActivity(r,previous,after);previous=after;
  const labels:Partial<Record<string,string>>={cleaned:'CASH LAUNDERED',captured:'TURF CAPTURED',defended:'TURF DEFENDED',deals:'DEAL COMPLETE',heists:'HEIST COMPLETE',work:'WORK COMPLETE'};
  if(changed.length)success(labels[changed.find(k=>k!=='cleaned')??changed[0]!]??'SUCCESS');
  for(const [c,d] of all()){
   if(!before.has(c.id)&&progressOf(r,c,d)>=c.target){burst('CHALLENGE COMPLETE · Claim in Pause → Career','reward');h.cue('reward');h.save();break;}
  }
 }
 const nativePlugin=(window as any).Capacitor?.Plugins?.CrescentBilling;
 if(store.available&&nativePlugin?.addListener){
  void Promise.resolve(nativePlugin.addListener('purchasesUpdated',()=>{
   void store.sync().then(()=>{applyPrefs();if(!dialog.hidden)render();});
  })).catch(()=>{});
 }
 applyPrefs();
 if(prefs.largeControls)C.living.controls.scale=1.15;
 if(store.available)void store.sync().then(()=>{applyPrefs();if(!dialog.hidden)render();});
 return {update,delivery,died,open,close,isOpen:()=>!dialog.hidden,haptics:()=>prefs.haptics,reduced,applyPrefs};
}
