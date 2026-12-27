import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PropBatch,propMaterial} from './procedural-props.ts';
import {BUILDINGS,BLOCK_CENTERS_X,BLOCK_CENTERS_Z,STREETS,districtAt,walkable,pushOut,QUARTER,TREME} from './world.ts';
import {INTERIORS} from './interiors.ts';
import {approach} from './navigation.ts';

type Placement={x:number;y:number;z:number;h:number;s?:number};
type Kind='hydrant'|'trash'|'bench'|'planter'|'crate'|'pole'|'lantern'|'balcony'|'storefront'|'neonAmber'|'neonRed'|'neonTeal';

function model(kind:Kind){
 const b=new PropBatch();
 const iron=0x292b29;
 switch(kind){
  case 'hydrant':
   b.add('plain','cyl',0,.08,0,.48,.16,.48,0x6e3026);
   b.add('plain','cyl',0,.43,0,.32,.65,.32,0x9c3e2b);
   b.add('plain','sphere',0,.77,0,.36,.28,.36,0xa74730);
   b.add('plain','cyl',0,.5,0,.2,.72,.2,0x8d3828,0,0,Math.PI/2);
   b.add('plain','cyl',0,.91,0,.12,.12,.12,0x6d5c3c);
   break;
  case 'trash':
   b.add('plain','cyl',0,.48,0,.62,.92,.62,0x35443d);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;b.add('plain','box',Math.sin(a)*.31,.48,Math.cos(a)*.31,.045,.88,.045,0x596057);}
   b.add('plain','cyl',0,.97,0,.7,.08,.7,0x292e2b);
   b.add('plain','sphere',.5,.23,.1,.48,.46,.4,0x252724);
   break;
  case 'bench':
   for(let i=0;i<4;i++)b.add('plain','box',0,.48,-.22+i*.14,1.8,.06,.11,i%2?0x8a6544:0x795537);
   for(let i=0;i<3;i++)b.add('plain','box',0,.7+i*.16,-.32,1.8,.12,.06,0x856044);
   for(const x of [-.7,.7]){b.add('plain','box',x,.25,0,.08,.5,.55,iron);b.add('plain','box',x,.75,-.35,.07,1,.07,iron);b.add('plain','box',x,.7,0,.08,.06,.65,iron);}
   break;
  case 'planter':
   b.add('plain','box',0,.28,0,1.5,.56,.65,0x8c5b43);
   b.add('plain','box',0,.57,0,1.6,.09,.73,0xb09b78);
   for(let i=0;i<4;i++){b.add('plain','sphere',-.54+i*.36,.82,(i%2)*.12-.06,.65,.65,.6,i%2?0x3f5c35:0x506b3b);b.add('plain','sphere',-.5+i*.36,1.12,.12,.16,.14,.16,i%2?0xb56b78:0xc5a45d);}
   break;
  case 'crate':
   b.add('plain','box',0,.36,0,.8,.72,.65,0x896442);
   for(const y of [.08,.36,.65])for(const z of [-.335,.335])b.add('plain','box',0,y,z,.84,.08,.04,0x5c432e);
   for(const x of [-.36,.36])b.add('plain','box',x,.36,.34,.08,.74,.05,0xa17b50);
   b.add('plain','box',.1,.94,0,.55,.44,.48,0x9b754d,0,.2,0);
   break;
  case 'pole':
   b.add('plain','cyl',0,3.6,0,.22,7.2,.22,0x5d4c3b);
   b.add('plain','box',0,6.6,0,2.2,.14,.14,0x4e4033);
   for(const x of [-.9,0,.9])b.add('plain','cyl',x,6.78,0,.1,.24,.1,0x66716b);
   b.add('plain','cyl',.28,5.7,0,.4,.75,.4,0x555b55);
   break;
  case 'lantern':
   b.add('plain','cyl',0,.15,0,.38,.3,.38,iron);
   b.add('plain','cyl',0,1.65,0,.11,3,.11,iron);
   b.add('plain','cyl',0,3.12,0,.28,.12,.28,iron);
   b.add('lamp','cyl',0,3.4,0,.34,.48,.34,0xffd49a);
   for(const x of [-.19,.19])for(const z of [-.19,.19])b.add('plain','box',x,3.4,z,.035,.55,.035,iron);
   b.add('plain','cyl',0,3.72,0,.52,.14,.52,iron);
   b.add('plain','sphere',0,3.85,0,.16,.2,.16,iron);
   break;
  case 'balcony':
   b.add('plain','box',0,0,.65,4.6,.16,1.35,0x302f2b);
   b.add('plain','box',0,1.05,1.3,4.6,.07,.07,iron);
   b.add('plain','box',0,.15,1.3,4.6,.05,.05,iron);
   for(let i=0;i<17;i++)b.add('plain','box',-2.25+i*4.5/16,.6,1.3,.035,.9,.035,iron);
   for(const x of [-2.25,2.25]){
    b.add('plain','box',x,1.05,.65,.06,.06,1.35,iron);
    for(let j=0;j<4;j++)b.add('plain','box',x,.6,.1+j*.4,.035,.9,.035,iron);
    b.rod('plain',[x,-.8,.02],[x,-.05,1.15],.045,iron);
   }
   for(let i=0;i<4;i++)b.add('plain','tube',-1.65+i*1.1,.6,1.31,.42,.42,.42,iron);
   for(const x of [-1.1,1.1]){
    b.add('plain','box',x,1.25,.02,1.1,2.3,.08,0x3b3028);
    b.add('lamp','box',x,1.25,.07,.85,2.05,.03,0x9c7040);
    for(const s of [-1,1])b.add('plain','box',x+s*.7,1.25,.08,.3,2.3,.08,0x304b43);
   }
   b.add('plain','cyl',1.8,.25,1,.3,.35,.3,0x8b513b);
   b.add('plain','sphere',1.8,.55,1,.55,.55,.45,0x425e35);
   break;
  case 'storefront':
   b.add('plain','box',0,1.55,.04,4.8,3.1,.12,0x49382c);
   for(const x of [-1.45,1.45]){
    b.add('lamp','box',x,1.4,.12,1.55,2.15,.04,0x8d6942);
    b.add('plain','box',x,1.4,.16,.06,2.2,.05,iron);
    b.add('plain','box',x,.75,.16,1.6,.06,.05,iron);
   }
   b.add('plain','box',0,1.15,.13,1.05,2.3,.08,0x30443b);
   b.add('plain','box',.35,1.1,.19,.05,.18,.05,0xb49b65);
   for(let i=0;i<8;i++)b.add('plain','box',-2.45+(i+.5)*4.9/8,3.05,.65,4.9/8,.08,1.3,i%2?0xb8a681:0x704333,.13);
   break;
  case 'neonAmber':case 'neonRed':case 'neonTeal':{
   const c=kind==='neonAmber'?0xffb347:kind==='neonRed'?0xff5d78:0x55e0cc;
   b.add('plain','box',0,0,0,3.2,.95,.16,0x211d20);
   for(const y of [-.4,.4])b.add('lamp','box',0,y,.1,3,.045,.04,c);
   for(const x of [-1.5,1.5])b.add('lamp','box',x,0,.1,.045,.8,.04,c);
   // Stylized neon trumpet and musical notes.
   b.add('lamp','box',-.65,0,.12,1.1,.07,.04,c);
   b.add('lamp','cyl',-.05,0,.12,.4,.08,.4,c,0,0,Math.PI/2);
   b.add('lamp','box',-.65,-.18,.12,.8,.05,.04,c);
   for(const x of [.55,1.05]){b.add('lamp','box',x,.02,.12,.05,.45,.04,c);b.add('lamp','sphere',x-.08,-.2,.12,.2,.13,.04,c);}
   b.add('lamp','box',.8,.24,.12,.55,.07,.04,c);
   break;
  }
 }
 const group=b.build(kind),out:{geometry:THREE.BufferGeometry;glow:boolean}[]=[];
 for(const child of group.children){const m=child as THREE.Mesh;out.push({geometry:m.geometry,glow:m.material===propMaterial('lamp')});}
 return out;
}

/** Instanced street dressing. Only nearby instances are submitted to the GPU. */
export function createCityDressing(scene:THREE.Scene){
 const root=new THREE.Group();root.name='Lived-in New Orleans street dressing';scene.add(root);
 const placements=new Map<Kind,Placement[]>();
 const put=(kind:Kind,x:number,z:number,h:number,y=0,s=1)=>{let list=placements.get(kind);if(!list){list=[];placements.set(kind,list);}list.push({x,y,z,h,s});};
 const doors=INTERIORS.map(i=>approach(i));
 const clear=(x:number,z:number,r=.55)=>walkable(x,z)&&!pushOut(x,z,r).hit&&!doors.some(d=>Math.abs(d.x-x)<2.5&&Math.abs(d.z-z)<2.5);
 const street:Kind[]=['hydrant','lantern','bench','trash','planter','crate','pole','lantern'];
 let n=0;
 for(const bx of BLOCK_CENTERS_X)for(const bz of BLOCK_CENTERS_Z){
  for(let side=0;side<4;side++){
   const h=[Math.PI,0,-Math.PI/2,Math.PI/2][side]!;
   for(let j=0;j<4;j++){
    const along=-17+j*11+(side%2)*1.5;
    const edge=23.55;
    const x=side<2?bx+along:bx+(side===2?-edge:edge);
    const z=side<2?bz+(side===0?-edge:edge):bz+along;
    if(STREETS.some(s=>Math.abs(x-s)<7.1&&Math.abs(z-s)<7.1))continue;
    const kind=street[(n++)%street.length]!;
    if(clear(x,z,.4))put(kind,x,z,h);
   }
  }
 }
 BUILDINGS.forEach((b,i)=>{
  if(b.h<4||[7,8,9,10,20,21].includes(b.style))return;
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  const faces=[
   {x:cx,z:b.z0-.03,h:Math.PI,len:b.x1-b.x0,nx:0,nz:-1},
   {x:cx,z:b.z1+.03,h:0,len:b.x1-b.x0,nx:0,nz:1},
   {x:b.x0-.03,z:cz,h:-Math.PI/2,len:b.z1-b.z0,nx:-1,nz:0},
   {x:b.x1+.03,z:cz,h:Math.PI/2,len:b.z1-b.z0,nx:1,nz:0}
  ];
  for(const f of faces){
   if(f.len<5.5||!clear(f.x+f.nx*1.6,f.z+f.nz*1.6,.2)&&pushOut(f.x+f.nx*1.6,f.z+f.nz*1.6,.2).hit)continue;
   const district=districtAt(cx,cz);
   const count=Math.min(3,Math.floor(f.len/6));
   for(let k=0;k<count;k++){
    const offset=(k-(count-1)/2)*5.5;
    const x=f.x+Math.cos(f.h)*offset,z=f.z-Math.sin(f.h)*offset;
    if(b.h>=6.4&&(district===QUARTER||district===TREME||i%3===0)){
     put('balcony',x,z,f.h,3.65);
     if(b.h>=9.5)put('balcony',x,z,f.h,6.65);
    }
    if(b.style!==1&&b.style!==2&&!doors.some(d=>Math.hypot(d.x-x,d.z-z)<4))put('storefront',x,z,f.h);
   }
   if((i+Math.round(f.h*2))%2===0){
    const kinds:Kind[]=['neonAmber','neonRed','neonTeal'];
    put(kinds[Math.abs(i)%3]!,f.x+f.nx*.12,f.z+f.nz*.12,f.h,b.h>=6.4?3.25:3.4);
   }
  }
 });

 const solid=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.12});
 const glow=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const batches:{mesh:THREE.InstancedMesh;items:Placement[];matrices:THREE.Matrix4[]}[]=[];
 const dummy=new THREE.Object3D();
 for(const [kind,items]of placements){
  for(const part of model(kind)){
   const mesh=new THREE.InstancedMesh(part.geometry,part.glow?glow:solid,items.length);
   mesh.name='street-dressing-'+kind;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.castShadow=false;mesh.receiveShadow=!part.glow;mesh.frustumCulled=false;
   const matrices=items.map(p=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.h,0);dummy.scale.setScalar(p.s??1);dummy.updateMatrix();return dummy.matrix.clone();});
   root.add(mesh);batches.push({mesh,items,matrices});
  }
 }
 // Sagging power lines between neighboring poles.
 const wires=new PropBatch();
 const poles=placements.get('pole')??[];
 for(let i=0;i<poles.length;i++){
  const a=poles[i]!;
  for(let j=i+1;j<poles.length;j++){
   const c=poles[j]!,d=Math.hypot(a.x-c.x,a.z-c.z);
   if(d>45||d<1)continue;
   for(const offset of [-.8,.8])wires.curve('plain',[[a.x+offset,6.85,a.z],[(a.x+c.x)/2+offset,6.15,(a.z+c.z)/2],[c.x+offset,6.85,c.z]],.018,0x252522,8);
  }
 }
 const wireRoot=wires.build('overhead-power-lines');root.add(wireRoot);

 // Instanced ambient pedestrians walk the perimeter of nearby blocks.
 const count=18;
 const personParts=()=>{
  const make=(items:[THREE.BufferGeometry,number,number,number][])=>{
   const gs=items.map(([g,x,y,z])=>{g.translate(x,y,z);const out=g.index?g.toNonIndexed():g;if(out!==g)g.dispose();return out;});
   const merged=mergeGeometries(gs,false)!;gs.forEach(g=>g.dispose());return merged;
  };
  return {
   body:make([[new THREE.BoxGeometry(.46,.62,.27),0,1.2,0]]),
   head:make([[new THREE.SphereGeometry(.14,8,6),0,1.66,0]]),
   limb:make([[new THREE.BoxGeometry(.15,.78,.17),0,-.39,0]])
  };
 };
 const pg=personParts(),pm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9});
 const bodies=new THREE.InstancedMesh(pg.body,pm,count),heads=new THREE.InstancedMesh(pg.head,pm,count),limbs=new THREE.InstancedMesh(pg.limb,pm,count*4);
 for(const m of [bodies,heads,limbs]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(m);}
 const shirts=[0x8b4b3c,0x3e5d67,0xb39b6c,0x4e6047,0x6b4b69,0xa7a397,0x34404d];
 const skins=[0x5c3b29,0x805537,0xa87550,0xc69b75,0x493126];
 const color=new THREE.Color();
 type Walker={bx:number;bz:number;t:number;dir:number;speed:number;x:number;z:number;h:number};
 const walkers:Walker[]=Array.from({length:count},(_,i)=>({bx:NaN,bz:NaN,t:i*10.7,dir:i%2?1:-1,speed:1+i%5*.12,x:0,z:0,h:0}));
 for(let i=0;i<count;i++){
  bodies.setColorAt(i,color.setHex(shirts[i%shirts.length]!));heads.setColorAt(i,color.setHex(skins[i%skins.length]!));
  for(let j=0;j<4;j++)limbs.setColorAt(i*4+j,color.setHex(j<2?0x30343a:shirts[i%shirts.length]!));
 }
 const radius=23.65,sideLen=radius*2,perimeter=sideLen*4;
 function locate(w:Walker){
  const t=((w.t%perimeter)+perimeter)%perimeter,side=Math.floor(t/sideLen),u=t%sideLen-radius;
  if(side===0){w.x=w.bx+u;w.z=w.bz-radius;w.h=Math.PI/2;}
  else if(side===1){w.x=w.bx+radius;w.z=w.bz+u;w.h=0;}
  else if(side===2){w.x=w.bx-u;w.z=w.bz+radius;w.h=-Math.PI/2;}
  else{w.x=w.bx-radius;w.z=w.bz-u;w.h=Math.PI;}
  if(w.dir<0)w.h+=Math.PI;
 }
 let lastX=Infinity,lastZ=Infinity,lastRange=0,clock=0;
 const base=new THREE.Matrix4(),local=new THREE.Matrix4(),combined=new THREE.Matrix4();
 function cull(x:number,z:number,range:number){
  lastX=x;lastZ=z;lastRange=range;
  for(const b of batches){
   let visible=0;
   for(let i=0;i<b.items.length;i++){const p=b.items[i]!;if(Math.abs(p.x-x)<range&&Math.abs(p.z-z)<range)b.mesh.setMatrixAt(visible++,b.matrices[i]!);}
   b.mesh.count=visible;b.mesh.visible=visible>0;b.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 cull(0,0,130);
 return {
  root,
  placements,
  update(dt:number,x:number,z:number,range=130){
   dt=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0;clock+=dt;
   if(Math.hypot(x-lastX,z-lastZ)>12||range!==lastRange)cull(x,z,range);
   walkers.forEach((w,i)=>{
    if(!Number.isFinite(w.bx)||Math.hypot(w.bx-x,w.bz-z)>115){
     const ix=Math.max(0,Math.min(BLOCK_CENTERS_X.length-1,Math.round((x+210)/60)));
     const iz=Math.max(0,Math.min(BLOCK_CENTERS_Z.length-1,Math.round((z+210)/60)));
     const ox=(i%3)-1,oz=(Math.floor(i/3)%3)-1;
     w.bx=BLOCK_CENTERS_X[Math.max(0,Math.min(BLOCK_CENTERS_X.length-1,ix+(i<6?0:ox)))]!;
     w.bz=BLOCK_CENTERS_Z[Math.max(0,Math.min(BLOCK_CENTERS_Z.length-1,iz+(i<6?0:oz)))]!;
     locate(w);
    }
    const previous=w.t;w.t+=dt*w.speed*w.dir;locate(w);
    let visible=walkable(w.x,w.z)&&!pushOut(w.x,w.z,.25).hit;
    if(!visible){w.t=previous;w.dir*=-1;locate(w);visible=walkable(w.x,w.z)&&!pushOut(w.x,w.z,.25).hit;}
    dummy.position.set(w.x,visible?0:-20,w.z);dummy.rotation.set(0,w.h,0);dummy.scale.setScalar(1);dummy.updateMatrix();base.copy(dummy.matrix);
    bodies.setMatrixAt(i,base);heads.setMatrixAt(i,base);
    const swing=Math.sin(clock*w.speed*5+i)*.48;
    for(let j=0;j<4;j++){
     const arm=j>=2,sign=j%2?1:-1;
     dummy.position.set(sign*(arm?.31:.12),arm?1.46:.88,0);
     dummy.rotation.set(swing*sign*(arm?-1:1),0,0);dummy.scale.set(arm?.8:1,arm?.72:1,arm?.8:1);dummy.updateMatrix();local.copy(dummy.matrix);
     combined.multiplyMatrices(base,local);limbs.setMatrixAt(i*4+j,combined);
    }
   });
   for(const m of [bodies,heads,limbs])m.instanceMatrix.needsUpdate=true;
  }
 };
}
