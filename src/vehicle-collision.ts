export type XZ={x:number;z:number};
/** Three.js yaw: local +z is forward (sin h, cos h), local +x is (cos h, -sin h). */
export type VehicleCollider={x:number;z:number;h:number;halfWidth:number;halfLength:number;active?:boolean};
export type Contact={nx:number;nz:number;depth:number};
export type StaticWorld={
 walkable(x:number,z:number):boolean;
 pushOut(x:number,z:number,r:number):{x:number;z:number;hit:boolean};
 blocked?(x:number,z:number,r:number):boolean;
};
export const PLAYER_RADIUS=.5;
export const MAX_COLLISION_ITERATIONS=10;

export function localPoint(c:{x:number;z:number;h:number},x:number,z:number,out:XZ={x:0,z:0}):XZ{
 const dx=x-c.x,dz=z-c.z,co=Math.cos(c.h),si=Math.sin(c.h);
 out.x=dx*co-dz*si;out.z=dx*si+dz*co;return out;
}
export function worldPoint(c:{x:number;z:number;h:number},lx:number,lz:number):XZ{
 const co=Math.cos(c.h),si=Math.sin(c.h);
 return {x:c.x+lx*co+lz*si,z:c.z-lx*si+lz*co};
}
const lp:XZ={x:0,z:0};
function setContact(c:VehicleCollider,lx:number,lz:number,depth:number,out:Contact):Contact{
 const co=Math.cos(c.h),si=Math.sin(c.h);
 out.nx=lx*co+lz*si;out.nz=-lx*si+lz*co;out.depth=depth;return out;
}
/** Circle against an oriented rectangle. Returns the minimum translation normal and depth. */
export function vehicleContact(x:number,z:number,r:number,c:VehicleCollider,out:Contact={nx:0,nz:0,depth:0}):Contact|null{
 if(c.active===false)return null;
 const dx=x-c.x,dz=z-c.z,reach=Math.hypot(c.halfWidth,c.halfLength)+r;
 if(dx*dx+dz*dz>=reach*reach)return null;
 localPoint(c,x,z,lp);
 const qx=Math.max(-c.halfWidth,Math.min(c.halfWidth,lp.x)),qz=Math.max(-c.halfLength,Math.min(c.halfLength,lp.z));
 const ex=lp.x-qx,ez=lp.z-qz,d2=ex*ex+ez*ez;
 if(d2>1e-12){
  if(d2>=r*r)return null;
  const d=Math.sqrt(d2);return setContact(c,ex/d,ez/d,r-d,out);
 }
 const left=lp.x+c.halfWidth,right=c.halfWidth-lp.x,back=lp.z+c.halfLength,front=c.halfLength-lp.z;
 const m=Math.min(left,right,back,front);
 if(m===left)return setContact(c,-1,0,left+r,out);
 if(m===right)return setContact(c,1,0,right+r,out);
 if(m===back)return setContact(c,0,-1,back+r,out);
 return setContact(c,0,1,front+r,out);
}
const probe:Contact={nx:0,nz:0,depth:0};
export function staticClear(x:number,z:number,r:number,w:StaticWorld):boolean{
 if(!Number.isFinite(x)||!Number.isFinite(z)||!w.walkable(x,z))return false;
 if(w.blocked?.(x,z,r))return false;
 const p=w.pushOut(x,z,r);
 return !p.hit||Math.hypot(p.x,p.z)<1e-5;
}
export function positionClear(x:number,z:number,r:number,cars:readonly VehicleCollider[],w:StaticWorld):boolean{
 if(!staticClear(x,z,r,w))return false;
 for(let i=0;i<cars.length;i++){const c=vehicleContact(x,z,r-.0001,cars[i]!,probe);if(c&&c.depth>1e-5)return false;}
 return true;
}
/** Bounded search for the nearest free point around a location. */
export function findClearPosition(x:number,z:number,r:number,cars:readonly VehicleCollider[],w:StaticWorld,maxRadius=12):XZ|null{
 if(positionClear(x,z,r,cars,w))return {x,z};
 const rings=Math.min(48,Math.ceil(maxRadius/.25));
 for(let ring=1;ring<=rings;ring++){
  const radius=ring*.25,count=Math.min(64,Math.max(12,Math.ceil(2*Math.PI*radius/.3)));
  let best:XZ|null=null;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,px=x+Math.sin(a)*radius,pz=z+Math.cos(a)*radius;
   if(positionClear(px,pz,r,cars,w)){best={x:px,z:pz};break;}
  }
  if(best)return best;
 }
 return null;
}
const contact:Contact={nx:0,nz:0,depth:0};
/** Resolve overlapping cars and static scenery together, preserving tangential velocity. */
export function resolvePlayer(p:XZ,r:number,cars:readonly VehicleCollider[],w:StaticWorld,velocity?:XZ):boolean{
 let hit=false;
 for(let iteration=0;iteration<MAX_COLLISION_ITERATIONS;iteration++){
  let changed=false;
  for(let i=0;i<cars.length;i++){
   const car=cars[i]!;
   const c=vehicleContact(p.x,p.z,r,car,contact);
   if(!c||c.depth<=1e-6)continue;
   hit=true;
   let nx=c.nx,nz=c.nz,depth=c.depth;
   // If the shortest exit is into a wall, leave through another side of the car.
   if(!staticClear(p.x+nx*(depth+.00001),p.z+nz*(depth+.00001),r,w)){
    localPoint(car,p.x,p.z,lp);
    const inside=Math.abs(lp.x)<=car.halfWidth&&Math.abs(lp.z)<=car.halfLength;
    if(inside){
     const lx=lp.x,lz=lp.z;
     const options=[
      [-1,0,lx+car.halfWidth+r],[1,0,car.halfWidth-lx+r],
      [0,-1,lz+car.halfLength+r],[0,1,car.halfLength-lz+r]
     ].sort((a,b)=>a[2]!-b[2]!);
     for(const o of options){
      const alt=setContact(car,o[0]!,o[1]!,o[2]!,{nx:0,nz:0,depth:0});
      if(staticClear(p.x+alt.nx*(alt.depth+.00001),p.z+alt.nz*(alt.depth+.00001),r,w)){nx=alt.nx;nz=alt.nz;depth=alt.depth;break;}
     }
    }
   }
   p.x+=nx*(depth+.00001);p.z+=nz*(depth+.00001);changed=true;
   if(velocity){const inward=velocity.x*nx+velocity.z*nz;if(inward<0){velocity.x-=inward*nx;velocity.z-=inward*nz;}}
  }
  const s=w.pushOut(p.x,p.z,r);
  if(s.hit&&(Math.abs(s.x)>1e-6||Math.abs(s.z)>1e-6)){
   const len=Math.hypot(s.x,s.z);p.x+=s.x;p.z+=s.z;changed=true;hit=true;
   if(velocity&&len>0){const nx=s.x/len,nz=s.z/len,inward=velocity.x*nx+velocity.z*nz;if(inward<0){velocity.x-=inward*nx;velocity.z-=inward*nz;}}
  }
  if(!changed)break;
 }
 if(positionClear(p.x,p.z,r,cars,w))return hit;
 const free=findClearPosition(p.x,p.z,r,cars,w,8);
 if(free){p.x=free.x;p.z=free.z;}
 return true;
}
/** Swept walking movement. Small bounded substeps prevent tunnelling through narrow vehicles. */
export function movePlayer(p:XZ,dx:number,dz:number,r:number,cars:readonly VehicleCollider[],w:StaticWorld,velocity?:XZ):boolean{
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return false;
 const length=Math.hypot(dx,dz);
 const scale=length>12?12/length:1;dx*=scale;dz*=scale;
 const steps=Math.min(64,Math.max(1,Math.ceil(length*scale/.2)));
 const sx=dx/steps,sz=dz/steps;
 let hit=false;
 // Start by freeing a player overlapped by a moving or newly spawned car.
 for(let i=0;i<cars.length;i++){if(vehicleContact(p.x,p.z,r-.0001,cars[i]!,probe)){resolvePlayer(p,r,cars,w,velocity);hit=true;break;}}
 let mx=sx,mz=sz;
 for(let step=0;step<steps;step++){
  const ox=p.x,oz=p.z;
  let nx=ox+mx,nz=oz+mz;
  if(!w.walkable(nx,nz)){
   if(w.walkable(nx,oz)){nz=oz;mz=0;}
   else if(w.walkable(ox,nz)){nx=ox;mx=0;}
   else{nx=ox;nz=oz;}
   hit=true;
  }
  if(w.blocked?.(nx,nz,r)){
   if(!w.blocked(nx,oz,r)&&w.walkable(nx,oz)){nz=oz;mz=0;}
   else if(!w.blocked(ox,nz,r)&&w.walkable(ox,nz)){nx=ox;mx=0;}
   else{nx=ox;nz=oz;mx=mz=0;}
   hit=true;
  }
  p.x=nx;p.z=nz;
  let collision=false;
  for(let i=0;i<cars.length;i++){
   const c=vehicleContact(p.x,p.z,r,cars[i]!,probe);
   if(c&&c.depth>1e-6){
    collision=true;
    const inward=mx*c.nx+mz*c.nz;
    if(inward<0){mx-=inward*c.nx;mz-=inward*c.nz;}
   }
  }
  if(!collision){const s=w.pushOut(p.x,p.z,r);collision=s.hit;}
  if(collision){
   hit=true;resolvePlayer(p,r,cars,w,velocity);
   if(!positionClear(p.x,p.z,r,cars,w)){
    p.x=ox;p.z=oz;
    if(!positionClear(p.x,p.z,r,cars,w))resolvePlayer(p,r,cars,w,velocity);
   }
  }
 }
 return hit;
}
/** Prefer the driver door, then the passenger door, then the ends of the vehicle. */
export function findVehicleExit(car:VehicleCollider,cars:readonly VehicleCollider[],w:StaticWorld,r=PLAYER_RADIUS):XZ|null{
 const all=cars.includes(car)?cars:[...cars,car];
 for(const extra of [.18,.7,1.4,2.4]){
  const side=car.halfWidth+r+extra;
  for(const sign of [-1,1])for(const along of [0,-1,1,-2,2]){
   const p=worldPoint(car,sign*side,Math.max(-car.halfLength,Math.min(car.halfLength,along)));
   if(positionClear(p.x,p.z,r,all,w))return p;
  }
 }
 for(const extra of [.18,.7,1.4,2.4])for(const sign of [1,-1]){
  const p=worldPoint(car,0,sign*(car.halfLength+r+extra));
  if(positionClear(p.x,p.z,r,all,w))return p;
 }
 return findClearPosition(car.x,car.z,r,all,w,10);
}
