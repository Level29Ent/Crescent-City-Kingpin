// iOS 15.0–15.3 is supported by the native app but predates structuredClone.
if(typeof globalThis.structuredClone!=='function'){
 const clone=(value:any,seen=new WeakMap<object,any>()):any=>{
  if(value===null||typeof value!=='object')return value;
  if(seen.has(value))return seen.get(value);
  if(value instanceof Date)return new Date(value.getTime());
  if(value instanceof Map){const out=new Map();seen.set(value,out);for(const [k,v]of value)out.set(clone(k,seen),clone(v,seen));return out;}
  if(value instanceof Set){const out=new Set();seen.set(value,out);for(const v of value)out.add(clone(v,seen));return out;}
  if(Array.isArray(value)){const out:any[]=[];seen.set(value,out);for(const v of value)out.push(clone(v,seen));return out;}
  const out:Record<string,any>={};seen.set(value,out);
  for(const key of Object.keys(value))out[key]=clone(value[key],seen);
  return out;
 };
 Object.defineProperty(globalThis,'structuredClone',{value:(value:unknown)=>clone(value),writable:true,configurable:true});
}
