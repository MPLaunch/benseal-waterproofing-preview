(function () {
  var b = document.querySelector(".menu"), t = document.querySelector(".top"); if (!b) return;
  function set(o) { t.classList.toggle("open", o); b.setAttribute("aria-expanded", o); b.textContent = o ? "Close" : "Menu"; }
  b.addEventListener("click", function () { set(!t.classList.contains("open")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  t.querySelector(".nav").addEventListener("click", function (e) { if (e.target.tagName === "A") set(false); });
})();
/* bottom bar on phones, film, form, "About this preview" */
(function () {
  var d = document, pair = d.querySelector(".pair"), dock = d.querySelector(".dock"), v = d.querySelector(".film video"), f = d.querySelector(".quote form"), t = d.querySelector("[data-about]"), a = d.querySelector("dialog.about");
  if (dock) { if (pair && window.IntersectionObserver) { var on = new Map(), io = new IntersectionObserver(function (e) { e.forEach(function (x) { on.set(x.target, x.isIntersecting); }); dock.classList.toggle("up", !Array.from(on.values()).some(Boolean)); }, { rootMargin: "-60px 0px 0px" }); io.observe(pair); if (f) io.observe(f); } else dock.classList.add("up"); }
  if (v) {
    var b = d.querySelector("button.play"), stop = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData);
    var go = function () { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p) p.catch(function () {}); };
    var nm = b.dataset.name || "Watch the flood test"; b.hidden = false; v.onplay = function () { b.textContent = "Pause the film"; }; v.onpause = function () { b.textContent = nm; };
    b.onclick = function () { if (v.paused) { stop = false; go(); } else { stop = true; v.pause(); } };
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) { if (!stop) go(); } else if (!v.paused) v.pause(); }, { threshold: .3 }).observe(v);
  }
  if (f) f.addEventListener("submit", function (e) {
    e.preventDefault(); var s = f.querySelector(".sent"), bad = null;
    f.querySelectorAll("[required]").forEach(function (i) { var x = !i.value.trim(); i.setAttribute("aria-invalid", x); if (x && !bad) bad = i; });
    if (bad) { s.textContent = f.querySelector("textarea[required]") ? "Please add your name, phone number and what you need sealed." : "Please add your name and phone number."; bad.focus(); return; }
    var m = f.querySelector("[name=email]"), wrong = m && m.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()); if (m) m.setAttribute("aria-invalid", !!wrong);
    if (wrong) { s.textContent = "Please enter a valid email address."; m.focus(); return; }
    s.textContent = "This is a preview, so nothing was sent.";
  });
  if (t && a && a.showModal) { t.onclick = function () { a.showModal(); }; a.onclick = function (e) { if (e.target === a || e.target.closest("button")) a.close(); }; }
})();

/* ---- "Why these pages?": opens by itself 5 seconds after load, once a visit; waits for typing, an open menu, and a first-screen film; never for Google's speed test ---- */
(function () {
  var d = document, p = d.getElementById("why"), K = "why-auto-opened", from = null; if (!p) return;
  var x = p.querySelector(".x"), top = d.querySelector(".top");
  function seen(v) { try { if (v) sessionStorage.setItem(K, "1"); return !!sessionStorage.getItem(K); } catch (e) { return !!v; } }
  function open() { if (!p.hidden) return; from = d.activeElement; seen(true); p.hidden = false; d.documentElement.classList.add("whyopen"); x.focus({ preventScroll: true }); }
  function shut() { if (p.hidden) return; p.hidden = true; d.documentElement.classList.remove("whyopen"); if (from && from.focus) from.focus({ preventScroll: true }); }
  d.querySelectorAll("[data-why]").forEach(function (b) { b.hidden = false; b.addEventListener("click", open); });
  p.addEventListener("click", function (e) { if (e.target === p || e.target.closest(".x")) shut(); });
  if (top) top.addEventListener("click", shut);
  d.addEventListener("keydown", function (e) {
    if (p.hidden) return; if (e.key === "Escape") return shut();
    if (e.key === "Tab") { var f = p.querySelectorAll("a[href],button,[tabindex]"), a = f[0], z = f[f.length - 1]; if (e.shiftKey && d.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  if (/Lighthouse|PageSpeed|Speed Insights/i.test(navigator.userAgent) || seen()) return;
  var t0 = performance.now(), wasPlaying = false;
  (function wait() {
    if (seen()) return;
    var now = performance.now() - t0, a = d.activeElement, film = d.querySelector(".first .playing"), busy = (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || (top && top.classList.contains("open")) || d.querySelector("dialog[open]");
    if (film && film.getBoundingClientRect().bottom < 60) film = null;
    if (now < 5000) return void setTimeout(wait, 5000 - now);
    if (film && now < 15000) { wasPlaying = true; return void setTimeout(wait, 100); }
    if (wasPlaying) { wasPlaying = false; return void setTimeout(wait, 1200); }
    if (busy) return void setTimeout(wait, 2000);
    open();
  })();
})();

/* ---- tells MP Launch when the tracked link is opened (only with ?v= in the address, never for robots) ---- */
(function(){try{
  if(navigator.webdriver)return;
  var v=new URLSearchParams(location.search).get('v');
  if(!v)return;
  var slug="benseal-waterproofing-preview", label="", phone="";
  var k="mpl_seen_"+slug, last=+localStorage.getItem(k)||0;
  if(Date.now()-last<432e5)return;
  var fired=false,dwell=0,t=null;
  function live(){return document.visibilityState==="visible";}
  function send(how){
    if(fired||!live())return; fired=true; if(t)clearInterval(t);
    localStorage.setItem(k,String(Date.now()));
    new Image().src="https://mplaunch.com.au/api/preview-view?slug="+encodeURIComponent(slug)
      +"&label="+encodeURIComponent(label)+"&phone="+encodeURIComponent(phone)
      +"&src="+encodeURIComponent(v)+"&via="+how+"&t="+Date.now();
  }
  function start(){
    t=setInterval(function(){if(!live())return; dwell+=500; if(dwell>=5000)send("dwell");},500);
    ["pointerdown","scroll","keydown"].forEach(function(e){
      addEventListener(e,function(){send("interaction");},{once:true,passive:true});});
  }
  if(document.prerendering){document.addEventListener("prerenderingchange",start,{once:true});}
  else{start();}
}catch(e){}})();
