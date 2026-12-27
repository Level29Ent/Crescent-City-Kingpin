import * as THREE from 'three';
import type {Campaign} from './campaign.ts';
import {FRONTS,STORY_STEPS,CHAPTERS_STORY,currentStory,storyRank,storyState,wallet,collectFrontIncome,launderFront,upgradeFront,type FrontId} from './empire-story.ts';
import {HOODS} from './hood-layout.ts';
import {DISTRICTS,WEAPONS} from './world.ts';
import {INTERIORS} from './interiors.ts';
import {approach} from './navigation.ts';
import {aerialCenter,aerialPosition,panAerial,zoomAerial,type AerialState} from './aerial-camera.ts';

export type ConsoleTab='Map'|'Empire / Businesses'|'Missions'|'Inventory'|'Settings';
export type MapPin={id:string;name:string;x:number;z:number;kind:'owned'|'sale'|'story'|'favor'|'waypoint';label?:string};
export type ConsoleHooks={
 campaign:Campaign;scene:THREE.Scene;renderer:THREE.WebGLRenderer;
 player():{x:number;z:number;heading:number;hp:number;armor:number;weapon:number;owned:boolean[]};
 canOpen():boolean;paused():void;resumed():void;changed():void;
 pins():MapPin[];waypoint(x:number,z:number,name:string):void;clearWaypoint():void;
 legacy(tab:string):void;save():void;legacyPause():void;
 favor(id:FrontId):void;heal():void;equip(index:number):void;
 beforeMap(x:number,z:number):void;audio():void;
};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text=''):HTMLElementTagNameMap[K]{
 const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;
}
function btn(text:string,fn:()=>void,cls=''){const b=el('button',cls,text);b.type='button';b.addEventListener('click',e=>{e.stopPropagation();fn();});return b;}
function setText(e:HTMLElement,text:string){if(e.textContent!==text)e.textContent=text;}

export function createConsoleUI(h:ConsoleHooks){
 const C=h.campaign;
 const hud=document.getElementById('hud')!;
 const compact=el('div','console-hud');compact.id='consoleHud';
 const mini=document.querySelector<HTMLElement>('.minimap-card')!;
 const miniWrap=el('div','console-map-wrap');
 miniWrap.append(mini);
 miniWrap.setAttribute('role','button');miniWrap.setAttribute('tabindex','0');miniWrap.setAttribute('aria-label','Open 3D city map');
 miniWrap.dataset.consoleControl='true';
 const stats=el('div','console-stats');
 const cash=el('div','console-cash'),health=el('div','console-health'),hpFill=el('i'),heat=el('div','console-heat');
 health.append(hpFill);stats.append(cash,health,heat);
 document.body.classList.add('console-game');
 const pauseButton=btn('Ⅱ',()=>open('Map'),'console-pause');pauseButton.id='consolePause';pauseButton.setAttribute('aria-label','Pause menu');
 const objective=el('div','console-objective');objective.id='consoleObjective';
 const hint=el('div','console-hint');hint.id='consoleHint';
 compact.append(miniWrap,stats,pauseButton,objective,hint);hud.append(compact);
 miniWrap.addEventListener('click',()=>open('Map'));
 miniWrap.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open('Map');}});

 const dialogue=el('div','console-dialogue');dialogue.id='consoleDialogue';dialogue.hidden=true;
 const dChapter=el('small'),dSpeaker=el('strong'),dLine=el('p');
 const skip=btn('Skip',()=>hideDialogue(),'console-skip');skip.id='consoleSkip';
 const words=el('div','console-dialogue-words');words.append(dChapter,dSpeaker,dLine);dialogue.append(words,skip);hud.append(dialogue);
 let dialogueTime=0;
 function hideDialogue(){dialogue.hidden=true;dialogueTime=0;}
 function say(chapter:string,speaker:string,line:string){dChapter.textContent=chapter;dSpeaker.textContent=speaker;dLine.textContent=line;dialogue.hidden=false;dialogueTime=7;}

 // One compact toggle exposes secondary combat and movement controls.
 const touch=document.getElementById('touchControls')!;
 const more=btn('•••',()=>{const expanded=!document.body.classList.contains('console-actions');document.body.classList.toggle('console-actions',expanded);more.setAttribute('aria-expanded',String(expanded));},'console-more');
 more.id='consoleMore';more.setAttribute('aria-label','More actions');more.setAttribute('aria-expanded','false');touch.append(more);

 const overlay=el('section','console-menu');overlay.id='consoleMenu';overlay.hidden=true;
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Console pause menu');
 const header=el('header','console-header'),brand=el('div','console-brand');
 const brandTitle=el('h1','','CRESCENT CITY');const rank=el('span','console-rank');brand.append(brandTitle,rank);
 const resume=btn('RESUME',()=>close(),'console-resume');resume.id='consoleResume';header.append(brand,resume);
 const nav=el('nav','console-tabs');nav.setAttribute('role','tablist');
 const tabs:ConsoleTab[]=['Map','Empire / Businesses','Missions','Inventory','Settings'];
 const tabButtons=tabs.map(t=>{const b=btn(t==='Empire / Businesses'?'Empire':t,()=>select(t));b.setAttribute('role','tab');b.dataset.tab=t;nav.append(b);return b;});
 const content=el('div','console-content');
 const footer=el('div','console-footer');
 overlay.append(header,nav,content,footer);document.body.append(overlay);

 // Persistent map viewport; only the existing renderer and scene are used.
 const map=el('div','aerial-map');map.id='aerialMap';
 const pinLayer=el('div','aerial-pins');map.append(pinLayer);
 const controls=el('div','aerial-controls');
 const recenter=btn('◎ Recenter',()=>center(),'aerial-recenter');recenter.id='aerialRecenter';
 const plus=btn('+',()=>zoomAerial(view,.72));plus.setAttribute('aria-label','Zoom in');plus.id='aerialZoomIn';
 const minus=btn('−',()=>zoomAerial(view,1.38));minus.setAttribute('aria-label','Zoom out');minus.id='aerialZoomOut';
 const left=btn('↶',()=>{view.angle-=Math.PI/6;});left.setAttribute('aria-label','Rotate map left');left.id='aerialRotateLeft';
 const right=btn('↷',()=>{view.angle+=Math.PI/6;});right.setAttribute('aria-label','Rotate map right');right.id='aerialRotateRight';
 const zoomGroup=el('div','aerial-zoom');zoomGroup.append(plus,minus,left,right);
 controls.append(recenter,zoomGroup);map.append(controls);
 const legend=el('div','aerial-legend');
 for(const [kind,label]of [['player','You'],['owned','Owned'],['sale','For sale'],['story','Story'],['favor','Favors']]){const item=el('span','','');item.append(el('i','legend-'+kind),document.createTextNode(label!));legend.append(item);}
 const mapStatus=el('div','aerial-status','Drag to pan · Pinch to zoom · Tap a pin or street');
 const mapPage=el('div','aerial-page');mapPage.append(map,legend,mapStatus);

 const camera=new THREE.PerspectiveCamera(50,1,1,2400);
 let view:AerialState=aerialCenter(0,0),current:AerialState={...view};
 let opened=false,selected:ConsoleTab='Map';
 let markers:{pin:MapPin;button:HTMLButtonElement}[]=[];
 const labels:{x:number;z:number;node:HTMLElement}[]=[];
 for(const d of DISTRICTS){const n=el('div','aerial-label aerial-district',d.name);pinLayer.append(n);labels.push({x:d.x,z:d.z,node:n});}
 for(const d of HOODS){const n=el('div','aerial-label',d.hood);pinLayer.append(n);labels.push({x:d.x,z:d.z,node:n});}
 const you=el('div','aerial-you');you.id='aerialYou';
 const arrow=el('div','aerial-you-arrow');arrow.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 L27 28 L16 22 L5 28 Z" fill="#fff" stroke="#102b35" stroke-width="2"/></svg>';
 you.append(el('span','aerial-you-pulse'),arrow,el('b','','YOU'));pinLayer.append(you);
 const projected=new THREE.Vector3(),raycaster=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();

 function center(){const p=h.player();view=aerialCenter(p.x,p.z);current={...view};}
 function refreshPins(){
  markers.forEach(m=>m.button.remove());markers=[];
  for(const pin of h.pins()){
   const b=btn('',()=>choose(pin),'aerial-pin pin-'+pin.kind);
   b.title=pin.name;b.setAttribute('aria-label',pin.name);b.dataset.pin=pin.id;
   b.append(el('i','',pin.kind==='story'?'!':pin.kind==='owned'?'$':pin.kind==='sale'?'$':pin.kind==='waypoint'?'◆':'•'));
   if(pin.kind==='story'||pin.kind==='owned'||pin.kind==='waypoint')b.append(el('span','aerial-pin-name',pin.label??pin.name));
   pinLayer.insertBefore(b,you);markers.push({pin,button:b});
  }
 }
 function choose(pin:MapPin){h.waypoint(pin.x,pin.z,pin.name);mapStatus.textContent='Waypoint set: '+pin.name;refreshPins();}
 const pointers=new Map<number,{x:number;y:number}>();
 let start:{x:number;y:number}|null=null,moved=false;
 map.addEventListener('pointerdown',e=>{
  if((e.target as HTMLElement).closest('.aerial-controls'))return;
  e.stopPropagation();
  if(!pointers.size){start={x:e.clientX,y:e.clientY};moved=false;}
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>1)moved=true;
 });
 map.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  const before=[...pointers.values()].map(p=>({...p}));
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)moved=true;
  if(pointers.size===1){
   if(moved)panAerial(view,e.clientX-old.x,e.clientY-old.y,map.clientHeight);
  }else if(pointers.size>=2){
   const after=[...pointers.values()];
   const a=before[0]!,b=before[1]!,c=after[0]!,d=after[1]!;
   const d0=Math.hypot(b.x-a.x,b.y-a.y),d1=Math.hypot(d.x-c.x,d.y-c.y);
   if(d0>1&&d1>1)zoomAerial(view,d0/d1);
   let da=Math.atan2(d.y-c.y,d.x-c.x)-Math.atan2(b.y-a.y,b.x-a.x);
   da=Math.atan2(Math.sin(da),Math.cos(da));view.angle+=da;
   panAerial(view,(c.x+d.x-a.x-b.x)/2,(c.y+d.y-a.y-b.y)/2,map.clientHeight);
  }
  if(moved){try{map.setPointerCapture(e.pointerId);}catch{/* Pointer may already be released. */}}
 });
 function end(e:PointerEvent,cancel=false){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(!cancel&&!moved&&pointers.size===0&&!(e.target as HTMLElement).closest('.aerial-pin')){
   const r=map.getBoundingClientRect();
   raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
   if(raycaster.ray.intersectPlane(ground,hit)){
    const x=Math.max(-238,Math.min(238,hit.x)),z=Math.max(-238,Math.min(232,hit.z));
    h.waypoint(x,z,'Custom waypoint');mapStatus.textContent='Waypoint set on the street.';refreshPins();
   }
  }
  if(!pointers.size)start=null;
 }
 map.addEventListener('pointerup',e=>end(e));
 map.addEventListener('pointercancel',e=>end(e,true));
 window.addEventListener('blur',()=>{pointers.clear();start=null;});
 map.addEventListener('wheel',e=>{e.preventDefault();zoomAerial(view,Math.exp(Math.sign(e.deltaY)*.15));},{passive:false});
 map.addEventListener('click',e=>{if(moved&&(e.target as HTMLElement).closest('.aerial-pin')){e.stopPropagation();e.preventDefault();}},true);

 function section(title:string,text=''){const s=el('section','console-section');s.append(el('h2','',title));if(text)s.append(el('p','',text));content.append(s);return s;}
 function row(parent:HTMLElement,title:string,text:string,actions:{label:string;run:()=>void;disabled?:boolean}[]=[]){
  const r=el('div','console-row'),copy=el('div','console-row-copy');copy.append(el('h3','',title));if(text)copy.append(el('p','',text));r.append(copy);
  const a=el('div','console-row-actions');
  for(const action of actions){const b=btn(action.label,()=>{action.run();h.changed();if(opened)render();});b.disabled=!!action.disabled;a.append(b);}
  if(actions.length)r.append(a);parent.append(r);return r;
 }
 function links(parent:HTMLElement,items:[string,string][]){
  const g=el('div','console-links');for(const [label,tab]of items)g.append(btn(label,()=>{hide();h.legacy(tab);}));parent.append(g);
 }
 function track(id:FrontId){const d=INTERIORS.find(i=>i.id===id)!;const p=approach(d);h.waypoint(p.x,p.z,d.name);close();}
 function render(){
  tabButtons.forEach((b,i)=>b.setAttribute('aria-selected',String(tabs[i]===selected)));
  rank.textContent=storyRank(C)+'  ·  $'+Math.floor(wallet(C)).toLocaleString();
  overlay.classList.toggle('showing-map',selected==='Map');
  content.replaceChildren();footer.replaceChildren();
  const s=C.empireStory;
  if(selected==='Map'){
   content.append(mapPage);refreshPins();
   footer.append(btn('Clear waypoint',()=>{h.clearWaypoint();mapStatus.textContent='Waypoint cleared.';refreshPins();}),btn('City directory',()=>{hide();h.legacy('City Map');}));
   return;
  }
  if(selected==='Empire / Businesses'){
   if(!s){const a=section('Your empire','Start the New Orleans story to buy and run neighborhood fronts.');a.append(btn('Start story',()=>{storyState(C);h.changed();render();}));}
   else{
    const rate=s.owned.reduce((n,id)=>n+FRONTS[id].income*(s.upgrades.includes(id)?1.5:1),0);
    const a=section(storyRank(C),'Street Rep '+s.rep+' · '+s.owned.length+' fronts · $'+Math.round(rate)+'/min · $'+Math.floor(C.clean)+' clean · $'+Math.floor(C.dirty)+' dirty');
    row(a,'Business receipts','$'+Math.floor(s.income)+' waiting to be collected.',[{label:'Collect income',run:()=>{collectFrontIncome(C);},disabled:s.income<1}]);
    const fronts=section('Fronts & territory','Visit a business and use its back counter to buy it. Owned fronts generate cash and control their neighborhood.');
    for(const id of Object.keys(FRONTS) as FrontId[]){
     const f=FRONTS[id],owned=s.owned.includes(id),up=s.upgrades.includes(id);
     const hood=HOODS.find(n=>n.id===id)!;
     const actions:{label:string;run:()=>void;disabled?:boolean}[]=[{label:'Set waypoint',run:()=>track(id)}];
     if(owned){
      actions.push({label:'Launder cash',run:()=>{launderFront(C,id);},disabled:C.dirty<1});
      if(!up)actions.push({label:'Upgrade $'+f.upgradePrice,run:()=>{upgradeFront(C,id);},disabled:wallet(C)<f.upgradePrice});
     }
     row(fronts,f.name,hood.hood+' · '+(owned?'Owned · '+(up?f.upgrade+' installed':'Upgrade: '+f.upgrade):'$'+f.price+' · requires '+f.rep+' Street Rep')+' · $'+f.income+'/min',actions);
    }
   }
   links(section('Other operations'),[['Properties','Properties'],['Progress','Progress']]);
  }else if(selected==='Missions'){
   if(!s){section('From the levee','Start with nothing and build a New Orleans empire.').append(btn('Start story',()=>{storyState(C);h.changed();render();}));}
   else{
    const step=currentStory(C);
    const a=section(step?'Chapter '+(step.chapter+1)+' — '+step.title:'Crescent City Kingpin',step?step.objective:'Victor Savoie is finished. New Orleans is yours.');
    if(step){a.append(el('p','console-quote',step.speaker+': “'+step.line+'”'));row(a,'Current objective',FRONTS[step.location].name,[{label:'Track story',run:()=>{s.freeRoam=false;h.clearWaypoint();close();}}]);}
    row(a,'Free roam',s.freeRoam?'Free roam is active. Your story progress is saved.':'Explore the city and manage your fronts between missions.',[{label:s.freeRoam?'Resume story':'Free roam',run:()=>{s.freeRoam=!s.freeRoam;h.clearWaypoint();close();}}]);
    const jobs=section('Street favors & contraband runs',s.favor?'Active job: '+s.favor.title+' — deliver to '+FRONTS[s.favor.destination].name+'.':'Choose a contact, collect the goods, and deliver them for cash and Street Rep.');
    for(const id of Object.keys(FRONTS) as FrontId[]){
     const unlocked=s.rep>=FRONTS[id].rep;
     row(jobs,FRONTS[id].name,unlocked?'Street favor available':'Unlocks at '+FRONTS[id].rep+' Street Rep',[{label:'Take job',run:()=>{h.favor(id);close();},disabled:!unlocked||!!s.favor}]);
    }
    const chapters=section('Chapters');
    CHAPTERS_STORY.forEach((title,i)=>{const first=STORY_STEPS.findIndex(st=>st.chapter===i);const last=STORY_STEPS.map(st=>st.chapter).lastIndexOf(i);row(chapters,(i+1)+'. '+title,s.step>last?'Completed':s.step>=first?'Active':'Locked');});
    const log=section('Story log');for(const line of [...s.log].reverse())log.append(el('p','',line));
   }
   links(section('City activities'),[['Other missions','Objective'],['Progress','Progress']]);
  }else if(selected==='Inventory'){
   const p=h.player(),a=section('Carrying','$'+Math.floor(C.clean)+' clean · $'+Math.floor(C.dirty)+' dirty · Health '+Math.ceil(p.hp)+' · Armor '+Math.ceil(p.armor));
   row(a,'Contraband',C.inventory.reduce((x,y)=>x+y,0)+' units carried'+(s?' · '+s.stash.reduce((x,y)=>x+y,0)+' units stashed':'')+(s?.carrying?' · Story delivery in hand':''));
   row(a,'Supplies',C.lifestyle.medkits+' medkits · '+C.expansion.parts+' mechanical parts',[{label:'Use medkit',run:()=>h.heal(),disabled:C.lifestyle.medkits<=0||p.hp>=100}]);
   const w=section('Weapons');WEAPONS.forEach((weapon,i)=>{if(p.owned[i])row(w,weapon.name,p.weapon===i?'Equipped':'',[{label:'Equip',run:()=>h.equip(i),disabled:p.weapon===i}]);});
   if(s){const gear=section('Business perks');for(const id of s.upgrades)row(gear,FRONTS[id].upgrade,FRONTS[id].name);if(!s.upgrades.length)gear.append(el('p','','Upgrade your fronts to unlock better services and gear.'));}
  }else{
   const a=section('Settings');
   const quality=document.getElementById('quality') as HTMLSelectElement;
   const q=el('label','console-setting','Graphics');const selectQ=quality.cloneNode(true) as HTMLSelectElement;selectQ.removeAttribute('id');selectQ.value=quality.value;
   selectQ.onchange=()=>{quality.value=selectQ.value;quality.dispatchEvent(new Event('change'));};q.append(selectQ);a.append(q);
   row(a,'Sound',C.audio.muted?'Muted':'On',[{label:C.audio.muted?'Unmute':'Mute',run:()=>{C.audio.muted=!C.audio.muted;h.audio();}}]);
   const touchMode=document.getElementById('touchMode') as HTMLInputElement;
   row(a,'Touch controls',touchMode.checked?'Enabled':'Disabled',[{label:touchMode.checked?'Disable':'Enable',run:()=>{touchMode.checked=!touchMode.checked;touchMode.dispatchEvent(new Event('change'));}}]);
   row(a,'Save game','Progress is stored on this device.',[{label:'Save now',run:()=>h.save()},{label:'Backup / import',run:()=>{hide();h.legacyPause();}}]);
   const actions=section('Current activity');
   for(const id of ['exitInterior','businessTalk','stockroomKey','stockroomDoor','holdUp','driverCamera','checkpointRetry','stopReplay','paradeView','holdObjective']){
    const original=document.getElementById(id) as HTMLButtonElement|null;
    if(original&&!original.hidden)actions.append(btn(original.textContent||id,()=>{close();original.click();},'console-inline'));
   }
   links(section('More'),[['Accessibility & full settings','Settings'],['Replays','Polish & Replays'],['Leaderboard','Leaderboard']]);
  }
 }
 function select(tab:ConsoleTab){selected=tab;if(tab==='Map')center();render();}
 function open(tab:ConsoleTab='Map'){
  if(opened){select(tab);return;}
  if(!h.canOpen())return;
  opened=true;h.paused();overlay.hidden=false;document.body.classList.add('console-open');document.body.classList.remove('console-actions');
  mapStatus.textContent='Drag to pan · Pinch to zoom · Tap a pin or street';select(tab);
 }
 function hide(){opened=false;overlay.hidden=true;document.body.classList.remove('console-open');pointers.clear();start=null;}
 function close(){if(!opened)return;hide();h.resumed();}
 window.addEventListener('keydown',e=>{
  if(!opened)return;
  if(e.code==='Escape'||e.code==='KeyM'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)close();return;}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
   if((e.target as HTMLElement)?.matches('input,select,textarea'))return;
   const i=tabs.indexOf(selected);select(tabs[(i+(e.code==='ArrowRight'?1:tabs.length-1))%tabs.length]!);
  }
  if(!(e.target as HTMLElement)?.matches('input,select,textarea,button'))e.stopImmediatePropagation();
 },true);

 function project(node:HTMLElement,x:number,y:number,z:number,w:number,height:number){
  projected.set(x,y,z).project(camera);
  const visible=projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<1.05&&Math.abs(projected.y)<1.05;
  node.style.display=visible?'':'none';
  if(visible)node.style.transform='translate('+((projected.x+1)*w/2).toFixed(1)+'px,'+((1-projected.y)*height/2).toFixed(1)+'px)';
 }
 function renderMap(dt:number){
  if(!opened||selected!=='Map')return false;
  const r=map.getBoundingClientRect();if(r.width<2||r.height<2)return true;
  const k=1-Math.exp(-16*Math.max(.001,Math.min(dt,.1)));
  current.x+=(view.x-current.x)*k;current.z+=(view.z-current.z)*k;current.distance+=(view.distance-current.distance)*k;current.angle+=(view.angle-current.angle)*k;
  const p=aerialPosition(current);camera.position.set(p.x,p.y,p.z);camera.lookAt(current.x,0,current.z);
  camera.aspect=r.width/r.height;
  // Portrait screens need a wider vertical field to show a useful area.
  camera.fov=camera.aspect<1?68:50;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  h.beforeMap(current.x,current.z);
  const renderer=h.renderer,fog=h.scene.fog;
  let near=0,far=0;
  if(fog instanceof THREE.Fog){near=fog.near;far=fog.far;fog.near=1800;fog.far=2400;}
  const size=renderer.getSize(new THREE.Vector2());
  renderer.setScissorTest(true);
  const y=size.y-r.bottom;
  renderer.setViewport(r.left,y,r.width,r.height);renderer.setScissor(r.left,y,r.width,r.height);
  try{renderer.render(h.scene,camera);}
  finally{
   renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y);
   if(fog instanceof THREE.Fog){fog.near=near;fog.far=far;}
  }
  for(const m of markers)project(m.button,m.pin.x,3,m.pin.z,r.width,r.height);
  for(const l of labels)project(l.node,l.x,8,l.z,r.width,r.height);
  const player=h.player();project(you,player.x,2,player.z,r.width,r.height);
  const a=new THREE.Vector3(player.x,2,player.z).project(camera);
  const b=new THREE.Vector3(player.x+Math.sin(player.heading)*8,2,player.z+Math.cos(player.heading)*8).project(camera);
  const angle=Math.atan2((b.x-a.x)*r.width,-(b.y-a.y)*r.height);
  arrow.style.transform='rotate('+angle+'rad)';
  return true;
 }
 function updateHud(text:string,hintText:string,combat:boolean){
  const p=h.player();
  setText(cash,'$'+Math.floor(wallet(C)).toLocaleString());
  hpFill.style.width=Math.max(0,Math.min(100,p.hp))+'%';
  setText(heat,C.heat>0?'★'.repeat(Math.max(1,Math.ceil(C.heat/20))):'');
  setText(objective,text);objective.hidden=!text;
  setText(hint,hintText);hint.hidden=!hintText;
  document.body.classList.toggle('console-combat',combat);
 }
 return {open,close,hide,isOpen:()=>opened,mapOpen:()=>opened&&selected==='Map',renderMap,updateHud,say,tickDialogue(dt:number){if(dialogueTime>0){dialogueTime-=dt;if(dialogueTime<=0)hideDialogue();}},refresh(){if(opened)render();}};
}
