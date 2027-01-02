/* The first screen: the letters KJ in clear glass, standing in front of a gun, where KJ's Home has the gun in your hands. The glass bends what is behind it, and
   the light follows the mouse. Behind it is the page's own ground, the plain dark grey of the program (PsBack in shaders/glass.hlsl), so no edge is seen.
   Every few seconds a band of light runs along the gun and leaves another finish behind it: black, gold, yellow and black, violet, and black again.
   The boxes under it (.wears) show which one it is; a click picks one, and then it stays.
   Pictures: img/hero-gun.webp (the light and the shape of the gun, cut out) and img/hero-kj.webp (red and green: which way the glass leans; blue: where there is
   glass). Later, when the first picture is on the screen: img/hero-gold.webp, hero-yellow.webp, hero-violet.webp (colour without light; alpha: where the gun is
   painted). Narrow screens get the smaller ones, -s. Without WebGL 2 the page shows img/hero.webp (upright phones: hero-p.webp), a still made with this file.
   ?still in the address: one picture that doesn't move. ?still=1 to 3: in that finish; ?still=1.5: the band half way from 1 to 2. */
(function () {
  "use strict";
  var box = document.querySelector(".poster"), cv = box && box.querySelector("canvas");
  if (!cv) return;
  var ask = /[?&]still(?:=([\d.]+))?/.exec(location.search), fixed = !!ask, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, pose = fixed && +ask[1] || 0;
  function still() { var i = new Image(); i.src = innerWidth <= 760 && innerHeight > innerWidth ? "img/hero-p.webp" : "img/hero.webp"; i.alt = ""; i.className = "still"; cv.replaceWith(i); }
  var gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: fixed });
  if (!gl) return still();
  var small = innerWidth < 900 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096, S = small ? "-s.webp" : ".webp";
  var REST = 4.5, RUN = 1.6, FIRST = 3.6, NAMES = ["gold", "yellow", "violet"], METAL = [0, 1, 0, .25], GLOW = [[1, 1, 1], [1, .80, .46], [1, .86, .42], [.74, .66, 1]];

  var VS = "#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0,1);}";
  // the lean of the glass has only 256 steps in the picture: once, at the start, it is smoothed into a finer one
  var F0 = `#version 300 es
precision highp float; uniform sampler2D K; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), z=textureSize(K,0)-1; vec2 s=vec2(0.); float w=0.;
  for(int y=-3;y<=3;y++) for(int x=-3;x<=3;x++){ float g=exp(-float(x*x+y*y)/5.); s+=g*texelFetch(K,clamp(p+ivec2(x,y),ivec2(0),z),0).rg; w+=g; }
  o=vec4((s/w-128./255.)*2.,texelFetch(K,p,0).b,1.); }`;
  var FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform vec2 M; uniform float T; uniform float On; uniform float Up; uniform vec4 Kj; uniform vec3 Gun; uniform sampler2D G; uniform sampler2D K; uniform sampler2D Ca; uniform sampler2D Cb;
uniform vec4 Fin;                                                     // how much there is of the finish before and after the band, and how much each is metal
uniform vec2 Sw; uniform vec3 Glow; uniform float Raw; uniform vec2 Gr;                // the band: where it is, how bright
out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float sat(float x){ return clamp(x,0.,1.); }
// the page's ground at a point of this picture: it stands still while the page moves (Gr: where this picture begins on the screen, and its height, in heights of the screen)
vec3 ground(vec2 p){
  vec2 u=vec2(p.x*R.y/R.x+.5,Gr.x+(p.y+.5)*Gr.y), w=vec2((u.x-.5)*.9,u.y+.15);
  float f=sat(1.-dot(w,w)*.72); f=f*f*(3.-2.*f); return vec3(.0400,.0410,.0445)+f*.05146*vec3(.97,.985,1.);
}
// light on paint or gold: its own colour in the light, and what shines on it, white on paint and golden on gold
vec3 paint(vec3 c, float metal, float l, float low, float hot, float edge){
  float d=pow(l*mix(2.9,2.65,metal),mix(1.55,2.3,metal));
  vec3 v=c*d*low+mix(vec3(.85),c*1.7,metal)*(l*l*hot*mix(.34,1.7,metal))+mix(vec3(1.),c*1.35,.35+.6*metal)*edge;
  float m=max(v.r,max(v.g,v.b)); return v/(1.+max(0.,m-.62)*.62);
}
// everything behind the glass: a lamp, the gun with a light running over it, and its shadow on the floor
// (gx, gy: how far one point of the screen goes here; asked for in the open, so that the places without a gun cost nothing)
vec3 gun(vec2 p, vec2 gx, vec2 gy, float lx, out float a){
  vec2 s=vec2(Gun.z,Gun.z*1212./4056.), u=(p-Gun.xy)/s+.5; a=0.;
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return vec3(0.);
  vec2 x1=gx/s*.66, y1=gy/s*.66; vec4 c=textureGrad(G,u,x1,y1); a=c.a; if(a<.004) return vec3(0.);
  float up=textureGrad(G,u-vec2(0.,.0065),x1,y1).a, dn=textureGrad(G,u+vec2(0.,.006),x1,y1).a, hair=textureGrad(G,u-vec2(0.,.0026),x1,y1).a;
  float b=exp(-pow((u.x+u.y*.10-lx)*3.1,2.)), wide=exp(-pow((u.x-lx)*1.25,2.));
  float l=c.r/max(c.a,.001), x=u.x+(u.y-.5)*.16-Sw.x, run=exp(-x*x*420.)*Sw.y, near=exp(-x*x*46.)*Sw.y;                  // the band and the light around it
  float e1=sat(c.a-up), e2=sat(c.a-dn), e0=sat(c.a-hair);
  float edge=e1*(.10+.42*wide+.40*b)+e0*(.05+.18*wide+.20*b)+e2*.08*wide+(e1+.5*e2)*(run*.9+near*.3);
  float v=l*(.15+.42*wide+.60*b)+l*l*(.55*wide+1.9*b)+l*(run*.85+near*.30)+l*l*(run*3.6+near*.7)+edge;
  v=v/(1.+max(0.,v-.5)*.72);                                           // bright steel gets closer to white, not there: the same as in KJ
  vec3 col=vec3(v);
  if(Fin.x+Fin.y>0.){
    float k=smoothstep(-.055,.030,-x), low=.10+.66*wide+.52*b+run*.80+near*.22, hot=.35*wide+1.35*b+run*2.6+near*.6;           // k: behind the band the new one
    vec4 ca=textureGrad(Ca,u,x1,y1), cb=textureGrad(Cb,u,x1,y1); float wa=ca.a*Fin.x*(1.-k), wb=cb.a*Fin.y*k;
    vec3 pa=wa>.002?paint(ca.rgb*ca.rgb,Fin.z,l,low,hot,edge):vec3(0.), pb=wb>.002?paint(cb.rgb*cb.rgb,Fin.w,l,low,hot,edge):vec3(0.);
    col=col*(1.-wa-wb)+sqrt(max(pa,0.))*wa+sqrt(max(pb,0.))*wb;
  }
  return col*c.a;
}
vec3 back(vec2 p, vec2 gx, vec2 gy){
  float lx=.5+M.x*.42, asp=R.x/R.y, a;
  vec2 d=(p-vec2(Gun.x+M.x*asp*.12,Gun.y-.03)); d.x*=.55;
  vec3 v=ground(p)+vec3(.016*exp(-dot(d,d)*6.)*On);
  float fl=Gun.y+Gun.z*.158;                                          // under the magazine
  vec2 f=p-vec2(Gun.x,fl+.03); f.x*=.42; f.y*=3.4; v*=1.-.38*exp(-dot(f,f)*9.)*On;
  vec3 g=gun(p,gx,gy,lx,a); return v*(1.-a)+g*On;
}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-.5*R)/R.y;          // the middle is 0, the height of the picture is 1, y goes down
  vec2 ks=Kj.z*vec2(1.,880./1500.), u=(p-Kj.xy)/ks+.5;
  vec3 k=texture(K,u,-.4).rgb; if(Raw>.5) k.rg=(k.rg-.50196)*2.;
  float cov=k.b*Up, sl=sat(length(k.rg)), ref=ks.x*.115; vec2 n=k.rg, r=n*(.35+.65*sl)*ref, q=p-r, gx=dFdx(q), gy=dFdy(q); float one=1./R.y;
  vec3 col=cov<.998?back(p,vec2(one,0.),vec2(0.,one)):vec3(0.);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    float sh=textureLod(K,u-vec2(.004,.030),5.2+Kj.w).b; col*=1.-.55*sh*(1.-k.b)*Up;                         // its shadow on what is behind
    if(cov>.002){
      vec3 c; c.r=back(p-r*.965,gx,gy).r; c.g=back(q,gx,gy).g; c.b=back(p-r*1.035,gx,gy).b;                  // bent, and a hair of colour at the bends
      c+=back(q+vec2(.004,.002),gx,gy)*.35; c*=.72;
      vec3 N=vec3(n,sqrt(max(1.-dot(n,n),0.)));
      vec3 L=normalize(vec3(M.x*1.1-(p.x-Kj.x)*.9,-.62+M.y*.35-(p.y-Kj.y)*.5,.46)), H=normalize(L+vec3(0.,0.,1.));
      float key=pow(max(dot(N,H),0.),46.)*1.25, fill=pow(max(dot(N,normalize(vec3(-L.x,.72,.38))),0.),7.)*.42;
      float rim=pow(sl,2.4)*(.16+.55*sat(dot(n,normalize(L.xy))*1.2)+.20*sat(-dot(n,normalize(L.xy))));
      float box=smoothstep(.52,.70,-n.y)*(1.-smoothstep(.80,.93,-n.y))*.30;                                  // a long lamp above, mirrored in the upper edges
      float band=exp(-pow((p.x-Kj.x+(p.y-Kj.y)*.55-M.x*.75)*3.2,2.))*.055*(1.-sl);
      float at=((p.x-Gun.x)/Gun.z+.5)-Sw.x; rim+=pow(sl,3.)*exp(-at*at*60.)*Sw.y*.35;                        // the band lights the edges of the glass as it passes
      c=c*(1.-.35*sl)+vec3(.020+key*1.1+fill*1.25+rim*1.35+box*1.2+band)*On;
      col=mix(col,c,cov);
    }
  }
  col=mix(col/(1.+max(col-.25,0.)*.16),ground(p),smoothstep(.42,.5,p.y));  // nothing is cut off at the edge
  col+=(hash(gl_FragCoord.xy+fract(T))-.5)/255.*1.4;
  o=vec4(col,1.);
}`;
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; }
  function prog(fs) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, "q"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); return p;
  }
  var pr, at = {};
  try { pr = prog(FS); } catch (e) { if (window.console) console.warn(e); return still(); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  ["R", "M", "T", "On", "Up", "Kj", "Gun", "G", "K", "Ca", "Cb", "Fin", "Sw", "Glow", "Raw", "Gr"].forEach(function (n) { at[n] = gl.getUniformLocation(pr, n); });
  var aniso = gl.getExtension("EXT_texture_filter_anisotropic"), fine = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");

  /* A picture, unpacked beside the page and not on it, so nothing stands still meanwhile. */
  function get(url, pre) {
    var old = function () { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = url; }); };
    if (!window.createImageBitmap || !window.fetch) return old();
    return fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.blob(); })
      .then(function (b) { return createImageBitmap(b, { premultiplyAlpha: pre ? "premultiply" : "none", colorSpaceConversion: "none" }); }).catch(old);
  }
  function tex(i, pre) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); if (i.close) i.close();
    return soft(t);
  }
  function soft(t) {
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  function put(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function smooth(t, w, h) {                                                                                 // hero-kj.webp in 16 bits; null: this computer can't, the picture is used as it is
    if (!fine) return null;
    var p, f = gl.createFramebuffer(), o = gl.createTexture();
    try { p = prog(F0); } catch (e) { return null; }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, o); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, "K"), 1); put(1, t); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteProgram(p);
    if (!ok) { gl.deleteTexture(o); return null; }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, o); return soft(o);
  }

  var W = 0, H = 0, top = 0, mid = 0, room = 1, strip = false, tiles = document.querySelector(".tiles"), words = document.querySelector(".what"), less = 1, steps = 0, mx = 0, my = 0, tx = 0, ty = 0, hand = -9, t0 = 0, last = 0, slow = 0, many = 0, pics = 0, seen = true, run = 0, none, coat = [], rest = 0, band = 0, turn = 0, aim = -1, pick = -1, ran = false, row = document.querySelector(".wears"), boxes = row ? [].slice.call(row.children) : [], lit = 0, raw = 1, lod = 0, cost = 99;
  function size() {
    var r = box.getBoundingClientRect(); top = r.top + scrollY; strip = innerWidth <= 760 || !tiles;
    var hi = strip ? 0 : words.getBoundingClientRect().bottom - r.top + 12, under = row && row.offsetHeight ? row : tiles, low = strip ? 0 : under.getBoundingClientRect().top - r.top - (under === row ? 14 : 0);    // the free place between the words and the boxes, or the tiles
    mid = strip ? 28 / r.height : hi / r.height - .5; room = strip ? 1 : Math.max(.1, (low - hi) / r.height);
    var a = Math.max(1, r.width * r.height), d = Math.min(devicePixelRatio || 1, r.width < 900 ? 2.5 : 2);
    d = Math.min(d, Math.sqrt(8300000 / a)) * less;                                                          // never more points than a 4K screen has
    W = Math.max(2, Math.round(r.width * d)); H = Math.max(2, Math.round(r.height * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  }
  function ease(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  /* What the gun wears now: from which finish to which, and where the band is. */
  function wear(t, dt) {
    var n = coat.length + 1, from = 0, to = 0, k = 0;
    if (fixed) { from = Math.floor(pose) % n; k = pose % 1; to = (from + 1) % n; }
    else if (n > NAMES.length) {                                                                             // only when all of them are there
      if (calm) { if (pick >= 0) turn = pick; }                                                              // nothing moves by itself: a click changes it at once
      else if (aim < 0) { rest += dt; if (pick >= 0 ? pick !== turn : rest > (ran ? REST : FIRST)) { aim = pick >= 0 ? pick : (turn + 1) % n; band = 0; ran = true; } }
      else { band += dt / RUN; if (band >= 1) { turn = aim; aim = -1; rest = 0; } }
      from = turn; to = aim < 0 ? turn : aim; k = aim < 0 ? 0 : band;
    }
    var near = k > .5 ? to : from; if (near !== lit) { lit = near; boxes.forEach(function (b, i) { b.setAttribute("aria-pressed", i === lit ? "true" : "false"); }); }
    var x = -.16 + 1.32 * (k * .35 + ease(k) * .65), s = Math.min(1, Math.min(k, 1 - k) * 7), g = ease(k), a = GLOW[from], b = GLOW[to];
    put(2, coat[from - 1] || none); put(3, coat[to - 1] || none);
    gl.uniform4f(at.Fin, from ? 1 : 0, k > 0 && to ? 1 : 0, METAL[from], METAL[to]); gl.uniform2f(at.Sw, x, k > 0 ? s : 0);
    gl.uniform3f(at.Glow, a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g);
  }
  function paint(t, dt) {
    var asp = W / H, on = Math.min(1, t / 1.5), up = Math.min(1, Math.max(0, (t - .35) / 1.2)); on = 1 - Math.pow(1 - on, 3); up = 1 - Math.pow(1 - up, 3);
    /* wide screens: between the words on the left and the round button on the right, above the tiles. Narrow ones: the picture is a strip of its own */
    var wide = Math.min(W, 1500 * W / cv.clientWidth) / H, slim = innerWidth <= 1180, gw = strip ? asp * 1.02 : Math.min(wide * (slim ? .56 : .64), room * 2.75), kw = gw * (strip ? .627 : .5875), ox = strip ? 0 : slim ? wide * .015 : -wide * .075, cy = strip ? mid : mid + room / 2 - .012;
    gl.useProgram(pr); gl.viewport(0, 0, W, H);
    gl.uniform2f(at.R, W, H); gl.uniform2f(at.M, mx, my); gl.uniform1f(at.T, t % 60); gl.uniform1f(at.On, on); gl.uniform1f(at.Up, up); gl.uniform1f(at.Raw, raw);
    gl.uniform4f(at.Kj, ox - mx * .012, cy - my * .006 + (1 - up) * .03, kw, lod); gl.uniform3f(at.Gun, ox + mx * .016, cy + .018, gw);
    gl.uniform2f(at.Gr, (top - scrollY) / innerHeight, H / W * cv.clientWidth / innerHeight);
    wear(t, dt); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw(now) {
    run = 0;
    if (!t0) t0 = now;
    var gap = last ? (now - last) / 1000 : 0, dt = Math.min(.05, gap || .016), t = (now - t0) / 1000, e = 1 - Math.exp(-dt * 5);
    if (calm || fixed) { mx = -.28; my = -.2; t = 9; }
    else {
      if (now - hand > 4000) { tx = Math.sin(t * .42 - 1.1) * .72; ty = Math.sin(t * .31) * .4; }              // nobody moves the mouse: the light wanders by itself
      mx += (tx - mx) * e; my += (ty - my) * e;
    }
    paint(t, dt);
    if (!box.classList.contains("on")) box.classList.add("on");
    if (!calm && !fixed) keep(gap);
    last = now;
    if (!calm && !fixed) next();
  }
  /* A computer that can't keep up gets fewer points. Four tenths of a second of slow pictures are enough, and then at once as few as it needs, so it is seen once and not in many steps. */
  function keep(gap) {
    if (++pics < 6 || !gap || gap > .6 || steps > 1 || gap < .036 && cost < 9) return;                       // 30 pictures a second on a quick computer: the phone saves its battery, fewer points wouldn't help
    if (gap > .0225) { slow += Math.min(gap, .2); many++; } else { slow = Math.max(0, slow - gap * 1.5); if (!slow) many = 0; }
    if (slow > .4 && many > 1) { var mean = slow / many; less = Math.max(.34, less * Math.min(.8, Math.max(.42, Math.sqrt(.0135 / mean)))); steps++; slow = many = 0; pics = 0; size(); }
  }
  /* Before anything is seen: how long do a few small pictures take? Only a computer that is much too slow starts with fewer points; the rest is keep()'s. */
  function measure() {
    var w = W, h = H, px = new Uint8Array(4), time = function (n) { var a = performance.now(); for (var i = 0; i < n; i++) paint(9, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    W = Math.min(w, 640); H = Math.round(h * W / w); time(1); var one = time(1), all = (one > 60 ? one : Math.max(.01, (time(5) - one) / 4)) * (w * h) / (W * H);
    W = w; H = h; cost = all; if (all > 30) { less = Math.max(.34, Math.sqrt(13 / all)); size(); }
  }
  function next() { if (!run && seen && !document.hidden) run = requestAnimationFrame(draw); }
  /* The colours, one after the other, when the page has nothing better to do. */
  function colours(i) {
    if (i >= NAMES.length) { if (row && !fixed) row.classList.add("on"); return; }
    if (navigator.connection && navigator.connection.saveData) return;
    get("img/hero-" + NAMES[i] + S, false).then(function (b) {
      (window.requestIdleCallback || setTimeout)(function () { if (gl.isContextLost()) return; coat[i] = tex(b, false); rest = 0; pics = 0; if (fixed) requestAnimationFrame(draw); colours(i + 1); }, { timeout: 400 });
    }, function () { });
  }

  Promise.all([get("img/hero-gun" + S, true), get("img/hero-kj" + S, false)]).then(function (b) {
    var w = b[1].width, h = b[1].height, k, f;
    none = gl.createTexture(); put(2, none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    put(0, tex(b[0], true)); k = tex(b[1], false); f = smooth(k, w, h); if (f) { gl.deleteTexture(k); k = f; raw = 0; } put(1, k); lod = Math.log2(w / 1500);
    gl.useProgram(pr); gl.uniform1i(at.G, 0); gl.uniform1i(at.K, 1); gl.uniform1i(at.Ca, 2); gl.uniform1i(at.Cb, 3);
    size(); if (!fixed) measure(); next();
    setTimeout(function () { colours(0); }, fixed ? 0 : 700);
    addEventListener("resize", function () { size(); if (calm || fixed) requestAnimationFrame(draw); });
    if (calm) addEventListener("scroll", function () { if (seen && !run) run = requestAnimationFrame(draw); }, { passive: true });   // the ground behind it stands still
    document.addEventListener("visibilitychange", function () { last = 0; next(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; last = 0; next(); }).observe(box);
    addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      hand = performance.now(); tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2;
    }, { passive: true });
  }).catch(function (e) { if (window.console) console.warn(e); still(); });
  boxes.forEach(function (b, i) { b.addEventListener("click", function () { pick = i; if (calm) requestAnimationFrame(draw); }); });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); seen = false; if (row) row.classList.remove("on"); still(); });
})();
