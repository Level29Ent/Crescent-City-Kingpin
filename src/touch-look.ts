export const MIN_PITCH=-.85;
export const MAX_PITCH=.4;
export function touchZone(x:number,width:number,leftHanded=false):'move'|'look'{
 const left=x<width*.5;
 return (leftHanded?!left:left)?'move':'look';
}
export function damp(current:number,target:number,rate:number,dt:number):number{
 if(!Number.isFinite(dt)||dt<=0)return current;
 return current+(target-current)*(1-Math.exp(-rate*Math.min(dt,.05)));
}
/** Analog response: precise near the center, full speed at the rim. */
export function analogResponse(value:number):number{
 if(!Number.isFinite(value))return 0;
 const a=Math.min(1,Math.abs(value));
 return Math.sign(value)*(a*(.65+.35*a));
}
export function createTouchLook(){
 let lookTouchId:number|null=null,lastX=0,lastY=0,pendingYaw=0,pendingPitch=0,idle=10;
 const output={yaw:0,pitch:0};
 return {
  get lookTouchId(){return lookTouchId;},
  get active(){return lookTouchId!==null||idle<.8;},
  begin(id:number,x:number,y:number,moveTouchId:number|null=null){
   if(id===moveTouchId||!Number.isFinite(x)||!Number.isFinite(y))return false;
   if(lookTouchId!==null)return false;
   lookTouchId=id;lastX=x;lastY=y;idle=0;return true;
  },
  move(id:number,x:number,y:number,sensitivity=1,invert=false,aiming=false){
   if(lookTouchId===null||id!==lookTouchId||!Number.isFinite(x)||!Number.isFinite(y))return false;
   const dx=x-lastX,dy=y-lastY;lastX=x;lastY=y;
   // Ignore corrupted jumps while retaining the new position as the next origin.
   if(Math.abs(dx)>400||Math.abs(dy)>400)return false;
   const s=(Number.isFinite(sensitivity)?sensitivity:1)*(aiming?.65:1);
   pendingYaw-=dx*.0042*s;
   pendingPitch-=dy*.0032*s*(invert?-1:1);
   pendingYaw=Math.max(-Math.PI,Math.min(Math.PI,pendingYaw));
   pendingPitch=Math.max(-1.3,Math.min(1.3,pendingPitch));
   idle=0;return true;
  },
  end(id:number){if(lookTouchId!==id)return false;lookTouchId=null;return true;},
  cancel(){lookTouchId=null;pendingYaw=pendingPitch=0;},
  consume(dt:number){
   const step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0;
   idle+=step;
   const alpha=1-Math.exp(-24*step);
   output.yaw=pendingYaw*alpha;output.pitch=pendingPitch*alpha;
   pendingYaw-=output.yaw;pendingPitch-=output.pitch;
   if(Math.abs(pendingYaw)<.00001){output.yaw+=pendingYaw;pendingYaw=0;}
   if(Math.abs(pendingPitch)<.00001){output.pitch+=pendingPitch;pendingPitch=0;}
   return output;
  }
 };
}
