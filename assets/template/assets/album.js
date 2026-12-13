/* 圣诞相册 · 3D 浮空场景脚本（零依赖） */
(function () {
  'use strict';

  var GALLERY = (window.GALLERY && Array.isArray(window.GALLERY.photos))
    ? window.GALLERY
    : { photos: [] };
  var photos = GALLERY.photos.slice();
  var TEXT = window.ALBUM_TEXT || {};
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel) { return document.querySelector(sel); }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  /* ---------- 手机拦截 ---------- */
  (function guardMobile() {
    var ua = navigator.userAgent || '';
    var uaMobile = /Android|iPhone|iPod|iPad|Windows Phone|HarmonyOS|Mobile Safari|MicroMessenger/i.test(ua);
    var touchNarrow = window.matchMedia('(max-width: 900px)').matches
      && (navigator.maxTouchPoints || 0) > 0;
    if (uaMobile || touchNarrow) {
      document.documentElement.classList.add('is-mobile');
    }
  })();

  /* ---------- 页面文字 ---------- */
  (function applyText() {
    var kicker = $('#text-kicker');
    var title = $('#text-title');
    var subtitle = $('#text-subtitle');
    var footer = $('#text-footer');

    if (kicker) kicker.textContent = TEXT.kicker || 'Christmas Album';
    if (title) title.textContent = TEXT.title || '圣诞相册';
    if (footer) footer.textContent = TEXT.footer || '';
    if (subtitle) {
      var count = '共 <b>' + photos.length + '</b> 张照片';
      subtitle.innerHTML = (TEXT.subtitle ? TEXT.subtitle + '　·　' : '') + count;
    }
    document.title = TEXT.title || '圣诞相册';
  })();

  /* ---------- 顶部灯串 ---------- */
  (function buildBulbs() {
    var host = $('#bulbs');
    if (!host) return;
    for (var i = 0; i < 16; i++) {
      var t = i / 15;
      var el = document.createElement('span');
      el.className = 'bulb';
      el.style.left = (t * 100).toFixed(3) + '%';
      el.style.top = (14 + 32 * (1 - Math.pow(2 * t - 1, 2))).toFixed(1) + 'px';
      el.style.animationDelay = (-i * 0.23).toFixed(2) + 's';
      host.appendChild(el);
    }
  })();

  /* ---------- 落雪 ---------- */
  function makeSnow(host, count, minSize, maxSize, minDur, maxDur, minOp, maxOp, blur) {
    if (!host) return;
    for (var i = 0; i < count; i++) {
      var flake = document.createElement('i');
      var size = Math.random() * (maxSize - minSize) + minSize;
      flake.style.left = (Math.random() * 100).toFixed(2) + '%';
      flake.style.width = size.toFixed(1) + 'px';
      flake.style.height = size.toFixed(1) + 'px';
      flake.style.opacity = (Math.random() * (maxOp - minOp) + minOp).toFixed(2);
      flake.style.setProperty('--dx', (Math.random() * 140 - 70).toFixed(0) + 'px');
      flake.style.animationDuration = (Math.random() * (maxDur - minDur) + minDur).toFixed(1) + 's';
      flake.style.animationDelay = (-Math.random() * maxDur).toFixed(1) + 's';
      if (blur && size > (minSize + maxSize) / 2) flake.style.filter = 'blur(.8px)';
      host.appendChild(flake);
    }
  }
  makeSnow($('#snow-far'), 46, 1, 2.6, 15, 26, .2, .45, false);
  makeSnow($('#snow-near'), 18, 2.4, 4.6, 7, 13, .35, .7, true);

  /* ============================================================
     3D 浮空照片场景
     ============================================================ */

  var stage = $('#stage');
  var lb = $('#lb');

  var CAP_H = 38;    // 卡片下沿文字区高度（估算）
  var GAP = 26;
  var STORE_KEY = 'xmas3d-layout-v1';

  var zoom = 0, zoomTarget = 0;
  var orbit = { yaw: 0, pitch: 0 }, orbitTarget = { yaw: 0, pitch: 0 };

  var cards = [];    // { el, ratio, loaded, pos:{x,y,z,rx,ry} }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.pos) && s.pos.length === photos.length) return s;
    } catch (e) {}
    return null;
  }

  var saved = loadState();
  if (saved && typeof saved.zoom === 'number') zoomTarget = clamp(saved.zoom, -800, 520);

  var saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({
          pos: cards.map(function (c) { return { x: Math.round(c.pos.x), y: Math.round(c.pos.y) }; }),
          zoom: Math.round(zoomTarget)
        }));
      } catch (e) {}
    }, 250);
  }

  function depthOf(i) {
    return {
      z:  (((i * 97) % 9) - 4) * 38,
      ry: (((i * 61) % 7) - 3) * 1.15,
      rx: (((i * 43) % 5) - 2) * 0.7
    };
  }

  function applyCard(i) {
    var c = cards[i];
    c.el.style.transform =
      'translate3d(' + c.pos.x.toFixed(1) + 'px,' + c.pos.y.toFixed(1) + 'px,' + c.pos.z + 'px) ' +
      'rotateX(' + c.pos.rx.toFixed(2) + 'deg) rotateY(' + c.pos.ry.toFixed(2) + 'deg)';
  }

  /* 布局：短列优先排布 + 自动缩放卡片宽度直到整体塞进视口 */
  function layout() {
    if (!cards.length) return;
    var W = window.innerWidth, H = window.innerHeight;
    var top = 258, bottomPad = 92;
    var availW = W - 110, availH = H - top - bottomPad;

    var chosen = null;
    for (var cw = 380; cw >= 120; cw -= 6) {
      var cols = Math.max(1, Math.min(8, Math.floor(availW / (cw + GAP))));
      var colH = [];
      for (var k = 0; k < cols; k++) colH.push(0);
      var seq = [];
      for (var i = 0; i < cards.length; i++) {
        var c = 0;
        for (var j = 1; j < cols; j++) if (colH[j] < colH[c]) c = j;
        seq.push({ col: c, y: colH[c] });
        colH[c] += cards[i].ratio * cw + CAP_H + GAP;
      }
      var maxH = Math.max.apply(null, colH);
      chosen = { cw: cw, cols: cols, seq: seq, maxH: maxH };
      if (maxH <= availH) break;
    }

    var cw = chosen.cw;
    var totalW = chosen.cols * cw + (chosen.cols - 1) * GAP;
    var offX = (W - totalW) / 2;
    var offY = top + Math.max(0, (availH - chosen.maxH) / 2);

    cards.forEach(function (card, i) {
      var d = depthOf(i);
      card.el.style.width = cw + 'px';
      var baseX = offX + chosen.seq[i].col * (cw + GAP);
      var baseY = offY + chosen.seq[i].y;
      if (saved && saved.pos[i]) {
        card.pos.x = saved.pos[i].x;
        card.pos.y = saved.pos[i].y;
      } else {
        card.pos.x = baseX;
        card.pos.y = baseY;
      }
      card.pos.z = d.z;
      card.pos.rx = d.rx;
      card.pos.ry = d.ry;
      applyCard(i);
    });
  }

  /* 拖动改位置，双击才开大图 */
  function bindPointer(card, i) {
    var el = card.el;
    var pid = null, startX = 0, startY = 0, baseX = 0, baseY = 0, moved = 0;
    var lastTap = 0;

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (lb && !lb.hidden) return;
      pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch (err) {}
      startX = e.clientX; startY = e.clientY;
      baseX = card.pos.x; baseY = card.pos.y;
      moved = 0;
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      card.pos.x = baseX + dx;
      card.pos.y = baseY + dy;
      applyCard(i);
    });

    function finish(e) {
      if (pid === null || (e && e.pointerId !== pid)) return;
      el.classList.remove('dragging');
      var wasDrag = moved >= 6;
      pid = null;
      if (wasDrag) {
        saveState();
        return;
      }
      var now = Date.now();
      if (now - lastTap < 400) {
        lastTap = 0;
        open(i);
      } else {
        lastTap = now;
      }
    }

    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);

    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(i);
      }
    });
  }

  /* 阻止浏览器把按住拖动误判为原生拖拽，避免 pointercancel 吞掉事件 */
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- 建卡片 ---------- */
  if (!photos.length) {
    stage.innerHTML =
      '<div class="empty3d">' +
      '<p>相册还是空的</p>' +
      '<p class="hint">把照片放进 <code>photos</code> 文件夹，双击 <code>重建相册.cmd</code>，再刷新这一页。</p>' +
      '</div>';
  } else {
    var pending = photos.length;

    photos.forEach(function (p, i) {
      var el = document.createElement('div');
      el.className = 'fcard';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', (p.title || '照片') + '，可拖动，双击查看大图');

      var floatBox = document.createElement('div');
      floatBox.className = 'float f-' + ['a', 'b', 'c'][i % 3];
      floatBox.style.setProperty('--fd', (5.5 + ((i * 1.37) % 4)).toFixed(1) + 's');
      floatBox.style.setProperty('--fp', (-((i * 0.83) % 7)).toFixed(1) + 's');

      var frame = document.createElement('figure');
      frame.className = 'frame';

      var img = document.createElement('img');
      img.alt = p.title || '';
      img.draggable = false;
      img.decoding = 'async';

      var card = {
        el: el,
        ratio: 0.75,
        loaded: false,
        pos: { x: 0, y: 0, z: 0, rx: 0, ry: 0 }
      };
      cards.push(card);

      function done(ratio, ok) {
        card.loaded = true;
        card.ratio = ratio;
        if (!ok) frame.classList.add('missing');
        pending--;
        if (pending <= 0) layout();
      }

      img.addEventListener('load', function () {
        done(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.75, true);
      });
      img.addEventListener('error', function () { done(0.75, false); });

      img.src = encodeURI(p.src);

      var cap = document.createElement('figcaption');
      cap.textContent = p.title || '';

      frame.appendChild(img);
      frame.appendChild(cap);
      floatBox.appendChild(frame);

      var back = document.createElement('div');
      back.className = 'back';
      back.innerHTML = '<span>❄</span>';
      floatBox.appendChild(back);

      el.appendChild(floatBox);
      stage.appendChild(el);

      bindPointer(card, i);
    });

    layout(); // 先按估算比例排一版，图片全部加载完后再精排
  }

  /* ---------- 滚轮：整体推拉远近 ---------- */
  window.addEventListener('wheel', function (e) {
    if (!cards.length) return;
    if (lb && !lb.hidden) return;
    e.preventDefault();
    zoomTarget = clamp(zoomTarget - e.deltaY * 0.45, -800, 520);
    zoom = zoomTarget;
    saveState();
  }, { passive: false });

  /* ---------- 重置排版 ---------- */
  var resetBtn = $('#reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      saved = null;
      zoomTarget = 0;
      orbitTarget.yaw = 0;
      orbitTarget.pitch = 0;
      layout();
    });
  }

  /* ---------- 窗口尺寸变化 ---------- */
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });

  /* ============================================================
     粒子特效：圣诞树（后方）+ 跳动的 3D 爱心（前方）
     ============================================================ */

  var fx = (function () {
    var treeCv = $('#fx-tree'), heartCv = $('#fx-heart');
    if (!treeCv || !heartCv) return null;
    var tc = treeCv.getContext('2d');
    var hc = heartCv.getContext('2d');
    var W = 0, H = 0;

    function makeSprite(r, g, b) {
      var s = document.createElement('canvas');
      s.width = s.height = 32;
      var x = s.getContext('2d');
      var gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
      gr.addColorStop(0.32, 'rgba(' + r + ',' + g + ',' + b + ',.5)');
      gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 32, 32);
      return s;
    }

    var SPR = {
      green: makeSprite(96, 220, 140),
      deep:  makeSprite(36, 132, 88),
      gold:  makeSprite(255, 214, 120),
      red:   makeSprite(255, 96, 96),
      white: makeSprite(255, 244, 214),
      amber: makeSprite(205, 135, 65),
      heart: makeSprite(235, 62, 82),
      pink:  makeSprite(255, 132, 152),
      spark: makeSprite(255, 212, 218)
    };

    /* --- 圣诞树粒子：锥形螺旋 + 彩灯 + 星 + 树干 --- */
    var foliage = [], lights = [], star = [], trunk = [];
    var i, t;
    for (i = 0; i < 1300; i++) {
      t = Math.pow(Math.random(), 0.85);
      foliage.push({
        t: t,
        ang: t * Math.PI * 13 + (Math.random() - 0.5) * 0.7,
        rr: 0.68 + Math.random() * 0.38,
        ph: Math.random() * 6.283,
        sp: 0.5 + Math.random() * 1.1,
        s: 1.2 + Math.random() * 1.9,
        deep: Math.random() < 0.5
      });
    }
    for (i = 0; i < 200; i++) {
      t = Math.pow(Math.random(), 0.85);
      lights.push({
        t: t,
        ang: t * Math.PI * 13 + (Math.random() - 0.5) * 0.5,
        ph: Math.random() * 6.283,
        sp: 0.8 + Math.random() * 2.2,
        s: 1.6 + Math.random() * 1.6,
        c: [SPR.gold, SPR.red, SPR.white][i % 3]
      });
    }
    for (i = 0; i < 80; i++) {
      star.push({
        dx: (Math.random() - 0.5) * 2,
        dy: (Math.random() - 0.5) * 2,
        ph: Math.random() * 6.283,
        sp: 1.5 + Math.random() * 3,
        s: 1.6 + Math.random() * 2.2
      });
    }
    for (i = 0; i < 26; i++) {
      trunk.push({
        ang: Math.random() * 6.283,
        rr: Math.random() * 0.9,
        ph: Math.random() * 6.283,
        sp: 0.3 + Math.random(),
        s: 1.4 + Math.random() * 1.4
      });
    }

    /* --- 3D 爱心粒子：2D 心形曲线绕纵轴旋转成表面壳 ---
       x(t)=16sin³t, y(t)=13cost−5cos2t−2cos3t−cos4t，再绕 Y 轴旋转 */
    var heartPts = [];
    for (i = 0; i < 1200; i++) {
      var tt = Math.random() * 6.283;
      var xx = 16 * Math.pow(Math.sin(tt), 3);
      var yy = 13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt);
      var phi = Math.random() * 6.283;
      var inward = (i % 4 === 0) ? Math.random() * 0.9 : 1;  /* 25% 内部粒子营造体积 */
      var wob = 1 + (Math.random() - 0.5) * 0.05;
      heartPts.push({
        x: (xx * Math.cos(phi) / 17) * inward * wob,
        y: (xx * Math.sin(phi) * 0.85 / 17) * inward * wob,
        z: yy / 17,
        ph: Math.random() * 6.283,
        sp: 0.6 + Math.random() * 1.6,
        s: 1.2 + Math.random() * 1.6,
        c: Math.random() < 0.12 ? SPR.spark : (Math.random() < 0.3 ? SPR.pink : SPR.heart)
      });
    }

    function drawTree(time) {
      var cx = W * 0.5, baseY = H * 1.06;
      var H0 = H * 0.78, R0 = Math.min(W, H) * 0.20;
      var rot = time * 0.12;
      var D = 640, j, n, p, k, sx, sy, sz, an, r, x3, z3;

      /* 锥形剪影打底，保证树形可读 */
      var topY = baseY - H0 * 1.03;
      var grad = tc.createLinearGradient(0, baseY, 0, topY);
      grad.addColorStop(0, 'rgba(36,106,72,.36)');
      grad.addColorStop(0.65, 'rgba(44,128,88,.17)');
      grad.addColorStop(1, 'rgba(52,150,100,.04)');
      tc.globalAlpha = 1;
      tc.fillStyle = grad;
      tc.beginPath();
      tc.moveTo(cx - R0, baseY);
      tc.lineTo(cx, topY);
      tc.lineTo(cx + R0, baseY);
      tc.closePath();
      tc.fill();

      for (j = 0, n = foliage.length; j < n; j++) {
        p = foliage[j];
        r = R0 * p.rr * (1 - p.t) * (1 + 0.018 * Math.sin(time * 1.3 + p.ph));
        an = p.ang + rot;
        x3 = Math.cos(an) * r;
        z3 = Math.sin(an) * r;
        k = D / (D + z3);
        sx = cx + x3 * k;
        sy = baseY - p.t * H0 * k;
        sz = p.s * k * 0.9;
        tc.globalAlpha = 0.24 + 0.36 * (0.5 + 0.5 * Math.sin(time * p.sp + p.ph));
        tc.drawImage(p.deep ? SPR.deep : SPR.green, sx - sz, sy - sz, sz * 2, sz * 2);
      }

      for (j = 0, n = lights.length; j < n; j++) {
        p = lights[j];
        r = R0 * 1.0 * (1 - p.t);
        an = p.ang + rot;
        x3 = Math.cos(an) * r;
        z3 = Math.sin(an) * r;
        k = D / (D + z3);
        sx = cx + x3 * k;
        sy = baseY - p.t * H0 * k;
        sz = p.s * k;
        tc.globalAlpha = 0.22 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(time * p.sp + p.ph), 2);
        tc.drawImage(p.c, sx - sz, sy - sz, sz * 2, sz * 2);
      }

      var starY = baseY - H0 * 1.05;
      for (j = 0, n = star.length; j < n; j++) {
        p = star[j];
        sx = cx + p.dx * R0 * 0.26;
        sy = starY + p.dy * R0 * 0.26;
        sz = p.s * (0.8 + 0.6 * Math.sin(time * p.sp + p.ph));
        tc.globalAlpha = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(time * p.sp + p.ph));
        tc.drawImage(SPR.gold, sx - sz, sy - sz, sz * 2, sz * 2);
      }
      tc.globalAlpha = 0.3 + 0.1 * Math.sin(time * 2);
      tc.drawImage(SPR.gold, cx - R0 * 0.7, starY - R0 * 0.7, R0 * 1.4, R0 * 1.4);

      /* 实心四角星 + 光晕 */
      tc.globalAlpha = 0.95;
      tc.shadowColor = 'rgba(255,220,140,.95)';
      tc.shadowBlur = 22;
      tc.fillStyle = '#ffe9b6';
      tc.beginPath();
      tc.moveTo(cx, starY - 15);
      tc.quadraticCurveTo(cx + 3.6, starY - 3.6, cx + 15, starY);
      tc.quadraticCurveTo(cx + 3.6, starY + 3.6, cx, starY + 15);
      tc.quadraticCurveTo(cx - 3.6, starY + 3.6, cx - 15, starY);
      tc.quadraticCurveTo(cx - 3.6, starY - 3.6, cx, starY - 15);
      tc.closePath();
      tc.fill();
      tc.shadowBlur = 0;

      for (j = 0, n = trunk.length; j < n; j++) {
        p = trunk[j];
        an = p.ang;
        r = R0 * 0.12 * p.rr;
        x3 = Math.cos(an) * r;
        z3 = Math.sin(an) * r;
        k = D / (D + z3);
        sx = cx + x3 * k;
        sy = baseY + 4;
        sz = p.s * k;
        tc.globalAlpha = 0.2 + 0.12 * (0.5 + 0.5 * Math.sin(time * p.sp + p.ph));
        tc.drawImage(SPR.amber, sx - sz, sy - sz, sz * 2, sz * 2);
      }
    }

    function drawHeart(time) {
      var cx = W * 0.845, cy = H * 0.40;
      var S = Math.min(W, H) * 0.135;
      var D = 560;
      var rot = time * 0.4;
      var ph = time * 6.0; /* 心跳节律：约 1 次/秒 */
      var beat = Math.pow(Math.max(0, Math.sin(ph)), 4)
               + 0.55 * Math.pow(Math.max(0, Math.sin(ph - 0.75)), 4);
      var scale = 1 + 0.13 * beat;
      var ca = Math.cos(rot), sa = Math.sin(rot);
      var j, n, p, X, Yd, k, sx, sy, sz;

      for (j = 0, n = heartPts.length; j < n; j++) {
        p = heartPts[j];
        X = p.x * ca - p.y * sa;
        Yd = p.x * sa + p.y * ca;
        k = D / (D + Yd * S);
        sx = cx + X * S * scale * k;
        sy = cy - p.z * S * scale * k;
        sz = p.s * k * 0.9 * (1 + 0.25 * beat);
        hc.globalAlpha = (0.22 + 0.3 * (0.5 + 0.5 * Math.sin(time * p.sp + p.ph))) * (0.78 + 0.45 * beat);
        hc.drawImage(p.c, sx - sz, sy - sz, sz * 2, sz * 2);
      }

      hc.globalAlpha = 0.08 + 0.12 * beat;
      hc.drawImage(SPR.heart, cx - S * 2.0, cy - S * 2.0, S * 4.0, S * 4.0);
    }

    function draw(time, tiltArg) {
      if (!W) return;
      tc.clearRect(0, 0, W, H);
      hc.clearRect(0, 0, W, H);
      drawTree(time);
      drawHeart(time);
      treeCv.style.transform = 'translate3d(' + (-tiltArg.y * 14).toFixed(1) + 'px,' + (-tiltArg.x * 10).toFixed(1) + 'px,0)';
      heartCv.style.transform = 'translate3d(' + (tiltArg.y * 26).toFixed(1) + 'px,' + (tiltArg.x * 16).toFixed(1) + 'px,0)';
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      treeCv.width = W;
      treeCv.height = H;
      heartCv.width = W;
      heartCv.height = H;
      if (REDUCED) draw(0, { x: 0, y: 0 });
    }

    resize();
    window.addEventListener('resize', resize);

    return { draw: draw };
  })();

  /* ---------- 空间旋转：拖动空白处环绕，双击复位 ---------- */
  (function orbitControl() {
    var pad = $('#orbit-pad');
    if (!pad) return;
    var opid = null, lx = 0, ly = 0;

    pad.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (lb && !lb.hidden) return;
      opid = e.pointerId;
      try { pad.setPointerCapture(opid); } catch (err) {}
      lx = e.clientX; ly = e.clientY;
      pad.classList.add('dragging');
    });

    pad.addEventListener('pointermove', function (e) {
      if (opid === null || e.pointerId !== opid) return;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      orbitTarget.yaw += dx * 0.28;
      orbitTarget.pitch = clamp(orbitTarget.pitch - dy * 0.22, -72, 72);
      /* 立即跟手，不依赖缓动帧率 */
      orbit.yaw = orbitTarget.yaw;
      orbit.pitch = orbitTarget.pitch;
    });

    function padFinish(e) {
      if (opid === null || (e && e.pointerId !== opid)) return;
      pad.classList.remove('dragging');
      opid = null;
    }
    pad.addEventListener('pointerup', padFinish);
    pad.addEventListener('pointercancel', padFinish);

    pad.addEventListener('dblclick', function () {
      /* 立即复位，不受帧率影响 */
      orbitTarget.yaw = 0;
      orbitTarget.pitch = 0;
      zoomTarget = 0;
      orbit.yaw = 0;
      orbit.pitch = 0;
      zoom = 0;
    });
  })();

  /* ---------- 渲染循环：空间旋转 + 推拉缓动 ---------- */
  (function loop() {
    var lyBg = $('#ly-bg'),
        lyGlow = $('#ly-glow'),
        lyTrees = $('#ly-trees'),
        snowFar = $('#snow-far'),
        snowNear = $('#snow-near'),
        ornaments = $('#ornaments');
    var lastStage = '', lastBg = '', lastGlow = '', lastTrees = '',
        lastSnowF = '', lastSnowN = '', lastOrn = '';

    function tick() {
      zoom += (zoomTarget - zoom) * 0.16;
      orbit.yaw += (orbitTarget.yaw - orbit.yaw) * 0.18;
      orbit.pitch += (orbitTarget.pitch - orbit.pitch) * 0.18;
      if (Math.abs(zoomTarget - zoom) < 0.05) zoom = zoomTarget;
      if (Math.abs(orbitTarget.yaw - orbit.yaw) < 0.05) orbit.yaw = orbitTarget.yaw;
      if (Math.abs(orbitTarget.pitch - orbit.pitch) < 0.05) orbit.pitch = orbitTarget.pitch;

      var px = clamp(orbit.yaw / 90, -1, 1);
      var py = clamp(orbit.pitch / 60, -1, 1);

      var t = 'translateZ(' + zoom.toFixed(1) + 'px) ' +
        'rotateX(' + orbit.pitch.toFixed(3) + 'deg) ' +
        'rotateY(' + orbit.yaw.toFixed(3) + 'deg)';
      if (t !== lastStage) { stage.style.transform = t; lastStage = t; }

      if (!REDUCED && !document.hidden) {
        var s;
        s = 'translate3d(' + (-px * 12).toFixed(1) + 'px,' + (py * 8).toFixed(1) + 'px,0) scale(1.02)';
        if (s !== lastBg && lyBg) { lyBg.style.transform = s; lastBg = s; }
        s = 'translate3d(' + (-px * 24).toFixed(1) + 'px,' + (py * 16).toFixed(1) + 'px,0)';
        if (s !== lastGlow && lyGlow) { lyGlow.style.transform = s; lastGlow = s; }
        s = 'translate3d(' + (-px * 36).toFixed(1) + 'px,' + (py * 10).toFixed(1) + 'px,0)';
        if (s !== lastTrees && lyTrees) { lyTrees.style.transform = s; lastTrees = s; }
        s = 'translate3d(' + (px * 10).toFixed(1) + 'px,' + (-py * 6).toFixed(1) + 'px,0)';
        if (s !== lastSnowF && snowFar) { snowFar.style.transform = s; lastSnowF = s; }
        s = 'translate3d(' + (px * 28).toFixed(1) + 'px,' + (-py * 16).toFixed(1) + 'px,0)';
        if (s !== lastSnowN && snowNear) { snowNear.style.transform = s; lastSnowN = s; }
        s = 'translate3d(' + (px * 42).toFixed(1) + 'px,' + (-py * 26).toFixed(1) + 'px,0)';
        if (s !== lastOrn && ornaments) { ornaments.style.transform = s; lastOrn = s; }
        if (fx) fx.draw(performance.now() / 1000, { x: py, y: px });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* ---------- 灯箱 ---------- */
  var lbImg = $('#lb-img');
  var lbCap = $('#lb-cap');
  var lbCount = $('#lb-count');
  var index = -1;

  function preload(i) {
    if (i < 0 || i >= photos.length) return;
    var im = new Image();
    im.src = encodeURI(photos[i].src);
  }

  function paint() {
    var p = photos[index];
    lbImg.src = encodeURI(p.src);
    lbImg.alt = p.title || '';
    lbCap.textContent = p.title || '';
    lbCount.textContent = (index + 1) + ' / ' + photos.length;
    preload(index + 1);
    preload(index - 1);
  }

  function open(i) {
    if (i < 0 || i >= photos.length) return;
    index = i;
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    paint();
    var btn = $('#lb-close');
    if (btn) btn.focus();
  }

  function closeLb() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
  }

  function step(delta) {
    if (index < 0 || !photos.length) return;
    index = (index + delta + photos.length) % photos.length;
    paint();
  }

  $('#lb-close').addEventListener('click', closeLb);
  $('#lb-prev').addEventListener('click', function () { step(-1); });
  $('#lb-next').addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
})();