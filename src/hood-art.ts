import * as THREE from 'three';
import {HOODS,HOOD_STRUCTURES,HOOD_FENCES,hoodPoint,type HoodStructure} from './hood-layout.ts';
import {PropBatch,createLootProp,disposeMerged,type PropKind} from './procedural-props.ts';

function gable(b:PropBatch,s:HoodStructure){
 const w=s.w,d=s.d,y=s.height,rise=1.45;
 // Triangular gables at the front and rear of the narrow shotgun house.
 const positions:number[]=[];
 for(const z of [-d/2,d/2]){
  if(z>0)positions.push(-w/2,y,z,w/2,y,z,0,y+rise,z);
  else positions.push(w/2,y,z,-w/2,y,z,0,y+rise,z);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,w/2,0,w/4,rise/2,0,0,w/2,0,w/4,rise/2],2));
 g.computeVertexNormals();
 const m=new THREE.Matrix4().compose(new THREE.Vector3(s.x,0,s.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),s.h),new THREE.Vector3(1,1,1));
 b.geometry('siding',g,m,s.color);g.dispose();
 const half=w/2+.38,slope=Math.atan2(rise,w/2),length=Math.hypot(half,half*Math.tan(slope));
 const kind=Math.abs(Math.round(s.x+s.z))%2?'roof':'shingle';
 for(const side of [-1,1]){
  b.add(kind,'box',side*half/2,y+rise-half*Math.tan(slope)/2,0,length,.1,d+.65,side<0?0x77766d:0x686b67,0,0,-side*slope,1);
  b.add('wood','box',side*(w/2+.3),y-.05,0,.12,.18,d+.7,0xd0c5a9);
 }
 b.add('metal','box',0,y+rise+.04,0,.22,.12,d+.75,0x77776e);
}

function windowAt(b:PropBatch,x:number,y:number,z:number,w=1.15,h=1.65,lit=false){
 b.add('wood','box',x,y,z,w+.22,h+.22,.12,0xc9bea3);
 b.add(lit?'lamp':'glass','box',x,y,z+.075,w,h,.035,lit?0x9b7040:0x263b3d);
 b.add('wood','box',x,y,z+.105,.055,h,.04,0xb8ad94);
 b.add('wood','box',x,y,z+.105,w,.055,.04,0xb8ad94);
 b.add('wood','box',x,y-h/2-.12,z+.12,w+.38,.1,.28,0xb2a68c);
 for(const side of [-1,1]){
  b.add('wood','box',x+side*(w/2+.3),y,z+.04,.4,h+.08,.07,0x3f5148);
  for(let j=0;j<5;j++)b.add('wood','box',x+side*(w/2+.3),y-h*.4+j*h*.2,z+.085,.36,.035,.035,0x59685a);
 }
}
function door(b:PropBatch,x:number,z:number,y=.45,color=0x533d30){
 b.add('wood','box',x,y+1.12,z,1.35,2.35,.14,0xc7b99b);
 b.add('wood','box',x,y+1.08,z+.09,1.08,2.16,.08,color);
 for(const dy of [.55,1.5])b.add('wood','box',x,y+dy,z+.14,.76,.7,.035,color);
 b.add('metal','sphere',x+.37,y+1.05,z+.21,.09,.09,.09,0xb39a62);
}
function house(b:PropBatch,s:HoodStructure,i:number){
 const {w,d,height:h}=s,f=d/2;
 b.add('brick','box',0,.25,0,w,.5,d,0x8b7965,0,0,0,.7);
 b.add('siding','box',0,.5+(h-.5)/2,0,w,h-.5,d,s.color,0,0,0,.8);
 for(const x of [-w/2,w/2])for(const z of [-f,f])b.add('wood','box',x,h/2,z,.14,h,.14,0xc7bca2);
 gable(b,s);
 // Raised wooden porch, individual boards, steps and turned columns.
 b.add('wood','box',0,.36,f+1.05,w,.16,2.1,0x806548);
 for(let j=0;j<10;j++)b.add('wood','box',0,.45,f+.1+j*.21,w,.035,.19,j%2?0x947653:0x876b4b);
 for(let j=0;j<3;j++)b.add('wood','box',-.85,.08+j*.13,f+2.65-j*.28,1.65,.16+j*.26,.32,0x80664a);
 b.add('roof','box',0,3.05,f+1.12,w+.35,.1,2.55,0x77766b,.12,0,0,1);
 b.add('wood','box',0,2.86,f+2.3,w+.2,.18,.16,0xc8bda3);
 for(const x of [-w/2+.22,w/2-.22]){
  b.add('wood','box',x,.65,f+2.05,.3,.4,.3,0xb9ad93);
  b.add('wood','cyl',x,1.75,f+2.05,.18,1.9,.18,0xd0c4a8);
  b.add('wood','box',x,2.75,f+2.05,.32,.18,.32,0xd0c4a8);
 }
 door(b,-.85,f+.03, .45,[0x4c3930,0x354e4b,0x6b4035,0x3e4656][i%4]);
 windowAt(b,1.35,1.75,f+.03,1.15,1.7,i%3===0);
 // Side windows use a rotated local construction below via flat panels.
 for(const side of [-1,1])for(const z of [-d*.25,d*.18]){
  b.add('wood','box',side*(w/2+.025),1.9,z,.08,1.65,1.15,0xc0b49a);
  b.add('glass','box',side*(w/2+.075),1.9,z,.04,1.4,.92,0x293b3b);
  b.add('wood','box',side*(w/2+.1),1.9,z,.04,1.4,.05,0xb1a58c);
 }
 // Porch railing, rocking chair and a potted plant.
 b.add('wood','box',1.55,1.25,f+2.05,2.5,.08,.1,0xb9ac90);
 for(let j=0;j<8;j++)b.add('wood','box',.4+j*.32,.86,f+2.05,.055,.75,.055,0xb9ac90);
 b.add('wood','box',1.65,.88,f+.75,.55,.07,.55,0x6d4d32);
 b.add('wood','box',1.65,1.2,f+.48,.55,.65,.07,0x6d4d32);
 for(const x of [1.42,1.88])for(const z of [f+.52,f+.98])b.add('wood','box',x,.66,z,.05,.42,.05,0x5d432e);
 b.add('concrete','cyl',-2.35,.7,f+1.7,.42,.48,.42,0x9b6548);
 b.add('canvas','sphere',-2.35,1.13,f+1.7,.65,.65,.6,0x4e6238);
 b.add('brick','box',w*.25,h+1,-d*.22,.55,1.8,.65,0x806452,0,0,0,1);
 // Front path and worn yard.
 b.add('concrete','box',0,.018,f+2.5,w+1.5,.035,5.2,0x77765a,0,0,0,.5);
 b.add('concrete','box',-.85,.045,f+3.6,1.5,.04,2.1,0xa49b85,0,0,0,.6);
 if(i%3===1){
  b.add('metal','cyl',w/2+.65,.48,f-.5,.62,.96,.62,0x555b55);
  b.add('metal','cyl',w/2+.65,.99,f-.5,.68,.07,.68,0x3e443f);
 }
 if(i%4===0){
  b.add('wood','box',-w/2-.65,.12,0,.08,.24,2.2,0x756047);
  b.add('metal','cyl',w/2+.6,.12,d/2-3,.7,.16,.7,0x292a27);
 }
}

function shop(b:PropBatch,s:HoodStructure){
 const {w,d,height:h}=s,f=d/2;
 const warehouse=s.kind==='warehouse';
 b.add(warehouse?'roof':'brick','box',0,h/2,0,w,h,d,s.color,0,0,0,.65);
 b.add('concrete','box',0,.22,0,w+.12,.44,d+.12,0x777166,0,0,0,.5);
 b.add('concrete','box',0,h+.12,0,w+.35,.3,d+.35,0xa59b83);
 b.add('roof','box',0,h+.3,0,w,.08,d,0x66665e,0,0,0,1);
 b.add('brick','box',0,h+.55,f-.1,w,.8,.3,s.color,0,0,0,.65);
 door(b,0,f+.04,0,warehouse?0x4b514b:0x3e5148);
 for(const side of [-1,1]){
  if(warehouse){
   const x=side*4.2;
   b.add('metal','box',x,2,f+.06,3.8,4,.12,0x77796e);
   for(let j=0;j<12;j++)b.add('metal','box',x,.25+j*.32,f+.14,3.75,.045,.05,0x555a54);
  }else{
   windowAt(b,side*3.65,1.65,f+.04,3.5,2.1,true);
   for(let j=0;j<7;j++)b.add('metal','box',side*3.65-1.65+j*.55,1.65,f+.23,.035,2.1,.035,0x343833);
  }
 }
 // Striped canvas awning.
 for(let j=0;j<14;j++){
  const x=-w/2+(j+.5)*w/14;
  b.add('canvas','box',x,3.25,f+1.05,w/14+.005,.09,2.1,j%2?0xc4b695:s.kind==='barber'?0x7d4038:s.kind==='pawn'?0x465b50:0x7c5136,.12);
  b.add('canvas','box',x,3.02,f+2.08,w/14+.005,.3,.06,j%2?0xc4b695:s.kind==='barber'?0x7d4038:s.kind==='pawn'?0x465b50:0x7c5136);
 }
 b.add('wood','box',0,3.95,f+.12,w-1,.85,.18,0x393b32);
 b.add('concrete','box',0,.025,f+2.8,w,.05,5.6,0x999180,0,0,0,.5);
 if(s.kind==='barber'){
  for(let j=0;j<6;j++)b.add('plain','cyl',1.25,1.25+j*.18,f+.3,.2,.18,.2,j%2?0xd5cbb4:0x8d3e35);
 }
 b.add('metal','box',-w*.22,h+.8,-d*.15,1.6,1,1.2,0x777b73);
 b.add('metal','cyl',-w*.22,h+1.32,-d*.15,.8,.05,.8,0x3d403c);
 b.add('metal','cyl',w/2+.1,h/2,f-.3,.12,h,.12,0x55564e);
}

export function createHoodArt(scene:THREE.Scene){
 const root=new THREE.Group();root.name='New Orleans residential neighborhoods';scene.add(root);
 const textures:THREE.Texture[]=[],materials:THREE.Material[]=[];
 const chunks:THREE.Group[]=[];
 for(const hood of HOODS){
  const b=new PropBatch(),chunk=new THREE.Group();chunk.name=hood.hood;
  const structures=HOOD_STRUCTURES.filter(s=>Math.abs(s.x-hood.x)<23&&Math.abs(s.z-hood.z)<23);
  structures.forEach((s,i)=>{b.setTransform(s.x,0,s.z,s.h);if(s.kind==='house')house(b,s,i);else shop(b,s);});
  b.setTransform(0,0,0);
  for(const f of HOOD_FENCES){
   if(Math.abs(f.x0-hood.x)>23||Math.abs(f.z0-hood.z)>23)continue;
   const length=Math.hypot(f.x1-f.x0,f.z1-f.z0),posts=Math.max(1,Math.ceil(length/2));
   for(let j=0;j<=posts;j++){
    const t=j/posts,x=f.x0+(f.x1-f.x0)*t,z=f.z0+(f.z1-f.z0)*t;
    b.rod(f.chain?'metal':'wood',[x,0,z],[x,1.3,z],f.chain?.035:.065,f.chain?0x85877e:0x8b7254);
   }
   if(f.chain){
    const plane=new THREE.PlaneGeometry(length,1.2);
    const uv=plane.getAttribute('uv');for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*length*1.5,uv.getY(j)*1.8);
    const m=new THREE.Matrix4().compose(new THREE.Vector3((f.x0+f.x1)/2,.65,(f.z0+f.z1)/2),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(f.z1-f.z0,f.x1-f.x0)),new THREE.Vector3(1,1,1));
    b.geometry('chain',plane,m,0x999b91);plane.dispose();
    b.rod('metal',[f.x0,1.25,f.z0],[f.x1,1.25,f.z1],.025,0x85877e);
   }else{
    for(const y of [.35,.95])b.rod('wood',[f.x0,y,f.z0],[f.x1,y,f.z1],.045,0x806849);
    const count=Math.ceil(length/.28);
    for(let j=0;j<count;j++){const t=(j+.5)/count,x=f.x0+(f.x1-f.x0)*t,z=f.z0+(f.z1-f.z0)*t;b.rod('wood',[x,.05,z],[x,1.15+(j%3)*.025,z],.065,j%2?0x8c7457:0x7d664c);}
   }
  }
  // Central alley paving and corner streetlamps with warm pools of light.
  b.add('concrete','box',hood.x,.015,hood.z,44,.03,8,0x777267,0,0,0,.35);
  for(const [lx,lz]of [[-22,-22],[22,-22],[-22,22],[22,22]] as const){
   const x=hood.x+lx,z=hood.z+lz,dir=-Math.sign(lx);
   b.add('metal','cyl',x,.18,z,.32,.36,.32,0x343832);
   b.rod('metal',[x,.2,z],[x,4.5,z],.075,0x343832);
   b.curve('metal',[[x,4.35,z],[x,4.7,z],[x+dir*.45,4.8,z],[x+dir*.9,4.65,z]],.055,0x343832,8);
   b.add('metal','cyl',x+dir*.9,4.62,z,.65,.16,.4,0x343832);
   b.add('lamp','sphere',x+dir*.9,4.48,z,.38,.2,.27,0xffd49a);
  }
  // Distinct turf markings painted along the alley and sidewalks.
  for(const side of [-1,1]){
   b.add('concrete','box',hood.x+side*22.5,.035,hood.z,.18,.025,7,hood.turf);
   b.add('wood','box',hood.x+side*22.3,1.35,3.7,.12,2.7,.12,0x514638);
   b.add('wood','box',hood.x+side*22.3,2.25,3.7,.15,1.1,3.4,hood.turf);
  }
  chunk.add(b.build(hood.hood));

  // One sign atlas per neighborhood keeps sign draw calls low.
  const labels=structures.filter(s=>s.kind!=='house');
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
   const g=canvas.getContext('2d')!;
   g.fillStyle='#292b25';g.fillRect(0,0,1024,512);
   g.textAlign='center';g.textBaseline='middle';
   g.fillStyle='#e8d6a8';g.font='bold 64px Georgia, serif';g.fillText((labels[0]?.name??hood.hood).toUpperCase(),512,128,960);
   g.fillStyle='#8b8068';g.fillRect(30,250,964,5);
   g.fillStyle='#'+hood.turf.toString(16).padStart(6,'0');g.fillRect(0,256,1024,256);
   g.fillStyle='#f1e6c9';g.font='bold 62px Georgia, serif';g.fillText(hood.hood.toUpperCase(),512,350,960);
   g.font='bold 42px sans-serif';g.fillText(hood.crew.toUpperCase(),512,435,960);
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);
   const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.8,side:THREE.DoubleSide});materials.push(mat);
   const positions:number[]=[],uvs:number[]=[],normals:number[]=[];
   const addSign=(x:number,y:number,z:number,ry:number,w:number,h:number,top:boolean)=>{
    const p=new THREE.PlaneGeometry(w,h);const uv=p.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setY(j,top?.51+uv.getY(j)*.49:uv.getY(j)*.49);
    p.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(1,1,1)));
    const n=p.toNonIndexed();positions.push(...Array.from(n.getAttribute('position').array));uvs.push(...Array.from(n.getAttribute('uv').array));normals.push(...Array.from(n.getAttribute('normal').array));p.dispose();n.dispose();
   };
   for(const s of labels){const p=hoodPoint(s,0,s.d/2+.23);addSign(p.x,3.95,p.z,s.h,Math.min(s.w-1.3,10),.72,true);}
   for(const side of [-1,1])addSign(hood.x+side*22.4,2.25,3.7,side*Math.PI/2,3.4,1.1,false);
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.computeBoundingSphere();
   chunk.add(new THREE.Mesh(geo,mat));
  }
  // Decorative lived-in cargo in the central alley.
  const decor:PropKind[]=['crate','duffel','package'];
  decor.forEach((kind,i)=>{const p=createLootProp(kind);p.position.set(hood.x-15+i*1.5,0,hood.z-2.8);p.rotation.y=i*.7;chunk.add(p);p.userData.sharedLoot=true;});
  root.add(chunk);chunks.push(chunk);
 }
 return {
  root,
  update(x:number,z:number,range=180){chunks.forEach((c,i)=>{const h=HOODS[i]!;c.visible=Math.hypot(x-h.x,z-h.z)<range+35;});},
  dispose(){
   root.traverse(o=>{if(o.userData.sharedLoot)o.removeFromParent();});
   // Shared loot must be detached before disposing owned neighborhood geometry.
   const shared:THREE.Object3D[]=[];root.traverse(o=>{if(o.userData.sharedLoot)shared.push(o);});shared.forEach(o=>o.removeFromParent());
   disposeMerged(root);textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());
  }
 };
}
