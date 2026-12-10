(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const phone = $('#phone');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let kycDone = false, bankDone = false;

  /* ---------- timers that die with the screen ---------- */
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, reduce ? Math.min(ms, 300) : ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  const M = 'https://mobbin.com/';
  const ref = (label, path) => `<a href="${M}${path}" target="_blank" rel="noopener">${label}</a>`;

  /* ---------- the flow, and why each step changed ---------- */
  const flow = [
    {
      id: 'welcome', label: 'Welcome', sun: 'welcome', title: 'Real people, real payments',
      metrics: [['Decoration', '4 layers → 1 photo'], ['Words', '13']],
      changed: 'One big photo of two friends at a phone, with two real-looking payments floating on it. The headline "Pay your people" has their faces set into the words.',
      why: 'Venmo and Zopa open on people, not on a logo. You see what the app is for before you read a word.',
      better: 'The welcome says who you pay (friends, a tea stall) and what it costs (zero fees on UPI) in one screen.',
      before: [['16', 'Consumer welcome']],
      refs: [ref('Venmo welcome', 'screens/fcae95c7-1dc1-4ba7-978e-152681a38d99'), ref('Zopa welcome', 'screens/ba5fe1a7-45ab-4b8b-befe-0732d1b687ee')]
    },
    {
      id: 'phone', label: 'Mobile number', sun: 'p1', title: 'Big title, grey keypad',
      metrics: [['Inputs', '1'], ['Buttons above keys', '2']],
      changed: 'A big left-aligned title, the number on one line with a flag, a small grey note under it, and two pills (fill a sample, Continue) sitting right on the keypad panel.',
      why: 'The action sits on the keypad, so the thumb never travels to the top.',
      better: 'Everything you touch is in the bottom half of the phone. Back and Help float in round buttons, so the screen has no bar.',
      before: [['13', 'Verifying your SIM']],
      refs: [ref('Aave onboarding', 'flows/705649cc-3499-41fb-8de0-b9a9462bcb6d')]
    },
    {
      id: 'verify', label: 'Verify SIM', sun: 'p2', title: 'The app sends the SMS, not you',
      metrics: [['Taps', '7 → 0'], ['SMS app opened', 'no']],
      changed: 'One card shows your SIM linking to Pay10 and ticks green. On a dual-SIM phone a floating sheet asks which SIM once. The SMS itself stays out of sight.',
      why: 'Opening the SMS app with pre-written text makes people edit, delete or send the wrong thing. It is also the step most likely to be abandoned.',
      better: 'Verification is one thing the app does while you watch, with nothing technical to read.',
      before: [['14', 'Enter 6 Digit OTP (number blurred)']],
      refs: [ref('Aave onboarding', 'flows/705649cc-3499-41fb-8de0-b9a9462bcb6d')]
    },
    {
      id: 'pin', label: 'Passcode', sun: 'p3', title: 'Four boxes, rules only when broken',
      metrics: [['Words', '34 → 9'], ['Illustrations', '1 → 0']],
      changed: 'Four boxes. The next box is ringed in orange; 1111 or 1234 shakes the row with one line saying why. Face ID comes as a floating sheet after.',
      why: 'Showing every rule up front turns a three-second task into reading. Most people never type 1111.',
      better: 'You see where the next digit goes. Errors explain themselves at the moment they happen.',
      before: [['15', 'Create 4-digit PIN']],
      refs: [ref('Aave onboarding', 'flows/705649cc-3499-41fb-8de0-b9a9462bcb6d')]
    },
    {
      id: 'kycask', label: 'KYC: now or later', sun: 'p3', title: 'KYC is a choice, not a wall',
      metrics: [['Forced before home', 'yes → no'], ['Reasons shown', '3']],
      changed: 'After the passcode, one screen asks whether to do KYC now. It lists what KYC unlocks: a ₹2,00,000 wallet limit, sending to any bank, cashback.',
      why: 'The current app drops people into a six-field form before they have seen the app. Many leave there.',
      better: 'People who are ready finish in two minutes. Everyone else reaches home, and KYC waits on a card there.',
      before: [['19', 'Complete your KYC']],
      refs: []
    },
    {
      id: 'pan', label: 'KYC: PAN', sun: 'p3', title: 'Two fields, not six',
      metrics: [['Fields', '6 → 2'], ['Dropdowns', '3 → 0']],
      changed: 'PAN and date of birth only, with a three-part progress bar. Letters are capitalised as you type and the date fills its own slashes.',
      why: 'Full name, date of birth and PAN were typed separately, though the PAN already holds the name.',
      better: 'Typing the PAN once replaces three fields, and mistyped names can no longer fail the check.',
      before: [['19', 'Complete your KYC']],
      refs: []
    },
    {
      id: 'panok', label: 'KYC: Is this you', sun: 'p3', title: 'Confirm, don\'t type',
      metrics: [['Typed', 'name → nothing'], ['Taps', '1']],
      changed: 'The name from the Income Tax Department comes back on a card with the PAN (masked) and date of birth. One tap confirms it.',
      why: '"Enter details exactly as they appear on your government ID" is the most common reason a KYC fails.',
      better: 'The name is right by design, and the masked PAN tells people their data is handled with care.',
      before: [['19', 'Complete your KYC']],
      refs: []
    },
    {
      id: 'about', label: 'KYC: About you', sun: 'p3', title: 'Chips, not dropdowns',
      metrics: [['Dropdowns', '3 → 0'], ['Taps', '3']],
      changed: 'Occupation, annual income and marital status, the same three questions as today, as rows of chips you tap once each. Submit sits under them with the consent line.',
      why: 'Each dropdown hides its answers behind a tap and a scroll. Three of them in a row feel like paperwork.',
      better: 'Every answer is visible at once, so the step takes three taps and a few seconds.',
      before: [['19', 'Complete your KYC']],
      refs: []
    },
    {
      id: 'done', label: 'You\'re in', sun: 'fill', title: 'A card, not a second welcome',
      metrics: [['Screens', '1 → 1 card'], ['Auto-continues', '3 s']],
      changed: 'A floating white card with your photo and a green tick. After KYC it says "You\'re verified" and lists what is now unlocked; skipped, it says "You\'re in".',
      why: 'A sign-up should end on one calm moment and a single button.',
      better: 'The facts are the reasons to make a first payment, said once when people are most open to them.',
      before: [['16', 'Welcome to Pay10']],
      refs: [ref('Lapse welcome', 'screens/08b82d73-51fb-42b5-a392-8b13b5866b9c')]
    },
    {
      id: 'home', label: 'Home', sun: 'home', title: 'Real faces, real logos',
      metrics: [['Equal tiles', '5 → 4 actions'], ['Empty sections', '2 → 0']],
      changed: 'A big balance, four round actions, a "Now" card, people with real photos, the "Get more from Pay10" cards and activity with real merchant logos.',
      why: 'Vipps and Venmo lead home with what just happened and the people you pay most.',
      better: 'A new user never sees an empty home: contacts already on Pay10 and an invite card fill it. Switch "Regular user" in the left panel to see it with activity.',
      before: [['17', 'Home'], ['18', 'Balance']],
      refs: [ref('Vipps home', 'screens/3c30bbb1-e158-4df3-9feb-98f512e41919'), ref('Venmo home', 'screens/a70443c4-4c82-465b-8385-f58db9bf00e4')]
    }
  ];
  const byId = Object.fromEntries(flow.map(f => [f.id, f]));
  const order = flow.map(f => f.id);
  const parentOf = { phone: 'welcome', verify: 'phone', pin: 'verify', pan: 'kycask', panok: 'pan', about: 'panok' };

  /* ---------- rail ---------- */
  const steps = $('#steps');
  if (steps) flow.forEach(f => {
    const li = document.createElement('li');
    if (f.branch) li.className = 'is-branch';
    li.innerHTML = `<button type="button" data-jump="${f.id}">${f.label}</button>`;
    steps.appendChild(li);
  });

  /* ---------- why panel ---------- */
  const why = $('#why');
  function renderWhy(f) {
    if (!why) return;
    why.classList.add('is-swap');
    setTimeout(() => {
      const i = order.indexOf(f.id);
      $('#whyStep').textContent = `Step ${i + 1} of ${order.length}`;
      $('#whyTitle').textContent = f.title;
      $('#whyMetrics').innerHTML = f.metrics.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('');
      $('#whyList').innerHTML = `<div><dt>What changed</dt><dd>${f.changed}</dd></div><div><dt>Why</dt><dd>${f.why}</dd></div><div><dt>Why it's better</dt><dd>${f.better}</dd></div>`;
      $('#whyBefore').innerHTML = f.before.length ? `<figcaption>Current app</figcaption><div>${f.before.map(([n, a]) => `<img src="before/${n}.webp" alt="Current app: ${a}" loading="lazy">`).join('')}</div>` : '';
      $('#whyRefs').innerHTML = f.refs.length ? `Patterns seen in (Mobbin, iOS): ${f.refs.join(' · ')}` : '';
      why.classList.remove('is-swap');
    }, 180);
  }

  /* ---------- navigation ---------- */
  let cur = null;
  function go(id, opts = {}) {
    const f = byId[id];
    const screen = f.screen || id;
    clearTimers();
    closeSheets();
    const prev = cur && $(`.scr[data-s="${byId[cur].screen || cur}"]`);
    const next = $(`.scr[data-s="${screen}"]`);
    if (prev && prev !== next) {
      prev.classList.remove('is-on');
      prev.classList.toggle('is-out', !opts.back);
      setTimeout(() => prev.classList.remove('is-out'), 500);
    }
    if (prev !== next) {
      next.classList.remove('is-on', 'is-out');
      void next.offsetWidth;
      next.classList.add('is-on');
    }
    phone.dataset.screen = screen;
    phone.dataset.sun = f.sun;
    cur = id;
    $$('[data-jump]').forEach(b => { if (b.dataset.jump === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    renderWhy(f);
    (enter[id] || (() => {}))(opts);
  }

  const enter = {
    welcome() { startRoll(); },
    phone(o) { if (!o.keep) resetNum(); },
    verify() { startVerify(); },
    pin() { resetPin(); },
    pan(o) { if (!o.keep) resetPan(); },
    about(o) { if (!o.keep) resetAbout(); },
    done() { paintDone(); later(() => { if (cur === 'done') go('home'); }, kycDone ? 4200 : 3200); },
    home() { renderHome(); }
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-jump],[data-toast]');
    if (!t) return;
    if (t.dataset.go) go(t.dataset.go);
    else if (t.dataset.jump) go(t.dataset.jump);
    else if (t.dataset.toast) toast(t.dataset.toast);
  });
  $('#topBack').addEventListener('click', () => { const p = parentOf[cur]; if (p) go(p, { back: true, keep: true }); });
  $('#restart')?.addEventListener('click', () => { kycDone = bankDone = false; go('welcome', { back: true }); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input')) return;
    const i = order.indexOf(cur);
    if (e.key === 'ArrowRight' && i < order.length - 1) go(order[i + 1]);
    if (e.key === 'ArrowLeft' && i > 0) go(order[i - 1], { back: true });
  });

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(tt);
    tt = setTimeout(() => el.classList.remove('is-on'), 1800);
  }

  /* ---------- welcome: rolling word ---------- */
  const rollWords = $$('#roll span');
  const dots = $$('.dots i');
  let rollI = 0, rollT;
  function startRoll() {
    clearInterval(rollT);
    rollWords.forEach((w, i) => { w.classList.toggle('is-on', i === 0); w.classList.remove('is-up'); });
    rollI = 0;
    dots.forEach((d, i) => d.classList.toggle('is-on', i === 0));
    if (reduce || rollWords.length < 2) return;
    rollT = setInterval(() => {
      if (cur !== 'welcome') return clearInterval(rollT);
      const a = rollWords[rollI];
      rollI = (rollI + 1) % rollWords.length;
      const b = rollWords[rollI];
      b.classList.remove('is-up');
      b.style.transition = 'none'; b.classList.remove('is-on'); void b.offsetWidth; b.style.transition = '';
      a.classList.remove('is-on'); a.classList.add('is-up');
      b.classList.add('is-on');
      dots.forEach((d, i) => d.classList.toggle('is-on', i === rollI));
    }, 1900);
  }

  /* ---------- keypads ---------- */
  $$('.keys').forEach(k => {
    const t = k.dataset.target;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key' + (v === '' ? ' key--blank' : '');
      if (v === '') b.tabIndex = -1;
      b.innerHTML = v === 'del' ? '<svg><use href="#i-del"/></svg>' : v;
      if (v === 'del') b.setAttribute('aria-label', 'Delete');
      b.addEventListener('click', () => press[t](v));
      k.appendChild(b);
    });
  });
  const press = {
    num: v => numKey(v),
    pin: v => pinKey(v)
  };

  /* ---------- mobile number + inline SIM check ---------- */
  let num = '';
  const numVal = $('#numVal'), numGo = $('#numGo');
  function fmt(d) { return d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d; }
  function drawNum(popLast) {
    if (!num) { numVal.innerHTML = '<span class="ph">00000 00000</span>'; }
    else {
      const f = fmt(num);
      numVal.innerHTML = f.split('').map((c, i) => `<span${popLast && i === f.length - 1 ? ' class="d"' : ''}>${c}</span>`).join('');
    }
    $('#numBox').classList.toggle('is-full', num.length === 10);
    $('#simFill').classList.toggle('is-gone', num.length > 0);
    numGo.disabled = num.length !== 10;
  }
  function numKey(v) {
    if (v === 'del') num = num.slice(0, -1);
    else if (num.length < 10) num += v;
    clearTimers();
    drawNum(v !== 'del');
  }
  function resetNum() { num = ''; drawNum(); }
  $('#simFill').addEventListener('click', () => {
    const target = '9876543210';
    num = '';
    target.split('').forEach((d, i) => later(() => { num += d; drawNum(true); }, i * 55));
  });
  numGo.addEventListener('click', () => go('verify'));

  /* ---------- verify: the app sends one SMS from the SIM. No SMS app opens. ---------- */
  let vRun = 0;
  const bind = $('#bind'), bstat = $('#bstat'), bstatTxt = $('#bstatTxt'), vscrim = $('#vscrim'), simSheet = $('#simSheet');
  function setStat(txt, ok) { bstatTxt.textContent = txt; bstat.classList.add('is-on'); bstat.classList.toggle('is-ok', !!ok); }
  function openSimPicker() { simSheet.classList.add('is-on'); vscrim.classList.add('is-on'); }
  function closeSimPicker() { simSheet.classList.remove('is-on'); vscrim.classList.remove('is-on'); }
  function sendFrom(sim) {
    const run = ++vRun;
    closeSimPicker();
    bind.dataset.st = 'sending';
    $('#bindSim').textContent = sim;
    setStat('Sending from ' + sim + '…', false);
    later(() => { if (run !== vRun) return; bind.dataset.st = 'sent'; setStat('Delivered. Confirming your SIM…', false); }, 1500);
    later(() => { if (run !== vRun) return; bind.dataset.st = 'confirmed'; setStat('SIM verified', true); }, 2800);
    later(() => { if (run === vRun) go('pin'); }, 3600);
  }
  function startVerify() {
    const run = ++vRun;
    bind.dataset.st = 'idle';
    if (num.length !== 10) num = '9876543210';
    $('#vNum').textContent = '+91 ' + fmt(num);
    $('#simSheetNum').textContent = '+91 ' + fmt(num);
    setStat('Checking which SIM has this number…', false);
    // the picker only appears when the phone can't tell which SIM holds the number
    later(() => { if (run !== vRun) return; openSimPicker(); setStat('Choose the SIM for this number', false); }, 700);
  }
  $$('[data-sim]').forEach(b => b.addEventListener('click', () => sendFrom(b.dataset.sim)));

  /* ---------- passcode ---------- */
  let pin = '', first = '', phase = 'create', busy = false;
  const rings = $('#rings'), ringEls = $$('#rings i'), pinErr = $('#pinErr');
  function drawPin() { ringEls.forEach((r, i) => r.classList.toggle('is-fill', i < pin.length)); }
  function resetPin() {
    pin = ''; first = ''; phase = 'create'; busy = false;
    rings.classList.remove('is-ok', 'is-shake');
    pinErr.textContent = '';
    $('#pinTitle').textContent = 'Create a passcode';
    $('#pinSub').textContent = '4 digits to unlock and pay.';
    drawPin();
  }
  const weak = p => /^(\d)\1{3}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);
  function fail(msg) {
    busy = true;
    pinErr.textContent = msg;
    rings.classList.add('is-shake');
    later(() => { rings.classList.remove('is-shake'); pin = ''; drawPin(); busy = false; }, 500);
  }
  function pinKey(v) {
    if (busy) return;
    if (v === 'del') { pin = pin.slice(0, -1); drawPin(); return; }
    if (pin.length >= 4) return;
    pin += v; pinErr.textContent = ''; drawPin();
    if (pin.length < 4) return;
    busy = true;
    later(() => {
      busy = false;
      if (phase === 'create') {
        if (weak(pin)) return fail('Too easy to guess. Try another.');
        first = pin; pin = ''; phase = 'confirm';
        $('#pinTitle').textContent = 'Enter it again';
        $('#pinSub').textContent = 'Just to be sure.';
        drawPin();
      } else if (pin !== first) {
        fail('That didn\'t match. Try again.');
      } else {
        busy = true;
        rings.classList.add('is-ok');
        later(() => { $('#faceSheet').classList.add('is-on'); $('#fscrim').classList.add('is-on'); }, 450);
      }
    }, 220);
  }
  $$('[data-face]').forEach(b => b.addEventListener('click', () => {
    $('#faceSheet').classList.remove('is-on'); $('#fscrim').classList.remove('is-on');
    if (b.dataset.face === 'on') toast('Face ID is on');
    later(() => go('kycask'), 350);
  }));

  /* ---------- KYC: now or later, PAN + date of birth, confirm, about you ---------- */
  $('#kycLater').addEventListener('click', () => { kycDone = false; go('done'); });
  const panIn = $('#panIn'), dobIn = $('#dobIn'), panGo = $('#panGo'), panErr = $('#panErr');
  const panOk = () => /^[A-Z]{5}\d{4}[A-Z]$/.test(panIn.value);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dobParts() {
    const m = dobIn.value.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/);
    if (!m) return null;
    const [d, mo, y] = [+m[1], +m[2], +m[3]];
    const age = new Date().getFullYear() - y;
    return d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && age >= 10 && age <= 110 ? [d, mo, y] : null;
  }
  function panCheck() { panGo.disabled = !(panOk() && dobParts()); }
  panIn.addEventListener('input', () => {
    panIn.value = panIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    panErr.textContent = panIn.value.length === 10 && !panOk() ? 'A PAN looks like ABCDE1234F: 5 letters, 4 numbers, 1 letter.' : '';
    panCheck();
  });
  dobIn.addEventListener('input', () => {
    const d = dobIn.value.replace(/\D/g, '').slice(0, 8);
    dobIn.value = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join(' / ');
    panCheck();
  });
  function resetPan() { panIn.value = ''; dobIn.value = ''; panErr.textContent = ''; panGo.textContent = 'Continue'; panCheck(); }
  $('#panDemo').addEventListener('click', () => { panIn.value = 'ABCPS1234K'; dobIn.value = '14 / 08 / 1996'; panErr.textContent = ''; panCheck(); });
  panGo.addEventListener('click', () => {
    const [d, mo, y] = dobParts();
    $('#idcPan').textContent = panIn.value.slice(0, 5) + '••' + panIn.value.slice(7);
    $('#idcDob').textContent = `${d} ${MON[mo - 1]} ${y}`;
    panGo.disabled = true; panGo.textContent = 'Checking…';
    later(() => go('panok'), 900);
  });
  const kycGo = $('#kycGo');
  function resetAbout() { $$('[data-q] button').forEach(b => b.setAttribute('aria-checked', 'false')); kycGo.disabled = true; kycGo.textContent = 'Submit KYC'; }
  $$('[data-q]').forEach(g => $$('button', g).forEach(b => b.addEventListener('click', () => {
    $$('button', g).forEach(x => x.setAttribute('aria-checked', x === b));
    kycGo.disabled = $$('[data-q]').some(q => !q.querySelector('[aria-checked="true"]'));
  })));
  kycGo.addEventListener('click', () => {
    kycGo.disabled = true; kycGo.textContent = 'Submitting…';
    later(() => { kycDone = true; go('done'); }, 800);
  });

  /* "You're in", or "You're verified" after KYC */
  const doneList = $('#doneList').innerHTML;
  function paintDone() {
    $('#doneBig').textContent = kycDone ? 'You\'re verified' : 'You\'re in';
    $('#doneSub').textContent = kycDone ? 'KYC done. Your wallet is fully unlocked.' : 'Your Pay10 wallet is ready.';
    $('#doneList').innerHTML = kycDone
      ? '<li><svg><use href="#i-card"/></svg><span><b>₹2,00,000 wallet limit</b>Up from ₹10,000 a month</span></li><li><svg><use href="#i-bank"/></svg><span><b>Send to any bank</b>Money lands in seconds</span></li><li><svg><use href="#i-lock"/></svg><span><b>Locked to this phone</b>Your SIM and passcode</span></li>'
      : doneList;
  }

  /* ---------- home ---------- */
  let homeState = 'new';
  const ph = (id, w = 160) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${w}&fit=crop&crop=faces&q=70`;
  const logo = d => `https://www.google.com/s2/favicons?domain=${d}&sz=128`;
  const people = [
    ['Aarav', '1757744705465-ea08b0ddc38a'], ['Meera', '1795883103418-5d7d58d145d5'], ['Rohan', '1625241152315-4a698f74ceb7'],
    ['Isha', '1759840278381-bf7d5e332050'], ['Papa', '1774437678561-c321687f6986'], ['Arjun', '1741363863033-2d68f0bd9fde']
  ];
  const pic = n => ph(people.find(p => p[0] === n)[1]);
  const feed = [
    ['Aarav', 'Sent · Today, 7:12 pm', '− ₹450', pic('Aarav')],
    ['Swiggy', 'Paid · Today, 1:40 pm', '− ₹386', logo('swiggy.com'), false, true],
    ['Meera', 'Received · Yesterday', '+ ₹2,000', pic('Meera'), true],
    ['Jio recharge', 'Paid · 6 Dec', '− ₹299', logo('jio.com'), false, true],
    ['Zomato', 'Dinner · 4 Dec', '− ₹642', logo('zomato.com'), false, true]
  ];
  function setupProgress() {
    const n = 1 + (kycDone ? 1 : 0) + (bankDone ? 1 : 0);
    $('#setupN').textContent = `${n}/3`;
    $('#setupArc').style.setProperty('--off', (113.1 * (1 - n / 3)).toFixed(1));
    $('#setupNext').textContent = !kycDone ? 'Next: complete KYC · 2 min' : !bankDone ? 'Next: link a bank account · 1 min' : 'All done';
    $('[data-task="kyc"]').classList.toggle('is-done', kycDone);
    $('[data-task="bank"]').classList.toggle('is-done', bankDone);
    return n;
  }
  function countUp(el, to) {
    const dur = reduce ? 0 : 1100, t0 = performance.now();
    const paint = v => { const [r, p] = v.toFixed(2).split('.'); el.innerHTML = `₹${Number(r).toLocaleString('en-IN')}<small>.${p}</small>`; };
    if (!dur) return paint(to);
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      paint(to * e);
      if (k < 1 && cur === 'home') requestAnimationFrame(tick); else paint(to);
    };
    requestAnimationFrame(tick);
  }
  function renderHome() {
    const active = homeState === 'active';
    const h = new Date().getHours();
    $('#hello').textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    $('#who').textContent = active ? 'Priya Sharma' : 'Welcome to Pay10';
    $('#home').scrollTop = 0;
    const bal = $('#balNum');
    bal.classList.remove('is-hid');
    if (active) later(() => countUp(bal, 12480.5), 500); else bal.innerHTML = '₹0<small>.00</small>';
    $('#setupCard').classList.toggle('is-gone', active || (kycDone && bankDone));
    $('#kycCard').classList.toggle('is-gone', active || kycDone);
    const arc = $('#setupArc');
    arc.style.setProperty('--off', '113.1');
    later(setupProgress, 700);
    $('#balSub').innerHTML = active ? '<i class="dotg"></i><b>+ ₹2,000</b> received this week' : '<i class="dotg"></i><b>Zero fees</b> on every UPI payment';
    $('#histDot').classList.toggle('is-on', active);
    const now = $('#nowCard');
    now.innerHTML = active
      ? `<span class="now__pic"><img src="${pic('Meera')}" alt=""><em><svg><use href="#i-check"/></svg></em></span><span class="now__t"><b>Meera paid you ₹2,000</b><span>Rent split · Yesterday</span></span><span class="now__go">Say thanks</span>`
      : `<span class="now__stack">${['Aarav', 'Meera', 'Rohan'].map(n => `<img src="${pic(n)}" alt="">`).join('')}</span><span class="now__t"><b>Get ₹50 per friend</b><span>When they make their first payment</span></span><span class="now__go">Invite</span>`;
    now.dataset.toast = active ? 'Sent a thank-you to Meera' : 'Invite link copied';
    $('#peopleS').textContent = active ? '' : 'Friends from your contacts already on Pay10';
    const pp = $('#people');
    const shown = active ? people : people.slice(0, 4);
    pp.innerHTML = shown.map(([n]) => `<button type="button" class="person" data-toast="Pay ${n}"><i><img src="${pic(n)}" alt=""><u></u></i>${n}</button>`).join('')
      + '<button type="button" class="person person--add" data-toast="Pick a contact"><i><svg><use href="#i-plus"/></svg></i>New</button>';
    const fd = $('#feed');
    fd.innerHTML = active
      ? feed.map(([n, m, a, img, inn, isLogo]) => `<li><i class="${isLogo ? 'is-logo' : ''}"><img src="${img}" alt="" loading="lazy"></i><p>${n}<span>${m}</span></p><b class="${inn ? 'is-in' : ''}">${a}</b></li>`).join('')
      : '<li class="feed--empty">No payments yet. Scan any QR to make your first.</li>';
  }
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    homeState = b.dataset.state;
    $$('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
    go('home');
  }));
  $('#eye').addEventListener('click', () => $('#balNum').classList.toggle('is-hid'));
  /* add money: source, review, slide to confirm */
  const addSheet = $('#addSheet');
  let amt = 1000;
  const inr = v => '₹' + v.toLocaleString('en-IN');
  function apane(p) { $$('.apane', addSheet).forEach(x => x.classList.toggle('is-on', x.dataset.a === p)); if (p === 'review') resetSlide(); }
  function closeAdd() { addSheet.classList.remove('is-on'); scrim.classList.remove('is-on'); }
  $('#addMoney').addEventListener('click', () => { apane('from'); addSheet.classList.add('is-on'); scrim.classList.add('is-on'); });
  $('#addX').addEventListener('click', closeAdd);
  $('#addBack').addEventListener('click', () => apane('from'));
  $$('[data-src]').forEach(b => b.addEventListener('click', () => { $('#revFrom').textContent = b.dataset.src; apane('review'); }));
  $$('#revChips button').forEach(b => b.addEventListener('click', () => {
    amt = +b.dataset.amt;
    $$('#revChips button').forEach(x => x.setAttribute('aria-checked', x === b));
    $('#revAmt').textContent = inr(amt);
  }));
  const slide = $('#slide'), knob = $('#slideK');
  let drag = null, sp = 0;
  function setP(p) { sp = Math.max(0, Math.min(1, p)); slide.style.setProperty('--p', sp.toFixed(3)); }
  function resetSlide() { slide.classList.remove('is-done'); slide.classList.add('is-free'); setP(0); slide.style.setProperty('--w', slide.clientWidth + 'px'); }
  function confirmAdd() {
    slide.classList.add('is-free', 'is-done'); setP(1);
    later(() => {
      closeAdd();
      toast(inr(amt) + ' added to your wallet');
      if (homeState === 'active') countUp($('#balNum'), 12480.5 + amt);
      else $('#balNum').innerHTML = `${inr(amt)}<small>.00</small>`;
    }, 600);
  }
  knob.addEventListener('pointerdown', e => {
    if (slide.classList.contains('is-done')) return;
    slide.style.setProperty('--w', slide.clientWidth + 'px');
    const scale = slide.getBoundingClientRect().width / slide.clientWidth;
    drag = { x: e.clientX, p: sp, scale, moved: false };
    slide.classList.remove('is-free');
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / drag.scale;
    if (Math.abs(dx) > 3) drag.moved = true;
    setP(drag.p + dx / (slide.clientWidth - 60));
  });
  knob.addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    slide.classList.add('is-free');
    if (sp > .82) confirmAdd(); else setP(0);
    if (!moved) toast('Slide to add money');
  });
  knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); confirmAdd(); } });

  /* setup sheet */
  const sheet = $('#setupSheet'), scrim = $('#scrim');
  function pane(p) { $$('.pane', sheet).forEach(x => x.classList.toggle('is-on', x.dataset.p === p)); }
  function openSetup(p = 'list') { pane(p); sheet.classList.add('is-on'); scrim.classList.add('is-on'); }
  function closeSheets() {
    sheet.classList.remove('is-on'); scrim.classList.remove('is-on');
    $('#faceSheet').classList.remove('is-on'); $('#fscrim').classList.remove('is-on');
    $('#addSheet').classList.remove('is-on');
    $('#scan').classList.remove('is-on');
    closeSimPicker();
  }
  $('#setupCard').addEventListener('click', () => openSetup());
  $('#setupX').addEventListener('click', () => { sheet.classList.remove('is-on'); scrim.classList.remove('is-on'); });
  $('#kycCard').addEventListener('click', () => go('pan'));
  scrim.addEventListener('click', () => { sheet.classList.remove('is-on'); $('#addSheet').classList.remove('is-on'); scrim.classList.remove('is-on'); });
  $$('[data-pane]').forEach(b => b.addEventListener('click', () => pane(b.dataset.pane)));
  function finishTask() {
    pane('list');
    const n = setupProgress();
    if (n === 3) later(() => { closeSheets(); toast('You\'re all set'); $('#setupCard').classList.add('is-gone'); $('#kycCard').classList.add('is-gone'); }, 900);
  }
  $$('[data-bank]').forEach(b => b.addEventListener('click', () => { bankDone = true; finishTask(); }));

  /* scan: opens out of the disc */
  const sun = $('#sun');
  $('#scanHit').addEventListener('click', () => {
    sun.classList.remove('is-tap'); void sun.offsetWidth; sun.classList.add('is-tap');
    later(() => $('#scan').classList.add('is-on'), 160);
  });
  $('#scanX').addEventListener('click', () => $('#scan').classList.remove('is-on'));

  /* ---------- fit the phone to the window ---------- */
  const wrap = $('#phoneWrap'), stage = $('#stage');
  function fit() {
    const small = innerWidth <= 820;
    const s = small ? innerWidth / 390 : Math.min(1.1, (stage.clientWidth - 48) / 410, (innerHeight - 48) / 864);
    wrap.style.width = 390 * s + 'px';
    wrap.style.height = 844 * s + 'px';
    phone.style.transform = `scale(${s})`;
  }
  addEventListener('resize', fit);
  fit();
  go('welcome');
})();
