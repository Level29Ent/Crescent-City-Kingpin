import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {banknoteCanvas} from './money.ts';

export type SurfaceKind='wood'|'siding'|'brick'|'roof'|'shingle'|'canvas'|'metal'|'paper'|'tape'|'plastic'|'concrete'|'plain'|'chain'|'glass'|'lamp'|'bill'|'strap'|'sign';
const textures=new Map<string,THREE.Texture>();
const materials=new Map<SurfaceKind,THREE.MeshStandardMaterial>();
function noise(x:number,y:number){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}

function texture(kind:SurfaceKind):THREE.Texture|null{
 const cached=textures.get(kind);if(cached)return cached;
 if(kind==='plain'||kind==='lamp')return null;
 if(kind==='bill'&&typeof document!=='undefined'){
  const t=new THREE.CanvasTexture(banknoteCanvas());t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;textures.set(kind,t);return t;
 }
 if(kind==='strap'&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d')!;
  g.fillStyle='#d8c79c';g.fillRect(0,0,128,256);
  g.fillStyle='#6d4e2c';g.fillRect(0,12,128,5);g.fillRect(0,239,128,5);
  g.translate(64,128);g.rotate(-Math.PI/2);g.textAlign='center';g.textBaseline='middle';
  g.font='bold 30px Georgia, serif';g.fillText('$80  CRESCENT',0,-12,230);
  g.font='bold 18px monospace';g.fillText('RESERVE  •  2026',0,22,220);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.set(kind,t);return t;
 }
 const size=128,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=noise(x,y);let v=.82+(n-.5)*.12,a=255;
  switch(kind){
   case 'wood':{
    const plank=Math.floor(y/32),grain=Math.sin(x*.055+Math.sin(y*.11+plank)*1.8+plank*3);
    v=.76+.12*grain+.07*Math.sin(y*.9+x*.025+plank)+(n-.5)*.1;
    if(y%32===0)v=.38;break;
   }
   case 'siding':{const row=y%16;v=.78+row/16*.16+(n-.5)*.1;if(row===0)v=.43;break;}
   case 'brick':{const row=Math.floor(y/16),xx=(x+(row%2)*16)%32;v=.72+noise(Math.floor((x+(row%2)*16)/32),row)*.22+(n-.5)*.12;if(y%16<2||xx<2)v=.43;break;}
   case 'roof':{v=.72+.18*Math.sin(x/128*Math.PI*16)+(n-.5)*.12;if(noise(Math.floor(x/12),Math.floor(y/18))>.88)v-=.16;break;}
   case 'shingle':{const row=Math.floor(y/16),xx=(x+(row%2)*16)%32;v=.7+noise(Math.floor((x+(row%2)*16)/32),row)*.2+(n-.5)*.12;if(y%16<2||xx<1)v=.4;break;}
   case 'canvas':{v=.76+((x+y)%4<2?.08:-.04)+Math.sin(x*.3)*.025+(n-.5)*.1;break;}
   case 'metal':{v=.72+Math.sin(y*.7+x*.03)*.06+(n-.5)*.16;if(noise(Math.floor(x/9),Math.floor(y/9))>.9)v-=.18;break;}
   case 'paper':{v=.84+(n-.5)*.09;if(y%8===0)v=.55;break;}
   case 'tape':{v=.82+Math.sin(x*.8)*.025+(n-.5)*.05;break;}
   case 'plastic':{v=.82+Math.sin(x*.12+Math.sin(y*.09)*2)*.08+Math.sin(y*.17-x*.04)*.06+(n-.5)*.04;break;}
   case 'concrete':{v=.72+(n-.5)*.22;if(x<2||y<2)v=.48;break;}
   case 'chain':{
    const d1=(x+y)%32,d2=(x-y+128)%32;
    a=d1<3||d2<3?255:0;v=.75+(n-.5)*.15;break;
   }
   case 'glass':{v=.65+.2*Math.sin((x+y)/128*Math.PI);break;}
   case 'bill':{v=.8;break;}
   case 'strap':{v=.85;break;}
  }
  const i=(y*size+x)*4,c=Math.max(0,Math.min(255,Math.round(v*255)));
  data[i]=data[i+1]=data[i+2]=c;data[i+3]=a;
 }
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
 t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 textures.set(kind,t);return t;
}
export function propMaterial(kind:SurfaceKind):THREE.MeshStandardMaterial{
 const existing=materials.get(kind);if(existing)return existing;
 const map=texture(kind);
 const m=new THREE.MeshStandardMaterial({
  map,bumpMap:kind==='bill'||kind==='strap'||kind==='chain'||kind==='glass'?null:map,
  bumpScale:kind==='brick'||kind==='siding'?.035:.012,
  vertexColors:true,
  roughness:kind==='metal'?.38:kind==='glass'?.12:kind==='plastic'?.28:kind==='tape'?.42:.86,
  metalness:kind==='metal'?.72:kind==='chain'?.65:0,
  transparent:kind==='glass',opacity:kind==='glass'?.48:1,
  alphaTest:kind==='chain'?.5:0,
  side:kind==='chain'?THREE.DoubleSide:THREE.FrontSide,
  depthWrite:kind!=='glass'
 });
 if(kind==='lamp'){m.emissive.setHex(0xffb45c);m.emissiveIntensity=1.8;}
 m.name='shared-'+kind;materials.set(kind,m);return m;
}

type Shape='box'|'round'|'cyl'|'sphere'|'tube';
const primitives=new Map<string,THREE.BufferGeometry>();
function primitive(shape:Shape):THREE.BufferGeometry{
 let g=primitives.get(shape);
 if(!g){
  if(shape==='box')g=new THREE.BoxGeometry(1,1,1);
  else if(shape==='round')g=new RoundedBoxGeometry(1,1,1,2,.12);
  else if(shape==='cyl')g=new THREE.CylinderGeometry(.5,.5,1,12);
  else if(shape==='sphere')g=new THREE.SphereGeometry(.5,12,8);
  else g=new THREE.TorusGeometry(.5,.06,5,16);
  primitives.set(shape,g);
 }
 return g;
}
/** Accumulates transformed pieces and emits one mesh per shared material. */
export class PropBatch{
 private parts=new Map<SurfaceKind,THREE.BufferGeometry[]>();
 private matrix=new THREE.Matrix4();
 private base=new THREE.Matrix4();
 private color=new THREE.Color();
 setTransform(x:number,y:number,z:number,ry=0,scale=1){
  this.base.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(scale,scale,scale));
 }
 add(kind:SurfaceKind,shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,color:number,rx=0,ry=0,rz=0,uvScale=0){
  this.matrix.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(w,h,d));
  this.matrix.premultiply(this.base);
  this.geometry(kind,primitive(shape),this.matrix,color,uvScale?[w*uvScale,h*uvScale,d*uvScale]:null);
 }
 geometry(kind:SurfaceKind,source:THREE.BufferGeometry,matrix:THREE.Matrix4,color:number,uv:number[]|null=null){
  const g=source.index?source.toNonIndexed():source.clone();
  if(uv){
   const p=g.getAttribute('position'),n=g.getAttribute('normal'),t=g.getAttribute('uv');
   for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));
    const su=ax>.5?uv[2]!:uv[0]!,sv=ay>.5?uv[2]!:uv[1]!;
    t.setXY(i,t.getX(i)*Math.max(.25,su),t.getY(i)*Math.max(.25,sv));
   }
  }
  g.applyMatrix4(matrix);
  for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal'&&name!=='uv')g.deleteAttribute(name);
  this.color.setHex(color);
  const count=g.getAttribute('position').count,colors=new Float32Array(count*3);
  for(let i=0;i<count;i++){colors[i*3]=this.color.r;colors[i*3+1]=this.color.g;colors[i*3+2]=this.color.b;}
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  let list=this.parts.get(kind);if(!list){list=[];this.parts.set(kind,list);}list.push(g);
 }
 rod(kind:SurfaceKind,a:readonly[number,number,number],b:readonly[number,number,number],radius:number,color:number){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start),length=dir.length();
  if(length<1e-6)return;
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  const m=new THREE.Matrix4().compose(start.add(end).multiplyScalar(.5),q,new THREE.Vector3(radius*2,length,radius*2));
  m.premultiply(this.base);this.geometry(kind,primitive('cyl'),m,color);
 }
 curve(kind:SurfaceKind,points:readonly[number,number,number][],radius:number,color:number,segments=12){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const g=new THREE.TubeGeometry(curve,segments,radius,5,false);
  this.geometry(kind,g,this.base,color);g.dispose();
 }
 build(name:string):THREE.Group{
  const root=new THREE.Group();root.name=name;
  for(const [kind,list]of this.parts){
   const merged=mergeGeometries(list,false);
   list.forEach(g=>g.dispose());
   if(!merged)throw new Error('Unable to merge prop geometry');
   merged.computeBoundingBox();merged.computeBoundingSphere();
   const mesh=new THREE.Mesh(merged,propMaterial(kind));mesh.name=name+'-'+kind;
   mesh.castShadow=kind!=='chain'&&kind!=='glass'&&kind!=='lamp';mesh.receiveShadow=true;root.add(mesh);
  }
  this.parts.clear();return root;
 }
}
export function disposeMerged(root:THREE.Object3D){
 root.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)m.geometry.dispose();});
 root.removeFromParent();
}

export type PropKind='cash'|'crate'|'duffel'|'package'|'parts';
function cash(b:PropBatch,x:number,y:number,z:number,ry=0){
 // Build each stack in local coordinates, then the caller may rotate the whole pickup.
 const c=Math.cos(ry),s=Math.sin(ry);
 const put=(k:SurfaceKind,shape:Shape,px:number,py:number,pz:number,w:number,h:number,d:number,col:number,rx=0)=>{
  b.add(k,shape,x+px*c+pz*s,y+py,z-px*s+pz*c,w,h,d,col,rx,ry,0);
 };
 put('paper','round',0,.075,0,1.16,.15,.54,0xe0dcc0);
 for(let i=0;i<6;i++)put('paper','box',(i%2?1:-1)*.008,.018+i*.023,0,1.17,.006,.545,i%2?0xb8b99b:0xe8e2c8);
 put('bill','box',0,.153,0,1.12,.008,.51,0xffffff);
 // A continuous paper strap wraps over the top, sides and bottom.
 put('strap','box',.16,.16,0,.17,.008,.55,0xffffff);
 put('strap','box',.16,.002,0,.17,.008,.55,0xd8c79c);
 for(const side of [-1,1])put('strap','box',.16,.08,side*.274,.17,.16,.008,0xd8c79c);
}
function crate(b:PropBatch){
 for(let i=0;i<4;i++){
  const y=.09+i*.17;
  b.add('wood','box',0,y,-.36,1.04,.155,.055,i%2?0xa77d50:0x987044);
  b.add('wood','box',0,y,.36,1.04,.155,.055,i%2?0x987044:0xad8355);
  b.add('wood','box',-.49,y,0,.055,.155,.7,0x8d6740);
  b.add('wood','box',.49,y,0,.055,.155,.7,0x9b7046);
 }
 for(let i=0;i<5;i++){
  b.add('wood','box',-.42+i*.21,.7,0,.195,.055,.77,i%2?0xa77b4c:0x936b43);
  b.add('wood','box',-.42+i*.21,.025,0,.195,.05,.77,0x765537);
 }
 for(const x of [-.47,.47])for(const z of [-.36,.36]){
  b.add('wood','box',x,.37,z,.12,.76,.12,0x6f5033);
  for(const y of [.08,.66]){
   b.add('metal','box',x,y,z+Math.sign(z)*.064,.14,.13,.018,0x555650);
   b.add('metal','sphere',x,y,z+Math.sign(z)*.078,.035,.035,.02,0xaaa69a);
  }
 }
 for(const z of [-.397,.397])b.rod('wood',[-.4,.1,z],[.4,.63,z],.045,0x765333);
 b.add('paper','box',0,.39,.397,.38,.22,.012,0xc9b991);
 for(let i=0;i<3;i++)b.add('plain','box',-.02,.45-i*.055,.405,.26-i*.04,.018,.006,0x3d352b);
}
function duffel(b:PropBatch){
 b.add('canvas','round',0,.29,0,1.05,.54,.58,0x4d5140);
 for(const x of [-.49,.49]){
  b.add('canvas','cyl',x,.29,0,.53,.09,.53,0x3c4033,0,0,Math.PI/2);
  b.add('canvas','tube',x*1.06,.29,0,.46,.46,.46,0x8b8062,0,Math.PI/2,0);
 }
 for(const x of [-.29,.29]){
  b.curve('canvas',[[x,.04,-.25],[x,.18,-.3],[x,.51,-.25],[x,.57,0],[x,.51,.25],[x,.18,.3],[x,.04,.25]],.035,0x302e27,20);
  b.add('metal','box',x,.49,.278,.1,.12,.025,0x8d8065);
  b.curve('canvas',[[x,.54,-.1],[x*.8,.76,-.09],[0,.79,0],[x*.8,.76,.09],[x,.54,.1]],.026,0x353229,12);
 }
 b.curve('metal',[[-.43,.55,0],[-.2,.568,0],[.2,.568,0],[.43,.55,0]],.014,0x9c9684,12);
 for(let i=0;i<15;i++)b.add('metal','box',-.39+i*.055,.574,0,.018,.012,.045,0xb0a78e);
 b.add('metal','round',.18,.59,.035,.035,.018,.1,0xc0b49a);
 for(const side of [-1,1])for(let i=0;i<12;i++)b.add('plain','box',-.4+i*.073,.12,side*.285,.035,.012,.012,0xb0a17c);
 b.add('canvas','round',0,.29,.292,.48,.25,.055,0x5c5e48);
 b.rod('metal',[-.21,.39,.323],[.21,.39,.323],.009,0xa49a7e);
}
function parcel(b:PropBatch){
 b.add('plastic','round',0,.18,0,.94,.34,.62,0xb8aa87);
 b.add('plastic','round',.03,.48,.01,.82,.27,.54,0xa99b79,0,.08,0);
 for(const x of [-.25,.25]){
  b.add('tape','box',x,.355,0,.13,.025,.64,0x8d7048);
  b.add('tape','box',x,.625,0,.13,.025,.56,0x8d7048);
  for(const z of [-.315,.315])b.add('tape','box',x,.18,z,.13,.35,.018,0x8d7048);
  for(const z of [-.275,.275])b.add('tape','box',x,.48,z,.13,.28,.018,0x8d7048);
 }
 b.add('tape','box',0,.642,0,.84,.012,.1,0xc2a779);
 for(const z of [-.16,.16])b.rod('canvas',[-.48,.35,z],[.48,.35,z],.014,0x514637);
 b.add('paper','box',.02,.35,.325,.3,.18,.012,0xe0d6b9);
 for(let i=0;i<7;i++)b.add('plain','box',-.08+i*.03,.34,.333,i%2?.008:.015,.09,.005,0x39352d);
}
function parts(b:PropBatch){
 b.add('metal','round',0,.2,0,.9,.4,.58,0x7b4030);
 b.add('metal','round',0,.42,0,.94,.07,.62,0x8b4b35);
 for(const x of [-.28,.28])b.add('metal','box',x,.29,.305,.09,.17,.035,0xa5a49a);
 b.curve('metal',[[-.2,.46,0],[-.17,.62,0],[.17,.62,0],[.2,.46,0]],.025,0x555653);
 for(const x of [-.46,.46])b.add('metal','box',x,.21,0,.035,.32,.5,0x5c5b54);
}
const templates=new Map<PropKind,THREE.Group>();
export function createLootProp(kind:PropKind):THREE.Group{
 let template=templates.get(kind);
 if(!template){
  const b=new PropBatch();
  if(kind==='cash'){cash(b,-.12,0,-.08,-.08);cash(b,.13,.165,.08,.12);}
  else if(kind==='crate')crate(b);
  else if(kind==='duffel')duffel(b);
  else if(kind==='package')parcel(b);
  else parts(b);
  template=b.build('loot-'+kind);template.userData.lootKind=kind;templates.set(kind,template);
 }
 // Clones share immutable geometry and materials for the lifetime of the game.
 return template.clone(true);
}
