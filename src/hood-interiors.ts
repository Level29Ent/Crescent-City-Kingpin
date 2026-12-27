import * as THREE from 'three';
import {PropBatch,createLootProp,disposeMerged,type PropKind} from './procedural-props.ts';

export type StationAction='story'|'primary'|'secondary'|'collect'|'rest';
export type HoodStation={action:StationAction;x:number;z:number;label:string};
export function hoodStations(id:string):HoodStation[]{
 const primary:Record<string,string>={
  'hood-bodega':'Buy goods · $40',
  'hood-stash':'Stash / retrieve contraband',
  'hood-pawn':'Sell all contraband',
  'hood-barber':'Lay low · $50',
  'hood-warehouse':'Sell shipment',
  'hood-body':'Repair last vehicle · $60'
 };
 const secondary:Record<string,string>={
  'hood-bodega':'Sell contraband',
  'hood-stash':'Take a street favor',
  'hood-pawn':'Buy body armor · $100',
  'hood-barber':'Buy goods · $40',
  'hood-warehouse':'Stash / retrieve contraband',
  'hood-body':'Take a street favor'
 };
 return [
  {action:'story',x:0,z:-3.9,label:'Talk / manage business'},
  {action:'primary',x:-3.1,z:-1.2,label:primary[id]??'Trade'},
  {action:'secondary',x:3.1,z:-1.2,label:secondary[id]??'Trade'},
  {action:'collect',x:-3.1,z:3,label:'Collect hidden cash'},
  {action:'rest',x:3.1,z:3,label:'Rest & heal · $25'}
 ];
}
export function nearestHoodStation(id:string,x:number,z:number):HoodStation|undefined{
 let best:HoodStation|undefined,distance=1.65;
 for(const s of hoodStations(id)){const d=Math.hypot(x-s.x,z-s.z);if(d<distance){distance=d;best=s;}}
 return best;
}
export function furnishHoodInterior(id:string,scene:THREE.Scene,obstacles:{x:number;z:number;w:number;d:number}[]){
 const root=new THREE.Group();root.name='hood-interior';scene.add(root);
 const b=new PropBatch();
 const solid=(x:number,z:number,w:number,d:number)=>obstacles.push({x,z,w,d});
 const loot=(kind:PropKind,x:number,y:number,z:number,ry=0,scale=1)=>{
  const p=createLootProp(kind);p.position.set(x,y,z);p.rotation.y=ry;p.scale.setScalar(scale);p.userData.sharedLoot=true;root.add(p);
 };
 // Wooden wainscoting and a worn runner down the central aisle.
 for(const side of [-1,1]){
  b.add('wood','box',side*6.86,.55,0,.08,1.1,15.6,0x6f533b,0,0,0,1);
  b.add('wood','box',side*6.78,1.13,0,.12,.08,15.6,0xa1845d);
 }
 b.add('canvas','box',0,.012,0,2.1,.02,11.8,id==='hood-barber'?0x6d3f38:0x46564b);
 for(const x of [-1.02,1.02])b.add('canvas','box',x,.025,0,.06,.012,11.8,0xa18c62);

 if(id==='hood-bodega'){
  for(const side of [-1,1])for(const z of [-3.8,.5,4.6]){
   const x=side*5.5;
   b.add('wood','box',x,1.05,z,.85,2.1,2.6,0x76583b,0,0,0,1);solid(x,z,.85,2.6);
   for(let shelf=0;shelf<3;shelf++){
    const y=.35+shelf*.65;
    b.add('wood','box',x-side*.12,y,z,1.05,.06,2.65,0xa1845c);
    for(let j=0;j<6;j++){
     const colors=[0x8c4030,0xb59b55,0x466b5b,0x9b805e,0x52677a,0xa66c38];
     b.add(j%2?'metal':'paper','cyl',x-side*.25,y+.19,z-1.05+j*.42,.22,.32+(j%3)*.04,.22,colors[(j+shelf)%6]!);
    }
   }
  }
  b.add('metal','round',-1.25,1.58,-5.35,.55,.35,.45,0x4e5148);
 }else if(id==='hood-stash'){
  b.add('wood','box',-5,.28,-3.5,2.1,.5,3.2,0x6c4e35);solid(-5,-3.5,2.1,3.2);
  b.add('canvas','round',-5,.64,-3.5,2,.25,3.1,0x8b8066);
  b.add('canvas','round',-5,.82,-4.6,1.5,.16,.65,0xb5aa8d);
  b.add('canvas','round',-5,.8,-2.9,2.02,.1,1.8,0x514e40);
  b.add('metal','round',5.6,.85,-4.8,1.3,1.7,1.1,0x454b46);solid(5.6,-4.8,1.3,1.1);
  b.add('metal','cyl',4.91,.9,-4.8,.3,.08,.3,0xa39a7d,0,0,Math.PI/2);
  for(const [x,z,k]of [[5,0,'crate'],[5.2,1.5,'package'],[-5.3,.2,'duffel'],[5.2,4.5,'crate'],[-5.3,4.8,'package']] as const){loot(k,x,0,z,x<0?Math.PI/2:-Math.PI/2,1.25);solid(x,z,1.2,1.2);}
 }else if(id==='hood-barber'){
  for(const side of [-1,1])for(const z of [-3.5,.2]){
   const x=side*5.1;
   b.add('metal','cyl',x,.12,z,.75,.15,.75,0x77766c);
   b.add('metal','cyl',x,.4,z,.18,.5,.18,0x9b9787);
   b.add('canvas','round',x,.72,z,.85,.2,.85,0x713b32);
   b.add('canvas','round',x+side*.36,1.2,z,.18,.95,.85,0x713b32);
   for(const dz of [-.48,.48])b.add('metal','box',x,.98,z+dz,.7,.08,.08,0xa49b83);
   b.add('wood','box',side*6.7,1.8,z,.12,1.65,1.5,0x9b7950);
   b.add('metal','box',side*6.62,1.8,z,.04,1.45,1.3,0xb7c0ba);
   solid(x,z,1,1.1);
  }
  for(const side of [-1,1]){
   b.add('canvas','round',side*5,.45,4.3,1.2,.65,2.5,0x4c5140);solid(side*5,4.3,1.2,2.5);
   b.add('canvas','round',side*5.55,.95,4.3,.25,.8,2.5,0x4c5140);
  }
 }else if(id==='hood-pawn'){
  for(const side of [-1,1])for(const z of [-3.5,.2,4.2]){
   const x=side*5.3;
   b.add('wood','box',x,.5,z,1.3,1,2.7,0x705039,0,0,0,1);solid(x,z,1.3,2.7);
   b.add('glass','box',x,1.25,z,1.25,.5,2.65,0x9aa9a0);
   b.add('metal','box',x,1.02,z,1.35,.05,2.75,0x9a8456);
   for(let j=0;j<4;j++)b.add(j%2?'metal':'wood','cyl',x,1.13,z-.9+j*.6,.25,.16,.25,j%2?0xb39b5c:0x5b4635);
   b.add('wood','box',side*6.7,2.1,z,.12,1.5,2.6,0x594737);
   for(let j=0;j<3;j++){
    b.add('wood','sphere',side*6.55,1.8,z-.8+j*.8,.12,.55,.4,0x8e6038);
    b.add('wood','box',side*6.55,2.3,z-.8+j*.8,.08,.65,.12,0x5c402b);
   }
  }
 }else if(id==='hood-warehouse'){
  for(const side of [-1,1])for(const z of [-3.8,0,4]){
   const x=side*5.2;
   for(const dx of [-.8,.8])for(const dz of [-1.5,1.5])b.add('metal','box',x+dx,1.5,z+dz,.09,3,.09,0x555e59);
   for(let level=0;level<2;level++){
    b.add('wood','box',x,.12+level*1.45,z,1.8,.12,3.2,0x806344);
    loot(level?'package':'crate',x,.19+level*1.45,z-.75,Math.PI/2,1.1);
    loot(level?'crate':'package',x,.19+level*1.45,z+.75,Math.PI/2,1.1);
   }
   solid(x,z,1.8,3.2);
  }
 }else{
  for(const side of [-1,1]){
   const x=side*5;
   b.add('metal','box',x,.5,-2.5,1.2,1,3.4,0x7c4032);solid(x,-2.5,1.2,3.4);
   for(let j=0;j<4;j++)b.add('metal','box',x-side*.62,.2+j*.23,-2.5,.04,.04,3.1,0xb0a99a);
   for(let j=0;j<3;j++)b.add('plain','cyl',x,.18+j*.3,3.8,1,.28,1,0x292a28);
   solid(x,3.8,1,1);
   loot('parts',x,0,1.3,side*.4,1.2);solid(x,1.3,1.1,.9);
   b.add('metal','box',side*3.8,.025,-.2,.15,.04,4,0xb09b4d);
  }
 }
 // Interaction stations: physical tables and understated brass floor inlays.
 for(const s of hoodStations(id)){
  if(s.action==='collect')loot('cash',s.x-.95,0,s.z,.3,.8);
  if(s.action==='rest'){
   b.add('wood','box',4.1,.45,3,.65,.12,1.3,0x806044);
   b.add('canvas','round',4.1,.55,3,.65,.12,1.3,0x6b5945);
  }
  const ring=new THREE.RingGeometry(.48,.56,32);
  const m=new THREE.Matrix4().makeRotationX(-Math.PI/2);m.setPosition(s.x,.035,s.z);
  b.geometry('metal',ring,m,s.action==='story'?0xd0ad65:0x9c8b65);ring.dispose();
 }
 loot('cash',.15,1.41,-5.35,0,.55);
 loot('package',1.35,1.41,-5.35,.2,.45);
 root.add(b.build('hood-interior-furniture'));

 if(typeof document!=='undefined'){
  // A single atlas labels every interaction station.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=640;
  const g=canvas.getContext('2d')!;
  const stations=hoodStations(id);
  stations.forEach((s,i)=>{
   g.fillStyle='rgba(25,24,20,.88)';g.fillRect(0,i*128,1024,112);
   g.fillStyle='#f0dfb5';g.font='bold 42px sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText(s.label,512,i*128+56,980);
  });
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  stations.forEach((s,i)=>{
   const geo=new THREE.PlaneGeometry(2.5,.28),uv=geo.getAttribute('uv');
   for(let j=0;j<uv.count;j++)uv.setY(j,1-(i*128+(1-uv.getY(j))*112)/640);
   const mesh=new THREE.Mesh(geo,mat);mesh.position.set(s.x,1.65,s.z-.65);root.add(mesh);
  });
  root.userData.signResources=()=>{tex.dispose();mat.dispose();};
 }
 return root;
}
export function disposeHoodInterior(root:THREE.Object3D){
 const shared:THREE.Object3D[]=[];
 root.traverse(o=>{if(o.userData.sharedLoot)shared.push(o);});
 shared.forEach(o=>o.removeFromParent());
 root.userData.signResources?.();
 disposeMerged(root);
}
