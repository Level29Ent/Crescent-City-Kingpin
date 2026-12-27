export type AerialState={x:number;z:number;distance:number;angle:number};
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function aerialCenter(x:number,z:number):AerialState{return {x,z,distance:230,angle:-.25};}
export function panAerial(s:AerialState,dx:number,dy:number,height:number){
 const scale=2*s.distance*Math.tan(25*Math.PI/180)/Math.max(1,height);
 const c=Math.cos(s.angle),n=Math.sin(s.angle);
 s.x+=(-dx*c+dy*n*1.25)*scale;
 s.z+=(dx*n+dy*c*1.25)*scale;
 s.x=clamp(s.x,-238,238);s.z=clamp(s.z,-238,232);
}
export function zoomAerial(s:AerialState,factor:number){if(Number.isFinite(factor)&&factor>0)s.distance=clamp(s.distance*factor,65,850);}
export function aerialPosition(s:AerialState){
 const elevation=1.02;
 return {x:s.x+Math.sin(s.angle)*Math.cos(elevation)*s.distance,y:Math.sin(elevation)*s.distance,z:s.z+Math.cos(s.angle)*Math.cos(elevation)*s.distance};
}
