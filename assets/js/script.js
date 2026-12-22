/* 연운 × 피카플레이 이벤트 페이지 스크립트 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shareTitle = '연운 × 피카플레이 이벤트';

  /* ---------- 공유 모달 ---------- */
  var modal = document.getElementById('shareModal');
  function setShare(open) {
    if (!modal) return;
    modal.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  /* ---------- 토스트 ---------- */
  var toastWrap = document.getElementById('toastWrap');
  var toastMsg = document.getElementById('toastMsg');
  var toastTimer;
  function showToast(msg) {
    if (!toastWrap) return;
    toastMsg.textContent = msg;
    toastWrap.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastWrap.hidden = true; }, 2200);
  }

  /* ---------- URL 복사 ---------- */
  function fallbackCopy(text, done) {
    var t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); } catch (e) {}
    t.remove();
    done();
  }
  function copyUrl(msg) {
    var url = location.href;
    var done = function () { showToast(msg); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url, done); });
    } else {
      fallbackCopy(url, done);
    }
  }

  function popup(u) {
    var w = 600, h = 600;
    window.open(u, 'share', 'width=' + w + ',height=' + h + ',left=' + (screen.width - w) / 2 + ',top=' + (screen.height - h) / 2);
  }

  /* ---------- 로그인 CTA ---------- */
  // [BACKEND] 실제 로그인 연동 시 이 함수를 교체하세요.
  function onLogin() {
    setLoggedIn(true);
  }
  function setLoggedIn(on) {
    document.querySelectorAll('.cta-label').forEach(function (el) {
      el.textContent = on ? '✓ 피카플레이 로그인 완료' : '피카플레이 로그인하기';
    });
  }

  /* ---------- 클릭 위임 ---------- */
  var actions = {
    openShare: function () { setShare(true); },
    closeShare: function () { setShare(false); },
    stop: function () {},
    onCta: onLogin,
    shareKakao: function () {
      if (window.Kakao && window.Kakao.Share) {
        /* [BACKEND] Kakao.Share.sendDefault({...}) */
      } else {
        copyUrl('URL이 복사되었습니다. 카카오톡에 붙여넣어 주세요.');
      }
    },
    shareFb: function () { popup('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.href)); },
    shareTw: function () { popup('https://twitter.com/intent/tweet?url=' + encodeURIComponent(location.href) + '&text=' + encodeURIComponent(shareTitle)); },
    shareNaver: function () { popup('https://share.naver.com/web/shareView?url=' + encodeURIComponent(location.href) + '&title=' + encodeURIComponent(shareTitle)); },
    shareInsta: function () { copyUrl('URL이 복사되었습니다. 인스타그램에 붙여넣어 주세요.'); },
    shareCopy: function () { copyUrl('클립보드에 복사되었습니다.'); },
    toTop: function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var fn = actions[el.getAttribute('data-action')];
    if (fn) fn(e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && !modal.hidden) setShare(false);
  });

  /* ---------- 서버 연동용 상태 함수 ---------- */
  // PC방 모드 표시: EventPage.setPcRoom(true)
  function setPcRoom(on) {
    document.querySelectorAll('.pcroom-on').forEach(function (el) { el.hidden = !on; });
    document.querySelectorAll('.pcroom-off').forEach(function (el) { el.hidden = !!on; });
  }
  // 완료한 미션 표시: EventPage.setMissionsDone([1, 2])
  function setMissionsDone(list) {
    document.querySelectorAll('.mission-done').forEach(function (el) {
      el.hidden = list.indexOf(Number(el.getAttribute('data-mission'))) === -1;
    });
  }
  window.EventPage = { setPcRoom: setPcRoom, setMissionsDone: setMissionsDone, setLoggedIn: setLoggedIn };

  /* ---------- KV 연기 효과 (WebGL) ---------- */
  function startSmoke(canvas, seed, gain) {
    if (reduceMotion || !canvas) return;
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
    if (!gl) { canvas.style.display = 'none'; return; }
    var vs = 'attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos,0.0,1.0); }';
    var fs = [
      'precision mediump float;',
      'uniform vec2 u_resolution; uniform float u_time; uniform float u_intensity; uniform vec3 u_color; uniform float u_mode;',
      'float random(vec2 st){ return fract(sin(dot(st, vec2(12.9898,78.233)))*43758.5453123); }',
      'float noise(vec2 st){ vec2 i=floor(st); vec2 f=fract(st);',
      '  float a=random(i), b=random(i+vec2(1.0,0.0)), c=random(i+vec2(0.0,1.0)), d=random(i+vec2(1.0,1.0));',
      '  vec2 u=f*f*(3.0-2.0*f);',
      '  return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y; }',
      'float fbm(vec2 st){ float v=0.0, amp=0.5; for(int i=0;i<5;i++){ v+=amp*noise(st); st*=2.0; amp*=0.5; } return v; }',
      'void main(){',
      '  vec2 st = gl_FragCoord.xy / u_resolution.xy;',
      '  vec2 p = st * vec2(u_resolution.x/u_resolution.y, 1.0) * 2.4;',
      '  p.x += u_time*0.05;',
      '  vec2 q = vec2(fbm(p + u_time*0.15), fbm(p + vec2(4.3,1.7) + u_time*0.12));',
      '  float f = fbm(p + q*1.6 + vec2(u_time*0.06, -u_time*0.04));',
      '  float band = mix(1.0 - smoothstep(0.05, 0.95, st.y), 1.0 - smoothstep(0.0, 0.5, abs(st.y - 0.5)), u_mode);',
      '  float density = clamp(f*1.6 - 0.15 + u_mode*0.35*(1.0 - smoothstep(0.0, 0.18, abs(st.y - 0.5))), 0.0, 1.0) * band;',
      '  float alpha = min(density * u_intensity, 1.0);',
      '  gl_FragColor = vec4(u_color * alpha, alpha);',
      '}'
    ].join('\n');
    function compile(t, s) { var sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; }
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var uRes = gl.getUniformLocation(prog, 'u_resolution'), uTime = gl.getUniformLocation(prog, 'u_time'),
        uInt = gl.getUniformLocation(prog, 'u_intensity'), uCol = gl.getUniformLocation(prog, 'u_color'),
        uMode = gl.getUniformLocation(prog, 'u_mode');
    var dpr = Math.min(window.devicePixelRatio || 1, 1) * 0.75;
    function resize() {
      var r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    var t0 = performance.now();
    function frame(now) {
      if (canvas.offsetParent !== null) {
        var t = (now - t0) / 1000;
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t + seed);
        gl.uniform1f(uInt, Math.min(1, t / 1.5) * 0.95 * gain);
        gl.uniform3f(uCol, 1, 1, 1);
        gl.uniform1f(uMode, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  startSmoke(document.getElementById('kvSmokePc'), 10, 1.3);
  startSmoke(document.getElementById('kvSmokeMo'), 10, 1.3);
  startSmoke(document.getElementById('kvSmokeReward'), 10, 1);
})();
