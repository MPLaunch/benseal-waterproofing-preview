/* Fills the pool: one shader on the real photo, using a hand-made height map of the pool. Units: 1 = the pool's width. */
(function () {
  "use strict";
  var pic = document.querySelector("[data-pool]"); if (!pic || !window.POOL_OK) return;
  var img = pic.querySelector("img"), btn = pic.querySelector("button"), cv = document.createElement("canvas");
  var BASE, WIN = [1350, 1500, 730, 1120], LOW = -0.474, FULL = -0.052;
  var gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  function still() { pic.classList.remove("playing"); if (cv.parentNode) cv.remove(); pic.querySelectorAll("source,img").forEach(function (x) { x.srcset = x.srcset.replace(/empty/g, "full"); }); img.src = img.src.replace(/empty/g, "full"); if (btn) btn.hidden = true; dead = true; }
  var dead = false, uni = {}, ready = false, prog = 0, from = 0, to = 0, t0 = 0, dur = 4500, wet = LOW, raf = 0, seen = true, last = 0, clock = 3, calm = 1, slow = 0, n = 0, q = 1;
  var rings = new Float32Array(16), ri = 0, lastRing = 0;
  if (!gl) return still();
  var VS = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D P,D;uniform vec2 uO,uC;uniform float uS,uH,uT,uW,uA;uniform vec4 uR[4];out vec4 o;
const vec4 W=vec4(1350.,1500.,730.,1120.);
const float f=1478.956,K=.0189;const vec2 c0=vec2(1538.113,1855.107);const vec3 C=vec3(.08195,-2.67635,2.41670);
const mat3 M=mat3(.99807,.017,.05978,-.02065,-.81647,.57702,.05862,-.57714,-.81454); // world to camera, by columns
const vec3 L=vec3(.360,.573,.735);const vec2 LR=vec2(.314,.500);
vec3 ray(vec2 p){vec2 a=(p-c0)/f;vec2 b=a/(1.+K*dot(a,a));b=a/(1.+K*dot(b,b));return normalize(vec3(b,1.)*M);}
vec2 proj(vec3 X){vec3 q=M*(X-C);vec2 a=q.xy/q.z;return a*(1.+K*dot(a,a))*f+c0;}
vec2 cell(ivec2 i){vec3 v=texelFetch(D,clamp(i,ivec2(0),ivec2(W.zw)-1),0).rgb*255.;return vec2(-(floor(v.r+.5)*16.+floor(v.g/17.+.5))/8190.,v.b/255.);}
vec2 zm(vec2 p){vec2 q=p-W.xy-.5,i=floor(q),r=q-i;ivec2 k=ivec2(i);
 return mix(mix(cell(k),cell(k+ivec2(1,0)),r.x),mix(cell(k+ivec2(0,1)),cell(k+ivec2(1,1)),r.x),r.y);}
vec2 zs(vec2 p){float k=uS*.25;return (zm(p+vec2(-k,-k))+zm(p+vec2(k,-k))+zm(p+vec2(-k,k))+zm(p+vec2(k,k)))*.25;}
vec3 pho(vec2 p){vec3 c=texture(P,(p-W.xy)/W.zw).rgb;return pow(c,vec3(2.2));}
// calm water: a sum of small waves that never lines up with itself. g = slope, h = curve (xx,yy,xy)
void sea(vec2 x,out vec2 g,out vec3 h){g=vec2(0.);h=vec3(0.);
 vec2 w=x+.05*vec2(sin(x.y*5.3+uT*.31)+.5*sin(x.x*9.1+x.y*3.7),cos(x.x*4.7-uT*.27)+.5*sin(x.y*8.3-x.x*5.1));float k=12.,a=.0118,th=.7;
 for(int i=0;i<13;i++){vec2 d=vec2(cos(th),sin(th))*k;float s=dot(d,w)-uT*sqrt(k)*.62+float(i)*1.93;
  float sn=sin(s),cs=cos(s);g+=a*cs*d/k;h-=a*sn*vec3(d.x*d.x,d.y*d.y,d.x*d.y)/k;th+=2.39996;k*=1.16;a*=.98;}
 float v=uA*(.92+.34*sin(x.x*6.1+x.y*2.3+uT*.21)*sin(x.y*4.1-x.x*1.7-uT*.17));g*=v;h*=v;}
void main(){
 vec2 p=uO+vec2(gl_FragCoord.x,uC.y-gl_FragCoord.y)*uS;vec2 Z=zs(p);float m=Z.y;
 float z=Z.x,fw=clamp(fwidth(z),.00002,.045),lev=1.-smoothstep(.0006,.0018,fw/uS);
 fw=mix(fw,max(.00036*uS,.0003),lev);z+=lev*.0008*(sin(p.x*.031+uT*1.1)+.5*sin(p.x*.067-uT*.8+p.y*.02));float t=uH-z,px=t/fw;
 if(m<.004){o=vec4(0.);return;}
 float cov=smoothstep(-.8,.8,px*mix(1.,.16,lev));
 float band=(1.-smoothstep(1.2,5.,-px))*(1.-smoothstep(.006,.014,z-uH))*mix(.30,0.,lev)+lev*.21*(1.-smoothstep(0.,.0085,z-uH))*(1.-smoothstep(0.,.0085,z-uH))+(1.-smoothstep(-.004,.004,z-uW))*.13;
 if(cov<.004){o=vec4(0.,0.,0.,clamp(band,0.,.34)*m);return;}
 t=max(t,0.);vec3 d=ray(p);vec3 S=C+d*((uH-C.z)/d.z);
 vec2 g;vec3 hs;sea(S.xy,g,hs);
 for(int i=0;i<4;i++){float age=uT-uR[i].z;if(uR[i].w>0.&&age<4.){vec2 v=S.xy-uR[i].xy;float r=length(v)+1e-4,e=r-age*.24;
  g+=v/r*uR[i].w*exp(-e*e*420.)*cos(e*58.)*exp(-age*1.15)*smoothstep(0.,.25,age+.05);}}
 float edge=smoothstep(0.,.02,t);g*=mix(.35,1.,edge);
 vec3 N=normalize(vec3(-g,1.));
 vec3 r0=refract(d,vec3(0.,0.,1.),.75),r1=refract(d,normalize(vec3(-g*1.5,1.)),.75);
 vec2 q0=proj(S+r0*(t/-r0.z)),q1=proj(S+r1*(t/-r1.z));
 vec2 off=(q0-p)*.34+(q1-q0);
 vec2 Zs=zm(p+off);float ok=(1.-smoothstep(.012,.05,Zs.x-z))*smoothstep(.6,.98,Zs.y);
 vec2 s=p+off*ok;vec3 bed=pho(s);
 vec2 dr=(s-vec2(1637.,1778.))/vec2(25.,21.);bed=mix(bed,pho(s+vec2(0.,46.)),(1.-smoothstep(.75,1.1,length(dr)))*mix(0.,.88,smoothstep(.02,.2,t))); // the open drain fades as the water deepens
 // sunlight bent by the waves onto the floor, only where the photo is in the sun
 float lum=dot(bed,vec3(.3,.6,.1)),lit=smoothstep(.10,.27,lum);
 vec3 B=C+d*((z-C.z)/d.z);vec2 cg;vec3 ch;sea(B.xy+LR*t,cg,ch);
 float e=.42*pow(min(t,.42)/.42,.62)*.25*4.8+.004;float det=(1.+e*ch.x)*(1.+e*ch.y)-e*e*ch.z*ch.z;
 float I=1./(abs(det)+.17)*1.02;I=min(I,3.);
 bed*=mix(1.,.80,smoothstep(0.,mix(.006,.02,lev),t));
 bed*=1.+(I-1.)*mix(.05,.46,lit)*smoothstep(0.,.07,t);
 float dm=t*4.+.26*smoothstep(0.,.012,t),path=dm*(1./-r0.z+1.16);
 vec3 T=exp(-path*vec3(.40,.072,.074));
 vec3 deep=vec3(.045,.222,.268);
 vec3 col=bed*T+deep*(1.-exp(-dm*.62))*mix(.62,1.,lit);
 // sky on the surface
 float cs=clamp(dot(-d,N),0.,1.),F=.02+.98*pow(1.-cs,5.);vec3 R=reflect(d,N);
 float clear=smoothstep(-.02,.10,(-S.y)*R.z/max(R.y,.05)+uH+.05);
 vec3 sky=mix(vec3(.23,.42,.62),vec3(.80,.88,.92),pow(clamp(1.-R.z,0.,1.),1.3));
 float sd=max(dot(R,L),0.);sky+=vec3(1.,.95,.86)*(pow(sd,24.)*.16+pow(sd,140.)*.9);
 col=mix(col,mix(vec3(.05,.055,.06),sky,clear),min(F*2.1,.5));
 vec2 mg=vec2(sin(dot(S.xy,vec2(183.,71.))+uT*3.1+g.x*90.)+sin(dot(S.xy,vec2(-97.,131.))+uT*4.3),sin(dot(S.xy,vec2(-57.,217.))-uT*2.7+g.y*90.)+sin(dot(S.xy,vec2(149.,-83.))-uT*3.7))*.021;
 vec3 Rg=reflect(d,normalize(vec3(-g*1.25-mg,1.)));float gl=smoothstep(.9989,.99995,dot(Rg,L));
 col+=vec3(1.,.97,.9)*gl*.95*clear*edge;
 // the line where water meets the wall, and the shade under the rim
 col+=vec3(.05,.06,.06)*mix(1.,.0,lev)*(1.-smoothstep(.6,2.4,px));
 float ao=(zm(p+vec2(7.,0.)).y+zm(p-vec2(7.,0.)).y+zm(p+vec2(0.,7.)).y+zm(p-vec2(0.,7.)).y)*.25;
 col*=mix(.74,1.,smoothstep(.45,1.,ao));
 col=pow(clamp(col,0.,1.),vec3(1./2.2));
 col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
 float a=cov*m,b=(1.-cov)*clamp(band,0.,.34)*m;o=vec4(col*a,a+b*(1.-a));}`;
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; }
  function load(u) { return new Promise(function (y, no) { var i = new Image(); i.onload = function () { y(i); }; i.onerror = no; i.src = u; }); }
  function tex(unit, i, near) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i);
    if (!near) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  var map = null;
  function place() {                       // lay the canvas exactly over the pool in the photo, whatever the crop
    BASE = pic.dataset.base ? JSON.parse(pic.dataset.base) : matchMedia("(max-width:899px)").matches ? [0, 290, 3027, 2330] : matchMedia("(min-width:1600px)").matches ? [403, 447, 2624, 1821] : [0, 365, 3027, 2040]; // the part of the photo in the picture file
    var w = pic.clientWidth, h = pic.clientHeight, s = Math.max(w / BASE[2], h / BASE[3]);
    var op = getComputedStyle(img).objectPosition.split(" "), ox = (w - BASE[2] * s) * parseFloat(op[0]) / 100, oy = (h - BASE[3] * s) * parseFloat(op[1]) / 100;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5) * q; dpr = Math.min(dpr, 1600 / (WIN[3] * s));
    var x0 = Math.floor((ox + (WIN[0] - BASE[0]) * s) * dpr), y0 = Math.floor((oy + (WIN[1] - BASE[1]) * s) * dpr);
    var W = Math.ceil(WIN[2] * s * dpr) + 1, H = Math.min(Math.ceil(WIN[3] * s * dpr) + 1, Math.ceil(h * dpr) - y0);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.style.cssText = "left:" + x0 / dpr + "px;top:" + y0 / dpr + "px;width:" + W / dpr + "px;height:" + H / dpr + "px";
    var k = 1 / (s * dpr); map = { k: k, x: BASE[0] + (x0 / dpr - ox) / s, y: BASE[1] + (y0 / dpr - oy) / s, s: s, ox: ox, oy: oy };
    gl.viewport(0, 0, W, H); gl.uniform2f(uni.uO, map.x, map.y); gl.uniform2f(uni.uC, W, H); gl.uniform1f(uni.uS, k);
  }
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(2 - 2 * x, 2) / 2; }
  function draw() {
    pic.drawn = (pic.drawn || 0) + 1;
    var h = LOW + (FULL - LOW) * prog; wet = Math.max(wet - .0006, h);
    gl.uniform1f(uni.uH, h); gl.uniform1f(uni.uT, clock); gl.uniform1f(uni.uW, wet); gl.uniform1f(uni.uA, calm); gl.uniform4fv(uni.uR, rings);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    raf = 0; if (dead || !seen || document.hidden) { last = 0; return; }
    var dt = last ? now - last : 16; last = now; clock += Math.min(dt, 50) / 1000;
    if (++n > 12 && n < 60) { slow += dt; if (n === 59 && slow / 46 > 42) { if (q === 1) { q = .6; n = 0; slow = 0; place(); } else if (slow / 46 > 90) return still(); } }
    if (t0 !== null) { t0 += Math.max(0, dt - 50); var x = Math.min(1, (now - t0) / dur); prog = from + (to - from) * ease(x); if (x === 1) { t0 = null; pic.classList.remove("playing"); } }
    var want = t0 !== null ? 1.5 : 1; calm += (want - calm) * Math.min(1, dt / 900);
    draw(); if (t0 === null && prog === 0) { last = 0; return; } raf = requestAnimationFrame(tick);
  }
  function go() { if (!raf && ready && !dead) raf = requestAnimationFrame(tick); }
  function move(v) { from = prog; to = v; dur = (v ? 4500 : 3200) * Math.max(.3, Math.abs(v - prog)); t0 = performance.now(); last = 0; pic.classList.toggle("playing", !!v); btn.textContent = v ? "Drain it" : "Fill it"; go(); }
  function ring(e, force) {
    var now = performance.now(); if (!map || prog < .2 || (!force && now - lastRing < 240)) return;
    var b = pic.getBoundingClientRect(), u = (e.clientX - b.left - map.ox) / map.s + BASE[0], v = (e.clientY - b.top - map.oy) / map.s + BASE[1];
    if (u < WIN[0] || v < WIN[1] || u > WIN[0] + WIN[2]) return;
    var a = (u - 1538.113) / 1478.956, c = (v - 1855.107) / 1478.956, r = 1 + .0189 * (a * a + c * c); a /= r; c /= r;
    var X = .99807 * a + .017 * c + .05978, Y = -.02065 * a - .81647 * c + .57702, Zz = .05862 * a - .57714 * c - .81454, s = (LOW + (FULL - LOW) * prog - 2.4167) / Zz;
    rings.set([.08195 + X * s, -2.67635 + Y * s, clock, force ? .2 : .1], ri * 4); ri = (ri + 1) % 4; lastRing = now;
  }
  try {
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw gl.getProgramInfoLog(pr);
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    ["P", "D", "uO", "uC", "uS", "uH", "uT", "uW", "uA", "uR"].forEach(function (k) { uni[k] = gl.getUniformLocation(pr, k); });
  } catch (err) { window.POOL_ERR = String(err); return still(); }
  var dir = pic.dataset.pool;
  Promise.all([load(dir + "pool-inside.webp"), load(dir + "pool-height.png")]).then(function (a) {
    tex(0, a[0], false); tex(1, a[1], true); gl.uniform1i(uni.P, 0); gl.uniform1i(uni.D, 1);
    cv.setAttribute("aria-hidden", "true"); img.after(cv); place(); ready = true; prog = 0; draw(); btn.hidden = false;
    btn.addEventListener("click", function () { move(to ? 0 : 1); });
    addEventListener("resize", function () { place(); draw(); });
    pic.addEventListener("pointermove", function (e) { ring(e, false); }, { passive: true });
    pic.addEventListener("pointerdown", function (e) { if (e.target !== btn) ring(e, true); }, { passive: true });
    document.addEventListener("visibilitychange", function () { last = 0; go(); });
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; last = 0; if (seen) go(); }).observe(pic);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); still(); });
    pic.pose = function (p, t, r) { cancelAnimationFrame(raf); raf = 0; dead = true; prog = p; clock = t; calm = p < 1 ? 1.4 : 1; wet = LOW; if (r) ring(r, true), clock += r.age; draw(); };
    pic.classList.add("live"); if (!/[?&]pose/.test(location.search)) setTimeout(function () { move(1); }, 450);
  }).catch(still);
})();
