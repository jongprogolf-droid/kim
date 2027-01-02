/* 스윙 3선 체크 · 마성의 김프로
 * 영상 하나 → 선 세 개(샤프트·어깨·힙) → 안 맞는 곳 1~2개 → 고치는 드릴 영상
 * 모든 계산과 영상은 브라우저 안에서만 돕니다. 서버로 아무것도 보내지 않습니다.
 */
(function () {
  'use strict';

  /* ───────────────── tiny helpers ───────────────── */
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function mul(a, k) { return { x: a.x * k, y: a.y * k }; }
  function neg(a) { return { x: -a.x, y: -a.y }; }
  function vlen(a) { return Math.hypot(a.x, a.y); }
  function norm(a) { var l = vlen(a) || 1; return { x: a.x / l, y: a.y / l }; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function hexA(hex, a) {
    var h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ───────────────── drills.json (with built-in copy as a safety net) ───────────────── */
  var DEFAULT_DRILLS = {
    contact: { text: '8주 오프라인 프로그램 문의', phone: '010-9903-1508', href: 'tel:+821099031508' },
    lines: {
      shaft: { name: '샤프트 라인', purpose: '다운스윙 궤도', color: '#FFAE2B' },
      shoulder: { name: '어깨 라인', purpose: '백스윙 플레인', color: '#3BB8F5' },
      hip: { name: '힙 라인', purpose: '배치기', color: '#FF6FA5' }
    },
    ok: { title: '세 개 다 라인 안에 있어요', sub: '지금 스윙 좋아요. 이대로 유지해 보세요.' },
    findings: {
      shaft: { line: 'shaft', text: '다운스윙에서 샤프트가 샤프트 라인 위로 나왔어요', tag: '엎어치기', point: 'wrists',
        drill: { url: 'https://www.youtube.com/watch?v=jCWH-nIm764', title: '다운스윙의 핵심! 이것 하나로 스윙이 달라집니다!' },
        alt: { url: 'https://www.youtube.com/watch?v=PU6zM0dQkBg', title: '샬로잉 이거 하나만 알면 끝?! 원리를 이해하면 쉽습니다!' } },
      shoulder_steep: { line: 'shoulder', text: '백스윙 탑이 어깨 라인보다 위로 올라갔어요', tag: '플레인 아웃', point: 'wrists',
        drill: { url: 'https://www.youtube.com/watch?v=s5UyugXssP4', title: '팔을 억지로 펴지 마세요! 부드러운 스윙은 ‘견갑’이 핵심입니다!' },
        alt: { url: 'https://www.youtube.com/watch?v=bPbCXLjTtT8', title: '백스윙 개념 정리 완벽하게 해드립니다! 꼭 시청하세요!' } },
      shoulder_flat: { line: 'shoulder', text: '백스윙 탑이 어깨 라인 아래로 너무 눕게 들어갔어요', tag: '플레인 인', point: 'wrists',
        drill: { url: 'https://www.youtube.com/watch?v=bPbCXLjTtT8', title: '백스윙 개념 정리 완벽하게 해드립니다! 꼭 시청하세요!' }, alt: null },
      hip: { line: 'hip', text: '임팩트에서 엉덩이가 힙 라인보다 앞으로 나왔어요', tag: '배치기', point: 'hip',
        drill: { url: 'https://www.youtube.com/watch?v=LLH_qVH3mXo', title: '몸이 뒤집어지는 스윙의 진짜 원인?! 이렇게 연습 해보세요!' }, alt: null },
      standup: { line: 'hip', text: '임팩트에서 몸이 일어서며 엉덩이가 빠졌어요', tag: '배치기', point: 'hip',
        drill: { url: 'https://www.youtube.com/watch?v=LLH_qVH3mXo', title: '몸이 뒤집어지는 스윙의 진짜 원인?! 이렇게 연습 해보세요!' }, alt: null },
      gap: { line: 'gap', text: '임팩트 때 손이 몸에서 멀어졌어요', tag: '힘 빠짐', point: 'wrists',
        drill: { url: 'https://www.youtube.com/watch?v=tybb2j23PJU', title: '임팩트 때 몸과 손이 멀어지는 이유! 이 원리만 알면 스윙이 쉬워집니다' }, alt: null }
    },
    fallbackOptions: [
      { finding: 'shaft', text: '다운스윙 때 클럽이 밖으로 나와요' },
      { finding: 'shoulder_steep', text: '백스윙이 위로 세게 올라가요' },
      { finding: 'hip', text: '임팩트 때 엉덩이가 앞으로 나와요' }
    ]
  };

  /* ───────────────── state ───────────────── */
  var S = {
    drills: DEFAULT_DRILLS,
    token: 0,
    url: null,
    vw: 0, vh: 0, dur: 0,
    mode: 'home',        // home | loading | auto | front | fallback | error
    lines: null,         // { shaft:{a,b}, shoulder:{a,b}, hip:{a,b} }  (0..1 frame coords)
    keys: null,          // { address, top, impact } seconds
    keyFrames: null,     // { address, top, impact, down[], L, u }
    frames: null,        // pose samples
    findings: [],        // auto findings
    selected: [],        // fallback picks (finding keys)
    active: [],          // findings currently shown (for the overlay)
    adjust: false,
    drag: null,
    dragMoved: false,
    userAdjusted: false,
    scrubbing: false,
    legendOpen: true,
    poseReady: false,
    poseDelegate: '',
    progress: null,
    mutedBefore: null,
    analysisId: 0
  };

  var els = {};
  var LINE_KEYS = ['shaft', 'shoulder', 'hip'];
  var MODEL_WAIT_MS = 6000;      // MediaPipe CDN / model ceiling — never block the user longer than this
  var ANALYSIS_CEIL_MS = 12000;  // hard ceiling for the whole pose analysis (the spinner always ends by then)
  var SEEK_TIMEOUT_MS = 1500;    // iOS WKWebView can drop `seeked` — race every seek
  var GPU_INIT_WAIT_MS = 3000;   // non-iOS: GPU delegate gets 3 s before we fall back to CPU
  var POSE_VERSION = '0.10.14';
  var POSE_BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + POSE_VERSION + '/vision_bundle.mjs';
  var POSE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + POSE_VERSION + '/wasm';
  var POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

  /* ───────────────── default lines (used until the pose lines are ready, or when pose fails) ───────────────── */
  function defaultLines() {
    return {
      shaft: { a: { x: 0.600, y: 0.880 }, b: { x: 0.522, y: 0.300 } },
      shoulder: { a: { x: 0.600, y: 0.880 }, b: { x: 0.396, y: 0.080 } },
      hip: { a: { x: 0.360, y: 0.340 }, b: { x: 0.360, y: 0.720 }, vertical: true }
    };
  }
  function defaultKeys() {
    var d = S.dur || 1;
    return { address: d * 0.03, top: d * 0.42, impact: d * 0.66 };
  }

  /* ───────────────── MediaPipe Pose Landmarker (loaded on demand) ───────────────── */
  var posePromise = null;
  var landmarker = null;

  function isIOS() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true; // iPadOS 13+ desktop UA
    return false;
  }
  function isMobileLike() {
    return isIOS() || /Android|Mobile/i.test(navigator.userAgent || '');
  }
  function preferCPUDelegate() {
    // iOS Safari / WKWebView (esp. Low Power Mode): the WebGL2 GPU delegate can hang silently without
    // rejecting — go straight to CPU there. Safari/WebKit without Chrome is treated the same way.
    if (isIOS()) return true;
    var ua = navigator.userAgent || '';
    if (/AppleWebKit/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/i.test(ua)) return true;
    return false;
  }

  function loadPose() {
    if (posePromise) return posePromise;
    posePromise = (function () {
      var p = import(POSE_BUNDLE).then(function (V) {
        return V.FilesetResolver.forVisionTasks(POSE_WASM).then(function (fileset) {
          var opts = function (delegate) {
            return {
              baseOptions: { modelAssetPath: POSE_MODEL, delegate: delegate },
              runningMode: 'IMAGE',
              numPoses: 1,
              minPoseDetectionConfidence: 0.35,
              minPosePresenceConfidence: 0.35,
              minTrackingConfidence: 0.35
            };
          };
          var make = function (delegate) { return V.PoseLandmarker.createFromOptions(fileset, opts(delegate)); };
          var cpu = function (why) {
            return make('CPU').then(function (lm) { S.poseDelegate = 'CPU'; console.info('[pose] delegate CPU (' + why + ')'); return lm; });
          };
          if (preferCPUDelegate()) return cpu('ios/safari');
          // Non-iOS: try GPU, but never wait on it forever — if it hangs we give up after 3 s and use CPU.
          var gpu = make('GPU');
          var timed = new Promise(function (resolve) {
            var done = false;
            function fin(v) { if (done) return; done = true; resolve(v); }
            gpu.then(function (lm) { fin(lm); }, function (err) { console.warn('[pose] GPU delegate failed:', err); fin(null); });
            setTimeout(function () {
              if (done) return;
              fin(null);
              // late GPU init after we already moved on → dispose it, never reject unhandled
              gpu.then(function (lm) { try { if (lm && lm.close) lm.close(); } catch (e) {} }, function () {});
            }, GPU_INIT_WAIT_MS);
          });
          return timed.then(function (lm) {
            if (lm) { S.poseDelegate = 'GPU'; return lm; }
            return cpu('gpu-timeout-or-fail');
          });
        });
      }).then(function (lm) {
        if (!lm) throw new Error('landmarker-unavailable');
        landmarker = lm; S.poseReady = true; return lm;
      }).catch(function (err) {
        console.warn('[pose] unavailable:', err);
        posePromise = null; // allow a later upload to retry
        return null;
      });
      return p;
    })();
    return posePromise;
  }
  function waitPose(ms) {
    if (landmarker) return Promise.resolve(landmarker);
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) { if (done) return; done = true; resolve(v); }
      try { loadPose().then(function (lm) { fin(lm); }, function () { fin(null); }); } catch (e) { fin(null); }
      setTimeout(function () { fin(null); }, Math.max(0, ms));
    });
  }

  /* ───────────────── video geometry ───────────────── */
  function contentRect() {
    var st = els.stage;
    var sw = st.clientWidth, sh = st.clientHeight;
    if (!S.vw || !S.vh) return { left: 0, top: 0, width: sw, height: sh };
    var scale = Math.min(sw / S.vw, sh / S.vh);
    var w = S.vw * scale, h = S.vh * scale;
    return { left: (sw - w) / 2, top: (sh - h) / 2, width: w, height: h };
  }

  /* ───────────────── pose sampling ───────────────── */
  var scratch = document.createElement('canvas');
  var sctx = scratch.getContext('2d', { alpha: false });

  // Race every seek with a timeout: iOS WKWebView frequently drops `seeked` or stalls until played.
  function seekTo(video, t, timeoutMs) {
    return new Promise(function (resolve) {
      var done = false;
      function fin() {
        if (done) return; done = true;
        video.removeEventListener('seeked', onSeeked);
        clearTimeout(to);
        resolve();
      }
      function onSeeked() { fin(); }
      var to = setTimeout(fin, Math.max(50, timeoutMs || SEEK_TIMEOUT_MS));
      video.addEventListener('seeked', onSeeked);
      try { video.currentTime = t; } catch (e) { fin(); }
    }).then(function () {
      // one short beat so drawImage sees the decoded frame — capped, never awaited forever
      return new Promise(function (resolve) {
        var settled = false;
        function fin() { if (settled) return; settled = true; resolve(); }
        setTimeout(fin, 120);
        try {
          if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(function () { fin(); });
          else requestAnimationFrame(function () { fin(); });
        } catch (e) { fin(); }
      });
    });
  }

  // iOS WKWebView can refuse to decode frames for seeks on a video that has never played.
  // A silent muted play→pause prime makes the following seek + drawImage reliable (bounded to 350 ms).
  function primeVideoForSeek(v) {
    return new Promise(function (resolve) {
      if (!isIOS() || !v || v.readyState < 2) return resolve();
      var done = false;
      function fin() { if (done) return; done = true; clearTimeout(to); try { v.pause(); } catch (e) {} resolve(); }
      var to = setTimeout(fin, 350);
      try {
        var p = v.play();
        if (p && p.then) p.then(function () {}, function () { fin(); });
        if (typeof v.requestVideoFrameCallback === 'function') v.requestVideoFrameCallback(function () { fin(); });
        else setTimeout(fin, 60);
      } catch (e) { fin(); }
    });
  }

  function rawFrame(fr, vw, vh) {
    if (!fr.lm) return { t: fr.t, ok: false };
    function g(i) {
      var p = fr.lm[i];
      return { x: p.x * vw, y: p.y * vh, v: (p.visibility == null ? 1 : p.visibility) };
    }
    var P = {
      nose: g(0), leye: g(2), reye: g(5), ls: g(11), rs: g(12), le: g(13), re: g(14),
      lw: g(15), rw: g(16), lh: g(23), rh: g(24), lk: g(25), rk: g(26),
      la: g(27), ra: g(28), lf: g(31), rf: g(32)
    };
    // In a down-the-line clip one hand is often hidden behind the body: rely on the body
    // (shoulders + hips, always visible) and on the clearer wrist.
    var bodyMin = Math.min(P.ls.v, P.rs.v, P.lh.v, P.rh.v);
    var bestW = Math.max(P.lw.v, P.rw.v);
    var chk = [P.ls, P.rs, P.lh, P.rh, P.lw.v >= P.rw.v ? P.lw : P.rw];
    var inside = true;
    for (var i = 0; i < chk.length; i++) {
      var p = chk[i];
      if (p.x < -vw * 0.12 || p.x > vw * 1.12 || p.y < -vh * 0.12 || p.y > vh * 1.12) inside = false;
    }
    return { t: fr.t, ok: inside && bodyMin >= 0.5 && bestW >= 0.6, p: P, minv: Math.min(bodyMin, bestW), inside: inside };
  }

  // hand position: one consistent wrist (the clearer one for this clip); the other wrist is
  // often hidden behind the body in a down-the-line video
  function handPoint(f) {
    var lw = f.p.lw, rw = f.p.rw;
    if (S.handSide === 'l' && lw.v >= 0.4) return { x: lw.x, y: lw.y };
    if (S.handSide === 'r' && rw.v >= 0.4) return { x: rw.x, y: rw.y };
    if (lw.v >= 0.45 && rw.v >= 0.45) return { x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2 };
    return lw.v > rw.v ? { x: lw.x, y: lw.y } : { x: rw.x, y: rw.y };
  }
  function chooseHand(frames) {
    var sl = 0, sr = 0;
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i]; if (!f.ok) continue;
      sl += f.p.lw.v; sr += f.p.rw.v;
    }
    return sl >= sr ? 'l' : 'r';
  }
  // 3-tap smoothing of the hand path so landmark jitter does not create fake deviations
  function smoothHands(frames) {
    var pts = frames.map(function (f) { return f.ok ? handPoint(f) : null; });
    for (var i = 0; i < frames.length; i++) {
      if (!frames[i].ok) continue;
      var sx = 0, sy = 0, n = 0;
      for (var k = Math.max(0, i - 1); k <= Math.min(frames.length - 1, i + 1); k++) {
        if (pts[k]) { sx += pts[k].x; sy += pts[k].y; n++; }
      }
      frames[i].h = { x: sx / n, y: sy / n };
    }
  }
  function handAt(f) { return f.h || handPoint(f); }

  // Sample pose frames straight from the visible main <video> (already decoded after load — no hidden probe
  // video, which iOS WKWebView often fails to decode/seek). Every step is bounded; on abort/timeout it
  // resolves with the frames collected so far so the caller can still land on a result.
  function samplePose(lm, run) {
    return new Promise(function (resolve) {
      var v = els.video;
      if (!S.dur || S.dur <= 0) return resolve([]);
      var mobile = isMobileLike();
      var n = mobile ? clamp(Math.round(S.dur * 5), 12, 16) : clamp(Math.round(S.dur * 6.5), 12, 32);
      var maxDim = mobile ? 384 : 448;
      var sc = Math.min(1, maxDim / Math.max(S.vw, S.vh));
      scratch.width = Math.max(2, Math.round(S.vw * sc));
      scratch.height = Math.max(2, Math.round(S.vh * sc));
      var out = [];
      var i = 0;
      var done = false;
      function finish() {
        if (done) return; done = true;
        run.abortSample = null;
        resolve(out);
      }
      run.abortSample = finish;
      function cancelled() {
        return run.timedOut || Date.now() >= run.deadline || run.id !== S.analysisId || S.mode === 'home' || S.adjust || S.userAdjusted;
      }
      function step() {
        if (done) return;
        if (cancelled()) return finish();
        if (i >= n) return finish();
        var t = (n === 1) ? S.dur * 0.02 : (0.02 + (S.dur - 0.06) * (i / (n - 1)));
        t = clamp(t, 0.01, Math.max(0.01, S.dur - 0.02));
        S.progress = { done: i, total: n };
        renderStatus();
        var remain = Math.max(120, Math.min(SEEK_TIMEOUT_MS, run.deadline - Date.now()));
        seekTo(v, t, remain).then(function () {
          if (done) return;
          if (cancelled()) return finish();
          var fr = { t: t, lm: null };
          try {
            if (v.readyState >= 2 && v.videoWidth) {
              sctx.drawImage(v, 0, 0, scratch.width, scratch.height);
              var res = lm.detect(scratch);
              if (res && res.landmarks && res.landmarks.length) fr.lm = res.landmarks[0];
            }
          } catch (e) { fr.lm = null; }
          out.push(rawFrame(fr, S.vw, S.vh));
          i++;
          S.progress = { done: i, total: n };
          renderStatus();
          setTimeout(step, 0);
        });
      }
      primeVideoForSeek(v).then(function () {
        if (done) return;
        step();
      });
    });
  }

  /* ───────────────── geometry from the address frame ───────────────── */
  function maxAlong(p, dir, vw, vh, margin) {
    // how far along dir from p we can travel before leaving the frame
    margin = margin == null ? 0.025 : margin;
    var loX = vw * margin, hiX = vw * (1 - margin), loY = vh * margin, hiY = vh * (1 - margin);
    var t = 1e9;
    if (dir.x > 1e-6) t = Math.min(t, (hiX - p.x) / dir.x);
    else if (dir.x < -1e-6) t = Math.min(t, (loX - p.x) / dir.x);
    if (dir.y > 1e-6) t = Math.min(t, (hiY - p.y) / dir.y);
    else if (dir.y < -1e-6) t = Math.min(t, (loY - p.y) / dir.y);
    return Math.max(0, t);
  }
  function clampPt(p, vw, vh, margin) {
    margin = margin == null ? 0.025 : margin;
    return { x: clamp(p.x, vw * margin, vw * (1 - margin)), y: clamp(p.y, vh * margin, vh * (1 - margin)) };
  }
  function nPt(p, vw, vh) { return { x: p.x / vw, y: p.y / vh }; }

  function ballSideSign(F) {
    var S0 = mid(F.p.ls, F.p.rs), H0 = mid(F.p.lh, F.p.rh), W0 = mid(F.p.lw, F.p.rw);
    var L = dist(S0, H0) || S.vh * 0.25;
    var dx = W0.x - H0.x;
    if (Math.abs(dx) < 0.06 * L) dx = F.p.nose.x - H0.x;
    if (Math.abs(dx) < 0.02 * L) dx = 0.01;
    return dx >= 0 ? 1 : -1;
  }

  function buildLines(F, vw, vh, ballPx) {
    var p = F.p;
    var S0 = mid(p.ls, p.rs), H0 = mid(p.lh, p.rh), W0 = handAt(F);
    var L = dist(S0, H0) || vh * 0.28;
    var u = ballSideSign(F);
    var groundY = clamp(Math.max(p.la.y, p.ra.y, p.lf.y, p.rf.y), vh * 0.2, vh * 0.985);

    // ① 샤프트 라인: 손에서 공으로 내려오는 클럽 샤프트를 그대로 위로 연장
    var d, tDown;
    if (ballPx) {
      d = norm(sub(ballPx, W0));
      tDown = dist(ballPx, W0);
      if (!(d.y > 0.2)) { d = norm({ x: u * 0.42, y: 1 }); tDown = (groundY - W0.y) / d.y; }
    } else {
      d = norm({ x: u * 0.42, y: 1 });
      tDown = (groundY - W0.y) / d.y;
    }
    tDown = clamp(tDown, 0.8 * L, 3.4 * L);
    var bottom = clampPt(add(W0, mul(d, tDown)), vw, vh);
    var maxUp = maxAlong(W0, neg(d), vw, vh);
    var tUp = Math.min(tDown * 0.95, maxUp);
    var topPt = add(W0, mul(neg(d), Math.max(0, tUp)));
    var shaft = { a: nPt(bottom, vw, vh), b: nPt(topPt, vw, vh) };

    // ② 어깨 라인: 공에서 어깨 한가운데를 지나 위로 연장
    var e = norm(sub(S0, bottom));
    if (!(e.y < -0.15)) e = norm({ x: -u * 0.3, y: -1 });
    var lenUp = Math.min(dist(bottom, S0) * 2.15, maxAlong(bottom, e, vw, vh));
    var sTop = add(bottom, mul(e, lenUp));
    var shoulder = { a: nPt(bottom, vw, vh), b: nPt(sTop, vw, vh) };

    // ③ 힙 라인: 어드레스 엉덩이 뒤쪽에 세우는 세로선
    var hx = clamp(H0.x - u * 0.16 * L, vw * 0.04, vw * 0.96);
    var yA = clamp(H0.y - 0.55 * L, vh * 0.04, vh * 0.96);
    var yB = clamp(Math.min(H0.y + 1.1 * L, Math.max(groundY, H0.y + 0.55 * L)), vh * 0.04, vh * 0.96);
    if (yB - yA < 0.2 * vh) yB = clamp(yA + 0.25 * vh, 0, vh * 0.96);
    var hip = { a: { x: hx / vw, y: yA / vh }, b: { x: hx / vw, y: yB / vh }, vertical: true };

    return { shaft: shaft, shoulder: shoulder, hip: hip };
  }

  // 공(또는 클럽 헤드) 찾기: 어드레스 프레임의 바닥 근처에서 밝고 하얀 덩어리를 찾는다.
  // 못 찾으면 null → 샤프트 라인은 기본 기울기로 그린다.
  function detectBall(t, vw, vh, Wpx, groundY, L, u, budgetMs) {
    return new Promise(function (resolve) {
      var v = els.video;
      var settled = false;
      function fin(pt) { if (settled) return; settled = true; resolve(pt); }
      var guard = setTimeout(function () { fin(null); }, Math.max(200, budgetMs || 1400));
      function scan() {
        try {
          var w = 240, h = Math.max(2, Math.round(240 * vh / vw));
          scratch.width = w; scratch.height = h;
          sctx.drawImage(v, 0, 0, w, h);
          var img = sctx.getImageData(0, 0, w, h).data;
          var sc = w / vw;
          var bandTop = Math.max(0, Math.floor((groundY - 0.16 * vh) * sc));
          var bandBot = Math.min(h - 1, Math.floor((groundY + 0.02 * vh) * sc));
          var xa = (Wpx.x + u * 0.04 * vw) * sc, xb = (Wpx.x + u * 0.62 * vw) * sc;
          var x0 = Math.max(0, Math.floor(Math.min(xa, xb))), x1 = Math.min(w - 1, Math.floor(Math.max(xa, xb)));
          var bw = x1 - x0 + 1, bh = bandBot - bandTop + 1;
          if (bw < 4 || bh < 2) { clearTimeout(guard); return fin(null); }
          var mask = new Uint8Array(bw * bh);
          for (var yy = 0; yy < bh; yy++) {
            for (var xx = 0; xx < bw; xx++) {
              var idx = ((bandTop + yy) * w + (x0 + xx)) * 4;
              var r = img[idx], g = img[idx + 1], b = img[idx + 2];
              var luma = 0.299 * r + 0.587 * g + 0.114 * b;
              var ch = Math.max(r, g, b) - Math.min(r, g, b);
              if (luma > 185 && ch < 95) mask[yy * bw + xx] = 1;
            }
          }
          var seen = new Uint8Array(bw * bh), comps = [];
          for (var p0 = 0; p0 < mask.length; p0++) {
            if (!mask[p0] || seen[p0]) continue;
            var stack = [p0], cnt = 0, sumx = 0, sumy = 0;
            seen[p0] = 1;
            while (stack.length) {
              var c = stack.pop(), cx = c % bw, cy = (c / bw) | 0;
              cnt++; sumx += cx; sumy += cy;
              for (var dy = -1; dy <= 1; dy++) {
                for (var dx = -1; dx <= 1; dx++) {
                  var nx = cx + dx, ny = cy + dy;
                  if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) continue;
                  var ni = ny * bw + nx;
                  if (mask[ni] && !seen[ni]) { seen[ni] = 1; stack.push(ni); }
                }
              }
            }
            comps.push({ cnt: cnt, x: (x0 + sumx / cnt) / sc, y: (bandTop + sumy / cnt) / sc });
          }
          var ex = Wpx.x + u * 0.22 * vw, ey = groundY - 0.015 * vh;
          var bestC = null, bestD = Infinity;
          for (var ci = 0; ci < comps.length; ci++) {
            var cp = comps[ci];
            if (cp.cnt < 2 || cp.cnt > 320) continue;
            var dd = Math.hypot((cp.x - ex) / (0.24 * vw), (cp.y - ey) / (0.13 * vh));
            if (dd < bestD) { bestD = dd; bestC = cp; }
          }
          clearTimeout(guard);
          fin(bestC && bestD < 1.5 ? { x: clamp(bestC.x, 0, vw), y: clamp(bestC.y, 0, vh) } : null);
        } catch (e) { clearTimeout(guard); fin(null); }
      }
      function afterFrame() {
        try {
          if (typeof v.requestVideoFrameCallback === 'function') {
            var to = setTimeout(scan, 160);
            v.requestVideoFrameCallback(function () { clearTimeout(to); scan(); });
          } else requestAnimationFrame(scan);
        } catch (e) { scan(); }
      }
      try {
        if (Math.abs((v.currentTime || 0) - t) < 0.02) return afterFrame();
        v.addEventListener('seeked', afterFrame, { once: true });
        v.currentTime = clamp(t, 0, Math.max(0, S.dur - 0.02));
      } catch (e) { clearTimeout(guard); fin(null); }
    });
  }

  /* ───────────────── key frames ───────────────── */
  function pickKeys(frames) {
    var ok = frames.filter(function (f) { return f.ok; });
    if (ok.length < 4) return null;
    function torso(f) { return dist(mid(f.p.ls, f.p.rs), mid(f.p.lh, f.p.rh)); }
    function sY(f) { return (f.p.ls.y + f.p.rs.y) / 2; }
    var Ls = ok.map(torso).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    var Lmed = Ls[Math.floor(Ls.length / 2)] || 0;
    if (!(Lmed > 0)) return null;

    // address: first frame (early in the clip) where the hands hang below the shoulders
    var ai = -1;
    for (var i = 0; i < ok.length; i++) {
      var f = ok[i];
      if (handAt(f).y > sY(f) + 0.35 * Lmed) { ai = i; break; }
      if (i > ok.length * 0.65) break;
    }
    if (ai < 0) return null;
    var address = ok[ai];
    var L = torso(address) || Lmed;

    // top: the hands rise from address and then turn back down — take the peak of that rise
    var ti = ai, runMin = handAt(ok[ai]).y, minIdx = ai, foundTop = false;
    for (var j = ai + 1; j < ok.length; j++) {
      var hy = handAt(ok[j]).y;
      if (hy < runMin) { runMin = hy; minIdx = j; }
      else if (hy > runMin + 0.15 * L) { ti = minIdx; foundTop = true; break; }
    }
    if (!foundTop) ti = minIdx;
    var top = ok[ti];
    if (!(handAt(top).y < handAt(address).y - 0.3 * L)) return null;

    // impact: lowest hands after the top (stop once the hands rise above the shoulders = follow-through)
    var ii = -1, best = -Infinity, seenLow = false;
    for (var k = ti + 1; k < ok.length; k++) {
      var g = ok[k];
      var gy = handAt(g).y;
      if (gy > sY(g)) seenLow = true;
      if (seenLow && gy < sY(g) - 0.15 * L) break;
      if (gy > best) { best = gy; ii = k; }
    }
    if (ii < 0) return null;
    var impact = ok[ii];
    if (!(handAt(impact).y > handAt(top).y + 0.4 * L)) return null;

    return {
      address: address, top: top, impact: impact,
      down: ok.slice(ti, ii + 1),
      L: L, u: ballSideSign(address)
    };
  }

  function frontalRatio(F) {
    var sep = Math.abs(F.p.ls.x - F.p.rs.x);
    var L = dist(mid(F.p.ls, F.p.rs), mid(F.p.lh, F.p.rh)) || 1;
    return sep / L;
  }

  /* ───────────────── the check ───────────────── */
  function outNormal(l, u) {
    var d = norm(sub(l.b, l.a));
    var n = { x: d.y, y: -d.x };
    if (n.x * u < 0) n = neg(n);
    return n;
  }
  function signedFrom(l, n, P) {
    return (P.x - l.a.x) * n.x + (P.y - l.a.y) * n.y;
  }
  function findingColor(f) {
    var lines = S.drills.lines || {};
    if (f.line && lines[f.line]) return lines[f.line].color;
    return '#5E8C6A';
  }
  function makeFinding(key, extra) {
    var def = S.drills.findings[key];
    if (!def) return null;
    var out = {};
    for (var k in def) out[k] = def[k];
    out.key = key;
    out.color = findingColor(def);
    if (extra) for (var e in extra) out[e] = extra[e];
    return out;
  }

  function evaluate() {
    var kf = S.keyFrames;
    if (!kf || !S.lines) return [];
    var vw = S.vw, vh = S.vh, L = kf.L;
    function toPx(p) { return { x: p.x * vw, y: p.y * vh }; }
    var u = kf.u;
    function W(f) { return handAt(f); }
    function Wraw(f) { return handPoint(f); }
    function H(f) { return mid(f.p.lh, f.p.rh); }
    function Sh(f) { return mid(f.p.ls, f.p.rs); }
    var shaftL = { a: toPx(S.lines.shaft.a), b: toPx(S.lines.shaft.b) };
    var shL = { a: toPx(S.lines.shoulder.a), b: toPx(S.lines.shoulder.b) };
    var nShaft = outNormal(shaftL, u), nSh = outNormal(shL, u);

    var cands = [];

    // ① 샤프트 라인 — downswing hands pushed outside (over the top)
    // only from the moment the hands have dropped to shoulder height down to impact
    var shaftMax = -Infinity, shaftAt = kf.top.t;
    for (var i = 0; i < kf.down.length; i++) {
      var f = kf.down[i];
      if (!f.ok) continue;
      var wp = W(f);
      if (!(wp.y >= Sh(f).y - 0.05 * L)) continue;
      var v = signedFrom(shaftL, nShaft, wp);
      if (v > shaftMax) { shaftMax = v; shaftAt = f.t; }
    }
    var thS = 0.45 * L;
    if (shaftMax > thS) cands.push({ key: 'shaft', sev: shaftMax / thS, at: shaftAt });

    // ② 어깨 라인 — backswing top above / far below the shoulder line
    var vTop = signedFrom(shL, nSh, Wraw(kf.top));
    var thSteep = 0.14 * L, thFlat = 0.55 * L;
    if (vTop > thSteep) cands.push({ key: 'shoulder_steep', sev: vTop / thSteep, at: kf.top.t });
    else if (vTop < -thFlat) cands.push({ key: 'shoulder_flat', sev: -vTop / thFlat, at: kf.top.t });

    // ③ 힙 라인 — hips pushed toward the ball / body standing up at impact
    var shift = (H(kf.impact).x - H(kf.address).x) * u;
    var standup = Sh(kf.address).y - Sh(kf.impact).y;
    var thShift = 0.16 * L, thStand = 0.16 * L;
    if (shift > thShift) cands.push({ key: 'hip', sev: shift / thShift, at: kf.impact.t });
    else if (standup > thStand) cands.push({ key: 'standup', sev: standup / thStand, at: kf.impact.t });

    // ④ 손-몸 간격 — hands drifting away from the body at impact
    var gapA = dist(Wraw(kf.address), H(kf.address));
    var gapI = dist(Wraw(kf.impact), H(kf.impact));
    var thGap = 0.35 * L;
    if (gapI - gapA > thGap) cands.push({ key: 'gap', sev: (gapI - gapA) / thGap, at: kf.impact.t });

    S.metrics = {
      shaft: +(shaftMax / L).toFixed(2), top: +(vTop / L).toFixed(2),
      shift: +(shift / L).toFixed(2), standup: +(standup / L).toFixed(2), gap: +((gapI - gapA) / L).toFixed(2)
    };

    cands.sort(function (a, b) { return b.sev - a.sev; });
    return cands.slice(0, 2).map(function (c) { return makeFinding(c.key, { sev: c.sev, at: c.at }); }).filter(Boolean);
  }

  /* ───────────────── run automatic analysis ───────────────── */
  // One analysis at a time. `run` carries an id, a hard deadline and an abort hook for the frame sampler.
  var ANALYSIS = null;

  function cancelAnalysis() {
    S.analysisId = (S.analysisId || 0) + 1;
    if (ANALYSIS && ANALYSIS.abortSample) {
      try { ANALYSIS.abortSample(); } catch (e) {}
    }
    ANALYSIS = null;
    S.progress = null;
  }

  function okCount(frames) {
    var c = 0;
    for (var i = 0; i < (frames || []).length; i++) if (frames[i] && frames[i].ok) c++;
    return c;
  }

  function beginAnalysis(token, startAt) {
    cancelAnalysis();
    var id = ++S.analysisId;
    var run = { id: id, token: token, deadline: startAt + ANALYSIS_CEIL_MS, timedOut: false, abortSample: null };
    ANALYSIS = run;

    function alive() {
      return id === S.analysisId && token === S.token && S.mode !== 'home' && !S.adjust && !S.userAdjusted;
    }

    // Hard ceiling for the WHOLE analysis: cancels the spinner even if a seek or detect stalls.
    var ceilTimer = setTimeout(function () {
      if (!alive() || ANALYSIS !== run) return;
      run.timedOut = true;
      if (run.abortSample) { try { run.abortSample(); } catch (e) {} }
    }, Math.max(0, run.deadline - Date.now()));

    (async function () {
      var mutedSet = false;
      try {
        // ① show state: the 3 lines are already visible from loadedmetadata (defaultLines)
        S.mode = 'loading';
        S.progress = null;
        if (!S.lines) S.lines = defaultLines();
        render();

        // ② MediaPipe CDN / model — capped at 6 s and never past the analysis ceiling; late loads are ignored
        var modelWait = Math.max(0, Math.min(MODEL_WAIT_MS, run.deadline - Date.now()));
        var lm = await waitPose(modelWait);
        if (!alive() || token !== S.token) return;
        if (!lm) { toFallback('model'); return; }

        // ③ silent analysis seeks: mute the main video while we scrub it, restore sound state afterwards
        var v = els.video;
        pauseVideo();
        S.mutedBefore = v.muted;
        v.muted = true;
        mutedSet = true;

        var frames = await samplePose(lm, run);
        if (!alive() || token !== S.token) return;
        if (!frames || !frames.length) { toFallback('nobody'); return; }

        S.frames = frames;
        S.handSide = chooseHand(frames);
        smoothHands(frames);
        var kf = pickKeys(frames);
        if (!kf) { toFallback(okCount(frames) >= 4 ? 'noswing' : 'nobody'); return; }

        S.keyFrames = kf;
        S.keys = { address: kf.address.t, top: kf.top.t, impact: kf.impact.t };
        var vw = S.vw, vh = S.vh;
        var W0 = handAt(kf.address);
        var groundY = clamp(Math.max(kf.address.p.la.y, kf.address.p.ra.y, kf.address.p.lf.y, kf.address.p.rf.y), 0, vh * 0.985);

        // ④ ball: bounded by whatever is left of the 12 s budget
        var ball = null;
        var remain = run.deadline - Date.now();
        if (!run.timedOut && remain > 400) {
          try { ball = await detectBall(kf.address.t, vw, vh, W0, groundY, kf.L, kf.u, Math.min(1400, remain - 100)); } catch (e) { ball = null; }
        }
        if (!alive() || token !== S.token) return;

        S.ball = ball;
        S.lines = buildLines(kf.address, vw, vh, ball);
        if (frontalRatio(kf.address) > 0.7) {
          S.mode = 'front';
          S.findings = [];
          render();
          return;
        }
        S.findings = evaluate();
        S.mode = 'auto';
        render();
        jumpToFinding(S.findings.length ? S.findings[0].at : S.keys.top);
      } catch (err) {
        console.warn('[analyze] failed:', err);
        if (alive() && token === S.token) toFallback();
      } finally {
        clearTimeout(ceilTimer);
        if (mutedSet) {
          try { els.video.muted = !!S.mutedBefore; } catch (e) {}
          S.mutedBefore = null;
        }
        if (ANALYSIS === run) ANALYSIS = null;
      }
    })();
  }

  function toFallback(reason) {
    S.mode = 'fallback';
    S.progress = null;
    if (reason) S.fbReason = reason;
    if (!S.lines) S.lines = defaultLines();
    if (!S.keys) S.keys = defaultKeys();
    S.findings = [];
    render();
    if (S.dur) {
      try { els.video.currentTime = clamp(S.keys.address, 0, Math.max(0, S.dur - 0.03)); } catch (e) {}
    }
  }

  /* ───────────────── UI rendering ───────────────── */
  function activeFindings() {
    if (S.mode === 'auto') return S.findings;
    if (S.mode === 'front' || S.mode === 'fallback') {
      return S.selected.map(function (k) { return makeFinding(k); }).filter(Boolean);
    }
    return [];
  }

  function renderStatus() {
    var mode = S.mode;
    var stText = '', spin = false;
    if (mode === 'loading') {
      stText = '자세 찾는 중…';
      var p = S.progress;
      if (p && p.total) stText += ' (' + Math.max(1, Math.min(p.done || 1, p.total)) + '/' + p.total + ')';
      spin = true;
    } else if (mode === 'error') {
      stText = S.errMsg || '영상을 열지 못했어요. 다른 영상을 올려 주세요.';
    }
    if (stText) {
      els.status.hidden = false;
      els.statusText.textContent = stText;
      els.spinner.style.display = spin ? '' : 'none';
    } else {
      els.status.hidden = true;
    }
  }

  function render() {
    var mode = S.mode;
    var fs = (mode === 'auto' || mode === 'front' || mode === 'fallback') ? activeFindings() : [];
    S.active = fs;

    // status line (spinner + live progress while analyzing)
    renderStatus();

    // strip
    els.strip.innerHTML = '';
    if (mode === 'auto' && fs.length === 0 && S.keyFrames) {
      var ok = S.drills.ok || DEFAULT_DRILLS.ok;
      var okd = document.createElement('div');
      okd.className = 'ok';
      okd.innerHTML = '<div class="okt"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.5L19 7"/></svg></i><span></span></div><div class="oks"></div>';
      okd.querySelector('.okt span').textContent = ok.title;
      okd.querySelector('.oks').textContent = ok.sub;
      els.strip.appendChild(okd);
    }
    fs.forEach(function (f, idx) {
      var row = document.createElement('div');
      row.className = 'finding';
      var dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = f.color;
      var body = document.createElement('div'); body.className = 'fbody';
      var txt = document.createElement('span'); txt.textContent = f.text + ' ';
      var tag = document.createElement('span'); tag.className = 'ftag'; tag.textContent = '(' + f.tag + ')';
      body.appendChild(txt); body.appendChild(tag);
      if (idx > 0 && f.drill && f.drill.url) {
        var a = document.createElement('a');
        a.className = 'mini-drill';
        a.href = f.drill.url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = f.tag + ' 드릴 보기 →';
        body.appendChild(document.createElement('br'));
        body.appendChild(a);
      }
      row.appendChild(dot); row.appendChild(body);
      els.strip.appendChild(row);
    });

    // fallback options
    var showFb = (mode === 'fallback' || mode === 'front');
    els.fallback.hidden = !showFb;
    if (showFb) {
      els.fbTitle.innerHTML = mode === 'front'
        ? '<b>정면에서 찍은 영상이에요.</b> 선 판정은 옆·뒤 영상에서 제일 정확해요. 영상에서 보이는 걸 골라 주세요 (최대 2개)'
        : (S.fbReason === 'noswing'
          ? '<b>스윙이 시작부터 끝까지 한 번에 담긴 영상이 제일 잘 맞아요.</b> 이 영상은 자동 판정이 어려워 선을 기본 위치에 뒀어요. 선 조정으로 맞추거나, 보이는 걸 골라 주세요 (최대 2개)'
          : (S.fbReason === 'model'
            ? '<b>자동 분석을 불러오지 못했어요.</b> 선을 기본 위치에 그려 뒀어요. 선 조정으로 맞추거나, 보이는 걸 골라 주세요 (최대 2개)'
            : (S.fbReason === 'manual'
              ? '<b>선을 직접 맞춰 보세요.</b> 손잡이를 끌어 선을 옮기거나, 보이는 걸 골라 주세요 (최대 2개)'
              : '<b>이 영상은 자동으로 몸을 못 찾았어요.</b> 선을 기본 위치에 그려 뒀어요. 선 조정으로 맞추거나, 보이는 걸 골라 주세요 (최대 2개)')));
      var btns = els.fbOpts.querySelectorAll('.fb-opt');
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', S.selected.indexOf(btns[i].dataset.finding) >= 0 ? 'true' : 'false');
      }
    }

    // drill button (the point of the app)
    if (fs.length && fs[0].drill && fs[0].drill.url) {
      els.drillBtn.hidden = false;
      els.drillBtn.href = fs[0].drill.url;
      els.drillText.textContent = '이거 고치는 드릴 보기';
    } else {
      els.drillBtn.hidden = true;
      els.drillBtn.removeAttribute('href');
    }

    // adjust button availability — usable as soon as lines exist, even while still analyzing
    var canAdjust = !!(S.lines && S.dur && mode !== 'error' && mode !== 'home');
    els.adjustBtn.hidden = !canAdjust || S.adjust;
    els.adjustBar.hidden = !S.adjust;
    // legend
    els.legend.hidden = !S.legendOpen;
    els.legendMini.hidden = S.legendOpen;
  }

  /* ───────────────── drawing ───────────────── */
  var lastKey = '';
  function draw(ts) {
    var cv = els.overlay, ctx = cv.getContext('2d');
    var r = contentRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
    var key = cw + 'x' + ch + '@' + Math.round(r.left) + ',' + Math.round(r.top);
    if (lastKey !== key) {
      lastKey = key;
      cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px';
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      cv.width = cw; cv.height = ch;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    if (!S.lines || r.width < 4) return;

    var pulse = 0.5 + 0.5 * Math.sin(ts / 240);
    var offLines = {};
    for (var i = 0; i < S.active.length; i++) {
      var ln = S.active[i].line;
      if (ln && S.lines[ln]) offLines[ln] = true;
    }
    var order = ['hip', 'shoulder', 'shaft'];
    for (var o = 0; o < order.length; o++) {
      var k = order[o], l = S.lines[k];
      if (!l) continue;
      var meta = (S.drills.lines && S.drills.lines[k]) || DEFAULT_DRILLS.lines[k];
      var col = meta.color;
      var A = { x: l.a.x * r.width, y: l.a.y * r.height };
      var B = { x: l.b.x * r.width, y: l.b.y * r.height };
      var off = !!offLines[k];
      ctx.lineCap = 'round';
      if (off) {
        ctx.strokeStyle = hexA(col, 0.14 + 0.26 * pulse);
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.52)';
      ctx.lineWidth = off ? 6.5 : 5.5;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = off ? 4.2 : 3;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    }

    // point at the body part of each finding (follows the golfer through the clip)
    if (!S.adjust) {
      for (var f = 0; f < S.active.length; f++) {
        var fd = S.active[f];
        var bp = bodyPoint(fd.point);
        if (!bp) continue;
        var x = bp.x * r.width, y = bp.y * r.height;
        var c2 = fd.color;
        ctx.beginPath(); ctx.arc(x, y, 13 + 5 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = hexA(c2, 0.14 + 0.16 * pulse); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = c2; ctx.stroke();
      }
    }

    // drag handles
    if (S.adjust) {
      for (var h = 0; h < order.length; h++) {
        var kk = order[h], ll = S.lines[kk];
        if (!ll) continue;
        var hc = ((S.drills.lines && S.drills.lines[kk]) || DEFAULT_DRILLS.lines[kk]).color;
        ['a', 'b'].forEach(function (end) {
          var hx = ll[end].x * r.width, hy = ll[end].y * r.height;
          ctx.beginPath(); ctx.arc(hx, hy, 21, 0, Math.PI * 2);
          ctx.strokeStyle = hexA(hc, 0.42); ctx.lineWidth = 1.5; ctx.stroke();
          ctx.beginPath(); ctx.arc(hx, hy, 10.5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.lineWidth = 3.5; ctx.strokeStyle = hc; ctx.stroke();
        });
      }
    }
  }

  function nearestFrame(t) {
    if (!S.frames) return null;
    var best = null, bd = Infinity;
    for (var i = 0; i < S.frames.length; i++) {
      var f = S.frames[i];
      if (!f.ok) continue;
      var d = Math.abs(f.t - t);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }
  function bodyPoint(pt) {
    var f = nearestFrame(els.video.currentTime || 0);
    if (!f) return null;
    var p;
    if (pt === 'hip') p = mid(f.p.lh, f.p.rh);
    else if (pt === 'shoulders') p = mid(f.p.ls, f.p.rs);
    else p = handAt(f);
    return { x: p.x / S.vw, y: p.y / S.vh };
  }

  /* ───────────────── timeline ───────────────── */
  var prevActive = '';
  function updateTimeline() {
    var v = els.video;
    if (!S.dur || S.mode === 'home') return;
    var t = v.currentTime || 0;
    var val = Math.round(clamp(t / S.dur, 0, 1) * 1000);
    if (!S.scrubbing && els.scrub.value !== String(val)) els.scrub.value = val;
    els.scrub.style.setProperty('--p', (val / 10) + '%');
    var act = '';
    if (S.keys && !S.scrubbing) {
      var tol = Math.max(0.045, S.dur * 0.012);
      var ks = ['address', 'top', 'impact'];
      for (var i = 0; i < ks.length; i++) {
        if (Math.abs(t - S.keys[ks[i]]) <= tol) act = ks[i];
      }
    }
    if (act !== prevActive) {
      prevActive = act;
      var bs = els.jump.querySelectorAll('button');
      for (var j = 0; j < bs.length; j++) bs[j].classList.toggle('active', bs[j].dataset.key === act);
    }
  }

  function frameLoop(ts) {
    draw(ts);
    updateTimeline();
    requestAnimationFrame(frameLoop);
  }

  /* ───────────────── video controls ───────────────── */
  function pauseVideo() { try { els.video.pause(); } catch (e) {} }
  function togglePlay() {
    if (S.adjust) return;
    // tapping play while the pose search runs: stop waiting and let the video play with the 3 lines
    if (S.mode === 'loading') { cancelAnalysis(); toFallback('manual'); }
    var v = els.video;
    if (v.paused || v.ended) {
      if (v.ended) { try { v.currentTime = 0; } catch (e) {} }
      promisePlay(v);
    } else {
      v.pause();
    }
  }
  function promisePlay(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function jumpTo(key) {
    if (!S.keys || !S.dur) return;
    pauseVideo();
    var t = S.keys[key];
    try { els.video.currentTime = clamp(t, 0, Math.max(0, S.dur - 0.03)); } catch (e) {}
  }
  function jumpToFinding(at) {
    if (at == null || !S.dur) return;
    pauseVideo();
    try { els.video.currentTime = clamp(at, 0, Math.max(0, S.dur - 0.03)); } catch (e) {}
  }

  /* ───────────────── adjust mode ───────────────── */
  function enterAdjust() {
    if (!S.lines) return;
    // manual adjustment while still analyzing → stop the analysis, keep the 3 lines and let the user drag
    if (S.mode === 'loading') { cancelAnalysis(); toFallback('manual'); }
    S.adjust = true; S.drag = null; S.dragMoved = false;
    pauseVideo();
    if (S.keys) { try { els.video.currentTime = clamp(S.keys.address, 0, Math.max(0, S.dur - 0.03)); } catch (e) {} }
    els.stage.classList.add('adjusting');
    els.adjustBar.hidden = false;
    els.adjustBtn.hidden = true;
  }
  function exitAdjust() {
    if (!S.adjust) return;
    var moved = S.dragMoved;
    S.adjust = false; S.drag = null;
    els.stage.classList.remove('adjusting');
    els.adjustBar.hidden = true;
    els.adjustBtn.hidden = false;
    if (moved) {
      S.userAdjusted = true;
      if (S.mode === 'auto' && S.keyFrames) {
        S.findings = evaluate();
        render();
      }
    }
  }
  function cvPoint(e) {
    var r = els.overlay.getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top, w: r.width, h: r.height };
  }
  function onDown(e) {
    if (!S.adjust || !S.lines) return;
    var pt = cvPoint(e);
    var best = null, bd = Infinity;
    for (var i = 0; i < LINE_KEYS.length; i++) {
      var l = S.lines[LINE_KEYS[i]];
      ['a', 'b'].forEach(function (end) {
        var hx = l[end].x * pt.w, hy = l[end].y * pt.h;
        var d = Math.hypot(pt.px - hx, pt.py - hy);
        if (d < bd) { bd = d; best = { key: LINE_KEYS[i], end: end }; }
      });
    }
    if (best && bd <= 34) {
      S.drag = best; S.dragMoved = false;
      try { els.overlay.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      onMove(e);
    }
  }
  function onMove(e) {
    if (!S.adjust || !S.drag || !S.lines) return;
    var pt = cvPoint(e);
    if (!pt.w || !pt.h) return;
    var nx = clamp(pt.px / pt.w, 0.015, 0.985), ny = clamp(pt.py / pt.h, 0.015, 0.985);
    var l = S.lines[S.drag.key];
    if (l.vertical) { l.a.x = nx; l.b.x = nx; }
    else { l[S.drag.end] = { x: nx, y: ny }; }
    S.dragMoved = true;
    e.preventDefault();
  }
  function onUp(e) {
    if (!S.drag) return;
    S.drag = null;
    try { els.overlay.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  /* ───────────────── upload / views ───────────────── */
  function showView() { els.home.hidden = true; els.view.hidden = false; }
  function showHome() {
    cancelAnalysis();
    S.token++;
    pauseVideo();
    try { els.video.removeAttribute('src'); els.video.load(); } catch (e) {}
    S.mode = 'home';
    els.home.hidden = false; els.view.hidden = true;
    if (S.url) { try { URL.revokeObjectURL(S.url); } catch (e) {} S.url = null; }
  }
  function resetForVideo() {
    S.vw = 0; S.vh = 0; S.dur = 0;
    S.lines = null; S.keys = null; S.keyFrames = null; S.frames = null;
    S.findings = []; S.selected = []; S.active = []; S.handSide = ''; S.metrics = null; S.ball = null; S.errMsg = ''; S.fbReason = '';
    S.adjust = false; S.drag = null; S.dragMoved = false; S.userAdjusted = false;
    S.mode = 'loading'; S.errMsg = ''; S.progress = null;
    els.stage.classList.remove('adjusting', 'playing');
    els.adjustBar.hidden = true; els.adjustBtn.hidden = true;
    els.playBtn.hidden = false;
    els.overlay.style.left = '0px';
    prevActive = '';
  }

  var objUrl = null;
  function startWithFile(file) {
    if (!file) return;
    var token = ++S.token;
    cancelAnalysis();
    if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) {} }
    objUrl = URL.createObjectURL(file);
    S.url = objUrl;
    resetForVideo();
    showView();
    var v = els.video;
    v.src = objUrl;
    try { v.load(); } catch (e) {}

    new Promise(function (resolve) {
      if (v.readyState >= 1 && v.videoWidth) return resolve(true);
      var settled = false;
      function fin(ok) {
        if (settled) return; settled = true;
        v.removeEventListener('loadedmetadata', on); v.removeEventListener('loadeddata', on); v.removeEventListener('error', onErr);
        clearTimeout(to); resolve(ok);
      }
      function on() { fin(true); }
      function onErr() { fin(false); }
      var to = setTimeout(function () { fin(v.videoWidth > 0); }, 7000);
      v.addEventListener('loadedmetadata', on);
      v.addEventListener('loadeddata', on);
      v.addEventListener('error', onErr);
    }).then(function (ok) {
      if (token !== S.token) return;
      if (!ok || !v.videoWidth || !isFinite(v.duration) || v.duration <= 0) {
        S.mode = 'error';
        S.errMsg = '이 영상을 열지 못했어요. 다른 영상으로 올려 주세요.';
        render();
        return;
      }
      S.vw = v.videoWidth; S.vh = v.videoHeight; S.dur = v.duration;
      S.keys = defaultKeys();
      // ① sensible 3 lines IMMEDIATELY on loadedmetadata — the user never sees a bare video without lines
      S.lines = defaultLines();
      S.mode = 'loading';
      S.progress = null;
      render();
      try { v.currentTime = clamp(S.keys.address, 0.001, Math.max(0.001, S.dur - 0.02)); } catch (e) {}
      // ② pose analysis with hard ceilings (model 6 s, whole analysis 12 s)
      beginAnalysis(token, Date.now());
    });
  }

  /* ───────────────── meta from drills.json ───────────────── */
  function applyMeta() {
    var d = S.drills;
    if (!d) return;
    if (d.contact) {
      ['contactHome', 'contactView'].forEach(function (id) {
        var el = $(id); if (!el) return;
        el.textContent = (d.contact.text || '8주 오프라인 프로그램 문의') + ' · ';
        var a = document.createElement('a');
        a.href = d.contact.href || ('tel:' + String(d.contact.phone || '').replace(/[^0-9+]/g, ''));
        a.textContent = d.contact.phone || '';
        el.appendChild(a);
      });
    }
    var lines = d.lines || {};
    LINE_KEYS.forEach(function (k) {
      if (!lines[k]) return;
      var dots = document.querySelectorAll('[data-dot="' + k + '"]');
      for (var i = 0; i < dots.length; i++) dots[i].style.background = lines[k].color;
    });
    var rows = els.legend.querySelectorAll('.lrow');
    for (var r = 0; r < rows.length && r < LINE_KEYS.length; r++) {
      var meta = lines[LINE_KEYS[r]]; if (!meta) continue;
      var nm = rows[r].querySelector('.lname'), pu = rows[r].querySelector('.lpur');
      if (nm) nm.textContent = meta.name;
      if (pu) pu.textContent = '· ' + meta.purpose;
    }
    // fallback buttons
    els.fbOpts.innerHTML = '';
    (d.fallbackOptions || []).forEach(function (opt) {
      var def = d.findings && d.findings[opt.finding];
      if (!def) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fb-opt'; b.dataset.finding = opt.finding;
      b.setAttribute('aria-pressed', 'false');
      var dot = document.createElement('span'); dot.className = 'dot';
      dot.style.background = findingColor(def);
      var tx = document.createElement('span'); tx.textContent = opt.text;
      var tg = document.createElement('span'); tg.className = 'fbtag'; tg.textContent = def.tag;
      b.appendChild(dot); b.appendChild(tx); b.appendChild(tg);
      b.addEventListener('click', function () {
        var k = b.dataset.finding;
        var idx = S.selected.indexOf(k);
        if (idx >= 0) S.selected.splice(idx, 1);
        else { if (S.selected.length >= 2) S.selected.shift(); S.selected.push(k); }
        render();
        if (S.selected.length) {
          var f = makeFinding(S.selected[0]);
          if (f) {
            var t = (f.line === 'shoulder') ? S.keys.top : (f.line === 'shaft' ? S.keys.impact : S.keys.impact);
            jumpToFinding(t);
          }
        }
      });
      els.fbOpts.appendChild(b);
    });
  }

  /* ───────────────── init ───────────────── */
  function init() {
    els = {
      home: $('home'), view: $('view'), stage: $('stage'), video: $('video'), overlay: $('overlay'),
      legend: $('legend'), legendMini: $('legendMini'), reupload: $('reupload'), playBtn: $('playBtn'),
      adjustBtn: $('adjustBtn'), adjustBar: $('adjustBar'), adjustDone: $('adjustDone'),
      panel: $('panel'), status: $('status'), statusText: $('statusText'), spinner: document.querySelector('#status .spinner'),
      strip: $('strip'), fallback: $('fallback'), fbTitle: $('fbTitle'), fbOpts: $('fbOpts'),
      drillBtn: $('drillBtn'), drillText: $('drillText'),
      scrub: $('scrub'), jump: $('jump'), pickBtn: $('pickBtn'), fileInput: $('fileInput')
    };

    applyMeta();
    render();

    // drills.json (editable without touching code)
    fetch('drills.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('drills ' + r.status);
      return r.json();
    }).then(function (d) {
      S.drills = Object.assign({}, DEFAULT_DRILLS, d);
      applyMeta();
      render();
    }).catch(function () { /* keep the built-in copy */ });

    els.pickBtn.addEventListener('click', function () { els.fileInput.click(); });
    els.pickBtn.addEventListener('pointerdown', function () { loadPose(); });
    els.fileInput.addEventListener('change', function () {
      var f = els.fileInput.files && els.fileInput.files[0];
      els.fileInput.value = '';
      if (f) startWithFile(f);
    });

    els.reupload.addEventListener('click', showHome);
    els.playBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
    els.stage.addEventListener('click', function (e) {
      if (e.target.closest('button, a')) return;
      if (S.adjust) return;
      togglePlay();
    });
    els.video.addEventListener('play', function () { els.stage.classList.add('playing'); els.playBtn.hidden = false; });
    els.video.addEventListener('pause', function () { els.stage.classList.remove('playing'); els.playBtn.hidden = false; });
    els.video.addEventListener('ended', function () { els.stage.classList.remove('playing'); els.playBtn.hidden = false; });

    els.legend.addEventListener('click', function () { S.legendOpen = false; render(); });
    els.legendMini.addEventListener('click', function () { S.legendOpen = true; render(); });

    els.adjustBtn.addEventListener('click', enterAdjust);
    els.adjustDone.addEventListener('click', exitAdjust);

    els.overlay.addEventListener('pointerdown', onDown);
    els.overlay.addEventListener('pointermove', onMove);
    els.overlay.addEventListener('pointerup', onUp);
    els.overlay.addEventListener('pointercancel', onUp);

    els.scrub.addEventListener('pointerdown', function () { S.scrubbing = true; });
    els.scrub.addEventListener('pointerup', function () { S.scrubbing = false; });
    els.scrub.addEventListener('pointercancel', function () { S.scrubbing = false; });
    els.scrub.addEventListener('input', function () {
      if (!S.dur) return;
      pauseVideo();
      var t = (Number(els.scrub.value) / 1000) * S.dur;
      try { els.video.currentTime = clamp(t, 0, Math.max(0, S.dur - 0.02)); } catch (e) {}
    });
    els.scrub.addEventListener('change', function () { S.scrubbing = false; });

    els.jump.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-key]');
      if (!b) return;
      jumpTo(b.dataset.key);
      prevActive = '';
      updateTimeline();
    });

    window.addEventListener('resize', function () { lastKey = ''; });
    window.addEventListener('orientationchange', function () { lastKey = ''; });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { lastKey = ''; });

    requestAnimationFrame(frameLoop);
    try { window.__s3 = S; } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
