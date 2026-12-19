// v0h (CN-23 / p0 stage 10): ordered hook lists instead of nested
//   f=(o=>function(){...o()...})(f)
// wrappers. hookify(name, core) installs a runner; hookWrap(name, id, factory)
// is a drop-in for that pattern (factory is o=>function(...){...}).
// Hooks are appended in assemble order, so the last registered is outermost —
// the same execution order as the old wrap chain. before / after / replace
// are also available. The composed function is rebuilt on each add so a tick
// is one call, not a walk of the list.
const _HK=Object.create(null);
function _hkCompose(rec){
  let fn=rec.core;
  for(const h of rec.hooks){
    if(h.kind==='before'){const inner=fn,g=h.fn;fn=function(){g.apply(this,arguments);return inner.apply(this,arguments);};}
    else if(h.kind==='after'){const inner=fn,g=h.fn;fn=function(){const r=inner.apply(this,arguments);const r2=g.call(this,r,...arguments);return r2===undefined?r:r2;};}
    else if(h.kind==='replace'){fn=h.fn;}
    else fn=h.factory(fn);
  }
  rec.composed=fn;
}
function hookify(name,core){
  if(_HK[name])return _HK[name].runner;
  const rec={name,core,hooks:[],composed:core};
  rec.runner=function(){return rec.composed.apply(this,arguments);};
  rec.runner._hook=name;
  _HK[name]=rec;
  return rec.runner;
}
function hookWrap(name,id,factory){
  const rec=_HK[name];
  if(!rec)throw new Error('hookWrap: '+name+' is not hookify()d');
  rec.hooks.push({id:id,kind:'around',factory:factory});
  _hkCompose(rec);
  return rec.runner;
}
function hookAdd(name,id,fn,opts){
  opts=opts||{};
  const rec=_HK[name];
  if(!rec)throw new Error('hookAdd: '+name+' is not hookify()d');
  const kind=opts.phase||opts.kind||'around';
  const h={id:id,kind:kind};
  if(kind==='around')h.factory=fn;
  else h.fn=fn;
  if(opts.order!=null)h.order=+opts.order;
  rec.hooks.push(h);
  if(rec.hooks.some(x=>x.order!=null)){
    rec.hooks.forEach((x,i)=>{if(x.order==null)x.order=i;});
    rec.hooks.sort((a,b)=>(a.order-b.order)||0);
  }
  _hkCompose(rec);
  return rec.runner;
}
function hookBefore(name,id,fn,opts){return hookAdd(name,id,fn,Object.assign({},opts,{phase:'before'}));}
function hookAfter(name,id,fn,opts){return hookAdd(name,id,fn,Object.assign({},opts,{phase:'after'}));}
function hookReplace(name,id,fn,opts){return hookAdd(name,id,fn,Object.assign({},opts,{phase:'replace'}));}
function hookDump(){
  const o={};
  for(const n of Object.keys(_HK)){
    const rec=_HK[n];
    o[n]=rec.hooks.map((h,i)=>({i:i,id:h.id,kind:h.kind,order:h.order}));
  }
  return o;
}
window.PTA=window.PTA||{};
PTA.hooks={add:hookAdd,wrap:hookWrap,before:hookBefore,after:hookAfter,replace:hookReplace,dump:hookDump,
  get(name){return _HK[name]?_HK[name].hooks.map((h,i)=>({i:i,id:h.id,kind:h.kind})):null;},
  names(){return Object.keys(_HK);},
  _raw:_HK};
// cores defined in build_v1 (assembled before this file) are hookify'd here so _HK is initialized
if(typeof updateAudio==='function')updateAudio=hookify('updateAudio',updateAudio);
