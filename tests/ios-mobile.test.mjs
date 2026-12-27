import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('game code never requires the iPhone-unavailable pointer lock exit API',()=>{
 for(const name of fs.readdirSync(new URL('../src/',import.meta.url))){
  if(!name.endsWith('.ts'))continue;
  const source=read('src/'+name);
  assert.doesNotMatch(source,/document\.exitPointerLock\s*\(/,name);
 }
});

function joystickFixture(){
 const listeners=new Map();
 const target=name=>({
  addEventListener(type,fn){const key=name+':'+type;if(!listeners.has(key))listeners.set(key,[]);listeners.get(key).push(fn);},
 });
 const win=target('window'),doc=target('document'),base=target('element');
 const knob={style:{}};
 const element=Object.assign(base,{
  style:{},offsetWidth:140,
  classList:{add(){},remove(){}},
  querySelector(){return knob;},
  setAttribute(){},
  getBoundingClientRect(){return {left:10,top:600,width:140,height:140};},
  setPointerCapture(){throw new Error('capture unavailable');},
 });
 doc.hidden=false;
 const context={window:win,document:doc,addEventListener:win.addEventListener,exports:{}};
 const code=ts.transpileModule(read('src/joystick.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,context);
 let enabled=true;
 const stick=context.exports.mountJoystick(element,()=>enabled);
 const fire=(name,type,data={})=>{for(const fn of listeners.get(name+':'+type)??[])fn({pointerType:'touch',button:0,isPrimary:false,cancelable:false,preventDefault(){},...data});};
 return {stick,fire,element,setEnabled:v=>enabled=v};
}

test('touch joystick works without pointer capture and ignores other fingers',()=>{
 const {stick,fire}=joystickFixture();
 fire('element','pointerdown',{pointerId:1,clientX:80,clientY:670,isPrimary:true});
 fire('window','pointermove',{pointerId:1,clientX:80,clientY:620});
 assert.equal(stick.value.x,0);assert.equal(stick.value.y,1);
 fire('element','pointerdown',{pointerId:2,clientX:120,clientY:670});
 fire('window','pointermove',{pointerId:2,clientX:140,clientY:670});
 fire('window','pointerup',{pointerId:2});
 assert.equal(stick.value.y,1);
 fire('window','pointerup',{pointerId:1});
 assert.equal(stick.value.x,0);assert.equal(stick.value.y,0);
});

test('floating joystick starts neutral, cancels cleanly and respects paused menus',()=>{
 const {stick,fire,setEnabled}=joystickFixture();
 assert.equal(stick.begin({pointerId:3,pointerType:'touch',clientX:100,clientY:550,isPrimary:true,cancelable:false},true),true);
 assert.equal(stick.value.x,0);assert.equal(stick.value.y,0);
 fire('window','pointermove',{pointerId:3,clientX:140,clientY:550});
 assert.ok(stick.value.x>0);
 fire('window','pointercancel',{pointerId:3});
 assert.equal(stick.value.x,0);
 setEnabled(false);
 fire('element','pointerdown',{pointerId:4,clientX:80,clientY:620,isPrimary:true});
 assert.equal(stick.value.y,0);
});

test('closing the initial character screen and the native iOS root controller are wired correctly',()=>{
 const main=read('src/main.ts');
 assert.match(main,/if\(needsCharacter&&!introActive\)\{needsCharacter=false;startPlaying\(\);saveGame\(\);return;\}/);
 assert.match(read('ios/App/App/SceneDelegate.swift'),/rootViewController = CrescentBridgeViewController\(\)/);
});
