(function () {
  'use strict';
  var T = window.TESSEL || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var plan = function (r) { return r.n === 1 ? 'One payment today' : r.first === r.per ? r.n + ' monthly payments of ' + usd(r.per) + ', no interest' : r.n + ' monthly payments: ' + usd(r.first) + ' first, then ' + usd(r.per) + ', no interest'; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var params = new URLSearchParams(location.search);
  if (params.has('static')) document.documentElement.classList.add('static');

  /* ---------- menu ---------- */
  var burger = $('.burger'), menu = $('#menu');
  if (burger && menu) {
    var setMenu = function (o) {
      menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', String(!o)); burger.setAttribute('aria-expanded', String(o));
      document.body.style.overflow = o ? 'hidden' : '';
      if (o) $('.menu-close', menu).focus(); else burger.focus();
    };
    burger.addEventListener('click', function () { setMenu(true); });
    $('.menu-close', menu).addEventListener('click', function () { setMenu(false); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.classList.remove('open'); document.body.style.overflow = ''; } });
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('open')) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key !== 'Tab') return;
      var f = $$('a,button', menu), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.addEventListener('resize', function () { if (innerWidth >= 1024 && menu.classList.contains('open')) setMenu(false); });
  }

  /* ---------- skill map ---------- */
  var KEY = function (s) { return 'tessel-map-' + s; };
  function load(s) { try { return JSON.parse(localStorage.getItem(KEY(s))) || []; } catch (e) { return []; } }
  function save(s, a) { try { localStorage.setItem(KEY(s), JSON.stringify(a)); } catch (e) { } }
  function initMap(el) {
    var slug = el.getAttribute('data-course'), C = T.courses[slug], done = load(slug), cur = 1, mode = 'w';
    var panel = $('.panel', el);
    function modWeeks(mi) { var out = []; for (var k in C.weeks) if (C.weeks[k].m === mi) out.push(+k); return out; }
    function paint() {
      $$('.tile[data-w]', el).forEach(function (b) {
        var n = +b.getAttribute('data-w'), d = done.indexOf(n) > -1;
        b.classList.toggle('done', d); b.classList.toggle('sel', mode === 'w' && n === cur);
        if (mode === 'w' && n === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        var base = b.getAttribute('aria-label').replace(/ \(done\)$/, ''); b.setAttribute('aria-label', d ? base + ' (done)' : base);
      });
      C.mods.forEach(function (m, mi) {
        var ws = modWeeks(mi), all = ws.every(function (n) { return done.indexOf(n) > -1; });
        var mod = $('.mod[data-m="' + mi + '"]', el);
        $$('.skill', mod).forEach(function (s) { s.classList.toggle('on', all); });
        var pj = $('.tile.pj', mod); pj.classList.toggle('done', all); pj.classList.toggle('sel', mode === 'p' && cur === mi);
      });
      $('.pc', el).textContent = done.length + ' of ' + C.total + ' weeks done';
      $('.bar i', el).style.width = Math.round(done.length / C.total * 100) + '%';
    }
    function showWeek(n) {
      mode = 'w'; cur = n; var d = C.weeks[n], isDone = done.indexOf(n) > -1;
      panel.innerHTML = '<div><div class="no">Week ' + n + '</div><h4>' + esc(d.t) + '</h4></div><dl><div><dt>You learn</dt><dd>' + esc(d.learn) + '</dd></div></dl><dl><div><dt>You make</dt><dd>' + esc(d.make) + '</dd></div></dl><button class="btn tick" type="button" aria-pressed="' + isDone + '">' + (isDone ? 'Done. Undo' : 'Mark week done') + '</button>';
      paint();
    }
    function showProject(mi) {
      mode = 'p'; cur = mi; var m = C.mods[mi], ws = modWeeks(mi);
      panel.innerHTML = '<div><div class="no">Project</div><h4>' + esc(m.name) + '</h4></div><dl><div><dt>Module project</dt><dd>' + esc(m.project) + '</dd></div></dl><dl><div><dt>Covers weeks</dt><dd>' + ws[0] + (ws.length > 1 ? ' to ' + ws[ws.length - 1] : '') + '</dd></div><div><dt>Skills you gain</dt><dd>' + esc(m.skills.join(', ')) + '</dd></div></dl>';
      paint();
    }
    el.addEventListener('click', function (e) {
      var t = e.target.closest('.tile'), tick = e.target.closest('.tick'), rs = e.target.closest('.reset');
      if (t && t.hasAttribute('data-w')) showWeek(+t.getAttribute('data-w'));
      else if (t && t.hasAttribute('data-p')) showProject(+t.getAttribute('data-p'));
      else if (tick) { var i = done.indexOf(cur); if (i > -1) done.splice(i, 1); else done.push(cur); save(slug, done); showWeek(cur); $('.tick', el).focus(); }
      else if (rs) { done = []; save(slug, done); showWeek(1); }
    });
    showWeek(1);
  }
  $$('.map').forEach(initMap);
  var hm = $('#home-map');
  if (hm) {
    hm.addEventListener('click', function (e) {
      var b = e.target.closest('.map-sel button'); if (!b) return;
      var slug = b.getAttribute('data-c'), sel = $('.map-sel', hm);
      hm.innerHTML = T.maps[slug]; $('.map-top', hm).insertBefore(sel, $('.map-top', hm).firstChild);
      $$('button', sel).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      initMap($('.map', hm)); b.focus();
    });
  }

  /* ---------- filters ---------- */
  function chips(group, cb) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest('.fchip'); if (!b) return;
      $$('.fchip', group).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); cb(b.getAttribute('data-v'));
    });
  }
  var cgrid = $('#cgrid');
  if (cgrid) {
    var fl = { level: 'all', dur: 'all' };
    var apply = function () {
      var n = 0;
      $$('.ccard', cgrid).forEach(function (c) {
        var ok = (fl.level === 'all' || c.dataset.level === fl.level) && (fl.dur === 'all' || c.dataset.dur === fl.dur);
        c.hidden = !ok; if (ok) n++;
      });
      $('#ccount').textContent = n; $('#cempty').hidden = n > 0; cgrid.hidden = n === 0;
    };
    $$('.fgroup').forEach(function (g) { chips(g, function (v) { fl[g.getAttribute('data-f')] = v; apply(); }); });
    $('#cclear').addEventListener('click', function () {
      fl = { level: 'all', dur: 'all' };
      $$('.fgroup').forEach(function (g) { $$('.fchip', g).forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === 0)); }); });
      apply();
    });
  }
  var wgrid = $('#wgrid');
  if (wgrid) chips($('.fgroup[data-f="wk"]'), function (v) { $$('#wgrid>div').forEach(function (d) { d.hidden = !(v === 'all' || d.dataset.course === v); }); });

  /* ---------- form helpers ---------- */
  var EMAIL = /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
  function setInvalid(el, on) {
    if (!el || !el.id) return; var f = el.closest('.fld'), er = f && $('.err', f);
    if (er && !er.id) er.id = el.id + '-err';
    el.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (er) { if (on) el.setAttribute('aria-describedby', er.id); else el.removeAttribute('aria-describedby'); }
  }

  /* ---------- price maths ---------- */
  function price(slug, tier, pay) {
    var c = T.courses[slug]; if (!c) return null;
    var base = c.price + T.tiers[tier].add, p = T.pay[pay], off = Math.round(base * p.off), total = base - off;
    var per = Math.floor(total / p.n), first = total - per * (p.n - 1);
    return { base: base, total: total, per: per, first: first, n: p.n, off: off };
  }
  function val(name, root) { var r = $('input[name="' + name + '"]:checked', root || document); return r ? r.value : ''; }

  /* ---------- pricing page ---------- */
  var calc = $('#calc');
  if (calc) {
    var pcs = $('#pc-course'); if (params.get('course') && T.courses[params.get('course')]) pcs.value = params.get('course');
    var upd = function () {
      var slug = pcs.value, tier = val('tier', calc), pay = val('pay', calc), r = price(slug, tier, pay);
      $('#pc-c').textContent = T.courses[slug].title; $('#pc-t').textContent = T.tiers[tier].name + (T.tiers[tier].add ? ' (+' + usd(T.tiers[tier].add) + ')' : '');
      $('#pc-d').textContent = r.off ? '−' + usd(r.off) + ' (5%)' : 'None';
      $('#pc-total').textContent = usd(r.total);
      $('#pc-per').textContent = plan(r);
      $('#pc-go').href = 'enroll.html?course=' + slug + '&tier=' + tier + '&pay=' + pay;
    };
    calc.addEventListener('change', upd); upd();
  }

  /* ---------- enroll wizard ---------- */
  var en = $('#enroll');
  if (en) {
    var step = 1, steps = $$('#steps li'), back = $('#e-back'), next = $('#e-next');
    var q = function (k) { return params.get(k); };
    if (q('course')) { var rc = $('input[name="course"][value="' + q('course') + '"]', en); if (rc) rc.checked = true; }
    if (q('stream')) { var rs2 = $('input[name="stream"][value="' + q('stream') + '"]', en); if (rs2) rs2.checked = true; }
    if (q('tier')) { var rt = $('input[name="tier"][value="' + q('tier') + '"]', en); if (rt) rt.checked = true; }
    if (q('pay')) { var rp = $('input[name="pay"][value="' + q('pay') + '"]', en); if (rp) rp.checked = true; }
    var syncStreams = function () {
      var c = val('course', en);
      $$('#f-stream .opt').forEach(function (o) { o.hidden = o.getAttribute('data-for') !== c; var i = $('input', o); if (o.hidden && i.checked) i.checked = false; });
    };
    var summary = function () {
      var c = val('course', en), s = val('stream', en), t = val('tier', en) || 'core', p = val('pay', en) || 'three';
      $('#s-c').textContent = c ? T.courses[c].title : 'Not chosen yet';
      $('#s-s').textContent = s ? T.streams[s].start : 'Not chosen yet';
      $('#s-t').textContent = T.tiers[t].name; $('#s-p').textContent = T.pay[p].name;
      $('#s-total').closest('.sum').classList.toggle('empty-sum', !c);
      if (c) { var r = price(c, t, p); $('#s-total').textContent = usd(r.total); $('#s-per').textContent = r.n > 1 ? plan(r) : 'One payment, 5% off'; }
      else { $('#s-total').textContent = '$0'; $('#s-per').textContent = 'Choose a course to see the price'; }
    };
    var show = function (n, user) {
      step = n;
      $$('.step', en).forEach(function (s) { s.classList.toggle('on', +s.dataset.s === n); });
      steps.forEach(function (li, i) { li.classList.toggle('on', i + 1 === n); li.classList.toggle('done', i + 1 < n); });
      back.hidden = n === 1; next.textContent = n === 4 ? 'Confirm enrollment' : 'Continue';
      var h = $('.step.on h2', en); if (h) { h.setAttribute('tabindex', '-1'); }
      if (user && n > 1) $('#steps').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    var bad = function (el, on) { var f = el.closest('.fld'); if (f) f.classList.toggle('bad', on); setInvalid(el, on); };
    var emailOk = function (v) { return EMAIL.test(v); };
    var valid = function () {
      if (step === 1) { var ok = !!val('course', en); $('#e-course').parentNode.classList.toggle('bad', !ok); if (!ok) $('input[name="course"]', en).focus(); return ok; }
      if (step === 2) { var ok2 = !!val('stream', en); $('#e-stream').parentNode.classList.toggle('bad', !ok2); if (!ok2) $$('#f-stream .opt:not([hidden]) input', en)[0].focus(); return ok2; }
      if (step === 4) {
        var all = true, first = null, nm = $('#e-name'), em = $('#e-email'), co = $('#e-country'), ex = $('#e-exp'), ok4 = $('#e-ok');
        [[nm, nm.value.trim().length >= 2], [em, emailOk(em.value.trim())], [co, !!co.value]].forEach(function (x) { bad(x[0], !x[1]); if (!x[1]) { all = false; first = first || x[0]; } });
        $('#e-ok-err').style.display = ok4.checked ? 'none' : 'block'; ok4.setAttribute('aria-invalid', ok4.checked ? 'false' : 'true'); ok4.setAttribute('aria-describedby', 'e-ok-err'); if (!ok4.checked) { all = false; first = first || ok4; }
        if (first) first.focus(); return all;
      }
      return true;
    };
    en.addEventListener('change', function (e) { if (e.target.name === 'course') { syncStreams(); $('#e-course').parentNode.classList.remove('bad'); } if (e.target.name === 'stream') $('#e-stream').parentNode.classList.remove('bad'); summary(); });
    en.addEventListener('input', function (e) { var f = e.target.closest('.fld'); if (f) { f.classList.remove('bad'); setInvalid(e.target, false); } });
    next.addEventListener('click', function () {
      if (!valid()) return;
      if (step < 4) { show(step + 1, true); return; }
      var c = val('course', en), s = val('stream', en), t = val('tier', en), p = val('pay', en), r = price(c, t, p);
      $('#e-msg').textContent = $('#e-name').value.trim() + ', you have a seat in ' + T.courses[c].title + ', starting ' + T.streams[s].start + '. Plan: ' + T.tiers[t].name + '. Total ' + usd(r.total) + (r.n > 1 ? ', paid in ' + r.n + ' monthly installments. ' + plan(r) + '.' : ', paid in full.');
      en.hidden = true; $('#steps').hidden = true; var d = $('#e-done'); d.hidden = false; d.focus(); d.scrollIntoView({ behavior: 'smooth', block: 'center' });
      steps.forEach(function (li) { li.classList.remove('on'); li.classList.add('done'); }); $('#steps').hidden = false;
    });
    back.addEventListener('click', function () { show(step - 1, true); });
    $('#e-edit').addEventListener('click', function () { $('#e-done').hidden = true; en.hidden = false; show(1, true); });
    syncStreams(); summary();
    if (val('course', en)) show(val('stream', en) ? 3 : 2); else show(1);
  }

  /* ---------- free lesson ---------- */
  var lf = $('#lesson');
  if (lf) {
    if (params.get('lesson')) { var rl = $('input[name="lesson"][value="' + params.get('lesson') + '"]', lf); if (rl) rl.checked = true; }
    if (params.get('email')) $('#l-email').value = params.get('email');
    var syncSlots = function () {
      var l = val('lesson', lf);
      $$('#l-slots .opt').forEach(function (o) { o.hidden = o.getAttribute('data-for') !== l; var i = $('input', o); if (o.hidden && i.checked) i.checked = false; });
    };
    lf.addEventListener('change', function (e) { if (e.target.name === 'lesson') syncSlots(); if (e.target.name === 'slot') $('#l-slot-err').style.display = 'none'; });
    lf.addEventListener('input', function (e) { var f = e.target.closest('.fld'); if (f) { f.classList.remove('bad'); setInvalid(e.target, false); } });
    lf.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = $('#l-name'), em = $('#l-email'), lv = $('#l-lvl'), ok = $('#l-ok'), slot = val('slot', lf), first = null, all = true;
      $('#l-slot-err').style.display = slot ? 'none' : 'block'; if (!slot) { all = false; first = $('#l-slots .opt:not([hidden]) input'); }
      [[nm, nm.value.trim().length >= 2], [em, EMAIL.test(em.value.trim())], [lv, !!lv.value]].forEach(function (x) { x[0].closest('.fld').classList.toggle('bad', !x[1]); setInvalid(x[0], !x[1]); if (!x[1]) { all = false; first = first || x[0]; } });
      $('#l-ok-err').style.display = ok.checked ? 'none' : 'block'; if (!ok.checked) { all = false; first = first || ok; }
      if (!all) { if (first) first.focus(); return; }
      $('#l-msg').textContent = nm.value.trim() + ', you are booked for “' + T.lessons[val('lesson', lf)] + '” on ' + T.slots[slot] + '.';
      lf.hidden = true; var d = $('#l-done'); d.hidden = false; d.focus();
    });
    $('#l-edit').addEventListener('click', function () { $('#l-done').hidden = true; lf.hidden = false; });
    syncSlots();
  }
})();
