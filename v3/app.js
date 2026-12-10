/* Pay10 homepage — redesign concept. Vanilla JS, no framework. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const inr2 = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ---------- visibility: loops only run while their section is on screen ---------- */
  const live = new WeakMap();
  const subs = new WeakMap();
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      live.set(e.target, e.isIntersecting);
      (subs.get(e.target) || []).forEach(fn => fn(e.isIntersecting));
    }
  }, { rootMargin: '60px 0px' });
  const watch = (el, fn) => { if (!el) return; if (fn) subs.set(el, [...(subs.get(el) || []), fn]); io.observe(el); };
  const isLive = el => live.get(el) === true && !document.hidden && !(el.dataset && el.dataset.paused);
  const until = async el => { while (!isLive(el)) await sleep(200); };
  const wait = async (el, ms) => { await sleep(ms); await until(el); };
  $$('[data-anim]').forEach(s => watch(s));

  function countTo(el, from, to, dur, fmt = inr) {
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function qrSvg(text, ecc = 'M') {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, ecc);
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }

  /* ---------- nav ---------- */
  function nav() {
    const bar = $('#nav');
    const toggle = $('.nav__toggle', bar);
    const sheet = $('#sheet');
    const darks = $$('.section--dark');
    const onScroll = () => {
      bar.classList.toggle('is-scrolled', scrollY > 8);
      const h = bar.offsetHeight;
      const dark = darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= h / 2 && r.bottom >= h / 2; });
      bar.classList.toggle('on-dark', dark && sheet.hidden);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const setOpen = open => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      sheet.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      onScroll();
    };
    toggle.addEventListener('click', () => setOpen(sheet.hidden));
    sheet.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) setOpen(false); });
  }

  /* ---------- hero: WebGL ribbon in the brand gradient ---------- */
  function heroShader() {
    const canvas = $('#heroFx');
    const hero = $('#hero');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const vsrc = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fsrc = `
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform float uPortrait; uniform vec2 uC; uniform float uR;
vec2 hash(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(dot(hash(i), f), dot(hash(i+vec2(1.,0.)), f-vec2(1.,0.)), u.x),
             mix(dot(hash(i+vec2(0.,1.)), f-vec2(0.,1.)), dot(hash(i+vec2(1.,1.)), f-vec2(1.,1.)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ v += a*noise(p); p = m*p; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  float sx = (uv.x - uC.x)*asp;
  vec2 p = vec2(sqrt(sx*sx + 0.0016), uv.y);
  float t = uTime*0.045;
  vec2 q = vec2(fbm(p*1.1 + vec2(0.0, t)), fbm(p*1.1 + vec2(5.2, -t*0.8)));
  vec2 r = vec2(fbm(p*1.3 + 2.0*q + vec2(1.7, 9.2) + t*0.6), fbm(p*1.3 + 2.0*q + vec2(8.3, 2.8) - t*0.5));
  float n = fbm(p*1.0 + 2.1*r);
  vec2 e = (uv - uC) * vec2(asp, 1.0);
  float d = uR - length(e);
  d += n*0.16;
  float mask = smoothstep(0.0, 0.16, d);
  float k = clamp(0.16 + n*0.75 + d*1.55 + (1.0-uv.y)*0.08, 0.0, 1.0);
  vec3 cream = vec3(1.0, 0.973, 0.941);
  vec3 c1 = vec3(1.0, 0.86, 0.45);
  vec3 c2 = vec3(1.0, 0.733, 0.027);
  vec3 c3 = vec3(1.0, 0.506, 0.020);
  vec3 c4 = vec3(0.937, 0.102, 0.137);
  vec3 c5 = vec3(0.50, 0.03, 0.06);
  vec3 col = mix(c1, c2, smoothstep(0.0, 0.28, k));
  col = mix(col, c3, smoothstep(0.28, 0.55, k));
  col = mix(col, c4, smoothstep(0.58, 0.85, k));
  col = mix(col, c5, smoothstep(0.86, 1.0, k)*0.22);
  float folds = sin((r.x*5.0 + r.y*3.0)*2.6 + n*5.0 - uTime*0.18);
  col *= 0.95 + 0.05*folds;
  float sheen = sin(9.0*(r.x - r.y) + n*7.0 - uTime*0.3);
  col += vec3(1.0, 0.92, 0.75) * pow(max(sheen, 0.0), 6.0) * 0.16;
  vec3 c = mix(cream, col, mask);
  c += vec3(1.0, 0.6, 0.15) * smoothstep(-0.1, 0.05, d) * (1.0 - smoothstep(0.05, 0.25, d)) * 0.05;
  gl_FragColor = vec4(c, 1.0);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const v = sh(gl.VERTEX_SHADER, vsrc), f = sh(gl.FRAGMENT_SHADER, fsrc);
    if (!v || !f) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPortrait = gl.getUniformLocation(prog, 'uPortrait');
    const uC = gl.getUniformLocation(prog, 'uC'), uR = gl.getUniformLocation(prog, 'uR');
    const scale = 0.55;
    const size = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uPortrait, innerWidth < 1024 ? 1 : 0);
      const stg = document.getElementById('heroStage'), phn = document.getElementById('heroPhone');
      if (stg && phn) {
        const ch = canvas.clientHeight || 1, cw = canvas.clientWidth || 1;
        const pcy = stg.offsetTop + phn.offsetHeight * 0.5;
        gl.uniform2f(uC, 0.5, 1 - pcy / ch);
        gl.uniform1f(uR, Math.min(Math.max(phn.offsetHeight * 0.92, cw * 0.32), 680) / ch);
      }
    };
    size();
    addEventListener('resize', debounce(() => { size(); render(performance.now()); }, 120));
    const t0 = performance.now() - 12000;
    const render = now => { gl.uniform1f(uTime, (now - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    canvas.style.background = 'none';
    render(performance.now());
    if (document.fonts) document.fonts.ready.then(() => { size(); render(performance.now()); });
    if (reduce) return;
    let raf = 0;
    const loop = now => { if (!hero.dataset.paused) render(now); raf = requestAnimationFrame(loop); };
    watch(hero, on => { cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop); });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && isLive(hero)) raf = requestAnimationFrame(loop); });
  }

  /* ---------- hero: a UPI payment, both sides ---------- */
  function heroPhone() {
    const hero = $('#hero');
    const phone = $('#heroPhone');
    $('#heroQr').innerHTML = qrSvg('Pay10 redesign concept · Annapurna Sweets · ₹240');

    const burst = $('.burst', phone);
    const cols = ['#FFBB07', '#FF8105', '#EF1A23', '#18B26B', '#FFD27A'];
    for (let i = 0; i < 24; i++) {
      const el = document.createElement('i');
      const a = (i / 24) * Math.PI * 2 + rand(-.25, .25);
      const d = rand(4.5, 9);
      el.style.cssText = `--c:${pick(cols)};--x:${(Math.cos(a) * d).toFixed(2)}em;--y:${(Math.sin(a) * d - 1.5).toFixed(2)}em;--rot:${Math.round(rand(-300, 300))}deg;--dl:${Math.round(rand(0, 140))}ms`;
      burst.appendChild(el);
    }

    const set = s => { phone.dataset.state = s; };
    const amountEl = $('[data-amount]', phone);
    const pins = $$('.pin i', phone);
    const scanBtn = $('[data-act="scan"]', phone);
    const payBtn = $('.pay-btn', phone);
    const sb = $('#sbCard');
    const sbText = $('strong', sb);
    const st = $('#stCard');
    const stVal = $('[data-settle]', st);
    const liveBar = $('.bars__live', st);
    let total = 148240;
    let h = 0.64;

    if (reduce) {
      set('success');
      sb.classList.add('is-on');
      pins.forEach(p => p.classList.add('on'));
      return;
    }
    (async () => {
      await sleep(900);
      for (;;) {
        await until(hero);
        set('home');
        sb.classList.remove('is-on');
        sbText.textContent = 'Ready for the next payment';
        await wait(hero, 1800);
        scanBtn.classList.add('is-tap'); await sleep(260); scanBtn.classList.remove('is-tap');
        set('scan');
        await wait(hero, 2700);
        amountEl.textContent = '₹';
        set('amount');
        await sleep(500);
        for (const ch of '240') { amountEl.textContent += ch; await sleep(170); }
        await wait(hero, 800);
        payBtn.classList.add('is-tap'); await sleep(220); payBtn.classList.remove('is-tap');
        pins.forEach(p => p.classList.remove('on'));
        set('pin');
        await sleep(550);
        for (const p of pins) { p.classList.add('on'); await sleep(150); }
        await sleep(350);
        set('success');
        await sleep(650);
        sb.classList.add('is-on');
        sbText.textContent = '“₹240 received on Pay10”';
        addCollected(240);
        h = h > 0.9 ? 0.5 : h + 0.07;
        liveBar.style.setProperty('--h', h.toFixed(2));
        await wait(hero, 3600);
      }
    })();
  }

  /* ---------- gateway: smart routing diagram ---------- */
  function routing() {
    const host = $('#routing');
    const section = $('#gateway');
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs = {}, parent) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(el);
      return el;
    };
    const methods = [['UPI', 'i-bolt'], ['Cards', 'i-card'], ['Netbanking', 'i-bank'], ['Pay10 Wallet', 'i-wallet'], ['UPI QR', 'i-qr'], ['Payment links', 'i-link']];
    const amounts = [499, 1299, 2450, 799, 349, 3999, 1149, 15000, 649, 5400, 229];
    let best = 0;
    const health = [5, 4, 4];
    let settled = 2847390;
    let S = null;
    const pulses = [];

    function build() {
      const W = host.clientWidth, H = host.clientHeight;
      host.innerHTML = '';
      pulses.length = 0;
      const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }, host);
      const defs = mk('defs', {}, svg);
      const rg = mk('radialGradient', { id: 'hubGlow' }, defs);
      mk('stop', { offset: '0', 'stop-color': '#FF8105', 'stop-opacity': '.32' }, rg);
      mk('stop', { offset: '1', 'stop-color': '#FF8105', 'stop-opacity': '0' }, rg);
      const vertical = W < 720;
      const pad = vertical ? 16 : 36;
      let chips, hub, rts, bank;
      if (!vertical) {
        const cw = Math.min(196, W * 0.16), ch = 48;
        const gap = (H - 2 * pad - ch * 6) / 5;
        chips = methods.map((m, i) => ({ x: pad, y: pad + i * (ch + gap), w: cw, h: ch }));
        hub = { x: W * 0.43, y: H / 2, r: 60 };
        const rw = Math.min(196, W * 0.155), rh = 62;
        rts = [0, 1, 2].map(i => ({ x: W * 0.6, y: H / 2 + (i - 1) * (rh + 34) - rh / 2, w: rw, h: rh }));
        bank = { w: Math.min(240, W * 0.19), h: 156 };
        bank.x = W - pad - bank.w; bank.y = H / 2 - bank.h / 2;
      } else {
        const cw = (W - 2 * pad - 10) / 2, ch = 44;
        chips = methods.map((m, i) => ({ x: pad + (i % 2) * (cw + 10), y: pad + Math.floor(i / 2) * (ch + 10), w: cw, h: ch }));
        hub = { x: W / 2, y: pad + 3 * (ch + 10) + 84, r: 48 };
        const rw = (W - 2 * pad - 16) / 3, rh = 72;
        rts = [0, 1, 2].map(i => ({ x: pad + i * (rw + 8), y: hub.y + 112, w: rw, h: rh }));
        bank = { x: pad, w: W - 2 * pad, h: 124 };
        bank.y = H - pad - bank.h;
      }
      const curve = (sx, sy, ex, ey, vert) => {
        if (vert) { const my = (sy + ey) / 2; return `M${sx},${sy} C${sx},${my} ${ex},${my} ${ex},${ey}`; }
        const mx = (sx + ex) / 2; return `M${sx},${sy} C${mx},${sy} ${mx},${ey} ${ex},${ey}`;
      };
      const inPaths = chips.map(c => mk('path', {
        class: 'rt-path',
        d: vertical ? curve(c.x + c.w / 2, c.y + c.h, hub.x, hub.y - hub.r, true) : curve(c.x + c.w, c.y + c.h / 2, hub.x - hub.r, hub.y, false)
      }, svg));
      const outPaths = rts.map(r => mk('path', {
        class: 'rt-path rt-path--out',
        d: vertical ? curve(hub.x, hub.y + hub.r, r.x + r.w / 2, r.y, true) : curve(hub.x + hub.r, hub.y, r.x, r.y + r.h / 2, false)
      }, svg));
      const bankPaths = rts.map(r => mk('path', {
        class: 'rt-path rt-path--out',
        d: vertical ? curve(r.x + r.w / 2, r.y + r.h, bank.x + bank.w / 2, bank.y, true) : curve(r.x + r.w, r.y + r.h / 2, bank.x, bank.y + bank.h / 2, false)
      }, svg));

      const chipEls = chips.map((c, i) => {
        const g = mk('g', { class: 'rt-chip', transform: `translate(${c.x},${c.y})` }, svg);
        mk('rect', { width: c.w, height: c.h, rx: 12 }, g);
        mk('use', { href: '#' + methods[i][1], x: 12, y: (c.h - 20) / 2, width: 20, height: 20, class: 'rt-ic' }, g);
        const t = mk('text', { x: 40, y: c.h / 2 + 5 }, g);
        t.textContent = methods[i][0];
        return g;
      });

      const hg = mk('g', {}, svg);
      mk('circle', { cx: hub.x, cy: hub.y, r: hub.r * 2, class: 'rt-hub-glow' }, hg);
      mk('circle', { cx: hub.x, cy: hub.y, r: hub.r + 11, class: 'rt-hub-ring' }, hg);
      mk('circle', { cx: hub.x, cy: hub.y, r: hub.r, class: 'rt-hub-core' }, hg);
      const lw = hub.r * 1.2, lh = lw * 62 / 99;
      mk('image', { href: 'https://www.pay10.in/images/common/logo.svg', x: hub.x - lw / 2, y: hub.y - lh / 2, width: lw, height: lh }, hg);
      const hl = mk('text', { x: vertical ? hub.x + hub.r + 18 : hub.x, y: vertical ? hub.y + 5 : hub.y + hub.r + 34, class: 'rt-hub-label' }, hg);
      if (vertical) hl.setAttribute('style', 'text-anchor:start');
      hl.textContent = 'Smart routing';

      const rtEls = rts.map((r, i) => {
        const g = mk('g', { class: 'rt-route', transform: `translate(${r.x},${r.y})` }, svg);
        mk('rect', { width: r.w, height: r.h, rx: 12 }, g);
        const t = mk('text', { x: vertical ? 10 : 16, y: 24 }, g);
        t.textContent = vertical ? 'Route ' + 'ABC'[i] : 'Acquirer ' + 'ABC'[i];
        const tag = mk('text', { x: vertical ? 10 : 16, y: r.h - (vertical ? 11 : 14), class: 'rt-tag' }, g);
        const hb = mk('g', { class: 'rt-health h5', transform: vertical ? 'translate(10,32)' : `translate(${r.w - 16 - 33},15)` }, g);
        for (let k = 0; k < 5; k++) mk('rect', { x: k * 7, y: 0, width: 5, height: 10, rx: 1.5 }, hb);
        return { g, tag, hb };
      });

      const bg = mk('g', { class: 'rt-bank', transform: `translate(${bank.x},${bank.y})` }, svg);
      mk('rect', { width: bank.w, height: bank.h, rx: 18 }, bg);
      mk('use', { href: '#i-bank', x: 18, y: 18, width: 22, height: 22, style: 'color:#FFBB07' }, bg);
      const bt = mk('text', { x: 48, y: 35, class: 'rt-bank-t' }, bg); bt.textContent = 'Your bank account';
      const bv = mk('text', { x: 18, y: vertical ? 80 : 88, class: 'rt-bank-v' }, bg); bv.textContent = inr(settled);
      const bs = mk('text', { x: 18, y: vertical ? 104 : 118, class: 'rt-bank-s' }, bg); bs.textContent = '● Settled today';
      const pg = mk('g', {}, svg);

      S = { svg, inPaths, outPaths, bankPaths, chipEls, rtEls, bv, pg, lens: new Map() };
      [...inPaths, ...outPaths, ...bankPaths].forEach(p => S.lens.set(p, p.getTotalLength()));
      applyRoutes();
      if (reduce) {
        // a still frame: three payments on their way
        [[0, 0, .6], [3, 1, .4], [1, 2, .7]].forEach(([m, seg, k]) => {
          const path = seg === 0 ? inPaths[m] : seg === 1 ? outPaths[best] : bankPaths[best];
          const pt = path.getPointAtLength(S.lens.get(path) * k);
          mk('circle', { cx: pt.x, cy: pt.y, r: 4.5, class: 'rt-pulse' }, pg);
        });
      }
    }

    function applyRoutes() {
      S.rtEls.forEach((r, i) => {
        r.g.classList.toggle('is-best', i === best);
        r.g.classList.toggle('is-slow', health[i] <= 2);
        r.hb.setAttribute('class', 'rt-health h' + health[i]);
        r.tag.textContent = i === best ? 'Best path' : health[i] <= 2 ? 'Slowing down' : 'Standby';
      });
      S.outPaths.forEach((p, i) => p.classList.toggle('is-best', i === best));
      S.bankPaths.forEach((p, i) => p.classList.toggle('is-best', i === best));
    }

    function spawn() {
      const i = Math.floor(Math.random() * methods.length);
      const el = mk('circle', { r: 4.5, class: 'rt-pulse rt-pulse--in' }, S.pg);
      const chip = S.chipEls[i];
      chip.classList.add('is-hot');
      setTimeout(() => chip.classList.remove('is-hot'), 450);
      pulses.push({ m: i, seg: 0, d: 0, route: best, el });
    }

    function step(dt) {
      for (let k = pulses.length - 1; k >= 0; k--) {
        const p = pulses[k];
        const path = p.seg === 0 ? S.inPaths[p.m] : p.seg === 1 ? S.outPaths[p.route] : S.bankPaths[p.route];
        const L = S.lens.get(path);
        p.d += dt * (p.seg === 1 ? 0.42 : 0.34);
        if (p.d >= L) {
          p.d -= L;
          p.seg++;
          if (p.seg === 1) { p.route = best; p.el.setAttribute('class', 'rt-pulse'); }
          if (p.seg === 3) {
            settled += pick(amounts);
            S.bv.textContent = inr(settled);
            p.el.remove();
            pulses.splice(k, 1);
            continue;
          }
          continue;
        }
        const pt = path.getPointAtLength(p.d);
        p.el.setAttribute('cx', pt.x.toFixed(1));
        p.el.setAttribute('cy', pt.y.toFixed(1));
      }
    }

    build();
    addEventListener('resize', debounce(() => { const w = host.clientWidth; if (Math.abs(w - (S && +S.svg.getAttribute('viewBox').split(' ')[2])) > 4) build(); }, 160));
    if (reduce) return;

    let raf = 0, last = 0, next = 0, running = false;
    const tick = now => {
      if (!running) return;
      const dt = Math.min(48, now - (last || now));
      last = now;
      if (now > next) { spawn(); next = now + rand(300, 620); }
      step(dt);
      raf = requestAnimationFrame(tick);
    };
    watch(section, on => {
      running = on;
      cancelAnimationFrame(raf);
      if (on) { last = 0; raf = requestAnimationFrame(tick); }
    });
    (async () => {
      for (;;) {
        await wait(section, 5200);
        const old = best;
        health[old] = 2; applyRoutes();
        await wait(section, 1100);
        best = [0, 1, 2].filter(i => i !== old).sort((a, b) => health[b] - health[a])[0];
        health[best] = 5; applyRoutes();
        await wait(section, 3400);
        health[old] = 4; applyRoutes();
      }
    })();
  }

  /* ---------- UPI cards ---------- */
  function upiCards() {
    const sec = $('#upi');

    // dynamic QR
    const qr = $('#uQr');
    const code = $('#dqCode');
    const oid = $('[data-oid]', qr);
    const oamt = $('[data-oamt]', qr);
    const orders = [[4817, 1299], [4818, 649], [4819, 2180], [4820, 349], [4821, 5400]];
    let k = 0;
    const render = () => {
      const [id, amt] = orders[k % orders.length];
      oid.textContent = '#' + id;
      oamt.textContent = inr(amt);
      code.innerHTML = qrSvg(`Pay10 redesign concept · Order #${id} · ₹${amt}`);
    };
    render();

    // intent, autopay, links
    const intent = $('#uIntent');
    const auto = $('#uAuto');
    const months = $$('.ap__months i', auto);
    const apMsg = $('[data-apmsg]', auto);
    const link = $('#uLink');
    const ltext = $('[data-ltext]', link);
    const linkLabel = 'Diwali hamper · ₹2,500';

    if (reduce) {
      qr.dataset.step = 'paid';
      intent.dataset.step = 'ok';
      months.slice(0, 4).forEach(m => m.classList.add('done'));
      link.dataset.step = 'paid';
      ltext.textContent = linkLabel;
      return;
    }

    (async () => {
      for (;;) {
        qr.dataset.step = 'gen'; await wait(sec, 1500);
        qr.dataset.step = 'scan'; await wait(sec, 1200);
        qr.dataset.step = 'paid'; await wait(sec, 1600);
        qr.dataset.step = 'out'; await sleep(400);
        k++; render();
      }
    })();

    (async () => {
      await sleep(600);
      for (;;) {
        intent.dataset.step = 'a'; await wait(sec, 1400);
        intent.dataset.step = 'tap'; await sleep(260);
        intent.dataset.step = 'open'; await wait(sec, 1500);
        intent.dataset.step = 'ok'; await wait(sec, 1700);
      }
    })();

    (async () => {
      for (;;) {
        months.forEach(m => m.classList.remove('done', 'now'));
        apMsg.textContent = 'Debited on the 5th, automatically';
        await wait(sec, 700);
        for (const m of months) {
          m.classList.add('done', 'now');
          await wait(sec, 620);
          m.classList.remove('now');
        }
        apMsg.textContent = '6 of 6 debits collected';
        await wait(sec, 1800);
      }
    })();

    (async () => {
      await sleep(300);
      for (;;) {
        link.dataset.step = 'a';
        ltext.textContent = '';
        await wait(sec, 500);
        for (const ch of linkLabel) { ltext.textContent += ch; await sleep(55); }
        await wait(sec, 600);
        link.dataset.step = 'sent'; await wait(sec, 1400);
        link.dataset.step = 'paid'; await wait(sec, 2200);
      }
    })();
  }

  /* ---------- apps ---------- */
  function apps() {
    const sec = $('#apps');
    const stage = $('.apps__stage', sec);
    const tabs = $$('.apps__tabs [role="tab"]', sec);
    const ind = $('.apps__tabs-ind', sec);
    const moveInd = () => {
      const t = tabs.find(b => b.getAttribute('aria-selected') === 'true');
      ind.style.width = t.offsetWidth + 'px';
      ind.style.transform = `translateX(${t.offsetLeft - 5}px)`;
    };
    const select = which => {
      tabs.forEach(b => {
        const on = (which === 'c') === (b.id === 'tabC');
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        $('#' + b.getAttribute('aria-controls')).hidden = !on;
      });
      stage.dataset.show = which;
      moveInd();
    };
    tabs.forEach(b => b.addEventListener('click', () => select(b.id === 'tabC' ? 'c' : 'b')));
    tabs.forEach((b, i) => b.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + 1) % 2]; n.focus(); n.click(); }
    }));
    $$('.is-app', sec).forEach(p => p.addEventListener('click', () => select('c')));
    $$('.is-biz', sec).forEach(p => p.addEventListener('click', () => select('b')));
    select('c');
    addEventListener('resize', debounce(moveInd, 100));
    document.fonts && document.fonts.ready.then(moveInd);


    const cq = $('[data-cqqr]', sec);
    if (cq) cq.innerHTML = qrSvg('Pay10 Biz · Annapurna Sweets');

    // consumer: pay a bill
    const pc = $('#phoneC');
    // merchant: payments arriving
    const list = $('[data-bzlist]', sec);
    const totalEl = $('[data-bztotal]', sec);
    let total = 38460;
    const kinds = [['UPI', 'i-bolt'], ['Counter QR', 'i-qr'], ['Card on POS', 'i-card'], ['Soundbox', 'i-speaker'], ['Payment link', 'i-link']];
    const who = ['Priya S.', 'Rohit M.', 'Order #4821', 'Neha K.', 'Table 6', 'Arjun D.', 'Walk-in', 'Kavya R.'];
    const amts = [240, 120, 1299, 85, 460, 2150, 310, 75, 640];
    const row = (isNew, t) => {
      const [k, ic] = pick(kinds);
      const amt = pick(amts);
      const li = document.createElement('li');
      if (isNew) li.className = 'is-new';
      li.innerHTML = `<span class="m"><svg><use href="#${ic}"/></svg></span><span class="t"><b>${pick(who)}</b><small>${k} · ${t}</small></span><span class="a">+${inr(amt)}</span>`;
      return { li, amt };
    };
    ['2 min ago', '5 min ago', '9 min ago', '12 min ago'].forEach(t => list.appendChild(row(false, t).li));

    // send money: digits typed on the keypad, then sent
    const pd = $('#phoneD'), amtEl = $('[data-smamt]', pd), sentEl = $('[data-smsent]', pd);
    // settlements: bars move, total counts up, a new settlement lands
    const stList = $('[data-stlist]', sec), stTotal = $('[data-sttotal]', sec), stBars = $$('[data-stbars] i', sec);
    let stSum = 148240;
    const stRow = (amt, t) => { const li = document.createElement('li'); li.innerHTML = `<span><b>${inr(amt)}</b><small>To bank ••2290 · ${t}</small></span><em>Settled</em>`; return li; };
    [[42180, '10:30 AM'], [38920, 'Yesterday']].forEach(([a, t]) => stList.appendChild(stRow(a, t)));

    if (reduce) { pc.dataset.step = 'done'; amtEl.textContent = '1,500'; return; }

    (async () => {
      const plans = ['1500', '750', '2400', '320'];
      for (let n = 0; ; n++) {
        const digits = plans[n % plans.length];
        pd.dataset.step = 'type'; amtEl.textContent = '0';
        await wait(sec, 900);
        let typed = '';
        for (const d of digits) {
          const key = $(`[data-k="${d}"]`, pd);
          key.classList.add('is-hit'); setTimeout(() => key.classList.remove('is-hit'), 220);
          typed += d; amtEl.textContent = Number(typed).toLocaleString('en-IN');
          await sleep(420);
        }
        await wait(sec, 600);
        pd.dataset.step = 'press'; await sleep(300);
        sentEl.textContent = inr(Number(digits)) + ' sent';
        pd.dataset.step = 'done'; await wait(sec, 2200);
      }
    })();

    (async () => {
      for (;;) {
        await wait(sec, 2600);
        const amt = pick([12480, 8640, 21350, 5320, 16900]);
        stBars.forEach((b, i) => { if (i < stBars.length - 1) b.style.setProperty('--h', stBars[i + 1].style.getPropertyValue('--h')); });
        stBars[stBars.length - 1].style.setProperty('--h', Math.round(rand(45, 95)) + '%');
        stList.prepend(stRow(amt, 'just now'));
        while (stList.children.length > 3) stList.lastElementChild.remove();
        countTo(stTotal, stSum, stSum + amt, 800); stSum += amt;
      }
    })();

    (async () => {
      for (;;) {
        pc.dataset.step = 'list'; await wait(sec, 1500);
        pc.dataset.step = 'tap'; await sleep(320);
        pc.dataset.step = 'bill'; await wait(sec, 1500);
        pc.dataset.step = 'pay'; await sleep(320);
        pc.dataset.step = 'done'; await wait(sec, 2400);
      }
    })();

    (async () => {
      for (;;) {
        await wait(sec, 1700);
        $$('li.is-new', list).forEach(l => l.classList.remove('is-new'));
        const { li, amt } = row(true, 'just now');
        list.prepend(li);
        while (list.children.length > 4) list.lastElementChild.remove();
        countTo(totalEl, total, total + amt, 700);
        total += amt;
      }
    })();

    // Each column holds its phones twice, so the loop has no seam. The second set is a still copy.
    const hooks = ['data-bzlist', 'data-bztotal', 'data-stlist', 'data-stbars', 'data-sttotal', 'data-smamt', 'data-smsent', 'data-cqqr', 'data-k'];
    $$('.wall__track', sec).forEach(track => {
      const originals = [...track.children];
      originals.forEach(p => {
        const c = p.cloneNode(true);
        c.removeAttribute('id');
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('role');
        c.inert = true;
        c.dataset.copy = '1';
        track.appendChild(c);
      });
      setTimeout(() => {
        originals.forEach((p, i) => {
          const c = track.children[originals.length + i];
          c.querySelector('.phone__screen').innerHTML = p.querySelector('.phone__screen').innerHTML;
          hooks.forEach(h => c.querySelectorAll('[' + h + ']').forEach(el => el.removeAttribute(h)));
        });
      }, 1500);
      originals.forEach(p => { p.dataset.src = '1'; });
    });
    $$('.wall .is-app', sec).forEach(p => p.addEventListener('click', () => select('c')));
    $$('.wall .is-biz', sec).forEach(p => p.addEventListener('click', () => select('b')));
  }

  /* ---------- world: globe + currency card ---------- */
  function world() {
    const sec = $('#world');
    const canvas = $('#globe');
    const ctx = canvas.getContext('2d');
    const card = $('#fxCard');
    const el = n => $(`[data-${n}]`, card);
    const lead = $('[data-wlead]', sec);
    const segBtns = $$('.seg [role="tab"]', sec);
    const segInd = $('.seg__ind', sec);
    const D2R = Math.PI / 180;
    const HOME = { lat: 22.5, lon: 78.9 };
    const cities = [
      { n: 'London', c: 'GB', lat: 51.5, lon: -0.13, cur: 'GBP', sym: '£', rate: 118.2, amt: 1200, note: 'export invoice #EX-2291' },
      { n: 'Dubai', c: 'AE', lat: 25.2, lon: 55.27, cur: 'AED', sym: 'AED ', rate: 24.1, amt: 4500, note: 'wholesale order #DX-118' },
      { n: 'Singapore', c: 'SG', lat: 1.35, lon: 103.8, cur: 'SGD', sym: 'S$', rate: 68.4, amt: 2300, note: 'annual software licence' },
      { n: 'Frankfurt', c: 'DE', lat: 50.1, lon: 8.68, cur: 'EUR', sym: '€', rate: 103.4, amt: 960, note: 'textile export, 40 units' },
      { n: 'New York', c: 'US', lat: 40.7, lon: -74, cur: 'USD', sym: '$', rate: 88.6, amt: 1850, note: 'design services invoice' },
      { n: 'Nairobi', c: 'KE', lat: -1.29, lon: 36.8, cur: 'USD', sym: '$', rate: 88.6, amt: 640, note: 'pharma supply order' },
      { n: 'Sydney', c: 'AU', lat: -33.9, lon: 151.2, cur: 'AUD', sym: 'A$', rate: 58.3, amt: 1400, note: 'tuition fee payment' }
    ];
    // India's official outline (Survey of India position: full Jammu & Kashmir, Ladakh and Arunachal Pradesh), simplified. Source: Natural Earth, India point of view.
    const INDIA = [[78.92,33.39],[79.46,33.25],[79.33,32.99],[79.62,32.73],[79.44,32.53],[79.32,32.59],[78.94,32.35],[78.77,32.46],[78.74,32.63],[78.38,32.55],[78.46,32.23],[78.74,31.96],[78.67,31.77],[78.82,31.61],[78.7,31.51],[78.75,31.31],[78.92,31.27],[79.13,31.44],[79.4,31.02],[79.85,30.95],[80.22,30.73],[80.18,30.56],[81.0,30.21],[80.37,29.76],[80.39,29.6],[80.21,29.42],[80.26,29.2],[80.04,28.84],[80.33,28.63],[80.49,28.56],[80.56,28.68],[81.17,28.36],[81.3,28.13],[81.4,28.16],[81.86,27.85],[82.03,27.91],[82.4,27.68],[82.68,27.69],[82.75,27.49],[83.28,27.33],[83.39,27.47],[83.85,27.35],[83.83,27.43],[84.12,27.51],[84.61,27.31],[84.64,27.03],[85.29,26.74],[85.61,26.85],[85.83,26.57],[86.28,26.61],[86.71,26.41],[87.04,26.58],[87.11,26.4],[87.3,26.35],[87.87,26.46],[88.01,26.37],[88.17,26.74],[87.97,27.11],[88.16,27.77],[88.1,27.93],[88.59,28.11],[88.8,28.01],[88.86,27.86],[88.74,27.53],[88.89,27.32],[88.73,27.15],[88.85,26.95],[89.1,26.82],[89.34,26.85],[89.81,26.7],[90.35,26.9],[90.72,26.77],[91.3,26.77],[91.42,26.87],[91.88,26.8],[92.07,26.89],[91.99,27.12],[92.09,27.29],[91.98,27.47],[91.6,27.53],[91.56,27.85],[91.95,27.72],[92.24,27.87],[92.3,27.79],[92.57,27.85],[92.74,27.99],[92.68,28.13],[93.21,28.34],[93.32,28.6],[93.93,28.68],[93.99,28.84],[94.35,29.02],[94.29,29.15],[94.6,29.32],[94.78,29.17],[95.37,29.04],[95.8,29.35],[96.35,29.27],[96.17,29.11],[96.2,28.94],[96.46,28.99],[96.6,28.71],[96.3,28.42],[97.12,28.37],[97.32,28.22],[97.36,27.99],[96.86,27.6],[97.12,27.09],[96.71,27.36],[96.14,27.26],[95.41,26.7],[95.12,26.61],[95.04,26.29],[95.15,26.05],[95.0,25.92],[95.01,25.74],[94.61,25.39],[94.55,25.2],[94.71,25.03],[94.13,23.86],[93.31,24.06],[93.43,23.68],[93.37,23.13],[93.27,23.01],[93.14,23.03],[93.07,22.69],[93.17,22.26],[92.88,21.96],[92.68,22.15],[92.58,21.98],[92.26,23.71],[92.02,23.64],[91.92,23.72],[91.94,23.5],[91.74,23.27],[91.8,23.09],[91.59,22.94],[91.39,23.26],[91.31,23.1],[91.14,23.63],[91.36,24.1],[91.58,24.1],[91.73,24.23],[91.88,24.16],[91.9,24.34],[92.11,24.41],[92.22,24.89],[92.38,24.84],[92.48,24.93],[92.03,25.18],[90.36,25.15],[89.82,25.28],[89.83,25.98],[89.65,26.22],[89.54,25.96],[89.34,26.0],[89.12,26.15],[89.04,26.38],[88.89,26.39],[89.02,26.23],[88.66,26.26],[88.66,26.42],[88.37,26.61],[88.32,26.47],[88.5,26.35],[88.16,26.14],[88.09,25.83],[88.53,25.5],[88.77,25.5],[88.98,25.28],[88.92,25.17],[88.44,25.19],[88.32,24.87],[88.11,24.92],[88.02,24.65],[88.48,24.32],[88.74,24.29],[88.71,23.93],[88.58,23.86],[88.54,23.65],[88.77,23.49],[88.7,23.25],[88.96,23.2],[88.84,22.98],[89.08,22.15],[89.06,21.94],[88.91,21.97],[89.08,21.62],[88.89,21.65],[88.86,21.77],[88.86,21.64],[88.71,21.58],[88.76,22.13],[88.63,21.95],[88.66,22.21],[88.57,21.56],[88.49,21.56],[88.5,21.95],[88.46,21.62],[88.33,21.72],[88.31,21.61],[88.26,21.8],[88.25,21.55],[88.15,21.96],[88.2,22.17],[88.01,22.24],[87.91,22.42],[88.16,22.09],[87.83,21.73],[87.2,21.55],[86.92,21.33],[86.84,21.08],[86.97,20.81],[86.88,20.78],[87.04,20.7],[86.75,20.49],[86.75,20.31],[86.5,20.18],[86.43,20.0],[86.15,20.14],[86.37,19.96],[86.27,19.91],[85.48,19.67],[85.57,19.88],[85.27,19.78],[85.12,19.48],[85.25,19.66],[85.39,19.69],[85.33,19.58],[85.58,19.69],[84.74,19.15],[84.74,19.03],[84.11,18.3],[83.45,17.92],[83.24,17.59],[82.37,17.11],[82.25,16.93],[82.31,16.85],[82.37,16.91],[82.31,16.58],[81.76,16.32],[81.26,16.33],[81.01,15.78],[80.9,16.03],[80.81,15.72],[80.78,15.88],[80.67,15.91],[80.28,15.7],[80.05,15.09],[80.2,14.57],[80.05,14.21],[80.14,14.23],[80.31,13.44],[80.14,13.73],[80.05,13.62],[80.33,13.43],[80.33,13.2],[80.18,12.53],[79.79,11.77],[79.82,11.38],[79.68,11.3],[79.83,11.34],[79.86,10.29],[79.29,10.25],[79.28,10.04],[78.91,9.47],[79.07,9.3],[79.34,9.32],[79.45,9.16],[78.99,9.28],[78.41,9.1],[78.18,8.88],[78.06,8.36],[77.51,8.08],[77.0,8.37],[76.54,8.91],[76.67,9.01],[76.53,8.95],[76.36,9.33],[76.24,9.95],[76.34,9.7],[76.36,9.82],[76.36,9.52],[76.5,9.53],[76.18,10.11],[76.24,10.24],[76.15,10.22],[75.74,11.37],[75.32,11.9],[75.39,11.97],[75.19,12.02],[74.83,12.82],[74.94,12.88],[74.82,12.86],[74.69,13.38],[74.74,13.65],[74.5,14.03],[74.43,14.48],[74.1,14.79],[74.24,14.88],[74.11,14.85],[73.91,15.08],[73.89,15.34],[73.78,15.41],[73.97,15.37],[73.74,15.57],[73.84,15.66],[73.72,15.63],[73.45,16.07],[73.13,17.56],[73.2,17.59],[72.93,18.22],[73.06,18.19],[73.07,18.27],[72.91,18.36],[72.91,18.52],[73.01,18.47],[72.86,18.68],[72.93,18.83],[73.0,18.73],[72.9,18.89],[73.06,19.02],[72.97,19.16],[72.77,18.95],[72.79,19.31],[73.05,19.22],[72.76,19.38],[72.88,19.53],[72.72,19.54],[72.65,19.85],[72.95,20.76],[72.84,20.84],[72.81,21.13],[72.62,21.11],[72.73,21.2],[72.56,21.39],[72.75,21.45],[72.58,21.42],[72.82,21.64],[73.13,21.76],[72.55,21.67],[72.57,21.85],[72.73,21.99],[72.5,21.98],[72.58,22.19],[72.92,22.27],[72.47,22.23],[72.4,22.37],[72.33,22.26],[72.15,22.28],[72.31,22.23],[72.31,22.08],[72.1,22.01],[72.03,21.94],[72.17,21.84],[72.06,21.9],[72.1,21.84],[72.0,21.8],[72.17,21.79],[72.3,21.63],[72.1,21.21],[71.14,20.77],[70.74,20.72],[70.05,21.15],[68.94,22.3],[69.07,22.48],[69.21,22.27],[69.48,22.34],[69.52,22.45],[69.62,22.36],[69.73,22.48],[69.79,22.42],[70.18,22.56],[70.5,23.1],[70.39,22.94],[70.13,22.99],[69.59,22.76],[68.87,23.02],[68.42,23.45],[68.41,23.62],[68.82,23.88],[68.33,23.59],[68.14,23.61],[68.28,23.67],[68.16,23.76],[68.26,23.94],[68.72,23.97],[68.75,24.33],[68.84,24.24],[68.9,24.32],[69.97,24.17],[70.42,24.4],[70.56,24.42],[70.57,24.27],[70.76,24.23],[71.08,24.41],[70.95,24.58],[71.06,24.68],[70.65,25.4],[70.65,25.67],[70.25,25.71],[70.06,25.98],[70.16,26.53],[69.5,26.74],[69.53,27.13],[70.34,28.01],[70.53,28.02],[70.83,27.7],[71.87,27.96],[72.35,28.77],[72.93,29.05],[73.37,29.93],[73.94,30.19],[73.85,30.37],[74.32,30.89],[74.66,31.08],[74.51,31.18],[74.62,31.46],[74.49,31.71],[74.55,31.83],[75.36,32.26],[75.02,32.47],[74.69,32.47],[74.67,32.84],[74.35,32.77],[73.62,33.12],[73.44,34.52],[74.02,34.88],[74.12,35.11],[73.72,35.22],[73.77,35.52],[73.31,35.6],[73.09,35.88],[72.52,35.9],[72.59,36.26],[72.98,36.47],[73.08,36.7],[73.88,36.71],[73.71,36.89],[74.04,36.82],[74.66,37.05],[74.87,36.91],[75.1,36.99],[75.35,36.92],[75.43,36.72],[75.73,36.72],[75.98,36.45],[76.72,36.16],[76.84,35.86],[77.47,35.65],[77.52,35.48],[78.1,35.54],[78.66,35.85],[79.13,35.84],[79.29,35.98],[79.74,35.8],[80.0,35.84],[80.33,35.48],[80.05,34.67],[79.87,34.66],[79.71,34.42],[79.52,34.43],[79.55,34.21],[79.41,34.02],[78.9,33.98],[79.01,33.63],[78.9,33.62]];
    const inIndia = (lon, lat) => {
      let inside = false;
      for (let i = 0, j = INDIA.length - 1; i < INDIA.length; j = i++) {
        const [xi, yi] = INDIA[i], [xj, yj] = INDIA[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    let mode = 'in';
    let active = 0;
    let W = 0, H = 0, R = 0, cx = 0, cy = 0;
    let rotLon = 68, rotLat = 16;

    // fallback dots until the land data arrives
    const fb = [];
    for (let lat = -78; lat <= 78; lat += 5) {
      const n = Math.max(1, Math.round(72 * Math.cos(lat * D2R)));
      for (let j = 0; j < n; j++) fb.push(lat, -180 + (j + .5) * 360 / n);
    }
    let pts = new Float32Array(fb);
    let india = null;

    const vec = (lat, lon) => { const p = lat * D2R, l = lon * D2R; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
    const arcs = cities.map(c => {
      const a = vec(c.lat, c.lon), b = vec(HOME.lat, HOME.lon);
      const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      const om = Math.acos(dot);
      const N = 72;
      const out = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
        const v = [a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2];
        const lat = Math.asin(v[2]) / D2R, lon = Math.atan2(v[1], v[0]) / D2R;
        const alt = 1 + Math.sin(Math.PI * t) * (0.03 + 0.08 * om / Math.PI);
        out.push([lat, lon, alt]);
      }
      return out;
    });

    const project = (lat, lon, alt = 1) => {
      const p = lat * D2R, l = (lon - rotLon) * D2R, p0 = rotLat * D2R;
      const cp = Math.cos(p);
      const x = cp * Math.sin(l);
      const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cp * Math.cos(l);
      const z = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cp * Math.cos(l);
      const vis = z > 0 || alt * Math.sqrt(Math.max(0, 1 - z * z)) > 1;
      return [cx + x * R * alt, cy - y * R * alt, z, vis];
    };

    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.38;
      cx = W / 2; cy = H / 2;
    };
    size();
    addEventListener('resize', debounce(() => { size(); draw(performance.now()); }, 120));

    const buckets = [[], [], [], []];
    const alphas = [.22, .4, .62, .9];
    let pulseT = 0;

    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      if (!reduce) {
        rotLon = 66 + Math.sin(now * 0.00011) * 30;
        rotLat = 14 + Math.sin(now * 0.00008) * 6;
      }
      // sphere
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(29,18,13,.14)'; ctx.lineWidth = 1.2; ctx.stroke();

      // land dots
      buckets.forEach(b => { b.length = 0; });
      const hot = [];
      for (let i = 0; i < pts.length; i += 2) {
        const [x, y, z] = project(pts[i], pts[i + 1]);
        if (z <= 0.02) continue;
        if (india && india[i >> 1]) { hot.push(x, y, z); continue; }
        buckets[Math.min(3, Math.floor(z * 4))].push(x, y);
      }
      const ds = Math.max(1.5, R / 150);
      ctx.fillStyle = '#C9A88F';
      buckets.forEach((b, bi) => {
        ctx.globalAlpha = alphas[bi];
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 2) ctx.rect(b[i] - ds / 2, b[i + 1] - ds / 2, ds, ds);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FF7A00';
      ctx.beginPath();
      for (let i = 0; i < hot.length; i += 3) ctx.rect(hot[i] - ds * .65, hot[i + 1] - ds * .65, ds * 1.3, ds * 1.3);
      ctx.fill();

      // arcs
      arcs.forEach((arc, ai) => {
        const isA = ai === active;
        if (isA) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#EC4814';
          ctx.beginPath();
          let pen = false;
          for (const [la, lo, al] of arc) {
            const [x, y, , vis] = project(la, lo, al);
            if (!vis) { pen = false; continue; }
            if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        // city marker
        const c = cities[ai];
        const [x, y, z] = project(c.lat, c.lon);
        if (z > 0) {
          ctx.fillStyle = isA ? '#EC4814' : 'rgba(29,18,13,.4)';
          ctx.beginPath(); ctx.arc(x, y, isA ? 3.6 : 2.2, 0, Math.PI * 2); ctx.fill();
          if (isA) {
            ctx.font = '500 13px Outfit, sans-serif';
            ctx.fillStyle = '#1D120D';
            ctx.fillText(c.n, x + 8, y - 8);
          }
        }
      });

      // pulse along the active arc
      const arc = arcs[active];
      const tt = mode === 'in' ? pulseT : 1 - pulseT;
      for (let j = 0; j < 14; j++) {
        const t = mode === 'in' ? tt - j * 0.012 : tt + j * 0.012;
        if (t < 0 || t > 1) continue;
        const idx = Math.round(t * (arc.length - 1));
        const [la, lo, al] = arc[idx];
        const [x, y, , vis] = project(la, lo, al);
        if (!vis) continue;
        ctx.globalAlpha = 1 - j / 14;
        ctx.fillStyle = j === 0 ? '#E3161E' : '#FF8105';
        ctx.beginPath(); ctx.arc(x, y, j === 0 ? 4 : 3 - j * 0.15, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // home marker
      const [hx, hy, hz] = project(HOME.lat, HOME.lon);
      if (hz > 0) {
        const pr = (now % 1800) / 1800;
        ctx.strokeStyle = `rgba(255,129,5,${1 - pr})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hx, hy, 5 + pr * 16, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#FF8105';
        ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '600 13px Outfit, sans-serif';
        ctx.fillStyle = '#1D120D';
        ctx.fillText('India', hx + 10, hy + 18);
      }
    }

    const fmtF = (c, v) => c.sym + v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    function updateCard() {
      const c = cities[active];
      card.classList.add('is-flip');
      setTimeout(() => card.classList.remove('is-flip'), 500);
      if (mode === 'in') {
        el('fxflag').textContent = c.c;
        el('fxfrom').textContent = 'Payment from ' + c.n;
        el('fxsrc').textContent = fmtF(c, c.amt);
        countTo(el('fxdst'), 0, c.amt * c.rate, 800, inr);
        el('fxnote').textContent = 'Settled in INR · ' + c.note;
      } else {
        el('fxflag').textContent = 'IN';
        el('fxfrom').textContent = 'Customer in Mumbai pays by UPI';
        el('fxsrc').textContent = '₹4,999';
        countTo(el('fxdst'), 0, 4999 / c.rate, 800, v => fmtF(c, v));
        el('fxnote').textContent = `Merchant in ${c.n} · settled in ${c.cur}`;
      }
    }

    const leads = {
      in: 'Accept and make international payments across 150+ countries with secure, compliant infrastructure built for global import and export businesses.',
      out: 'Pay10 world gives global merchants a complete, compliant, and conversion-optimized payment infrastructure to collect INR from Indian customers and settle in their preferred foreign currency.'
    };
    const heads = {
      in: ['Cross Border Payments Solution', 'Import & Export'],
      out: ['Empowering Global Merchants', 'to Win in India']
    };
    const moveSeg = () => {
      const t = segBtns.find(b => b.getAttribute('aria-selected') === 'true');
      segInd.style.width = t.offsetWidth + 'px';
      segInd.style.transform = `translateX(${t.offsetLeft - 5}px)`;
    };
    segBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      segBtns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
      lead.textContent = leads[mode];
      $('[data-wh]', sec).textContent = heads[mode][0];
      $('[data-wsub]', sec).textContent = heads[mode][1];
      moveSeg();
      pulseT = 0;
      updateCard();
      if (reduce) draw(performance.now());
    }));
    moveSeg();
    addEventListener('resize', debounce(moveSeg, 100));
    document.fonts && document.fonts.ready.then(moveSeg);
    updateCard();

    // land data: d3-geo + topojson, drawn once to a small map and sampled
    const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    let loaded = false;
    async function loadLand() {
      if (loaded) return; loaded = true;
      try {
        await load('https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js');
        await load('https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/dist/d3-geo.min.js');
        await load('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js');
        const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json')).json();
        const land = window.topojson.feature(topo, topo.objects.land);
        const w = 720, h = 360;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true });
        const proj = window.d3.geoEquirectangular().scale(w / (2 * Math.PI)).translate([w / 2, h / 2]);
        const path = window.d3.geoPath(proj, x);
        x.fillStyle = '#000'; x.beginPath(); path(land); x.fill();
        const data = x.getImageData(0, 0, w, h).data;
        const out = [], ind = [];
        const step = 1.3;
        for (let lat = -56; lat <= 80; lat += step) {
          const n = Math.max(1, Math.round((360 / step) * Math.cos(lat * D2R)));
          for (let j = 0; j < n; j++) {
            const lon = -180 + (j + .5) * 360 / n;
            const px = Math.min(w - 1, Math.floor((lon + 180) / 360 * w));
            const py = Math.min(h - 1, Math.floor((90 - lat) / 180 * h));
            if (data[(py * w + px) * 4 + 3] > 120) {
              out.push(lat, lon);
              ind.push(inIndia(lon, lat) ? 1 : 0);
            }
          }
        }
        pts = new Float32Array(out);
        india = Uint8Array.from(ind);
        draw(performance.now());
      } catch (e) { /* keep the fallback dots */ }
    }

    draw(performance.now());
    let raf = 0, last = 0, since = 0;
    const loop = now => {
      const dt = Math.min(50, now - (last || now));
      last = now;
      pulseT += dt / 1700;
      if (pulseT > 1) pulseT = 1;
      since += dt;
      if (since > 3200) { since = 0; active = (active + 1) % cities.length; pulseT = 0; updateCard(); }
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    watch(sec, on => {
      if (on) loadLand();
      if (reduce) return;
      cancelAnimationFrame(raf);
      if (on) { last = 0; raf = requestAnimationFrame(loop); }
    });
  }

  /* ---------- developers: typed code ---------- */
  function devCode() {
    const sec = $('#developers');
    const codeEl = $('[data-code]', sec);
    const resp = $('.code__resp', sec);
    const respPre = $('[data-cresp]', sec);
    const caret = $('.caret--code', sec);
    const tabs = $$('.code__tabs [role="tab"]', sec);
    const SN = {
      node: `import Pay10 from "pay10-node";

const pay10 = new Pay10({ apiKey: process.env.PAY10_KEY });

// Create a ₹1,299 order and open checkout
const order = await pay10.orders.create({
  amount: 129900, // in paise
  currency: "INR",
  methods: ["upi", "card", "netbanking", "wallet"],
  receipt: "rcpt_4817",
});

res.redirect(order.checkoutUrl);`,
      python: `from pay10 import Pay10

pay10 = Pay10(api_key=os.environ["PAY10_KEY"])

# Create a ₹1,299 order and open checkout
order = pay10.orders.create(
    amount=129900,  # in paise
    currency="INR",
    methods=["upi", "card", "netbanking", "wallet"],
    receipt="rcpt_4817",
)

return redirect(order.checkout_url)`,
      php: `$pay10 = new Pay10\\Client(getenv("PAY10_KEY"));

// Create a ₹1,299 order and open checkout
$order = $pay10->orders->create([
    "amount"   => 129900, // in paise
    "currency" => "INR",
    "methods"  => ["upi", "card", "netbanking", "wallet"],
    "receipt"  => "rcpt_4817",
]);

header("Location: " . $order->checkoutUrl);`,
      java: `Pay10Client pay10 = new Pay10Client(System.getenv("PAY10_KEY"));

// Create a ₹1,299 order and open checkout
Order order = pay10.orders().create(
    OrderRequest.builder()
        .amount(129900) // in paise
        .currency("INR")
        .methods("upi", "card", "netbanking", "wallet")
        .receipt("rcpt_4817")
        .build());

response.sendRedirect(order.getCheckoutUrl());`,
      dotnet: `var pay10 = new Pay10Client(Environment.GetEnvironmentVariable("PAY10_KEY"));

// Create a ₹1,299 order and open checkout
var order = await pay10.Orders.CreateAsync(new OrderRequest
{
    Amount = 129900, // in paise
    Currency = "INR",
    Methods = new[] { "upi", "card", "netbanking", "wallet" },
    Receipt = "rcpt_4817",
});

return Redirect(order.CheckoutUrl);`
    };
    const RESP = `{
  "id": "order_Q7mK2v9TzL",
  "amount": 129900,
  "currency": "INR",
  "status": "created"
}`;
    const KW = new Set(['import', 'from', 'const', 'let', 'await', 'new', 'return', 'var', 'def', 'class', 'public', 'static', 'using', 'true', 'false', 'null']);
    const RE_SL = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"?)|(\$?[A-Za-z_]\w*)|(\d[\d_]*)/g;
    const RE_PY = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?)|([A-Za-z_]\w*)|(\d[\d_]*)/g;
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const hl = (src, lang) => {
      const re = lang === 'python' ? RE_PY : RE_SL;
      re.lastIndex = 0;
      let out = '', last = 0, m;
      while ((m = re.exec(src))) {
        out += esc(src.slice(last, m.index));
        const [tok, cm, str, id, num] = m;
        if (cm) out += `<span class="tok-c">${esc(cm)}</span>`;
        else if (str) out += `<span class="tok-s">${esc(str)}</span>`;
        else if (num) out += `<span class="tok-n">${tok}</span>`;
        else if (id) {
          const next = src[re.lastIndex], prev = src.slice(Math.max(0, m.index - 2), m.index);
          const cls = KW.has(id) ? 'tok-k' : next === '(' ? 'tok-f' : (prev.endsWith('.') || prev === '->' || id[0] === '$') ? 'tok-p' : '';
          out += cls ? `<span class="${cls}">${esc(id)}</span>` : esc(id);
        }
        last = re.lastIndex;
      }
      return out + esc(src.slice(last));
    };

    let run = 0;
    async function type(lang) {
      const my = ++run;
      const src = SN[lang];
      resp.classList.remove('is-on');
      respPre.textContent = '';
      if (reduce) {
        codeEl.innerHTML = hl(src, lang);
        resp.classList.add('is-on');
        respPre.textContent = RESP + '\n→ webhook  payment.captured  upi  ₹1,299.00';
        return;
      }
      caret.style.display = '';
      let i = 0;
      while (i < src.length) {
        if (my !== run) return;
        await until(sec);
        const ch = src[i];
        i += ch === ' ' ? 2 : 1;
        codeEl.innerHTML = hl(src.slice(0, i), lang);
        await sleep(ch === '\n' ? 70 : 14);
      }
      await sleep(350);
      if (my !== run) return;
      resp.classList.add('is-on');
      for (let k = 1; k <= RESP.length; k += 3) {
        if (my !== run) return;
        respPre.textContent = RESP.slice(0, k);
        await sleep(10);
      }
      respPre.textContent = RESP;
      await sleep(1300);
      if (my !== run) return;
      respPre.textContent = RESP + '\n→ webhook  payment.captured  upi  ₹1,299.00';
    }
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => {
        tabs.forEach(x => { x.setAttribute('aria-selected', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
        type(b.dataset.lang);
      });
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); n.click();
      });
      b.tabIndex = i === 0 ? 0 : -1;
    });
    let started = false;
    watch(sec, on => { if (on && !started) { started = true; type('node'); } });
  }

  /* ---------- trust timeline + close ---------- */
  function once(el, cls, threshold = 0.35) {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { el.classList.add(cls); o.disconnect(); } }), { threshold });
    o.observe(el);
  }
  function trust() {
    const tl = $('#timeline');
    $$('li', tl).forEach((li, i) => li.style.setProperty('--i', i));
    if (reduce) { tl.classList.add('is-in'); return; }
    once(tl, 'is-in', 0.4);
  }
  function close() {
    const c = $('#close');
    if (reduce) { c.classList.add('is-in'); return; }
    once(c, 'is-in', 0.3);
    // The struck-out word changes, and the phone pays whoever replaced it.
    const rot = $('#closeRot'), ws = $$('.close__x', rot);
    const ph = $('#closePhone');
    const amt = $('[data-cpamt]', ph), to = $('[data-cpto]', ph), av = $('[data-cpav]', ph), meth = $('[data-cpm]', ph), ref = $('[data-cpref]', ph);
    const pays = [[240, 'Annapurna Sweets', 'AS', 'UPI'], [1180, 'Sharma Kirana', 'SK', 'UPI QR'], [12500, 'City School', 'CS', 'Netbanking'], [386, 'Metro Pharmacy', 'MP', 'Card']];
    const fitW = el => { rot.style.width = el.getBoundingClientRect().width + 'px'; };
    const payOnce = async n => {
      const [a, t, ini, m] = pays[n];
      ph.dataset.step = 'idle'; void ph.offsetWidth;
      to.textContent = t; av.textContent = ini; meth.textContent = m;
      ref.textContent = Array.from({ length: 3 }, () => Math.floor(rand(1000, 9999))).join(' ');
      countTo(amt, 0, a, 900);
      ph.dataset.step = 'pay';
      await sleep(1400);
      ph.dataset.step = 'done';
    };
    let i = 0;
    (async () => {
      document.fonts && await document.fonts.ready;
      fitW(ws[0]);
      await until(c);
      await payOnce(0);
      for (;;) {
        await wait(c, 3200);
        const prev = ws[i]; i = (i + 1) % ws.length; const next = ws[i];
        prev.classList.remove('is-on'); prev.classList.add('is-out');
        next.classList.remove('is-out'); next.classList.add('is-on');
        fitW(next);
        setTimeout(() => prev.classList.remove('is-out'), 700);
        await payOnce(i);
      }
    })();
    addEventListener('resize', debounce(() => fitW(ws[i]), 150));

    // Payment icons circle the phone on a tilted ellipse; they pass behind it on the far side.
    const stage = $('#closeStage'), orbs = $$('.orb', stage), ring = $('.close__ring', stage);
    let t0 = performance.now(), raf = 0;
    const ct = 1, st = 0;
    const frame = now => {
      raf = 0;
      if (!isLive(c)) { raf = requestAnimationFrame(frame); return; }
      const r = ring.getBoundingClientRect(), s = stage.getBoundingClientRect();
      const cx = r.left + r.width / 2 - s.left, cy = r.top + r.height / 2 - s.top;
      const rcs = getComputedStyle(ring), rx = parseFloat(rcs.width) / 2, ry = parseFloat(rcs.height) / 2;
      const base = (now - t0) / 16000 * Math.PI * 2;
      orbs.forEach((o, k) => {
        const th = base + k / orbs.length * Math.PI * 2;
        const x = rx * Math.cos(th), y = ry * Math.sin(th);
        const front = Math.sin(th);
        const px = cx + x * ct - y * st, py = cy + x * st + y * ct;
        const sc = .9 + .1 * (front + 1) / 2;
        o.style.transform = `translate(${(px - o.offsetWidth / 2).toFixed(1)}px, ${(py - o.offsetHeight / 2).toFixed(1)}px) scale(${sc.toFixed(3)})`;
        o.style.zIndex = Math.abs(Math.cos(th)) > .62 ? 3 : 1; // in front only beside the phone, never over its screen
        o.style.opacity = 1;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  function footBand() {
    const band = $('#footBand'), field = $('#footField');
    const top = $('#toTop');
    if (top) top.addEventListener('click', () => (window.__lenis ? window.__lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })));
    if (!band || !field) return;
    // Spotlight: dots under a mouse pointer stay at full strength and the rest dim.
    // Touch and pen get the plain field; there is no hover to follow.
    let raf = 0;
    band.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = field.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        field.style.setProperty('--df-x', x + 'px');
        field.style.setProperty('--df-y', y + 'px');
        field.classList.add('is-lit');
      });
    });
    band.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); field.classList.remove('is-lit'); });
  }

  function startForm() {
    const f = $('#startForm');
    if (!f) return;
    const steps = $$('.sform__step', f), labels = $$('.start__steps li');
    const count = $('#stepCount', f), notice = $('#formNotice', f), done = $('#formDone', f);
    const head = $('.sform__head', f), bar = $('.sform__bar span', f);
    const fieldsIn = el => $$('input,select,textarea', el);

    const show = n => {
      steps.forEach(st => { st.hidden = st.dataset.step !== String(n); });
      labels.forEach(l => l.classList.toggle('is-on', Number(l.dataset.sl) <= n));
      count.textContent = `Step ${n} of 2`;
      bar.style.width = n === 1 ? '50%' : '100%';
      notice.hidden = true;
      const first = fieldsIn(steps[n - 1])[0];
      if (first) first.focus({ preventScroll: true });
    };

    const check = el => {
      const field = el.closest('.ff');
      const err = field && field.querySelector('.ff__err');
      const v = el.value.trim();
      let msg = '';
      if (el.type === 'radio') msg = f.querySelector(`input[name="${el.name}"]:checked`) ? '' : 'Choose a service to continue.';
      else if (el.type === 'checkbox') msg = el.checked ? '' : 'Please accept the terms to continue.';
      else if (!v) msg = 'This field is required.';
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email, like name@company.com.';
      else if (el.name === 'mobile' && !/^[6-9]\d{9}$/.test(v)) msg = 'Enter a 10-digit mobile number.';
      if (field) field.classList.toggle('is-bad', !!msg);
      if (err) { err.textContent = msg; err.hidden = !msg; }
      el.setAttribute('aria-invalid', String(!!msg));
      return !msg;
    };

    const validStep = st => {
      let first = null;
      fieldsIn(st).forEach(el => { if (!check(el) && !first) first = el; });
      if (first) {
        notice.textContent = 'Please fix the highlighted fields to continue.';
        notice.hidden = false;
        first.focus();
        return false;
      }
      notice.hidden = true;
      return true;
    };

    f.addEventListener('focusout', e => {
      const el = e.target;
      if (!el.matches || !el.matches('input,select,textarea')) return;
      el.dataset.touched = '1';
      check(el);
    });
    f.addEventListener('input', e => {
      const el = e.target;
      if (el.name === 'mobile') el.value = el.value.replace(/\D/g, '').slice(0, 10);
      if (el.dataset.touched) check(el);
      notice.hidden = true;
    });
    f.addEventListener('change', e => { if (e.target.dataset.touched) check(e.target); });

    $('[data-next]', f).addEventListener('click', () => { if (validStep(steps[0])) show(2); });
    $('[data-back]', f).addEventListener('click', () => show(1));

    // The one place the lead is sent. With no endpoint set it only simulates the request;
    // set data-endpoint on #startForm to a real URL to post the JSON payload there.
    const sendLead = async data => {
      const url = f.dataset.endpoint;
      if (!url) { await new Promise(r => setTimeout(r, 900)); return; }
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('Request failed: ' + res.status);
    };

    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validStep(steps[1])) return;
      const submit = $('button[type="submit"]', f);
      submit.disabled = true;
      submit.textContent = 'Sending…';
      try {
        await sendLead(Object.fromEntries(new FormData(f)));
      } catch (err) {
        submit.disabled = false;
        submit.textContent = 'Send message';
        notice.textContent = 'We could not send your details. Check your connection and try again.';
        notice.hidden = false;
        return;
      }
      steps.forEach(st => { st.hidden = true; });
      head.hidden = true;
      done.hidden = false;
      done.focus();
    });
  }

  function stack() {
    const sec = $('#stack');
    if (!sec) return;
    const layers = $$('.slab', sec), steps = $$('.stack__step', sec);
    const head = $('.stack__head', sec), copy = $('.stack__copy', sec);
    const N = layers.length;
    // Stage 440 x 640, each slab box 340 tall. Layers sit REST apart when stacked and
    // SPREAD apart at the end; the stack stays centred on the stage while it opens.
    const SW = 440, SH = 640, BOX = 340, REST = 48, SPREAD = 100, DROP = 240;
    const clamp = t => Math.max(0, Math.min(1, t));
    const ease = t => 1 - Math.pow(1 - t, 3);
    const yAt = (i, gap) => SH / 2 - BOX / 2 + (1.5 - i) * gap;
    const place = (l, y, o) => { l.style.transform = `translateY(${y.toFixed(1)}px)`; l.style.opacity = o; };
    const fit = () => {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 72;
      const room = reduce ? Infinity : innerHeight - nav - head.offsetHeight - copy.offsetHeight - 24;
      sec.style.setProperty('--k', Math.max(.4, Math.min(1, room / SH, (innerWidth - 40) / SW)).toFixed(3));
    };
    if (reduce) {
      sec.classList.add('is-static'); fit();
      layers.forEach((l, i) => { place(l, yAt(i, SPREAD), 1); l.classList.add('is-active'); });
      addEventListener('resize', debounce(fit, 150));
      return;
    }
    let cur = -1, raf = 0;
    const render = () => {
      raf = 0;
      const total = sec.offsetHeight - innerHeight;
      const p = clamp(-sec.getBoundingClientRect().top / total);
      const s = p * (N + .7);
      const ex = ease(clamp((s - N + .1) / .6));
      layers.forEach((l, i) => {
        const t = i === 0 ? 1 : ease(clamp((s - i + .8) / .8));
        place(l, yAt(i, REST + (SPREAD - REST) * ex) - (1 - t) * DROP, t);
      });
      const step = Math.min(N, Math.floor(s + .2));
      if (step !== cur) {
        cur = step;
        steps.forEach((el, i) => { el.classList.toggle('is-on', i === step); el.classList.toggle('is-past', i < step); });
        layers.forEach((l, i) => l.classList.toggle('is-active', step === N || i === step));
      }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(render); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', () => { fit(); queue(); });
    fit(); render();
  }

  /* ---------- hero: the business type keeps changing ---------- */
  function heroRot() {
    const el = $('#heroRot');
    if (!el || reduce) return;
    const ws = $$('.rot__w', el);
    let i = 0;
    setInterval(() => {
      if (document.hidden || document.getElementById('hero').dataset.paused) return;
      const prev = ws[i]; i = (i + 1) % ws.length; const next = ws[i];
      prev.classList.remove('is-on'); prev.classList.add('is-out');
      next.classList.remove('is-out'); void next.offsetWidth; next.classList.add('is-on');
      setTimeout(() => prev.classList.remove('is-out'), 900);
    }, 2400);
  }

  /* ---------- motion: Lenis smooth scroll + GSAP scroll reveals ---------- */
  function motion() {
    const g = window.gsap, ST = window.ScrollTrigger;
    if (reduce || !g) return;
    if (ST) g.registerPlugin(ST);
    if (window.Lenis) {
      const lenis = new Lenis({ duration: 1.15, smoothWheel: true, anchors: { offset: -72 } });
      window.__lenis = lenis;
      if (ST) lenis.on('scroll', ST.update);
      g.ticker.add(t => lenis.raf(t * 1000));
      g.ticker.lagSmoothing(0);
    }
    if (!ST) return;
    const box = el => el.getBoundingClientRect();
    const side = el => {
      const r = box(el), c = r.left + r.width / 2, m = innerWidth / 2;
      if (r.width > innerWidth * .66) return 0;
      return c < m - 40 ? -1 : c > m + 40 ? 1 : 0;
    };
    $$('main > section.section > .wrap').forEach(w => {
      [...w.children].forEach(el => {
        const kids = [...el.children].filter(k => k.offsetParent !== null);
        const row = kids.length >= 2 && kids.length <= 4
          && kids.every(k => Math.abs(box(k).top - box(kids[0]).top) < 40)
          && Math.abs(box(kids[1]).left - box(kids[0]).left) > 60;
        (row ? kids : [el]).forEach((t, n) => {
          const sd = side(t);
          g.from(t, {
            x: sd * 110, y: sd ? 0 : 56, opacity: 0, duration: 1.15, ease: 'power3.out', delay: row ? n * .08 : 0,
            scrollTrigger: { trigger: t, start: 'top 88%', once: true }
          });
        });
      });
    });
    addEventListener('load', () => ST.refresh());
  }

  /* ---------- V3 trio: bento, go global, risk (ported from V2, animated) ---------- */
  function trio() {
    const root = $('#trio');
    if (!root) return;

    // reveal
    const rio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rise]', root).forEach(el => rio.observe(el));

    // dock: shows over the three sections, marks the one in view
    const dock = $('#dock'), tabs = $$('[data-tab]', root), links = $$('a', dock);
    const onScroll = () => {
      const vh = innerHeight, r = root.getBoundingClientRect();
      dock.classList.toggle('is-on', r.top < vh * .6 && r.bottom > vh * .5);
      let cur = tabs[0].dataset.tab;
      tabs.forEach(s => { if (s.getBoundingClientRect().top < vh * .5) cur = s.dataset.tab; });
      links.forEach(a => a.classList.toggle('on', a.dataset.to === cur));
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const type = async (el, text, card, speed = 55) => {
      el.classList.add('is-typing'); el.textContent = '';
      for (const ch of text) { el.textContent += ch; await wait(card, speed); }
      el.classList.remove('is-typing');
    };
    const run = (el, fn) => { if (!el) return; watch(el); if (reduce) return; (async () => { await until(el); for (;;) { try { await fn(); } catch (e) { console.error(e); return; } } })(); };

    // 1 · checkout: choose a method, pay, receipt, next method
    const co = $('#bcCo'), ph = $('.ph--co', co), ms = $$('.co__m', co), rate = $('[data-corate]', co), note = $('.pill-note', co);
    let mi = 0, r = 96.4;
    run(co, async () => {
      ms.forEach((m, k) => m.classList.toggle('is-on', k === mi));
      $('[data-codone]', co).textContent = 'via ' + ms[mi].dataset.m;
      await wait(co, 1500);
      ph.classList.add('is-pay'); await wait(co, 220); ph.classList.remove('is-pay');
      ph.classList.add('is-done');
      r = Math.min(98.9, r + 0.1 + Math.random() * 0.2); rate.textContent = r.toFixed(1) + '%';
      $('[data-cotime]', co).textContent = 'Paid in ' + (2.6 + Math.random() * 2).toFixed(1) + 's';
      note.classList.remove('is-pop'); void note.offsetWidth; note.classList.add('is-pop');
      await wait(co, 1900);
      ph.classList.remove('is-done');
      mi = (mi + 1) % ms.length;
      await wait(co, 500);
    });

    // 2 · gateway: routing pulse walks the methods
    const gw = $('#bcGw'), chips = $$('.methods span', gw), live = $('.gw__live', gw), gtxt = $('[data-gw]', gw);
    const order = [3, 0, 9, 4, 1, 6, 2, 7, 5, 8];
    let gi = 0;
    run(gw, async () => {
      const c = chips[order[gi]];
      chips.forEach(x => x.classList.toggle('on', x === c));
      live.classList.add('is-swap'); await sleep(250);
      gtxt.textContent = c.textContent.trim() + ' routed to the healthiest bank · ' + c.dataset.r + '% live';
      live.classList.remove('is-swap');
      gi = (gi + 1) % order.length;
      await wait(gw, 1700);
    });

    // 3 · autopay: the month ticks over and the mandate debits itself
    const ap = $('#bcAp'), rec = $('.rec', ap), rdate = $('[data-recdate]', ap), rdeb = $('[data-recdeb]', ap);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let m = 0, y = 2027;
    run(ap, async () => {
      await wait(ap, 1600);
      rdeb.textContent = '₹499 debited · 12 ' + months[m];
      rec.classList.add('is-deb'); await wait(ap, 900);
      rec.classList.add('is-tick'); await sleep(300);
      m = (m + 1) % 12; if (m === 0) y++;
      rdate.textContent = '12 ' + months[m] + ' ' + y;
      rec.classList.remove('is-tick');
      await wait(ap, 1500);
      rec.classList.remove('is-deb');
    });

    // 4 · payment links: create → WhatsApp → link card → pay → alert
    const lk = $('#bcLk'), pl = $('.pl2', lk);
    run(lk, async () => {
      pl.dataset.s = '0'; await wait(lk, 1400);
      pl.dataset.s = '1'; await wait(lk, 1300);
      pl.dataset.s = '2'; await wait(lk, 1700);
      pl.dataset.s = '3'; await wait(lk, 600);
      pl.dataset.s = '4'; await wait(lk, 2600);
    });

    // 5 · payment pages: fields fill in, then paid
    const pgc = $('#bcPg'), pg = $('.pg', pgc), fields = $$('[data-t]', pgc), btn = $('[data-pgbtn]', pgc);
    fields.forEach(f => { f.textContent = f.dataset.t; });
    run(pgc, async () => {
      pg.classList.remove('is-paid'); btn.textContent = 'Proceed to pay';
      fields.forEach(f => { f.textContent = ''; });
      await wait(pgc, 500);
      for (const f of fields) await type(f, f.dataset.t, pgc, 60);
      await wait(pgc, 400);
      pg.classList.add('is-pay'); btn.textContent = 'Paying…'; await wait(pgc, 700);
      pg.classList.remove('is-pay'); pg.classList.add('is-paid'); btn.textContent = 'Paid · receipt sent';
      await wait(pgc, 2200);
    });

    // 6 · settlements: a new one lands on top, the total climbs
    const st = $('#bcSt'), list = $('[data-stl]', st), tot = $('[data-sttot]', st);
    const feed = [['₹640', 'UPI · Priya', 'i-bolt'], ['₹3,200', 'Card ••9012', 'i-card'], ['₹1,150', 'Payment link', 'i-link'], ['₹420', 'Counter QR', 'i-qr'], ['₹2,780', 'Netbanking', 'i-bank']];
    let total = 2450, fi = 0;
    run(st, async () => {
      await wait(st, 2200);
      const [amt, who, ic] = feed[fi++ % feed.length];
      const li = document.createElement('li');
      li.className = 'is-new';
      li.innerHTML = `<span><svg><use href="#${ic}"/></svg></span><div><b>${amt}</b><small>${who}</small></div><i>Settled in ${4 + Math.floor(Math.random() * 20)} min</i>`;
      const last = list.lastElementChild;
      last.classList.add('is-out');
      await sleep(350);
      last.remove();
      list.prepend(li);
      const to = total + parseInt(amt.replace(/\D/g, ''), 10);
      countTo(tot, total, to, 900); total = to;
    });

    // go global: card details type in and pay; the UPI app picker cycles
    const gOut = $('#gphOut'), gIn = $('#gphIn');
    const gFields = $$('[data-t]', gOut), gpay = $('[data-gpay]', gOut);
    run(gOut, async () => {
      gOut.classList.remove('is-paid'); gpay.textContent = 'Pay $1,680.00';
      gFields.forEach(f => { f.textContent = ''; });
      await wait(gOut, 600);
      for (const f of gFields) await type(f, f.dataset.t, gOut, 45);
      await wait(gOut, 400);
      gOut.classList.add('is-pay'); await wait(gOut, 250); gOut.classList.remove('is-pay');
      gOut.classList.add('is-paid'); gpay.textContent = '₹1,41,120 settled in INR';
      await wait(gOut, 2400);
    });
    const apps = $$('.gph__apps i', gIn);
    let ai = 0;
    run(gIn, async () => {
      await wait(gIn, 1500);
      ai = (ai + 1) % apps.length;
      apps.forEach((a, k) => a.classList.toggle('on', k === ai));
    });

    // risk: scan the table, flag, block; KYC checks tick through
    const rk = $('#rkBox'), rows = $$('.rk__r', rk), rkt = $('[data-rkt]', rk), rkb = $('[data-rkb]', rk);
    run(rk, async () => {
      rk.classList.remove('is-pop', 'is-block'); rkt.textContent = 'Marked as risky'; rkb.textContent = 'Block card';
      for (const row of rows) { row.classList.add('is-scan'); await wait(rk, 420); row.classList.remove('is-scan'); }
      rows[2].classList.add('is-scan');
      rk.classList.add('is-pop'); await wait(rk, 1500);
      rk.classList.add('is-block'); rkb.textContent = 'Blocked'; rkt.textContent = 'Payment stopped';
      await wait(rk, 2000);
      rows[2].classList.remove('is-scan');
    });
    const kyc = $('#kycBox'), checks = $$('.kyc__list span', kyc);
    run(kyc, async () => {
      kyc.classList.remove('is-done');
      checks.forEach(c => c.classList.remove('ok'));
      checks[3].classList.add('p');
      for (const c of checks.slice(0, 3)) { await wait(kyc, 650); c.classList.add('ok'); }
      await wait(kyc, 1400);
      checks[3].classList.remove('p'); checks[3].classList.add('ok');
      kyc.classList.add('is-done');
      await wait(kyc, 2200);
    });
  }

  /* ---------- V3 hero: one collections total shared by the phone demo and incoming payments ---------- */
  function addCollected(n) {
    const el = document.querySelector('#stCard [data-settle]');
    if (!el) return;
    const s = addCollected;
    if (s.t == null) s.t = s.v = 148240;
    if (s.t + n > 99999999) { s.t = s.v = 148240 + n; el.textContent = inr(s.t); return; }
    s.t += n;
    if (reduce) { s.v = s.t; el.textContent = inr(s.t); return; }
    if (s.raf) return;
    const tick = () => {
      s.v += (s.t - s.v) * .1;
      if (Math.abs(s.t - s.v) < 1) s.v = s.t;
      el.textContent = inr(s.v);
      s.raf = s.v === s.t ? 0 : requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }

  /* ---------- V3 hero: the orange circular "video", a live liquid orb behind the phone ---------- */
  function heroOrb() {
    const hero = $('#hero'), wrap = $('#heroOrb');
    if (!wrap) return;
    const canvas = $('canvas', wrap);
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { canvas.remove(); return; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform float uHit;
vec2 hash(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(dot(hash(i), f), dot(hash(i+vec2(1.,0.)), f-vec2(1.,0.)), u.x),
             mix(dot(hash(i+vec2(0.,1.)), f-vec2(0.,1.)), dot(hash(i+vec2(1.,1.)), f-vec2(1.,1.)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ v += a*noise(p); p = m*p; a *= 0.5; } return v; }
void main(){
  vec2 p = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  float r = length(p);
  float t = uTime * 0.07;
  float a = t * 0.5 + (1.0 - r) * 0.9;
  vec2 s = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
  vec2 q = vec2(fbm(s*1.3 + vec2(0.0, t)), fbm(s*1.3 + vec2(5.2, -t*0.8)));
  vec2 w = vec2(fbm(s*1.6 + 2.0*q + vec2(1.7, 9.2) + t*0.5), fbm(s*1.6 + 2.0*q + vec2(8.3, 2.8) - t*0.4));
  float n = fbm(s*1.1 + 2.2*w);
  float k = clamp(0.5 + n*1.5 + p.y*0.2, 0.0, 1.0);
  vec3 col = mix(vec3(0.93, 0.30, 0.04), vec3(1.0, 0.43, 0.02), smoothstep(0.1, 0.5, k));
  col = mix(col, vec3(1.0, 0.77, 0.28), smoothstep(0.56, 0.96, k));
  float folds = sin((w.x*5.0 + w.y*3.0)*2.6 + n*5.0 - uTime*0.22);
  col *= 0.9 + 0.1*folds;
  float sheen = sin(9.0*(w.x - w.y) + n*7.0 - uTime*0.4);
  col += vec3(1.0, 0.9, 0.72) * pow(max(sheen, 0.0), 8.0) * 0.32;
  float pr = (uTime - uHit) * 0.8;
  col += vec3(1.0, 0.86, 0.6) * exp(-pow((r - pr) * 6.0, 2.0)) * (1.0 - smoothstep(0.3, 1.25, pr)) * 0.6;
  col *= mix(1.0, 0.84, smoothstep(0.65, 1.0, r));
  col += vec3(1.0, 0.9, 0.7) * (1.0 - smoothstep(0.0, 0.85, length(p - vec2(-0.32, 0.42)))) * 0.1;
  gl_FragColor = vec4(col, 1.0);
}`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime'), uHit = gl.getUniformLocation(prog, 'uHit');
    const t0 = performance.now() - 20000;
    const now = () => (performance.now() - t0) / 1000;
    gl.uniform1f(uHit, -10);
    const size = () => {
      const d = Math.max(2, Math.round(wrap.clientWidth * Math.min(devicePixelRatio || 1, 2) * .6));
      canvas.width = canvas.height = d;
      gl.viewport(0, 0, d, d);
      gl.uniform2f(uRes, d, d);
    };
    const render = () => { gl.uniform1f(uTime, now()); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    size();
    render();
    addEventListener('resize', debounce(() => { size(); render(); }, 150));
    // a payment ripple runs out from the centre of the orb
    heroOrb.pulse = () => { if (!reduce) gl.uniform1f(uHit, now()); };
    if (reduce) return;
    let raf = 0, seen = false;
    const loop = () => { if (!hero.dataset.paused) render(); raf = requestAnimationFrame(loop); };
    watch(hero, on => { seen = on; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop); });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && seen) raf = requestAnimationFrame(loop); });
  }

  /* ---------- V3 hero: mirrored payment lanes that end at the phone ---------- */
  function heroV3() {
    const hero = $('#hero'), stage = $('#heroStage');
    if (!stage) return;
    const svg = $('#heroLanes'), layer = $('#heroTokens'), wrap = $('.hero__phonewrap', stage);
    const phone = $('#heroPhone'), notch = $('.phone__notch', phone), st = $('#stCard'), btn = $('#heroPause');
    notch.innerHTML = '<span class="isl"><span class="isl__ic"><svg><use href="#i-check"/></svg></span><b data-isl></b></span>';
    const islAmt = $('[data-isl]', notch);
    const f = v => v.toFixed(1);
    let L = [], R = [], C = [];

    // lanes are built from the layout itself (centre line, phone size), so both sides are exact mirrors
    const draw = () => {
      const W = stage.clientWidth, H = stage.clientHeight;
      if (W < 1024) { L = []; R = []; C = []; svg.innerHTML = ''; return; }
      const em = parseFloat(getComputedStyle(phone).fontSize);
      const cx = W / 2, iy = 1.925 * em, x1 = cx - 3.2 * em + 8, x0 = -40, k = x1 - x0;
      const pl = cx - 10.7 * em;
      const starts = [-330, -215, -100, 15], ends = [-4.5, -1.5, 1.5, 4.5];
      C = starts.map((s, i) => [x0, iy + s, x0 + k * .3, iy + s, x1 - k * .72, iy + ends[i], x1, iy + ends[i]]);
      const mir = a => a.map((v, i) => (i % 2 ? v : W - v));
      const toD = a => `M${f(a[0])} ${f(a[1])}C${f(a[2])} ${f(a[3])} ${f(a[4])} ${f(a[5])} ${f(a[6])} ${f(a[7])}`;
      L = C.map(toD);
      R = C.map(mir).map(toD);
      const dl = [0, 1.15, .45, 1.7];
      const stops = '<stop offset="0" stop-color="#FF8105" stop-opacity="0"/><stop offset=".3" stop-color="#E5680C" stop-opacity=".22"/><stop offset=".86" stop-color="#FF8105" stop-opacity=".5"/><stop offset="1" stop-color="#FFE0B8" stop-opacity=".95"/>';
      const lane = (d, s, i) => `<path class="ln ln--${s}" pathLength="1" d="${d}"/><path class="lc lc--g" pathLength="1" style="--dl:${dl[i]}s" d="${d}"/><path class="lc lc--c" pathLength="1" style="--dl:${dl[i]}s" d="${d}"/>`;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = `<defs><linearGradient id="lnL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(pl)}" y2="0">${stops}</linearGradient>`
        + `<linearGradient id="lnR" gradientUnits="userSpaceOnUse" x1="${W}" y1="0" x2="${f(W - pl)}" y2="0">${stops}</linearGradient></defs>`
        + L.map((d, i) => lane(d, 'l', i)).join('') + R.map((d, i) => lane(d, 'r', i)).join('');
    };
    draw();
    addEventListener('resize', debounce(draw, 150));
    if (document.fonts) document.fonts.ready.then(draw);

    // how far along a lane a chip of width w can travel before it would touch the phone
    const reach = (c, w) => {
      const x = stage.clientWidth / 2 - 10.7 * parseFloat(getComputedStyle(phone).fontSize) - w / 2 - 12;
      let len = 0, hit = 0, px = c[0], py = c[1];
      for (let s = 1; s <= 240; s++) {
        const t = s / 240, u = 1 - t;
        const bx = u * u * u * c[0] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6];
        const by = u * u * u * c[1] + 3 * u * u * t * c[3] + 3 * u * t * t * c[5] + t * t * t * c[7];
        len += Math.hypot(bx - px, by - py);
        if (!hit && bx >= x) hit = len;
        px = bx; py = by;
      }
      return hit ? hit / len : 1;
    };

    // a payment lands: island opens with the amount, the orb ripples, collections count up
    const land = amt => {
      stage.classList.add('is-hit');
      setTimeout(() => stage.classList.remove('is-hit'), 320);
      islAmt.textContent = '+' + inr(amt);
      notch.classList.add('is-live');
      clearTimeout(land.t);
      land.t = setTimeout(() => notch.classList.remove('is-live'), 1800);
      if (heroOrb.pulse) heroOrb.pulse();
      addCollected(amt);
      if (st) { st.classList.add('is-bump'); setTimeout(() => st.classList.remove('is-bump'), 450); }
    };

    // domestic payments come in from the left, cards and cross-border from the right, in mirrored pairs
    const DOM = [['i-scan', '#FF8105', 'UPI', 240], ['i-card', '#E0A100', 'RuPay', 640], ['i-wallet', '#B83A06', 'Wallet', 99], ['i-qr', '#EF1A23', 'UPI QR', 1050], ['i-bank', '#FF8105', 'Netbanking', 3200], ['i-repeat', '#E0A100', 'UPI Autopay', 499]];
    const INT = [['i-card', '#EF1A23', 'Card ••4471', 1180], ['i-globe', '#1D120D', '£1,200 →', 141600], ['i-card', '#B83A06', 'EMI · 6 months', 18900], ['i-globe', '#1D120D', '$480 →', 40320], ['i-link', '#FF8105', 'Payment link', 2150], ['i-globe', '#1D120D', '€90 →', 8190]];
    const chip = ([ic, c, t, v]) => `<span class="tok__ic" style="--ic:${c}"><svg><use href="#${ic}"/></svg></span><span class="tok__t">${t}</span><b>${inr(v)}</b>`;
    const canPath = window.CSS && CSS.supports('offset-path', "path('M0 0 L1 1')");
    const make = (d, html) => {
      const el = document.createElement('span');
      el.className = 'tok';
      el.innerHTML = html;
      el.style.offsetPath = `path('${d}')`;
      layer.appendChild(el);
      return el;
    };
    const run = (el, end, dur, done) => {
      const a = el.animate([
        { offsetDistance: '0%', opacity: 0, transform: 'scale(.86)' },
        { opacity: 1, transform: 'scale(1)', offset: .14 },
        { opacity: 1, transform: 'scale(1)', offset: .78 },
        { offsetDistance: (end * 100).toFixed(2) + '%', opacity: 0, transform: 'scale(.7)' }
      ], { duration: dur, easing: 'cubic-bezier(.45, 0, .65, .75)', fill: 'forwards' });
      a.onfinish = () => { el.remove(); if (done) done(); };
    };
    if (!reduce) {
      (async () => {
        await sleep(2800);
        const order = [1, 3, 0, 2];
        for (let n = 0; ; n++) {
          await until(hero);
          const a = DOM[n % DOM.length], b = INT[n % INT.length];
          if (L.length && canPath) {
            const i = order[n % order.length];
            const ea = make(L[i], chip(a)), eb = make(R[i], chip(b));
            const w = Math.max(ea.offsetWidth, eb.offsetWidth) + 1;
            ea.style.width = eb.style.width = w + 'px';
            const end = reach(C[i], w);
            run(ea, end, 3000, () => land(a[3] + b[3]));
            run(eb, end, 3000);
            await sleep(2700);
          } else {
            land(a[3]);
            await sleep(3200);
          }
        }
      })();
    }

    // pause and play everything that moves in the hero
    if (btn) btn.addEventListener('click', () => {
      const p = !hero.dataset.paused;
      if (p) hero.dataset.paused = '1'; else delete hero.dataset.paused;
      btn.setAttribute('aria-pressed', String(p));
      btn.title = p ? 'Play animation' : 'Pause animation';
      layer.getAnimations({ subtree: true }).forEach(an => (p ? an.pause() : an.play()));
    });
  }

  const parts = [motion, nav, heroRot, heroPhone, stack, apps, devCode, trust, startForm, footBand, close, trio, heroOrb, heroV3];
  const start = () => parts.forEach(fn => { try { fn(); } catch (e) { console.error(fn.name, e); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
