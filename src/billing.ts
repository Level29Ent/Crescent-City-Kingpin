// Optional, deterministic, non-consumable cosmetics. Every theme is also earnable by playing.
export const PRODUCTS = [
 {id:'com.level29ent.crescentcitykingpin.theme_royal',name:'Royal Brass',description:'Gold and violet interface theme with a matching character aura.',theme:'royal'},
 {id:'com.level29ent.crescentcitykingpin.theme_midnight',name:'Midnight Neon',description:'Pink and blue interface theme with a matching character aura.',theme:'midnight'},
 {id:'com.level29ent.crescentcitykingpin.supporter',name:'Level 29 Supporter',description:'A permanent supporter badge. Thank you for supporting Level 29 Entertainment.',theme:null},
] as const;
export type ProductId=typeof PRODUCTS[number]['id'];
export type ThemeId='classic'|'mardi'|'bayou'|'royal'|'midnight';
export const THEMES: {id:ThemeId;name:string;color:number;rank:number;product?:ProductId}[] = [
 {id:'classic',name:'Crescent Classic',color:0xe9a23a,rank:0},
 {id:'mardi',name:'Mardi Gras',color:0x9b5de5,rank:1},
 {id:'bayou',name:'Bayou Teal',color:0x35d0c0,rank:2},
 {id:'royal',name:'Royal Brass',color:0xffd34d,rank:3,product:PRODUCTS[0].id},
 {id:'midnight',name:'Midnight Neon',color:0xff4fd8,rank:4,product:PRODUCTS[1].id},
];
export type StoreProduct={id:string;displayPrice:string};
export type Transaction={productId:string;transactionId:string;status:'purchased'|'pending'|'cancelled'|'revoked';verified:boolean};
export interface BillingBridge {
 platform:'android'|'ios';
 products(ids:string[]):Promise<StoreProduct[]>;
 purchase(id:string):Promise<Transaction>;
 /** Authoritative current entitlements. Must reject if the store cannot be queried. */
  restore(interactive?:boolean):Promise<Transaction[]>;
 finish(transaction:Transaction):Promise<void>;
}
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export const ENTITLEMENT_KEY='cck.entitlements.v1';
const known=(id:unknown):id is ProductId=>PRODUCTS.some(p=>p.id===id);
export function canUseTheme(id:ThemeId,rank:number,owned:readonly string[]):boolean {
 const t=THEMES.find(x=>x.id===id);return !!t&&(rank>=t.rank||!!t.product&&owned.includes(t.product));
}
export class CosmeticStore {
 private owned=new Set<ProductId>();
 private busy=false;
 prices=new Map<ProductId,string>();
 private bridge:BillingBridge|null;
 private storage:StorageLike|null;
 constructor(bridge:BillingBridge|null,storage:StorageLike|null){
  this.bridge=bridge;this.storage=storage;
  try{const v=JSON.parse(storage?.getItem(ENTITLEMENT_KEY)??'[]');if(Array.isArray(v))for(const id of v)if(known(id))this.owned.add(id);}catch{/* unavailable or corrupt storage */}
 }
 get available(){return this.bridge!==null;}
 get platform(){return this.bridge?.platform??null;}
 entitlements():ProductId[]{return [...this.owned];}
 private persist(){
  if(!this.storage)throw new Error('Purchase storage is unavailable.');
  this.storage.setItem(ENTITLEMENT_KEY,JSON.stringify([...this.owned]));
 }
 async loadProducts():Promise<void>{
  if(!this.bridge)return;
  const list=await this.bridge.products(PRODUCTS.map(p=>p.id));
  this.prices.clear();
  for(const p of list)if(known(p.id)&&typeof p.displayPrice==='string'&&p.displayPrice.trim())this.prices.set(p.id,p.displayPrice);
 }
 private valid(t:Transaction|undefined):t is Transaction {
  return !!t&&known(t.productId)&&t.verified===true&&typeof t.transactionId==='string'&&t.transactionId.length>0;
 }
 async buy(id:string):Promise<string>{
  if(!known(id))return 'Unknown product.';
  if(!this.bridge)return 'Purchases are available only in the iOS and Android apps. Every cosmetic theme can also be earned by playing.';
  if(this.owned.has(id))return 'You already own this item.';
  if(!this.prices.has(id))return 'This item is not currently available from the store.';
  if(this.busy)return 'A store operation is already in progress.';
  this.busy=true;
  try{
   const t=await this.bridge.purchase(id);
   if(t?.status==='cancelled')return 'Purchase cancelled. Nothing was unlocked.';
   if(t?.status==='pending')return 'Purchase pending approval. Use Restore Purchases after the store completes it.';
   if(!this.valid(t)||t.productId!==id||t.status!=='purchased')return 'The store did not confirm this purchase. Nothing was unlocked.';
   this.owned.add(id);
   try{this.persist();}catch{this.owned.delete(id);return 'Unable to save the purchase on this device. Use Restore Purchases to retry.';}
   try{await this.bridge.finish(t);}catch{return 'Purchase unlocked. Store confirmation will be retried when you restore purchases.';}
   return 'Purchase complete. Your cosmetic item is unlocked.';
  }catch{return 'The store could not complete the purchase. If you were charged, use Restore Purchases.';}
  finally{this.busy=false;}
 }
 async sync(interactive=false):Promise<string>{
  if(!this.bridge)return 'Restore Purchases is available in the iOS and Android apps.';
  if(this.busy)return 'A store operation is already in progress.';
  this.busy=true;
  try{
   const list=await this.bridge.restore(interactive);
   if(!Array.isArray(list))throw new Error('Invalid store response');
   const active=list.filter(t=>this.valid(t)&&t.status==='purchased');
   const next=new Set<ProductId>();
   for(const t of active)next.add(t.productId as ProductId);
   const previous=this.owned;this.owned=next;
   try{this.persist();}catch{this.owned=previous;return 'Unable to save restored purchases on this device.';}
   let unfinished=false;
   for(const t of active)if(next.has(t.productId as ProductId)){try{await this.bridge.finish(t);}catch{unfinished=true;}}
   return unfinished?'Purchases restored; store confirmation is still pending.':next.size?'Purchases restored.':'No active purchases were found for this store account.';
  }catch{return 'Unable to reach the store. Previously saved purchases are unchanged.';}
  finally{this.busy=false;}
 }
}
/** Capacitor injects registered native plugins into window.Capacitor.Plugins. */
export function nativeBilling(win:any=globalThis):BillingBridge|null {
 const cap=win?.Capacitor;
 if(!cap?.isNativePlatform?.())return null;
 const platform=cap.getPlatform?.();
 if(platform!=='android'&&platform!=='ios')return null;
 const plugin=cap.Plugins?.CrescentBilling;
 if(!plugin)return null;
 return {
  platform,
  async products(ids){return (await plugin.getProducts({ids})).products;},
  async purchase(id){return await plugin.purchase({id});},
  async restore(interactive=false){return (await plugin.restore({interactive})).transactions;},
  async finish(t){await plugin.finish({productId:t.productId,transactionId:t.transactionId});},
 };
}
