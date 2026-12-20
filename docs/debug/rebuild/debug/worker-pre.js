'use strict';
// No browser DOM, animation, real audio, or storage is reachable in this worker.
// Minimal presentation stubs permit the same 0.35 game script to execute.
const noop=()=>{},nodes=new Map(),mem=new Map();
const fakeCtx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:()=>({width:70})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const elem=id=>{
 if(nodes.has(id))return nodes.get(id);
 const s=new Set(),el={id,style:{setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]||''}},classList:{add(...xs){xs.forEach(x=>s.add(x))},remove(...xs){xs.forEach(x=>s.delete(x))},toggle(k,v){if(v===undefined)v=!s.has(k);v?s.add(k):s.delete(k);return v},contains:k=>s.has(k)},textContent:'',innerHTML:'',disabled:false,width:1,height:1,offsetWidth:120,offsetHeight:30,getContext:()=>fakeCtx,toDataURL:()=>'',getBoundingClientRect:()=>({width:393,height:852,left:0,top:0}),setAttribute:noop,addEventListener:noop,removeEventListener:noop,appendChild:noop,remove:noop,click:noop,setPointerCapture:noop,releasePointerCapture:noop,closest:()=>null,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},currentTime:0};
 nodes.set(id,el);return el;
};
const window={matchMedia:()=>({matches:false}),addEventListener:noop};
const document={getElementById:elem,querySelector:()=>elem('main'),createElement:elem,body:elem('body'),hidden:false,addEventListener:noop};
const localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0}};
const ResizeObserver=class{observe(){}};
const devicePixelRatio=1,requestAnimationFrame=noop;
