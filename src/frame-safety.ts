export const MAX_FRAME_DT=.05;
/** Ignore invalid clocks and cap pauses, background tabs and GC stalls. */
export function clampDelta(dt:number,max=MAX_FRAME_DT):number{
 return Number.isFinite(dt)&&dt>0?Math.min(dt,max):0;
}
/** A single scheduled animation loop that survives transient update/render errors. */
export function createFrameLoop(
 step:()=>void,
 schedule:(callback:()=>void)=>number,
 recover:(error:unknown)=>void=()=>{}
){
 let running=false,pending=false,errors=0;
 const tick=()=>{
  pending=false;
  if(!running)return;
  try{step();}
  catch(error){errors++;try{recover(error);}catch{/* Recovery must not stop the loop. */}}
  finally{if(running&&!pending){pending=true;schedule(tick);}}
 };
 return {
  start(){if(running)return;running=true;pending=true;schedule(tick);},
  stop(){running=false;},
  get errors(){return errors;}
 };
}
/** Coalesce bursts of automatic saves; explicit and lifecycle saves flush immediately. */
export function createSaveCoalescer(flush:()=>void,delay=750){
 let timer:ReturnType<typeof setTimeout>|null=null;
 return {
  request(){if(timer===null)timer=setTimeout(()=>{timer=null;flush();},delay);},
  cancel(){if(timer!==null){clearTimeout(timer);timer=null;}},
  get pending(){return timer!==null;}
 };
}
/** When every finger has left the screen, no touch control may remain held. */
export function installTouchRecovery(target:EventTarget,doc:Document,release:()=>void){
 const ended=(event:Event)=>{
  const touches=(event as TouchEvent).touches;
  if(touches&&touches.length===0)release();
 };
 target.addEventListener('touchend',ended,{passive:true});
 target.addEventListener('touchcancel',ended,{passive:true});
 target.addEventListener('pagehide',release);
 target.addEventListener('pageshow',release);
 doc.addEventListener('gesturestart',release);
 doc.addEventListener('gestureend',release);
 return ()=>{
  target.removeEventListener('touchend',ended);target.removeEventListener('touchcancel',ended);
  target.removeEventListener('pagehide',release);target.removeEventListener('pageshow',release);
  doc.removeEventListener('gesturestart',release);doc.removeEventListener('gestureend',release);
 };
}
