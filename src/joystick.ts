export function joystickVector(dx: number, dy: number, radius: number, deadzone = .12) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || radius <= 0) return { x: 0, y: 0, knobX: 0, knobY: 0 };
  const length = Math.hypot(dx, dy), amount = Math.min(1, length / radius);
  const strength = amount <= deadzone ? 0 : (amount - deadzone) / (1 - deadzone);
  const scale = length ? strength / length : 0;
  return { x: dx * scale, y: -dy * scale || 0, knobX: length ? dx / length * amount * radius : 0, knobY: length ? dy / length * amount * radius : 0 };
}
/** Pointer offsets are screen pixels; the knob transform is in unscaled local pixels. */
export function joystickPointer(dx:number,dy:number,renderedWidth:number,layoutWidth:number){
 if(renderedWidth<=0||layoutWidth<=0)return joystickVector(0,0,0);
 const scale=renderedWidth/layoutWidth;
 return joystickVector(dx/scale,dy/scale,layoutWidth*.32);
}
export function mountJoystick(element: HTMLElement, enabled: () => boolean) {
  const knob = element.querySelector<HTMLElement>('.joystick-knob')!;
  const value = { x: 0, y: 0 };
  let pointer: number | null = null;
  let pointerType='';
  let origin: {x:number;y:number} | null = null;
  const reset = () => {
    const previous=pointer;
    pointer = null; origin=null; value.x = value.y = 0;
    knob.style.transform = 'translate(-50%, -50%)';
    element.style.translate='';
    element.classList.remove('joystick-active');
    element.setAttribute('aria-valuetext','Centered');
    if(previous!==null)try{if(element.hasPointerCapture?.(previous))element.releasePointerCapture(previous);}catch{/* Already released by the browser. */}
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    if (!enabled()) { reset(); return; }
    if(e.cancelable)e.preventDefault();
    const rect = element.getBoundingClientRect();
    const layout=element.offsetWidth||rect.width;
    const scale=layout>0&&rect.width>0?rect.width/layout:1;
    let cx=origin?origin.x:rect.left+rect.width/2;
    let cy=origin?origin.y:rect.top+rect.height/2;
    // Let the base follow a thumb that travels beyond the stick, so reversing stays immediate.
    if(origin){
      const dx=e.clientX-cx,dy=e.clientY-cy,length=Math.hypot(dx,dy),limit=rect.width*.48;
      if(length>limit&&limit>0){
        cx=e.clientX-dx/length*limit;cy=e.clientY-dy/length*limit;
        origin={x:cx,y:cy};
        placeBase(cx,cy);
      }
    }
    const result = joystickPointer(e.clientX-cx,e.clientY-cy,rect.width,layout);
    value.x = result.x; value.y = result.y;
    knob.style.transform = 'translate(calc(-50% + '+result.knobX+'px), calc(-50% + '+result.knobY+'px))';
    element.setAttribute('aria-valuetext','Right '+result.x.toFixed(1)+', forward '+result.y.toFixed(1));
  };
  const placeBase=(x:number,y:number)=>{
    element.style.translate='';
    const rect=element.getBoundingClientRect();
    // Individual CSS translate is applied before the control-size scale.
    element.style.translate=(x-rect.left-rect.width/2)+'px '+(y-rect.top-rect.height/2)+'px';
  };
  const begin=(e:PointerEvent,floating=false)=>{
    if(!enabled())return false;
    if(e.pointerType==='mouse'&&e.button!==0)return false;
    // A new primary touch means no earlier touch of this type is still down.
    if(pointer!==null&&e.isPrimary)reset();
    if(pointer!==null)return false;
    if(e.cancelable)e.preventDefault();
    pointer=e.pointerId;pointerType=e.pointerType;
    try{element.setPointerCapture(e.pointerId);}catch{/* Window listeners still track this pointer. */}
    element.classList.add('joystick-active');
    if(floating){origin={x:e.clientX,y:e.clientY};placeBase(e.clientX,e.clientY);value.x=value.y=0;}
    else move(e);
    return true;
  };
  element.addEventListener('pointerdown',e=>{begin(e);});
  addEventListener('pointermove',move,{passive:false});
  const end=(e:PointerEvent)=>{if(e.pointerId===pointer)reset();};
  addEventListener('pointerup',end);
  addEventListener('pointercancel',end);
  element.addEventListener('lostpointercapture',end);
  const touchEnd=(e:TouchEvent)=>{if(pointer!==null&&pointerType==='touch'&&e.touches.length===0)reset();};
  addEventListener('touchend',touchEnd,{passive:true});
  addEventListener('touchcancel',touchEnd,{passive:true});
  for(const type of ['touchstart','touchmove'] as const)element.addEventListener(type,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
  addEventListener('blur',reset);addEventListener('orientationchange',reset);addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  return { value, reset, begin, get pointerId(){return pointer;} };
}
