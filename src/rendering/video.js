// --- WebGL 2 world pass -----------------------------------------------------
// Draw from the existing generated art. Keep z-order even on an atlas rollover.
// WebGL and the HUD each own a canvas. No pixel reads or full-frame uploads.
const video=(()=>{
  const url=new URLSearchParams(location.search);
  const get=(k,opts,d)=>{let v=url.get(k);try{v=v||localStorage.getItem('pta_'+k);}catch(e){}return opts.includes(v)?v:d;};
  let requested=get('renderer',['auto','webgl2','webgpu','canvas'],'auto');
  let detail=get('quality',['auto','standard','enhanced'],'auto');
  let meter=get('perf',['0','1'],'0')==='1';
  let surface,gl,batch,failed='',lost=false,active=false,software=false;
  const stats={mode:'Canvas 2D',reason:'',batches:0,sprites:0,uploads:0,quads:0,fps:0,p95:0,scale:1,ms:0};
  const ATLAS=2048, MAX=4096;
  const vertex='#version 300 es\n'+
    'layout(location=0) in vec2 pos;layout(location=1) in vec2 uv;layout(location=2) in vec4 tint;\n'+
    'uniform vec2 px;out vec2 tc;out vec4 color;\n'+
    'void main(){gl_Position=vec4(pos*px+vec2(-1.,1.),0.,1.);tc=uv;color=tint;}';
  // Premultiplied atlas samples. A negative U selects solid ink. The breaker
  // uses a single narrow strip, evaluated on the original stepped pixel grid.
  const foam='#version 300 es\n'+[
    'precision highp float;',
    'uniform sampler2D art;uniform float time;in vec2 tc;in vec4 color;out vec4 pixel;',
    'void main(){',
    ' float t=time,x=tc.x+128.,y=floor(tc.y/3.)*3.;',
    ' vec4 c=vec4(0.);',
    ' for(int j=0;j<3;j++){',
    '  float k=float(j),p=fract(t*.23+k/3.),d=x-(1.-p)*84.-5.*cos(y*.033+k*11.)-sin(y*.12+t)*2.;',
    '  float w=.48+.52*cos(y*.077+k*2.)+.19*sin(y*.34);',
    '  if(w>.12&&d>=0.&&d<max(2.5,8.*w+1.)){',
    '   float a=(d<2.5?.48:.14)*w*sin(p*3.14159);',
    '   c=mix(c,vec4(j==1?vec3(.65,.96,.98):vec3(.53,.93,.98),1.),a);}',
    ' }',
    ' y=floor(tc.y/2.)*2.;',
    ' float r=9.+7.*sin(t*1.38+y*.045+2.*sin(y*.011))+1.3*sin(y*.32+t*2.)+1.1*cos(y*.19-t);',
    ' float u=x+r,b=fract(sin(mod(y,512.)*.73)*237.41),w=5.+2.*sin(t*1.6+y*.16)+b*2.;',
    ' if(u>=0.&&x<4.)c=mix(c,vec4(.7,.93,.93,1.),.52);',
    ' if(u>=0.&&u<w)c=mix(c,vec4(.82,.996,.988,1.),.75);',
    ' if(u>=0.&&u<b*1.8+.75)c=mix(c,vec4(1.),.93);',
    ' if((abs(u-w-b*4.-.8)<.8&&tc.y-y<1.3)||(b>.58&&abs(u-w-9.*b-4.*sin(y*.07+t)-1.)<1.))c=mix(c,vec4(.93,1.,1.,1.),.66);',
    ' pixel=c;}'
  ].join('\n');
  const fragment='#version 300 es\n'+
    'precision highp float;uniform sampler2D art;in vec2 tc;in vec4 color;out vec4 pixel;'+
    'void main(){pixel=tc.x<0.?color:texture(art,tc/vec2(textureSize(art,0)))*color.a;}';
  function compile(type,src){
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'Shader compilation failed');
    return sh;
  }
  const ink=new Map(),white=[1,1,1,1];
  function rgba(s){
    let col=ink.get(s);if(col)return col;
    if(s[0]==='#'){
      let h=s.slice(1);if(h.length<=4)h=h.replace(/./g,'$&$&');
      col=[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,h.length===8?parseInt(h.slice(6),16)/255:1];
    }else{
      const v=s.slice(s.indexOf('(')+1,-1).split(',').map(Number);
      col=[v[0]/255,v[1]/255,v[2]/255,v[3]??1];
    }
    if(ink.size>512)ink.clear();ink.set(s,col);return col;
  }
  const labels=new Map(),measure=document.createElement('canvas').getContext('2d');
  // Optional WebGPU backend. Geometry, ordering, atlas allocation, colours
  // and animations are shared with the WebGL 2 path.
  let ultra=null,ultraError='',loading=false,visible=null;
  const wgsl=`
    struct Varying {
      @builtin(position) pos: vec4f,
      @location(0) uv: vec2f,
      @location(1) tint: vec4f,
    }
    @group(0) @binding(0) var<uniform> params: vec4f;
    @group(0) @binding(1) var art: texture_2d<f32>;
    @vertex fn vs(@location(0) xy: vec2f, @location(1) uv: vec2f, @location(2) tint: vec4f)-> Varying {
      var v: Varying;
      v.pos=vec4f(xy*params.xy+vec2f(-1.,1.),0.,1.);v.uv=uv;v.tint=tint;return v;
    }
    @fragment fn fs(v: Varying)-> @location(0) vec4f {
      if(v.uv.x>=0.){return textureLoad(art,vec2i(v.uv),0)*v.tint.a;}
      if(v.uv.x> -2.){return v.tint;}
      let t=params.z;
      let x=v.uv.x+128.;
      var y=floor(v.uv.y/3.)*3.;
      var c=vec4f(0.);
      for(var j=0;j<3;j++){
        let k=f32(j);let p=fract(t*.23+k/3.);
        let d=x-(1.-p)*84.-5.*cos(y*.033+k*11.)-sin(y*.12+t)*2.;
        let w=.48+.52*cos(y*.077+k*2.)+.19*sin(y*.34);
        if(w>.12 && d>=0. && d<max(2.5,8.*w+1.)){
          let a=select(.14,.48,d<2.5)*w*sin(p*3.14159);
          c=mix(c,select(vec4f(.53,.93,.98,1.),vec4f(.65,.96,.98,1.),j==1),a);
        }
      }
      y=floor(v.uv.y/2.)*2.;
      let r=9.+7.*sin(t*1.38+y*.045+2.*sin(y*.011))+1.3*sin(y*.32+t*2.)+1.1*cos(y*.19-t);
      let u=x+r;let b=fract(sin((y%512.)*.73)*237.41);let w=5.+2.*sin(t*1.6+y*.16)+b*2.;
      if(u>=0. && x<4.){c=mix(c,vec4f(.7,.93,.93,1.),.52);}
      if(u>=0. && u<w){c=mix(c,vec4f(.82,.996,.988,1.),.75);}
      if(u>=0. && u<b*1.8+.75){c=mix(c,vec4f(1.),.93);}
      if((abs(u-w-b*4.-.8)<.8 && v.uv.y-y<1.3)||(b>.58 && abs(u-w-9.*b-4.*sin(y*.07+t)-1.)<1.)){
        c=mix(c,vec4f(.93,1.,1.,1.),.66);
      }
      return c;
    }`;
  function dropUltra(message){
    ultraError=String(message||'WebGPU unavailable');stats.reason=ultraError;
    if(ultra){
      const old=ultra;ultra=null;
      if(visible===old.canvas)show(false);
      old.canvas.remove();old.device.destroy();
    }
  }
  async function prepareUltra(){
    if(loading||ultra||ultraError)return;
    loading=true;
    let device,canvas;
    try{
      const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
      if(!adapter)throw Error('WebGPU unavailable');
      if(adapter.info?.isFallbackAdapter)throw Error('Software WebGPU');
      device=await adapter.requestDevice();canvas=document.createElement('canvas');
      const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
      const usage=GPUBufferUsage;
      const buffer=(size,u)=>device.createBuffer({size,usage:u|usage.COPY_DST});
      const vertices=buffer(MAX*128,usage.VERTEX),indices=buffer(MAX*12,usage.INDEX),params=buffer(16,usage.UNIFORM);
      const makeAtlas=height=>device.createTexture({size:[ATLAS,height],format:'rgba8unorm',
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST});
      device.queue.writeBuffer(indices,0,quadIndices());
      const module=device.createShaderModule({code:wgsl});
      const blend={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'};
      const pipeline=await device.createRenderPipelineAsync({
        layout:'auto',vertex:{module,entryPoint:'vs',buffers:[{arrayStride:32,attributes:[
          {shaderLocation:0,format:'float32x2',offset:0},{shaderLocation:1,format:'float32x2',offset:8},
          {shaderLocation:2,format:'float32x4',offset:16}]}]},
        fragment:{module,entryPoint:'fs',targets:[{format,blend:{color:blend,alpha:blend}}]}
      });
      const bindAtlas=atlas=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
        {binding:0,resource:{buffer:params}},{binding:1,resource:atlas.createView()}]});
      let atlas=makeAtlas(ATLAS),group=bindAtlas(atlas);
      canvas.id='pta-ultra';canvas.style.display='none';mount(canvas);
      context.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});
      const engine={canvas,device,
        begin(){
          if(canvas.width!==LW||canvas.height!==LH){canvas.width=LW;canvas.height=LH;}
          device.queue.writeBuffer(params,0,new Float32Array([2/LW,-2/LH,gtime,0]));
          this.view=context.getCurrentTexture().createView();this.clear=true;
        },
        grow(height){
          if(device.limits.maxTextureDimension2D<height)return false;
          const old=atlas;
          atlas=makeAtlas(height);group=bindAtlas(atlas);
          old.destroy();
          return true;
        },
        upload(img,x,y){
          device.queue.copyExternalImageToTexture({source:img},{texture:atlas,origin:[x,y],premultipliedAlpha:true},[img.width,img.height]);
        },
        flush(data,n){
          device.queue.writeBuffer(vertices,0,data,0,n*32);
          const encoder=device.createCommandEncoder();
          const pass=encoder.beginRenderPass({colorAttachments:[{view:this.view,loadOp:this.clear?'clear':'load',
            storeOp:'store',clearValue:[.039,.039,.047,1]}]});
          pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.setIndexBuffer(indices,'uint16');
          pass.setVertexBuffer(0,vertices);pass.drawIndexed(n*6);pass.end();device.queue.submit([encoder.finish()]);
          this.clear=false;
        }
      };
      engine.batch=new WorldBatch(engine);ultra=engine;
      const stop=e=>{if(ultra===engine)dropUltra(e.message||'WebGPU device lost');};
      device.lost.then(stop);device.addEventListener('uncapturederror',e=>stop(e.error));
    }catch(e){canvas?.remove();device?.destroy();dropUltra(e.message);}
    finally{loading=false;}
  }
  function quadIndices(){
    const indices=new Uint16Array(MAX*6);
    for(let n=0;n<MAX;n++){const j=n*4;indices.set([j,j+1,j+2,j,j+2,j+3],n*6);}
    return indices;
  }
  // Geometry below the street furniture and rooftops. Cutaways, lighting,
  // interface text and menus are drawn over this pass with Canvas 2D.
  class WorldBatch {
    constructor(engine=null){
      this.engine=engine;this.data=new Float32Array(MAX*4*8);this.count=0;
      this.height=ATLAS;this.resetAtlas();this.stack=[];this.paths=[];
      if(engine)return;
      const link=fs=>{
        const p=gl.createProgram();
        for(const s of [compile(gl.VERTEX_SHADER,vertex),compile(gl.FRAGMENT_SHADER,fs)]){gl.attachShader(p,s);gl.deleteShader(s);}
        gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Shader link failed');
        return {p,px:gl.getUniformLocation(p,'px'),time:gl.getUniformLocation(p,'time')};
      };
      this.program=link(fragment);this.surf=link(foam);
      gl.useProgram(this.program.p);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.STREAM_DRAW);
      for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?4:2,gl.FLOAT,false,32,8*i);}
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,quadIndices(),gl.STATIC_DRAW);
      if(!this.allocate(ATLAS))throw Error('Cannot allocate sprite atlas');
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
      if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot allocate sprite atlas');
    }
    allocate(height){
      if(this.engine)return this.engine.grow(height);
      if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<height)return false;
      const texture=gl.createTexture();
      if(!texture)return false;
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,ATLAS,height);
      for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.NEAREST);
      if(gl.getError()!==gl.NO_ERROR){
        gl.deleteTexture(texture);gl.bindTexture(gl.TEXTURE_2D,this.texture||null);
        return false;
      }
      if(this.texture)gl.deleteTexture(this.texture);
      this.texture=texture;
      return true;
    }
    ensureTerrain(count){
      // A 2048 square holds 64 chunks with no space left for sprites. Grow
      // once, only for wide views. Keep normal rollover on smaller GPUs.
      if(this.triedGrowth||count*CHP*CHP<=ATLAS*ATLAS*.75)return;
      this.triedGrowth=true;
      this.flush();
      if(this.allocate(2*ATLAS)){
        this.height=2*ATLAS;
        this.resetAtlas();
      }
    }
    resetAtlas(){this.sources=new WeakMap();this.rows=new Map();this.top=0;}
    begin(){
      if(this.engine)this.engine.begin();
      else{
        if(surface.width!==LW||surface.height!==LH){surface.width=LW;surface.height=LH;}
        gl.viewport(0,0,LW,LH);gl.uniform2f(this.program.px,2/LW,-2/LH);
        gl.clearColor(.039,.039,.047,1);gl.clear(gl.COLOR_BUFFER_BIT);
      }
      this.setTransform(1,0,0,1,0,0);this.stack.length=this.count=0;
      this.globalAlpha=1;this.lineWidth=1;this.fillStyle=this.strokeStyle='#000';this.dash=null;
      this.textAlign='start';this.textBaseline='alphabetic';this.font='10px sans-serif';
      this.beginPath();
    }
    flush(){
      if(!this.count)return;
      if(this.engine)this.engine.flush(this.data,this.count);
      else{
        gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data,0,this.count*32);
        gl.drawElements(gl.TRIANGLES,this.count*6,gl.UNSIGNED_SHORT,0);
      }
      stats.quads+=this.count;stats.batches++;this.count=0;
    }
    sprite(img){
      let at=this.sources.get(img);if(at)return at;
      const w=img.width,h=img.height,r=Math.ceil(h/32)*32;
      if(w>ATLAS||r>ATLAS)throw Error('Oversized sprite');
      let shelf=this.rows.get(r);
      if(!shelf||shelf.x+w>ATLAS){
        if(this.top+r>this.height){this.flush();this.resetAtlas();}
        shelf={x:0,y:this.top};this.rows.set(r,shelf);this.top+=r;
      }
      at={x:shelf.x,y:shelf.y};shelf.x+=w;
      if(this.engine)this.engine.upload(img,at.x,at.y);
      else gl.texSubImage2D(gl.TEXTURE_2D,0,at.x,at.y,gl.RGBA,gl.UNSIGNED_BYTE,img);
      this.sources.set(img,at);stats.uploads++;return at;
    }
    // One interleaved stream. The last vertex repeats for a triangle.
    point(i,x,y,u,v,col,alpha){
      const d=this.data,a=col[3]*alpha;
      d[i]=this.a*x+this.c*y+this.e;d[i+1]=this.b*x+this.d*y+this.f;d[i+2]=u;d[i+3]=v;
      d[i+4]=col[0]*a;d[i+5]=col[1]*a;d[i+6]=col[2]*a;d[i+7]=a;
    }
    quad(x,y,w,h,col,u=-1,v=0,U=-1,V=0){
      if(this.count===MAX)this.flush();const i=this.count++*32,k=this.globalAlpha;
      this.point(i,x,y,u,v,col,k);this.point(i+8,x+w,y,U,v,col,k);
      this.point(i+16,x+w,y+h,U,V,col,k);this.point(i+24,x,y+h,u,V,col,k);
    }
    drawImage(img,x,y,w,h,dx,dy,dw,dh){
      const at=this.sprite(img);stats.sprites++;
      if(dx===undefined){dx=x;dy=y;dw=w??img.width;dh=h??img.height;x=y=0;w=img.width;h=img.height;}
      this.quad(dx,dy,dw,dh,white,at.x+x+.001,at.y+y+.001,at.x+x+w-.001,at.y+y+h-.001);
    }
    breaker(x,lo,hi){
      if(this.engine){this.quad(x-24,lo,124,hi-lo,white,-152,lo,-28,hi);return;}
      this.flush();gl.useProgram(this.surf.p);
      gl.uniform2f(this.surf.px,2/LW,-2/LH);gl.uniform1f(this.surf.time,gtime);
      this.quad(x-24,lo,124,hi-lo,white,-152,lo,-28,hi);this.flush();
      gl.useProgram(this.program.p);
    }
    setTransform(a,b,c,d,e,f){this.a=a;this.b=b;this.c=c;this.d=d;this.e=e;this.f=f;}
    translate(x,y){this.e+=x*this.a+y*this.c;this.f+=x*this.b+y*this.d;}
    scale(x,y){this.a*=x;this.b*=x;this.c*=y;this.d*=y;}
    rotate(t){const c=Math.cos(t),s=Math.sin(t);this.transform(c,s,-s,c,0,0);}
    transform(a,b,c,d,e,f){
      this.translate(e,f);
      this.setTransform(this.a*a+this.c*b,this.b*a+this.d*b,this.a*c+this.c*d,this.b*c+this.d*d,this.e,this.f);
    }
    save(){this.stack.push([this.a,this.b,this.c,this.d,this.e,this.f,this.globalAlpha,this.fillStyle,this.strokeStyle,this.lineWidth,this.textAlign,this.textBaseline,this.font,this.dash]);}
    restore(){if(this.stack.length)[this.a,this.b,this.c,this.d,this.e,this.f,this.globalAlpha,this.fillStyle,this.strokeStyle,this.lineWidth,this.textAlign,this.textBaseline,this.font,this.dash]=this.stack.pop();}
    fillRect(x,y,w,h){this.quad(x,y,w,h,rgba(this.fillStyle));}
    strokeRect(x,y,w,h){
      const c=rgba(this.strokeStyle),a=this.lineWidth,b=a*.5;
      this.quad(x-b,y-b,w+a,a,c);this.quad(x-b,y+h-b,w+a,a,c);this.quad(x-b,y+b,a,h-a,c);this.quad(x+w-b,y+b,a,h-a,c);
    }
    beginPath(){this.paths.length=0;this.path=null;}
    moveTo(x,y){this.paths.push(this.path=[x,y]);}
    lineTo(x,y){if(this.path)this.path.push(x,y);else this.moveTo(x,y);}
    closePath(){const a=this.path;if(a)this.lineTo(a[0],a[1]);}
    rect(x,y,w,h){this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.closePath();}
    quadraticCurveTo(cx,cy,x,y){
      const p=this.path,i=p.length;
      this.lineTo((p[i-2]+cx*2+x)*.25,(p[i-1]+cy*2+y)*.25);this.lineTo(x,y);
    }
    arc(x,y,r,s,t,ccw){this.ellipse(x,y,r,r,0,s,t,ccw);}
    ellipse(x,y,w,h,r,s,t,ccw){
      let d=t-s;if(ccw&&d>0)d-=TAU;if(!ccw&&d<0)d+=TAU;
      const n=Math.max(3,Math.ceil(Math.abs(d)*Math.min(6,Math.sqrt(Math.max(w,h))))),co=Math.cos(r),si=Math.sin(r);
      for(let i=0;i<=n;i++){
        const a=s+d*i/n,u=w*Math.cos(a),v=h*Math.sin(a),X=x+u*co-v*si,Y=y+u*si+v*co;
        if(!i)this.moveTo(X,Y);else this.lineTo(X,Y);
      }
    }
    setLineDash(d){this.dash=d.length?d:null;}
    stroke(){
      const c=rgba(this.strokeStyle),w=this.lineWidth*.5,k=this.globalAlpha;
      for(const p of this.paths)for(let j=2;j<p.length;j+=2){
        const x=p[j-2],y=p[j-1],dx=p[j]-x,dy=p[j+1]-y,l=Math.sqrt(dx*dx+dy*dy);
        if(l<.001)continue;
        const a=w*dy/l,b=-w*dx/l,D=this.dash;
        for(let h=0;h<l;h+=D?D[0]+D[1]:l){
          const f=h/l,t=D?Math.min(1,(h+D[0])/l):1;
          if(this.count===MAX)this.flush();const i=this.count++*32;
          this.point(i,x+dx*f+a,y+dy*f+b,-1,0,c,k);this.point(i+8,x+dx*t+a,y+dy*t+b,-1,0,c,k);
          this.point(i+16,x+dx*t-a,y+dy*t-b,-1,0,c,k);this.point(i+24,x+dx*f-a,y+dy*f-b,-1,0,c,k);
        }
      }
    }
    // Surveillance cones fade from the origin to the obstructed outer edge.
    createRadialGradient(x,y,r,X,Y,R){return {x,y,R,addColorStop(i,c){this[i]=rgba(c);}};}
    fill(){
      const gr=typeof this.fillStyle==='object'?this.fillStyle:null,col=gr?gr[0]:rgba(this.fillStyle),k=this.globalAlpha;
      for(const a of this.paths){
        for(let j=2;j+3<a.length;j+=4){
          if(this.count===MAX)this.flush();const i=this.count++*32;
          this.point(i,a[0],a[1],-1,0,col,k);
          for(let m=0;m<3;m++){
            const n=Math.min(a.length-2,j+2*m),x=a[n],y=a[n+1];
            const fade=gr?1-(1-gr[1][3]/col[3])*Math.min(1,Math.hypot(x-gr.x,y-gr.y)/gr.R):1;
            this.point(i+8+m*8,x,y,-1,0,col,k*fade);
          }
        }
      }
    }
    measureText(t){measure.font=this.font;return measure.measureText(t);}
    label(t,x,y,stroke){
      const c=stroke?this.strokeStyle:this.fillStyle,key=[t,this.font,this.textBaseline,stroke,c,this.lineWidth].join('|');
      let img=labels.get(key);
      if(!img){
        img=document.createElement('canvas');img.width=Math.ceil(this.measureText(t).width*3)+18;img.height=84;
        const q=img.getContext('2d');q.scale(3,3);q.font=this.font;q.textBaseline=this.textBaseline;q.lineWidth=this.lineWidth;
        q.fillStyle=q.strokeStyle=c;q[stroke?'strokeText':'fillText'](t,3,16);
        if(labels.size>=64)labels.delete(labels.keys().next().value);labels.set(key,img);
      }
      const w=img.width/3;
      this.drawImage(img,x-(this.textAlign==='center'?w*.5:3),y-16,w,28);
    }
    fillText(t,x,y){this.label(t,x,y,false);}
    strokeText(t,x,y){this.label(t,x,y,true);}
  }

  // The world has its own pixel grid. The HUD and the touch hit targets always
  // use the full viewport. Let the compositor scale both world layers together.
  function mount(c){
    c.style.pointerEvents='none';c.setAttribute('aria-hidden','true');cv.parentNode.insertBefore(c,buf.parentNode?buf:cv);
  }
  function show(layer){
    if(visible===layer)return;
    if(visible)visible.style.display='none';
    visible=layer;active=!!layer;
    if(active){layer.style.display='block';if(!buf.parentNode)mount(buf);}
    if(buf.parentNode)buf.style.display=active?'block':'none';
  }
  function fail(reason){
    failed=stats.reason=String(reason?.message||reason);batch=null;
    stats.mode='Canvas 2D';show(false);
  }
  function init(){
    if(!surface){
      surface=document.createElement('canvas');surface.id='pta-world';surface.style.display='none';mount(surface);
      surface.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;fail('Context lost');});
      surface.addEventListener('webglcontextrestored',()=>{lost=false;failed='';gl=null;software=false;});
    }
    try{
      gl=surface.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:requested==='auto'});
      if(!gl){fail('WebGL 2 unavailable');return;}
      const dbg=gl.getExtension('WEBGL_debug_renderer_info');
      software=!!dbg&&/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
      if(software&&requested!=='webgl2'){fail('Software GPU');return;}
      batch=new WorldBatch();stats.reason='';
    }catch(e){fail(e);}
  }
  function start(){
    stats.batches=stats.sprites=stats.uploads=stats.quads=0;
    if(requested==='webgpu'&&!ultra)prepareUltra();
    if((requested==='webgl2'||requested==='auto'||(requested==='webgpu'&&ultraError))&&!failed&&!lost&&!batch){
      try{init();}catch(e){fail(e);}
    }
    const useUltra=requested==='webgpu'&&ultra;
    const useGL=batch&&!lost&&requested!=='canvas'&&(!software||requested==='webgl2');
    const backend=useUltra?ultra.batch:useGL?batch:null;
    show(useUltra?ultra.canvas:useGL?surface:false);
    stats.mode=useUltra?'WebGPU':useGL?'WebGL 2':'Canvas 2D';
    stats.reason=useUltra?'':requested==='webgpu'?ultraError:requested==='auto'&&software?'Software GPU':failed;
    if(backend){
      ctx.clearRect(0,0,W,H);front.setTransform(1,0,0,1,0,0);front.clearRect(0,0,LW,LH);
      backend.begin();
    }
    return backend||front;
  }
  function finish(){
    g.flush();
    // Dawn and dusk use destination-dependent multiply. Flatten only for
    // those passes, preserving the exact established tint and neon blend.
    if(!interior&&DN.on&&(DN.warm>.01||DN.dark>=.02))front.drawImage(visible,0,0);
  }
  function present(){
    if(active||g===ctx)return;
    ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(buf,0,0,LW*PIX,LH*PIX);
  }
  function renderScene(){
    if(state==='title'&&!interior){show(false);return;}
    const paint=interior?drawInterior:renderWorld;
    try{
      g=start();
      // A 1:1 Canvas world can paint directly into the screen. Isolate
      // its transform and paint state from the HUD that follows it.
      if(!active&&PIX===1){
        ctx.save();g=ctx;
        try{paint();}finally{ctx.restore();}
      }else paint();
    }catch(e){
      if(!active)throw e;
      if(ultra&&visible===ultra.canvas)dropUltra(e.message);else fail(e);
      g=front;paint();
    }finally{g=front;}
  }
  function endBase(){
    if(active){finish();g=front;setWorld(0);}
  }
  // A swimming sheet grows as new poses are visited. Each finished cell
  // is immutable and uploaded only once, even if other cells change.
  const cells=new WeakMap();
  function cell(img,x,y,w,h){
    let slots=cells.get(img);if(!slots)cells.set(img,slots=new Map());
    const k=y*img.width+x;let s=slots.get(k);
    if(!s){
      s=document.createElement('canvas');s.width=w;s.height=h;
      s.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h);slots.set(k,s);
    }
    return s;
  }
  // A shelf, register or stage used to issue hundreds of tiny fills per frame.
  // Cache each fixture separately, invalidating on state/animation changes.
  const fixtures=new WeakMap(),pads=new Map();
  function fixture(q){
    if(PROP3.has(q.kind)){drawProp(q);return;}
    const r=interior,phase=q.kind==='stage'?Math.floor(gtime*3)%6:r.type==='laundry'?Math.floor(gtime*6)%8:0;
    const key=[q.kind,q.w,q.h,q.c,q.open,q.gone].join('/');
    let record=fixtures.get(q);
    if(!record||record.key!==key){record={key,phases:[]};fixtures.set(q,record);}
    let rec=record.phases[phase];
    if(!rec){
      const pad=24,c=document.createElement('canvas');
      c.width=(q.w+2*pad)*2;c.height=(q.h+2*pad)*2;
      const before=g;g=c.getContext('2d');
      try{g.setTransform(2,0,0,2,2*(pad-q.x),2*(pad-q.y));drawProp(q);}
      finally{g=before;}
      rec=record.phases[phase]={c,pad};
    }
    const {c,pad}=rec;g.drawImage(c,q.x-pad,q.y-pad,c.width/2,c.height/2);
  }
  function parking(color){
    let tile=pads.get(color);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=76;
      const q=tile.getContext('2d');q.scale(2,2);q.translate(19,19);
      q.strokeStyle=color;q.globalAlpha=.4;q.lineWidth=3;q.beginPath();
      for(let i=-40;i<=40;i+=10){q.moveTo(i-20,-20);q.lineTo(i+20,20);}
      q.stroke();q.globalAlpha=1;q.lineWidth=2;q.strokeRect(-18,-18,36,36);
      pads.set(color,tile);
    }
    g.drawImage(tile,-19,-19,38,38);
  }
  // Keep the simulation at 60 Hz. When the display is faster, interpolate
  // only while painting, with exact restoration before input or the next tick.
  const poses=new WeakMap(),painted=[];
  let smooth=false,epoch=0,prevS=0,prevTime=0,scene,seat,prevTick=-1;
  function capture(){
    if(!smooth||state!=='play'||simHold||phone.open||menu||fade||NET.role==='client'||MP.act||MP.view){prevTick=-1;return;}
    prevTick=simTicks;prevS=S;prevTime=gtime;scene=interior;seat=player.inCar;epoch++;
    function take(o){
      let v=poses.get(o);
      if(!v){v={};poses.set(o,v);}
      v.x=o.x;v.y=o.y;v.a=o.a;v.stamp=epoch;
    }
    take(cam);for(const o of players)take(o);
    if(interior){for(const o of interior.npcs)take(o);}
    else{for(const a of [cars,peds,bullets,parts])for(const o of a)take(o);}
  }
  function draw(){
    if(!smooth||prevTick!==simTicks-1||simHold||scene!==interior||seat!==player.inCar||
       state!=='play'||fade||phone.open||menu||gtime<=prevTime||prevTick<0||MP.view)return render();
    const t=clamp(1-simAcc/SIM_STEP,0,1),scale=S,now=gtime;
    function mix(o){
      const v=poses.get(o);if(!v||v.stamp!==epoch||v.live||Math.abs(o.x-v.x)+Math.abs(o.y-v.y)>48)return;
      v.live=o;painted.push(v);v.X=o.x;v.Y=o.y;v.A=o.a;
      o.x+=(v.x-o.x)*t;o.y+=(v.y-o.y)*t;
      if(Number.isFinite(v.a)&&Number.isFinite(o.a)){
        const da=v.a-o.a;o.a+=(da-TAU*Math.round(da/TAU))*t;
      }
    }
    try{
      mix(cam);for(const o of players)mix(o);
      if(interior){for(const o of interior.npcs)mix(o);}
      else{for(const a of [cars,peds,bullets,parts])for(const o of a)mix(o);}
      S+=(prevS-S)*t;gtime+=(prevTime-gtime)*t;
      render();
    }finally{
      for(const v of painted){const o=v.live;o.x=v.X;o.y=v.Y;if(v.A!==undefined)o.a=v.A;v.live=null;}
      painted.length=0;S=scale;gtime=now;
    }
  }
  let extra=0,elapsed=0,slow=0,fast=0,warm=2,readout=null;
  // Probe native resolution after sustained 60 Hz delivery. If full detail
  // immediately overloads the device, back off before the next probe.
  let probing=0,retry=0,cooldown=0;
  const intervals=[];
  function grid(h,hi){
    const v=hi?Math.max(1,Math.round(h/(detail==='enhanced'?700:600))):Math.max(2,Math.round(h/330));
    return v+(hi&&detail==='auto'&&h/v>410?extra:0);
  }
  function refresh(){
    const zoom=S/baseS();resize();S=baseS()*zoom;
    slow=fast=elapsed=0;warm=2;intervals.length=0;prevTick=-1;
  }
  function sample(dt){
    if(!Number.isFinite(dt)||dt<=0||dt>1||document.hidden){intervals.length=0;elapsed=0;warm=2;return;}
    if(state==='title'){if(readout)readout.hidden=true;smooth=false;return;}
    if((!meter||menu||phone.open)&&readout)readout.hidden=true;
    elapsed+=dt;intervals.push(dt*1000);
    if(elapsed<.6)return;
    const hz=intervals.length/elapsed;
    stats.fps=Math.round(hz);stats.ms=elapsed*1000/intervals.length;
    stats.p95=intervals.sort((a,b)=>a-b)[Math.ceil(intervals.length*.95)-1];
    stats.width=LW;stats.height=LH;stats.scale=PIX;
    smooth=hz>78||(smooth&&hz>68);stats.smooth=smooth;
    intervals.length=0;elapsed=0;
    if(meter&&!phone.open&&!menu){
      if(!readout){
        readout=document.createElement('output');readout.id='pta-perf';
        readout.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + clamp(39px,7.5vh,90px));z-index:4;text-align:center;color:#b9ffee;background:#051526ef;border:1px solid #336069;border-radius:5px;padding:3px 8px;white-space:nowrap;pointer-events:none;font:bold clamp(9px,1.2vw,13px) monospace';
        document.body.appendChild(readout);
      }
      readout.hidden=false;
      readout.textContent=stats.fps+' FPS  ·  '+stats.ms.toFixed(1)+' ms  ·  '+stats.mode+'  ·  '+LW+'×'+LH;
    }
    if(detail!=='auto'||!HIRES||simHold||state!=='play'||phone.open||menu||interior||fade){slow=fast=0;return;}
    if(warm>0){warm--;return;}
    if(cooldown>0)cooldown--;
    slow=hz<53?slow+1:0;
    fast=extra&&!cooldown&&hz>=58&&stats.p95<=18.5?fast+1:0;
    if(slow>=(probing?2:3)&&!extra&&LH>410){
      if(probing){retry=Math.min(200,retry?retry*2:50);cooldown=retry;}
      probing=0;extra=1;refresh();
    }else if(fast>=20){
      extra=0;probing=8;refresh();
    }else if(probing&&!--probing)retry=0;
  }
  function set(name,value){
    if(name==='renderer'&&['auto','webgl2','webgpu','canvas'].includes(value)){
      requested=value;failed=stats.reason='';if(requested==='webgpu')ultraError='';
    }else if(name==='quality'&&['auto','standard','enhanced'].includes(value)){detail=value;extra=probing=retry=cooldown=0;refresh();}
    else if(name==='perf')meter=value==='1';
    else return;
    try{localStorage.setItem('pta_'+name,value);}catch(e){}
  }
  function settings(v){
    const option=(k,label,current,values)=>({label,right:current.toUpperCase(),act:()=>set(k,values[(values.indexOf(current)+1)%values.length])});
    v.items.push(option('renderer','Renderer',requested,['auto','webgl2','webgpu','canvas']),
      option('quality','Resolution',detail,['auto','standard','enhanced']),
      {label:'FPS meter',right:meter?'ON':'OFF',act:()=>set('perf',meter?'0':'1')});
  }

// Optional browser benchmark. One fixed update per presented test frame,
// independent of wall time. Each pass follows the same input trace. The
// regular game always uses simAdvance(), including on high refresh displays.
function drivingTrial(){
  const sheet=document.createElement('section');
  sheet.id='pta-trial';
  const style=document.createElement('style');
  style.textContent=[
    '#pta-trial{position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;z-index:50;background:linear-gradient(transparent 40%,#030a1adb);font:14px/1.45 system-ui;color:#e8f4ff;pointer-events:auto}',
    '#pta-trial article{box-sizing:border-box;width:min(450px,93vw);margin:0 0 max(12px,env(safe-area-inset-bottom));padding:14px 18px;background:#0a1526f7;border:1px solid #36506f;border-radius:12px;box-shadow:0 8px 40px #0007}',
    '#pta-trial b{font:700 12px monospace;color:#65e8dd;letter-spacing:1px}#pta-trial strong{display:block;font-size:clamp(17px,4vw,23px);margin:4px 0 6px;color:white}',
    '#pta-trial small{display:block;font-size:12px;color:#b8cde0;margin:7px 0}#pta-trial progress{accent-color:#ffcb52;width:100%;height:8px}',
    '#pta-trial table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;text-align:right}#pta-trial th{font-size:12px;color:#b8cde0;font-weight:500}#pta-trial td{padding:5px 0;border-top:1px solid #253447;font-weight:650}#pta-trial tr>*:first-child{text-align:left}',
    '#pta-trial a,#pta-trial button{border:0;font:700 14px system-ui;display:inline-block;border-radius:6px;background:#ffce5e;color:#131c26;padding:9px 17px;text-decoration:none;cursor:pointer}#pta-trial button{background:#263b54;color:white;margin-left:8px}',
    '#pta-trial.done{align-items:center;background:#030b19a1;overflow:auto}#pta-trial.done article{max-height:92dvh;overflow:auto;touch-action:pan-y;margin:0}'
  ].join('');
  document.head.append(style);document.body.append(sheet);
  const card=document.createElement('article');sheet.append(card);
  const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;card.append(e);return e;};
  const title='PTA  /  DRIVING TEST';
  const timings=[],results=[],warmup=60,count=180;
  let pass=0,i=0,previous=0,car,bar,caption,done=false,reason='';
  const w=W,h=H;
  function finish(){
    done=true;sheet.classList.add('done');card.replaceChildren();
    add('b',title+'  ·  '+BUILD_ID);
    add('strong',reason?'Run interrupted':'Frame timing');
    if(reason)add('small',reason);
    if(results.length){
      const table=add('table','');
      const row=(items,tag)=>{const tr=table.insertRow();for(const t of items){const td=document.createElement(tag);td.textContent=t;tr.append(td);}};
      row(['Renderer','FPS','P95 frame'],'th');
      for(const r of results)row([r.name,r.fps?r.fps.toFixed(1):'Unavailable',r.p95?r.p95.toFixed(1)+' ms':'—'],'td');
      add('small',LW+' × '+LH+' world pixels  ·  '+count+' measured frames per pass');
      add('small','Higher FPS is better. P95 shows how long the slower frames took. Lower is better. Your display can limit both scores.');
      if(software)add('small','This browser uses software WebGL. Auto selects Canvas 2D here.');
    }
    const game=new URL(location.href);game.search='?perf=1';
    add('a','Play with FPS').href=game.href;
    add('button','Run again').onclick=()=>location.reload();
  }
  // Start the second pass in a clean JS realm. This clears traffic, timers,
  // JIT state and art caches that otherwise survive "new game".
  const token='ptaTrial'+BUILD_ID;
  if(history.state?.[token]){
    const prev=history.state[token];
    history.replaceState(prev.restore,'');
    if(prev.w===w&&prev.h===h&&Date.now()-prev.at<60000){
      results.push(prev.row);pass=1;
    }
  }
  function start(){
    requested=pass?'webgl2':'canvas';failed=stats.reason='';detail='standard';meter=false;extra=0;
    HIRES=true;resize();_simSeed=2781;releaseAllInput();startGame(true);
    car=cars.find(c=>c.type==='sport'&&!c.driver&&!c.boat);
    if(!car){reason='Missing test vehicle.';finish();return;}
    window.__game.dbg.enterCar(car);window.__game.dbg.tp(car.x,car.y);player.x=car.x;player.y=car.y;
    i=0;previous=0;timings.length=0;
    card.replaceChildren();add('b',title+'  ·  '+(pass+1)+' / 2');
    caption=add('strong',(pass?'WebGL 2':'Canvas 2D')+'  ·  Warm-up');
    bar=add('progress','');bar.max=warmup+count;bar.value=0;
    add('small','Automatic drive  ·  Keep this tab visible and the screen in the same orientation.');
  }
  function step(now){
    if(done)return;
    if(document.hidden||W!==w||H!==h||state!=='play'||player.inCar!==car||phone.open||menu||fade){
      reason='Keep the tab visible, with a steady window size and no input during the drive.';finish();return;
    }
    if(i>warmup)timings.push(now-previous);
    if(i>=warmup+count){
      const fps=1000*count/timings.reduce((a,b)=>a+b,0);
      results.push({name:pass?'WebGL 2':'Canvas 2D',fps,p95:timings.sort((a,b)=>a-b)[Math.ceil(count*.95)-1]});
      if(pass===1){finish();return;}
      try{
        history.replaceState({[token]:{w,h,row:results[0],at:Date.now(),restore:history.state}},'');
        location.reload();return;
      }catch(e){
        reason='The browser cannot reload the route for the second pass.';finish();return;
      }
    }
    keys.KeyW=KB.phys.KeyW=true;
    window.__game.tick(1,true);
    if(pass&&!active){results.push({name:'WebGL 2'});finish();return;}
    if(i===warmup)caption.textContent=stats.mode+'  ·  Measuring';
    previous=now;i++;if(i%12===0)bar.value=i;
    requestAnimationFrame(step);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!done){reason='The drive stopped when the tab was hidden.';finish();}
  });
  start();if(!done)requestAnimationFrame(step);
}

  const testing=url.get('bench')==='1'&&!['host','join','p2','mp2host','mp2client','bot'].some(k=>url.has(k));
  return {stats,grid,testing,drivingTrial,renderScene,endBase,cell,fixture,parking,present,capture,draw,sample,settings,set,
    get renderer(){return requested;},get quality(){return detail;},get meter(){return meter;}};
})();

addEventListener('resize',resize); resize();
