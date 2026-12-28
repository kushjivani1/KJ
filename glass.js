/* The first screen: the letters KJ in clear glass, standing in front of a gun. The glass bends what is behind it, and the light follows the mouse.
   Pictures: img/hero-gun.webp (the gun, cut out) and img/hero-kj.webp (red and green: which way the glass leans; blue: where there is glass).
   Without WebGL 2 the page shows img/hero.webp, a still made with this file. */
(function () {
  "use strict";
  var box = document.querySelector(".poster"), cv = box && box.querySelector("canvas");
  if (!cv) return;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, fixed = /[?&]still\b/.test(location.search);
  function still() { var i = new Image(); i.src = "img/hero.webp"; i.alt = ""; i.className = "still"; cv.replaceWith(i); }
  var gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: fixed });
  if (!gl) return still();

  var VS = "#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0,1);}";
  var FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform vec2 M; uniform float T; uniform float On; uniform float Up; uniform vec4 Kj; uniform vec3 Gun; uniform sampler2D G; uniform sampler2D K;
out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float sat(float x){ return clamp(x,0.,1.); }
// everything behind the glass: a lamp, the gun with a light running over it, and light on the floor
float gun(vec2 p, float lx, out float a){
  vec2 s=vec2(Gun.z,Gun.z*606./2028.), u=(p-Gun.xy)/s+.5; a=0.;
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.;
  vec4 c=texture(G,u); a=c.a;
  float up=texture(G,u-vec2(0.,.0065)).a, dn=texture(G,u+vec2(0.,.006)).a;
  float b=exp(-pow((u.x+u.y*.10-lx)*3.1,2.)), wide=exp(-pow((u.x-lx)*1.25,2.));
  float l=c.r/max(c.a,.001);
  float v=l*(.15+.42*wide+.60*b)+l*l*(.55*wide+1.9*b)+sat(c.a-up)*(.12+.5*wide+.45*b)+sat(c.a-dn)*.08*wide;
  v=v/(1.+max(0.,v-.5)*.72);                                           // bright steel gets closer to white, not there: the same as in KJ
  return v*c.a;
}
float back(vec2 p){
  float lx=.5+M.x*.42, asp=R.x/R.y;
  vec2 d=(p-vec2(M.x*asp*.16,Gun.y-.03)); d.x*=.55;
  float v=.115*exp(-dot(d,d)*5.5)*On;
  float fl=Gun.y+Gun.z*.158, a, g;                                  // the floor, just under the magazine
  vec2 f=p-vec2(M.x*asp*.10,fl+.05); f.x*=.32; f.y*=2.6; v+=.05*exp(-dot(f,f)*9.)*On;
  g=gun(p,lx,a); v=v*(1.-a)+g*On;
  return v;
}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-.5*R)/R.y;          // the middle is 0, the height of the picture is 1, y goes down
  float v=back(p);
  vec2 ks=Kj.z*vec2(1.,880./1500.), u=(p-Kj.xy)/ks+.5;
  vec3 col=vec3(v);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    vec3 k=texture(K,u).rgb; vec2 n=(k.rg-.50196)*2.; float cov=k.b*Up, sl=sat(length(n));
    float sh=textureLod(K,u-vec2(.004,.030),5.2).b; col*=1.-.55*sh*(1.-k.b)*Up;                              // its shadow on what is behind
    if(cov>.002){
      float ref=ks.x*.115; vec2 r=n*(.35+.65*sl)*ref;
      vec3 c; c.r=back(p-r*.965); c.g=back(p-r); c.b=back(p-r*1.035);                                       // bent, and a hair of colour at the bends
      c+=vec3(back(p-r+vec2(.004,.002)))*.35; c*=.72;
      vec3 N=vec3(n,sqrt(max(1.-dot(n,n),0.)));
      vec3 L=normalize(vec3(M.x*1.1-(p.x-Kj.x)*.9,-.62+M.y*.35-(p.y-Kj.y)*.5,.46)), H=normalize(L+vec3(0.,0.,1.));
      float key=pow(max(dot(N,H),0.),46.)*1.25, fill=pow(max(dot(N,normalize(vec3(-L.x,.72,.38))),0.),7.)*.42;
      float rim=pow(sl,2.4)*(.16+.55*sat(dot(n,normalize(L.xy))*1.2)+.20*sat(-dot(n,normalize(L.xy))));
      float box=smoothstep(.52,.70,-n.y)*(1.-smoothstep(.80,.93,-n.y))*.30;                                  // a long lamp above, mirrored in the upper edges
      float band=exp(-pow((p.x-Kj.x+(p.y-Kj.y)*.55-M.x*.75)*3.2,2.))*.055*(1.-sl);
      c=c*(1.-.35*sl)+vec3(.008+key+fill+rim+box+band)*On;
      col=mix(col,c,cov);
    }
  }
  col*=1.-smoothstep(.36,.5,p.y)*1.;                                   // melts into the page below
  col=col/(1.+col*.16);
  col=max(col,vec3(.0118))+(hash(gl_FragCoord.xy+fract(T))-.5)/255.*1.4;
  o=vec4(col,1.);
}`;
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; }
  var pr, at = {};
  try {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw gl.getProgramInfoLog(pr);
  } catch (e) { if (window.console) console.warn(e); return still(); }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var q = gl.getAttribLocation(pr, "q"); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  ["R", "M", "T", "On", "Up", "Kj", "Gun", "G", "K"].forEach(function (n) { at[n] = gl.getUniformLocation(pr, n); });

  function pic(url, unit, pre) {
    return new Promise(function (ok, no) {
      var i = new Image();
      i.onload = function () {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ok();
      };
      i.onerror = no; i.src = url;
    });
  }

  var W = 0, H = 0, less = 1, mx = 0, my = 0, tx = 0, ty = 0, hand = -9, t0 = 0, last = 0, slow = 0, seen = true, run = 0;
  function size() {
    var r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, r.width < 800 ? 2 : 1.5) * less;
    d = Math.min(d, Math.sqrt(2600000 / Math.max(1, r.width * r.height)));                                    // never more than 2.6 million points
    W = Math.max(2, Math.round(r.width * d)); H = Math.max(2, Math.round(r.height * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
  }
  function draw(now) {
    run = 0;
    if (!t0) t0 = now;
    var t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || .016), asp = W / H, e = 1 - Math.exp(-dt * 5);
    if (calm || fixed) { mx = -.28; my = -.2; t = 9; }
    else {
      if (now - hand > 4000) { tx = Math.sin(t * .42 - 1.1) * .72; ty = Math.sin(t * .31) * .4; }              // nobody moves the mouse: the light wanders by itself
      mx += (tx - mx) * e; my += (ty - my) * e;
    }
    var on = Math.min(1, t / 1.5), up = Math.min(1, Math.max(0, (t - .35) / 1.2)); on = 1 - Math.pow(1 - on, 3); up = 1 - Math.pow(1 - up, 3);
    var kw = Math.min(1.34, asp * (asp < 1 ? 1.12 : .66)), gw = Math.min(1.78, Math.max(asp * .90, asp < 1 ? 1.15 : 0)), cy = asp < 1 ? -.045 : -.035;
    gl.uniform2f(at.R, W, H); gl.uniform2f(at.M, mx, my); gl.uniform1f(at.T, t % 60); gl.uniform1f(at.On, on); gl.uniform1f(at.Up, up);
    gl.uniform4f(at.Kj, -mx * .012, cy - my * .006 + (1 - up) * .03, kw, 0); gl.uniform3f(at.Gun, mx * .016, cy + .018, gw);
    gl.uniform1i(at.G, 0); gl.uniform1i(at.K, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!box.classList.contains("on")) box.classList.add("on");
    /* a computer that can't keep up gets fewer points */
    if (last && t > 2 && !calm) { slow = dt > .024 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && less > .5) { less *= .75; slow = 0; size(); } }
    last = now;
    if (!calm && !fixed) next();
  }
  function next() { if (!run && seen && !document.hidden) run = requestAnimationFrame(draw); }

  Promise.all([pic("img/hero-gun.webp", 0, true), pic("img/hero-kj.webp", 1, false)]).then(function () {
    size(); next();
    addEventListener("resize", function () { size(); if (calm || fixed) requestAnimationFrame(draw); });
    document.addEventListener("visibilitychange", function () { last = 0; next(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; last = 0; next(); }).observe(box);
    addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      hand = performance.now(); tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2;
    }, { passive: true });
  }, still);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); seen = false; still(); });
})();
