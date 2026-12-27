export type HoodKind='house'|'bodega'|'stash'|'pawn'|'barber'|'warehouse'|'store'|'body';
export type HoodStructure={id:string;kind:HoodKind;x:number;z:number;h:number;w:number;d:number;height:number;color:number;name:string};
export const HOODS=[
 {id:'hood-bodega',name:'Claiborne Corner Bodega',hood:'Lower Tremé',crew:'Claiborne Kings',x:-150,z:-90,kind:'bodega',color:0x9b5944,turf:0xb85c38},
 {id:'hood-stash',name:'Magnolia Street Stash House',hood:'Central City',crew:'Magnolia Street Boys',x:-210,z:-210,kind:'stash',color:0x687c70,turf:0x527e9a},
 {id:'hood-barber',name:'Dryades Fade & Lounge',hood:'Uptown Dryades',crew:'Dryades Crew',x:-90,z:30,kind:'barber',color:0x8b6b50,turf:0x9b6b9b},
 {id:'hood-pawn',name:'St. Claude Pawn & Gear',hood:'Lower Ninth Ward',crew:'Ninth Ward Syndicate',x:210,z:90,kind:'pawn',color:0x776c59,turf:0xb59a3e},
 {id:'hood-warehouse',name:'Algiers Dockside Warehouse',hood:'Algiers Levee',crew:'Levee Runners',x:-30,z:150,kind:'warehouse',color:0x6c7770,turf:0x4e8c78},
 {id:'hood-body',name:'Bywater Body Shop',hood:'Bywater Backstreets',crew:'Bywater Locals',x:210,z:-30,kind:'body',color:0x8c6550,turf:0xa65f55},
 {id:'',name:'',hood:'Hollygrove',crew:'Hollygrove Union',x:-150,z:90,kind:'store',color:0x6f7b68,turf:0x668b54}
] as const;

export function hoodPoint(s:{x:number;z:number;h:number},lx:number,lz:number){
 return {x:s.x+lx*Math.cos(s.h)+lz*Math.sin(s.h),z:s.z-lx*Math.sin(s.h)+lz*Math.cos(s.h)};
}
const houseColors=[0x8e9b83,0xb59a70,0x78949a,0xa77d70,0xc0b69a,0x777f91,0x9c8c62,0x8b777e];
export const HOOD_STRUCTURES:HoodStructure[]=[];
for(const [hi,hood]of HOODS.entries()){
 for(let side=0;side<2;side++){
  const h=side===0?Math.PI:0;
  for(let lot=0;lot<5;lot++){
   const corner=side===0&&(lot===0||lot===1);
   if(corner&&lot===1)continue;
   const index=hi*10+side*5+lot;
   if(corner){
    const warehouse=hood.kind==='warehouse';
    const w=warehouse?15:14,d=warehouse?15:12;
    const lx=-13.5;
    const front=17;
    const p=hoodPoint({x:hood.x,z:hood.z,h},lx,front-d/2);
    HOOD_STRUCTURES.push({id:hood.id,kind:hood.kind,x:p.x,z:p.z,h,w,d,height:warehouse?6.2:4.6,color:hood.color,name:hood.name||hood.hood+' Market'});
   }else{
    const w=6.1,d=11+(index%3)*.6;
    const p=hoodPoint({x:hood.x,z:hood.z,h},-18+lot*9,17-d/2);
    HOOD_STRUCTURES.push({id:'',kind:'house',x:p.x,z:p.z,h,w,d,height:3.65+(index%3)*.18,color:houseColors[index%houseColors.length]!,name:''});
   }
  }
 }
}
export function hoodDoor(id:string){
 const s=HOOD_STRUCTURES.find(s=>s.id===id);
 if(!s)throw new Error('Unknown neighborhood entrance: '+id);
 return {...hoodPoint(s,0,s.d/2+2.8),structure:s};
}
export function hoodAt(x:number,z:number){
 return HOODS.find(h=>Math.abs(x-h.x)<=30&&Math.abs(z-h.z)<=30);
}
/** Fence segments in world space; gaps leave every porch and the central alley accessible. */
export type HoodFence={x0:number;z0:number;x1:number;z1:number;chain:boolean};
export const HOOD_FENCES:HoodFence[]=[];
for(const [i,s]of HOOD_STRUCTURES.entries()){
 if(s.kind!=='house')continue;
 const front=s.d/2+4.6;
 for(const side of [-1,1]){
  const a=hoodPoint(s,side*1.15,front),b=hoodPoint(s,side*3.65,front);
  HOOD_FENCES.push({x0:a.x,z0:a.z,x1:b.x,z1:b.z,chain:i%2===0});
 }
 const a=hoodPoint(s,3.65,-s.d/2),b=hoodPoint(s,3.65,s.d/2-1);
 HOOD_FENCES.push({x0:a.x,z0:a.z,x1:b.x,z1:b.z,chain:i%2===1});
}
