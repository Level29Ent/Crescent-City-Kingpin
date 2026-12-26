import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {indexedDB} from 'fake-indexeddb';
import {newCampaign,restoreCampaign} from '../src/campaign.ts';
import {SaveStore,SAVE_KEY,encodeSave,decodeSave,parseSave} from '../src/persistence.ts';
import {addMetric,claimChallenge,dailyChallenges,rankOf,refreshDay,visitDistrict,trackActivity,activitySnapshot,StyleChain} from '../src/reputation.ts';
import {CosmeticStore,PRODUCTS,canUseTheme,nativeBilling} from '../src/billing.ts';

const entries=new Map();
globalThis.indexedDB=indexedDB;
globalThis.localStorage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)};
const now=Date.parse('2026-12-26T12:00:00Z');

test('legacy saves gain reputation without losing existing progress',()=>{
 const old=newCampaign();old.clean=1234;delete old.reputation;
 const restored=restoreCampaign(old);
 assert.equal(restored.clean,1234);assert.equal(restored.reputation.xp,0);
 assert.deepEqual(parseSave({version:2,savedAt:now,campaign:old,player:[]}).player,{});
});
test('challenge rewards require completion and can only be claimed once',()=>{
 const c=newCampaign();c.reputation=restoreCampaign({...c,reputation:null}).reputation;
 refreshDay(c.reputation,now);
 // Use a fresh campaign at the fixed date.
 const fresh=newCampaign();fresh.reputation.daily.date='2026-12-26';
 const start=fresh.clean;
 assert.equal(claimChallenge(fresh,'daily-walk',now),null);
 addMetric(fresh.reputation,'walk',150,now);
 assert.deepEqual(claimChallenge(fresh,'daily-walk',now),{cash:150,xp:60});
 assert.equal(claimChallenge(fresh,'daily-walk',now),null);
 assert.equal(fresh.clean,start+150);
 const loaded=decodeSave(encodeSave(fresh,{}));
 assert.equal(claimChallenge(loaded.campaign,'daily-walk',now),null);
 assert.equal(claimChallenge(fresh,'unknown',now),null);
});
test('daily challenges rotate forward, preserve career progress, and resist clock rollback',()=>{
 const c=newCampaign();const r=c.reputation;r.daily.date='2026-12-26';
 addMetric(r,'walk',150,now);claimChallenge(c,'daily-walk',now);
 assert.equal(refreshDay(r,now-86400000),false);
 assert.equal(claimChallenge(c,'daily-walk',now-86400000),null);
 assert.equal(refreshDay(r,now+86400000),true);
 assert.equal(r.totals.walk,150);assert.equal(r.daily.progress.walk,0);
 for(let i=0;i<30;i++){
  const list=dailyChallenges(new Date(now+i*86400000).toISOString().slice(0,10));
  assert.equal(new Set(list.map(x=>x.id)).size,3);
 }
});
test('district discovery, activity tracking, ranks and style chains',()=>{
 const c=newCampaign(),r=c.reputation;
 assert.equal(visitDistrict(r,0,now),true);assert.equal(visitDistrict(r,0,now),false);
 assert.equal(visitDistrict(r,99,now),false);assert.equal(r.xp,25);
 const before=activitySnapshot(c);c.stats.deals=2;c.stats.cleaned=100;
 assert.deepEqual(trackActivity(r,before,activitySnapshot(c),now),['cleaned','deals']);
 const after=activitySnapshot(c);c.stats.deals=0;
 assert.deepEqual(trackActivity(r,after,activitySnapshot(c),now),[]);
 addMetric(r,'walk',-10,now);addMetric(r,'walk',NaN,now);assert.equal(r.totals.walk,0);
 assert.equal(rankOf(100).name,'Quarter Regular');
 const chain=new StyleChain();assert.equal(chain.hit(),1);assert.equal(chain.hit(),2);
 chain.tick(61);assert.equal(chain.count,0);
});
test('corrupt local save does not resurrect an IndexedDB backup from before a reset',async()=>{
 entries.clear();const store=new SaveStore();
 await store.save(newCampaign(),{}).mirrored;
 const backup=entries.get(SAVE_KEY);
 await store.reset();
 // Recreate the failure mode: corrupt primary data while an old mirror remains.
 entries.set(SAVE_KEY,'broken');
 const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('crescent-city-kingpin',1);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
 await new Promise(resolve=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(JSON.parse(backup),'current');tx.oncomplete=resolve;});
 db.close();
 assert.equal(await store.load(),null);
 await store.save(newCampaign(),{x:5}).mirrored;
 assert.equal((await store.load()).player.x,5);
});
test('save ordering survives a backward device clock and large Unicode exports round-trip',async()=>{
 const original=Date.now;let clock=original()+10000;
 try{
  Date.now=()=>clock;
  const store=new SaveStore();const c=newCampaign();
  await store.save(c,{x:1}).mirrored;clock-=5000;
  await store.save(c,{x:2}).mirrored;
  assert.equal(JSON.parse(entries.get(SAVE_KEY)).player.x,2);
 }finally{Date.now=original;}
 const payload={text:'新奥尔良🎷'.repeat(30000)};
 assert.equal(decodeSave(encodeSave(newCampaign(),payload)).player.text,payload.text);
});

function fixture(){
 const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const id=PRODUCTS[0].id;
 const state={transaction:{productId:id,transactionId:'tx-1',status:'purchased',verified:true},owned:[],finished:0,failRestore:false};
 const bridge={platform:'android',
  products:async()=>[{id,displayPrice:'€1,99'}],
  purchase:async()=>{if(state.transaction.status==='purchased')state.owned=[state.transaction];return state.transaction;},
  restore:async()=>{if(state.failRestore)throw new Error('offline');return state.owned;},
  finish:async()=>{state.finished++;}};
 return {store:new CosmeticStore(bridge,storage),state,storage,bridge,id};
}
test('web build cannot grant purchases and every theme remains earnable',async()=>{
 const store=new CosmeticStore(null,null);
 assert.equal(nativeBilling({}),null);
 await store.buy(PRODUCTS[0].id);assert.deepEqual(store.entitlements(),[]);
 assert.equal(canUseTheme('royal',0,[]),false);
 assert.equal(canUseTheme('royal',3,[]),true);
 assert.equal(canUseTheme('midnight',4,[]),true);
});
test('native purchase uses store prices, persists before finishing, and restores',async()=>{
 const f=fixture();await f.store.loadProducts();assert.equal(f.store.prices.get(f.id),'€1,99');
 f.bridge.finish=async()=>{assert.deepEqual(JSON.parse(f.storage.getItem('cck.entitlements.v1')),[f.id]);f.state.finished++;};
 await f.store.buy(f.id);
 assert.deepEqual(f.store.entitlements(),[f.id]);assert.equal(f.state.finished,1);
 const restored=new CosmeticStore(f.bridge,f.storage);await restored.sync();
 assert.deepEqual(restored.entitlements(),[f.id]);
 f.state.failRestore=true;await restored.sync();assert.deepEqual(restored.entitlements(),[f.id]);
 f.state.failRestore=false;f.state.owned=[];await restored.sync();assert.deepEqual(restored.entitlements(),[]);
});
for(const status of ['pending','cancelled','revoked','unverified','mismatch']){
 test('billing does not unlock '+status+' transactions',async()=>{
  const f=fixture();await f.store.loadProducts();
  if(status==='unverified')f.state.transaction.verified=false;
  else if(status==='mismatch')f.state.transaction.productId=PRODUCTS[1].id;
  else f.state.transaction.status=status;
  await f.store.buy(f.id);
  assert.deepEqual(f.store.entitlements(),[]);assert.equal(f.state.finished,0);
 });
}
test('failed entitlement storage leaves the native transaction unfinished',async()=>{
 const f=fixture();const store=new CosmeticStore(f.bridge,{getItem:()=>null,setItem:()=>{throw new Error('full');}});
 await store.loadProducts();await store.buy(f.id);
 assert.deepEqual(store.entitlements(),[]);assert.equal(f.state.finished,0);
});
test('clean source, bundled privacy policy, and advertising permission removal',()=>{
 const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const html=read('index.html');
 assert.doesNotMatch(html,/googletagmanager|google-analytics|adsbygoogle|doubleclick/i);
 assert.match(html,/viewport-fit=cover/);assert.match(html,/manifest.webmanifest/);
 const privacy=read('public/privacy.html');
 for(const text of ['Level 29 Entertainment','Houston, TX','admin@level29ent.com','level29ent.com'])assert.ok(privacy.includes(text));
 const manifest=read('native/android/AndroidManifest.fragment.xml');
 assert.match(manifest,/com.google.android.gms.permission.AD_ID" tools:node="remove"/);
 const pkg=JSON.parse(read('package.json'));
 assert.doesNotMatch(JSON.stringify({...pkg.dependencies,...pkg.devDependencies}),/admob|analytics|firebase/i);
});
