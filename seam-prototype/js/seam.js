// The Seam: one fragment shader draws the band of light, bends the page snapshot
// around it, opens it like an eye, and keeps its two lips alive at the viewport edges.
(function () {
  const FM = window.FM;

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  const FRAG = `
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform vec2 u_line;
uniform float u_dpr,u_time,u_hasTex,u_snap,u_pinch,u_streak,u_gap,u_pulse,u_shade,u_flash,u_energy,u_lean,u_dark,u_dim;

float hash(float n){return fract(sin(n)*43758.5453123);}
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  float n=i.x+i.y*57.0;
  return mix(mix(hash(n),hash(n+1.0),f.x),mix(hash(n+57.0),hash(n+58.0),f.x),f.y);
}
// Rows near the top and bottom open later, so the gap is almond-shaped mid-flight
// and straight again once the lips reach the edges.
float lipAt(float v,float g){
  float delay=0.42*v*v;
  return clamp((g-delay)/(1.0-delay),0.0,1.2);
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
  float halfW=size.x*0.5;
  float y01=px.y/size.y;
  float v=abs(2.0*y01-1.0);
  float side=px.x<halfW?-1.0:1.0;
  float d=abs(px.x-halfW);
  float T=u_time;
  float rest=smoothstep(0.97,1.0,u_gap)*(1.0-u_snap);
  float span=halfW-2.0;
  float gy=lipAt(v,u_gap);
  float L=gy*span-rest*u_lean*(7.0+3.0*sin(px.y*0.012+T*1.7+side));
  float gy2=lipAt(abs(2.0*(y01+0.003)-1.0),u_gap);
  float slope=(gy2-gy)*span/(0.003*size.y);
  float e=d-L;
  float dist=abs(e)/sqrt(1.0+slope*slope);
  float open=smoothstep(0.0,3.0,L);

  vec3 rgb=vec3(0.0);
  float a=0.0;

  // The present page: pinched toward the seam, then pushed aside by its lips.
  if(u_snap>0.001&&u_hasTex>0.5&&e>=0.0){
    float F=max(110.0,size.x*0.17);
    float Fp=max(90.0,size.x*0.11);
    float sd=d-L*exp(-e/F)+u_pinch*0.55*e*exp(-e/Fp);
    // Smear toward the seam: strong beside it, and only at full speed does the
    // whole page streak. Jittered taps keep it a blur rather than echoes.
    float len=u_streak*150.0*exp(-e/(Fp*0.75))+smoothstep(0.75,1.0,u_streak)*26.0+open*34.0*exp(-e/46.0);
    float jitter=hash(dot(gl_FragCoord.xy,vec2(12.9898,78.233)));
    vec3 acc=vec3(0.0),wsum=vec3(0.0);
    for(int i=0;i<16;i++){
      float t=(float(i)+jitter)/16.0;
      vec2 uv=vec2(halfW+side*(sd+(t-0.15)*len),px.y)/size;
      vec3 w=vec3(0.25+t,1.0-abs(t-0.5),1.25-t);
      acc+=texture2D(u_tex,uv).rgb*w;wsum+=w;
    }
    rgb=acc/wsum;
    rgb*=1.0-u_shade*mix(0.20,0.42,u_dark)*(1.0-0.75*exp(-e/260.0));
    a=u_snap;
  }

  // The seam itself.
  float lo=mix(-0.03,1.03,u_line.x),hi=mix(-0.03,1.03,u_line.y);
  float inLine=smoothstep(lo-0.012,lo+0.012,y01)*(1.0-smoothstep(hi-0.012,hi+0.012,y01));
  float drawing=smoothstep(0.0,0.05,u_line.y)*(1.0-smoothstep(0.93,1.0,u_line.y));
  float tip=drawing*exp(-pow((y01-hi)*size.y/26.0,2.0))*exp(-dist/9.0);
  float current=0.62+0.38*vnoise(vec2(px.y*0.008-T*0.55,side*2.0+T*0.07));
  float excite=u_pulse+u_streak*0.6+u_flash*0.8+u_energy*0.7+u_lean*0.6;
  float core=exp(-dist*dist/1.445);
  float halo=exp(-dist/(mix(9.0,5.0,rest)+30.0*u_pulse+16.0*u_streak+22.0*u_flash+9.0*u_energy+6.0*u_lean));
  float wave=u_pulse*exp(-pow((abs(y01-0.27)-(1.0-u_pulse)*0.8)/0.07,2.0));
  float fil=pow(vnoise(vec2(px.y*0.5,T*2.4+side*9.0)),7.0);
  float reach=(16.0+250.0*fil)*(u_streak*0.6+u_flash);
  float streaks=fil*exp(-abs(e)/max(reach,1.0))*(u_streak*0.4+u_flash*0.75);

  float I=(core+halo*0.55*current+wave*halo*1.2)*inLine+tip*1.6+streaks*inLine;
  I*=mix(1.0,0.72+0.28*current,rest);

  // At rest, two slow filaments and a couple of glints live just inside each lip.
  if(rest>0.0){
    float q=-e;
    float strands=0.0;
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
    I+=rest*strands*inLine*(0.85+u_energy*0.9+u_lean*0.5);
  }
  I*=u_dim;

  float hue=y01*0.85+T*0.025+(side>0.0?0.37:0.0);
  vec3 pc=palette(hue,u_dark);

  // Light pours through the gap first, then clears to show the future page.
  float inside=step(e,0.0)*open;
  float veil=u_flash*inside*(0.35+0.65*exp(e/(60.0+0.25*L)));
  vec3 veilC=mix(vec3(1.0),palette(hue,1.0),0.32);
  rgb=veilC*veil+rgb*a*(1.0-veil);
  a=veil+a*(1.0-veil);

  // On a light page the glow has to tint; on a dark page it can simply add.
  float occ=clamp(I*mix(0.9,0.22,u_dark),0.0,1.0);
  rgb=pc*occ+rgb*(1.0-occ);
  a=occ+a*(1.0-occ);
  rgb+=pc*I*mix(0.10,0.85,u_dark);
  float hot=clamp(core*inLine*(0.55+0.45*excite),0.0,1.0)*u_dim*mix(mix(1.0,0.2,rest),mix(1.0,0.6,rest),u_dark);
  rgb=vec3(hot)+rgb*(1.0-hot);
  a=hot+a*(1.0-hot);
  gl_FragColor=vec4(min(rgb,vec3(1.0)),min(a,1.0));
}`;

  // JS mirror of the shader's lip position, used by the no-snapshot fallback.
  FM.lipAt = (v, g) => { const delay = 0.42 * v * v; return Math.min(Math.max((g - delay) / (1 - delay), 0), 1.2); };

  FM.createSeam = function (canvas, sizeFrom) {
    const U = {line0: 0, line1: 0, pinch: 0, streak: 0, gap: 0, pulse: 0, shade: 0, snap: 0, flash: 0, energy: 0, lean: 0, dim: 1};
    const names = ['tex', 'res', 'line', 'dpr', 'time', 'hasTex', 'snap', 'pinch', 'streak', 'gap', 'pulse', 'shade', 'flash', 'energy', 'lean', 'dark', 'dim'];
    const loc = {};
    let gl = null, texture = null, hasTex = false, request = 0, running = false, lost = false;
    let width = 0, height = 0, dpr = 1, dark = false, still = false, clock = 0, previous = 0, lastDraw = 0;
    const api = {U, onLost: null, onFrame: null};

    function init() {
      gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power'});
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

    function draw() {
      if (!gl || lost) return;
      const w = canvas.width, h = canvas.height;
      gl.uniform2f(loc.res, w, h);
      gl.uniform2f(loc.line, U.line0, U.line1);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.time, clock);
      gl.uniform1f(loc.hasTex, hasTex ? 1 : 0);
      gl.uniform1f(loc.dark, dark ? 1 : 0);
      for (const name of ['snap', 'pinch', 'streak', 'gap', 'pulse', 'shade', 'flash', 'energy', 'lean', 'dim']) gl.uniform1f(loc[name], U[name]);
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
    const resting = () => U.gap >= 1 && U.snap === 0 && U.flash === 0 && U.pulse === 0;

    function tick(now) {
      if (!running) return;
      request = requestAnimationFrame(tick);
      if (document.hidden) { previous = now; return; }
      // The resting light is slow; thirty frames a second is plenty for it.
      if (resting() && now - lastDraw < 32) return;
      if (!still) clock += Math.min((now - previous) / 1000, 0.05);
      previous = now;
      lastDraw = now;
      api.onFrame?.();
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
        hasTex = true;
        return true;
      },
      dropTexture() {
        if (!gl || lost || !hasTex) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        hasTex = false;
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
