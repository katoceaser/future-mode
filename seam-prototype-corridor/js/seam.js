// The Seam: one fragment shader draws the band of light, folds the page snapshot
// back along it into a corridor we fly down, and keeps the seam's two lips alive at
// the viewport edges once we have arrived.
(function () {
  const FM = window.FM;

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  const FRAG = `
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform vec2 u_line;
uniform float u_dpr,u_time,u_hasTex,u_snap,u_z,u_open,u_cam,u_fov,u_blur,u_pulse,u_shade,u_flash,u_energy,u_lean,u_dark,u_dim,u_rest;

float hash(float n){return fract(sin(n)*43758.5453123);}
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  float n=i.x+i.y*57.0;
  return mix(mix(hash(n),hash(n+1.0),f.x),mix(hash(n+57.0),hash(n+58.0),f.x),f.y);
}
// Rows near the top and bottom open later, so the far seam opens as an almond
// and is a clean rectangle by the time it is fully open.
float lipAt(float v,float g){
  float delay=0.42*v*v;
  return clamp((g-delay)/(1.0-delay),0.0,1.0);
}
vec3 palette(float t,float dark){
  vec3 a=mix(vec3(0.10,0.46,1.00),vec3(0.44,0.86,1.00),dark);
  vec3 b=mix(vec3(0.49,0.30,1.00),vec3(0.73,0.62,1.00),dark);
  vec3 c=mix(vec3(0.00,0.62,0.56),vec3(0.49,0.96,0.85),dark);
  t=fract(t)*3.0;
  if(t<1.0)return mix(a,b,smoothstep(0.0,1.0,t));
  if(t<2.0)return mix(b,c,smoothstep(0.0,1.0,t-1.0));
  return mix(c,a,smoothstep(0.0,1.0,t-2.0));
}
void main(){
  vec2 size=u_res/u_dpr;
  vec2 px=vec2(gl_FragCoord.x,u_res.y-gl_FragCoord.y)/u_dpr;
  float halfW=size.x*0.5,halfH=size.y*0.5;
  float y01=px.y/size.y;
  float side=px.x<halfW?-1.0:1.0;
  float T=u_time;
  float hue=y01*0.85+T*0.025+(side>0.0?0.37:0.0);
  float current=0.62+0.38*vnoise(vec2(px.y*0.008-T*0.55,side*2.0+T*0.07));
  float lo=mix(-0.03,1.03,u_line.x),hi=mix(-0.03,1.03,u_line.y);
  float inLine=smoothstep(lo-0.012,lo+0.012,y01)*(1.0-smoothstep(hi-0.012,hi+0.012,y01));
  float excite=u_pulse+u_flash*0.8+u_energy*0.7+u_lean*0.6+u_blur*5.0;

  vec3 rgb=vec3(0.0);
  float a=0.0,I=0.0,core=0.0,veil=0.0,dk=u_dark;

  if(u_rest<0.5){
    // ---- The crossing. Units are half page-widths. The camera sits at depth u_cam
    // looking down +z; the page starts flat at depth 1. Each half is a wall hinged at
    // the screen edge whose inner edge (the seam) recedes to depth 1+u_z and, once the
    // seam opens, moves out to u_open. The future page is the far plane behind it.
    float B=halfH/halfW;
    float ax=abs(px.x-halfW)/halfW;
    float yy=(px.y-halfH)/halfW;
    float c=u_cam,z=u_z;
    float F=u_fov;
    if(c<1.0)F=min(F,1.0/max(1.0-c,0.001));
    float tf=max(1.0+z-c,0.001);
    float Yf=yy*F*tf;
    float o=lipAt(min(abs(Yf)/B,1.0),u_open);
    float s=(1.0-ax*F*(1.0-c))/max(ax*F*z+1.0-o,0.00001);
    float tw=1.0-c+s*z;
    float Yw=yy*F*tw;
    float deep=smoothstep(0.15,1.5,z);
    bool hole=s>1.0&&abs(Yf)<=B;
    bool wall=s<=1.0&&s>=0.0&&tw>0.0&&abs(Yw)<=B;

    if(wall){
      float u=1.0-s;
      vec3 col;
      if(u_hasTex>0.5){
        // Motion blur along the direction of travel; jittered so it reads as blur.
        // It fades out as the walls flatten, so the page is crisp the moment it is a page again.
        float jitter=hash(dot(gl_FragCoord.xy,vec2(12.9898,78.233)));
        float blur=u_blur*smoothstep(0.05,1.2,z);
        vec3 acc=vec3(0.0),ws=vec3(0.0);
        for(int i=0;i<16;i++){
          float t=(float(i)+jitter)/16.0;
          float ui=clamp(u+(t-0.5)*blur,0.0,1.0);
          vec3 w=vec3(0.25+t,1.0-abs(t-0.5),1.25-t);
          acc+=texture2D(u_tex,vec2(0.5+side*0.5*ui,0.5+0.5*Yw/B)).rgb*w;ws+=w;
        }
        col=acc/ws;
      }else{
        col=mix(vec3(1.0),vec3(0.051,0.067,0.09),u_dark)*(0.9+0.1*vnoise(vec2(u*60.0,Yw*40.0)));
      }
      float lit=exp(-u*(1.0+z)*0.8);
      col*=1.0-u_shade*mix(0.20,0.42,u_dark)*(1.0-0.75*lit);
      col*=mix(1.0,0.4+0.6*smoothstep(-0.1,0.45,tw),deep);
      // Light from the far end spills a little way down the walls.
      col=mix(col,mix(vec3(1.0),palette(hue,1.0),0.45),lit*deep*mix(0.45,0.30,u_dark)*(0.35+0.65*u_open));
      col+=palette(hue,1.0)*smoothstep(0.965,1.0,abs(Yw)/B)*deep*mix(0.28,0.45,u_dark);
      rgb=col;
      a=u_hasTex>0.5?u_snap:u_snap*smoothstep(0.02,0.5,z);
    }else if(!hole){
      // Above and below the walls: dark, with faint rays streaming from the far light.
      vec2 p=vec2((px.x-halfW)/halfW,yy);
      float r=length(p)+0.0001,ang=atan(p.y,p.x);
      float rays=pow(vnoise(vec2(ang*42.0,3.1)),5.0);
      float flow=smoothstep(0.4,1.0,vnoise(vec2(ang*42.0+9.0,log(r)*3.2-c*1.3)));
      rgb=mix(vec3(0.012,0.02,0.05),vec3(0.035,0.06,0.13),exp(-r*2.4));
      rgb+=palette(ang*0.16+0.2,1.0)*rays*flow*(0.08+0.6*r)*deep;
      a=u_snap;
      dk=1.0;
    }

    // The seam's lips: the inner edges of the two walls. One line while shut.
    float xe=o/(tf*F),he=B/(tf*F);
    float dist=length(vec2(abs(ax-xe),max(abs(yy)-he,0.0)))*halfW;
    float farK=0.35+0.65/tf;
    core=exp(-dist*dist/1.445);
    float halo=exp(-dist/((9.0+30.0*u_pulse+22.0*u_flash+70.0*u_blur)*farK));
    float drawing=smoothstep(0.0,0.05,u_line.y)*(1.0-smoothstep(0.93,1.0,u_line.y));
    float tip=drawing*exp(-pow((y01-hi)*size.y/26.0,2.0))*exp(-dist/9.0);
    float wave=u_pulse*exp(-pow((abs(y01-0.27)-(1.0-u_pulse)*0.8)/0.07,2.0))*(1.0-deep);
    I=(core+halo*0.55*current+wave*halo*1.2)*inLine+tip*1.6;
    // Top and bottom of the far frame, fading out as we arrive.
    I+=exp(-pow((abs(yy)-he)*halfW,2.0)/2.0)*step(ax,xe)*0.3*(1.0-smoothstep(0.8,1.0,xe));
    // The year gate, halfway down the corridor.
    float tg=1.0+0.5*z-c;
    if(tg>0.02&&z>1.0){
      float xg=(1.0-0.5*(1.0-u_open))/(tg*F),hg=B/(tg*F);
      float dg=abs(max(ax-xg,abs(yy)-hg))*halfW;
      float near=min(xg,1.5),wd=0.6+1.6*near;
      I+=0.9*(exp(-dg*dg/(2.0*wd*wd))+0.35*exp(-dg/(6.0+26.0*near)))*smoothstep(0.08,0.4,xg)*(1.0-smoothstep(1.15,1.6,xg))*smoothstep(1.0,2.5,z);
    }
    // A horizontal flare through the far light, as an anamorphic lens would give.
    I+=exp(-abs(yy)*halfW/(1.5+5.0*u_pulse))*exp(-ax/(0.18+0.55*u_pulse+0.25*u_flash))*(0.55*u_flash+0.9*u_pulse)*deep;
    // Far away the future is mostly light; it resolves into a page as it nears.
    if(hole)veil=clamp(u_flash*(0.25+0.75*(1.0-smoothstep(0.2,0.9,1.0/(tf*F)))),0.0,1.0);
    rgb*=1.0-0.38*deep*smoothstep(0.55,1.25,length(vec2(ax,yy/B)));
    rgb+=(hash(dot(gl_FragCoord.xy,vec2(39.3468,11.135))+T)-0.5)*0.014*deep*a;
  }else{
    // ---- At rest: the two lips live just inside the left and right edges.
    float e=abs(px.x-halfW)-(halfW-2.0-u_lean*(7.0+3.0*sin(px.y*0.012+T*1.7+side)));
    float dist=abs(e);
    core=exp(-dist*dist/1.445);
    float halo=exp(-dist/(5.0+30.0*u_pulse+9.0*u_energy+6.0*u_lean));
    I=(core+halo*0.55*current)*(0.72+0.28*current);
    float q=-e,strands=0.0;
    for(int k=0;k<2;k++){
      float fk=float(k);
      float ph=T*(0.16+0.03*fk)+fk*2.1+(side>0.0?1.7:0.0);
      float env=exp(-pow((y01-(0.5+0.42*sin(ph)))/0.26,2.0));
      float sx=3.0+2.5*fk+env*(4.5+3.0*sin(px.y*0.011-T*0.65+fk*2.0)+1.6*sin(px.y*0.027+T*0.4+side));
      float sdv=abs(q-sx);
      strands+=env*(exp(-sdv*sdv/0.98)*0.75+exp(-sdv/5.0)*0.2);
      vec2 g=vec2(q-(6.0+4.0*sin(T*0.4+fk*1.3+side)),(y01-(0.5+0.46*sin(T*0.055+fk*2.6+side*0.8)))*size.y);
      strands+=pow(0.5+0.5*sin(T*0.9+fk*3.0+side),3.0)*exp(-dot(g,g)/7.0)*0.9;
    }
    I+=strands*(0.85+u_energy*0.9+u_lean*0.5);
  }
  I*=u_dim;

  vec3 pc=palette(hue,dk);
  rgb=mix(vec3(1.0),palette(hue,1.0),0.32)*veil+rgb*a*(1.0-veil);
  a=veil+a*(1.0-veil);
  // On a light page the glow has to tint; on a dark one it can simply add.
  float occ=clamp(I*mix(0.9,0.22,dk),0.0,1.0);
  rgb=pc*occ+rgb*(1.0-occ);
  a=occ+a*(1.0-occ);
  rgb+=pc*I*mix(0.10,0.85,dk);
  float hot=clamp(core*inLine*(0.55+0.45*min(excite,1.5)),0.0,1.0)*u_dim*mix(mix(1.0,0.2,u_rest),mix(1.0,0.6,u_rest),dk);
  rgb=vec3(hot)+rgb*(1.0-hot);
  a=hot+a*(1.0-hot);
  gl_FragColor=vec4(min(rgb,vec3(1.0)),min(a,1.0));
}`;

  const FLOATS = ['snap', 'z', 'open', 'cam', 'fov', 'blur', 'pulse', 'shade', 'flash', 'energy', 'lean', 'dim', 'rest'];

  FM.createSeam = function (canvas, sizeFrom) {
    const U = {line0: 0, line1: 0, z: 0, open: 0, cam: 0, fov: 1, blur: 0, pulse: 0, shade: 0, snap: 0, flash: 0, energy: 0, lean: 0, dim: 1, rest: 0};
    const names = ['tex', 'res', 'line', 'dpr', 'time', 'hasTex', 'dark'].concat(FLOATS);
    const loc = {};
    let gl = null, texture = null, hasTex = false, mipmaps = false, request = 0, running = false, lost = false;
    let width = 0, height = 0, dpr = 1, dark = false, still = false, clock = 0, previous = 0, lastDraw = 0;
    const api = {U, onLost: null, onFrame: null};

    function init() {
      const options = {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance'};
      // WebGL 2 allows mipmaps on a viewport-sized texture, which keeps the far walls calm.
      gl = canvas.getContext('webgl2', options);
      mipmaps = Boolean(gl);
      if (!gl) gl = canvas.getContext('webgl', options);
      if (!gl) return false;
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
      };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      for (const name of names) loc[name] = gl.getUniformLocation(program, 'u_' + name);
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.uniform1i(loc.tex, 0);
      // Draw one pixel now so the GPU finishes compiling before the first crossing, not during it.
      gl.viewport(0, 0, 1, 1);
      gl.uniform2f(loc.res, 1, 1);
      gl.uniform1f(loc.dpr, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }
    try { init(); } catch (error) { console.warn('Seam shader unavailable:', error.message); gl = null; }

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      lost = true;
      api.onLost?.();
    });

    function resize() {
      width = sizeFrom.clientWidth;
      height = sizeFrom.clientHeight;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      dpr = Math.min(devicePixelRatio || 1, 2);
      if (width * height * dpr * dpr > 2600000) dpr = Math.sqrt(2600000 / (width * height));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    }

    const resting = () => U.rest === 1 && U.snap === 0 && U.flash === 0 && U.pulse === 0;
    function draw() {
      if (!gl || lost) return;
      const w = canvas.width, h = canvas.height;
      gl.uniform2f(loc.res, w, h);
      gl.uniform2f(loc.line, U.line0, U.line1);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.time, clock);
      gl.uniform1f(loc.hasTex, hasTex ? 1 : 0);
      gl.uniform1f(loc.dark, dark ? 1 : 0);
      for (const name of FLOATS) gl.uniform1f(loc[name], U[name]);
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (resting()) {
        // Only the two edge strips carry light at rest; skip the rest of the page.
        const strip = Math.min(w, Math.ceil(48 * dpr));
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, 0, strip, h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.scissor(w - strip, 0, strip, h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    function tick(now) {
      if (!running) return;
      request = requestAnimationFrame(tick);
      if (document.hidden) { previous = now; return; }
      // The resting light is slow; thirty frames a second is plenty for it.
      if (resting() && now - lastDraw < 32) return;
      if (!still) clock += Math.min((now - previous) / 1000, 0.05);
      previous = now;
      lastDraw = now;
      api.onFrame?.(now);
      draw();
    }

    Object.assign(api, {
      get available() { return Boolean(gl) && !lost; },
      get size() { return {width, height}; },
      resize() { resize(); if (!running) draw(); },
      start() {
        if (running) return;
        running = true;
        resize();
        canvas.hidden = false;
        previous = lastDraw = performance.now();
        request = requestAnimationFrame(tick);
      },
      stop() {
        running = false;
        cancelAnimationFrame(request);
        canvas.hidden = true;
      },
      // Draw one frame without a running loop (Motion off, reduced motion).
      renderOnce() { resize(); canvas.hidden = false; draw(); },
      setTexture(source) {
        if (!gl || lost) return false;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        if (mipmaps) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        hasTex = true;
        return true;
      },
      dropTexture() {
        if (!gl || lost || !hasTex) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        hasTex = false;
      },
      // Run the crossing shader once on a few pixels, so first-use costs are paid ahead of time.
      warm() {
        if (!gl || lost || running) return;
        const saved = {...U};
        Object.assign(U, {rest: 0, snap: 1, z: 2, open: 1, cam: 0.5, fov: 1.2, blur: 0.05});
        const w = canvas.width, h = canvas.height;
        canvas.width = canvas.height = 8;
        draw();
        canvas.width = w;
        canvas.height = h;
        Object.assign(U, saved);
      },
      setDark(value) { dark = value; if (!running && !canvas.hidden) draw(); },
      setStill(value) { still = value; }
    });
    return api;
  };

  // Rasterise the visible part of a scrolling page to a canvas. This stands in for
  // chrome.tabs.captureVisibleTab, which the extension uses for the same purpose.
  FM.snapshot = async function (scroller, cssText) {
    const width = scroller.clientWidth, height = scroller.clientHeight;
    const page = scroller.firstElementChild;
    const clone = page.cloneNode(true);
    const live = page.querySelectorAll('input,textarea');
    clone.querySelectorAll('input,textarea').forEach((field, i) => {
      if (field.tagName === 'TEXTAREA') field.textContent = live[i].value;
      else field.setAttribute('value', live[i].value);
    });
    const holder = document.createElement('div');
    holder.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;background:${getComputedStyle(page).backgroundColor}`;
    const shift = document.createElement('div');
    shift.style.cssText = `position:absolute;left:0;top:${-scroller.scrollTop}px;width:${width}px`;
    const style = document.createElement('style');
    style.textContent = cssText;
    shift.append(clone);
    holder.append(style, shift);
    const xml = new XMLSerializer().serializeToString(holder);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject x="0" y="0" width="100%" height="100%">${xml}</foreignObject></svg>`;
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await image.decode();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
})();
