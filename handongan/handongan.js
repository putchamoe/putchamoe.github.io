/* 한동안 소개 페이지 — 창문 한 장으로 보내는 하루.
   유리(WebGL)에 풍경 영상을 틀고, 스크롤에 따라 창이 되고, 다른 곳으로 옮겨 간다.
   [data-breath] 자리에 김이 서리고, [data-wipe] 는 김을 닦아 낸 자리다. 빈 유리를 꾹 누르면 보는 사람의 입김도 서린다. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── 가는 곳 ────────────────────────────────────────────────────────────
  const place = (file, still_) => {
    const p = { poster: new Image(), video: document.createElement('video'), file };
    p.video.muted = p.video.loop = p.video.playsInline = true; p.video.preload = 'auto';
    if (still_) p.poster.src = still_;
    p.play = () => { if (still && still_) return; if (!p.video.src) p.video.src = p.file; p.video.play().catch(() => {}); };
    // 덜 받은 사진은 아래가 회색이라, 다 받은 뒤에만 쓴다
    p.photo = () => p.poster.complete && p.poster.naturalWidth ? p.poster : null;
    p.frame = () => p.video.readyState >= 2 ? p.video : p.photo();
    return p;
  };
  // 화면 가득 까는 건 풀밭뿐이라, 큰 화면에는 4K 원본에서 뽑은 1440p 를 튼다. 나머지는 창 안에서만 보인다
  const fine = innerWidth > 760 && Math.max(innerWidth, innerHeight) * devicePixelRatio > 2000 && document.createElement('video').canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"') ? '-l' : '';
  const PLACE = { meadow: place(`view/view${fine}.mp4`, `view/view${fine}.jpg`), fire: place('view/fire.mp4', 'view/fire.jpg'), fog: place('view/fog.mp4', 'view/fog.jpg'), lake: place('view/lake.mp4', 'view/lake.jpg') };
  // here 에서 there 로 스며들며 옮겨 간다. 고른 곳(chosen)이 있으면 스크롤보다 먼저다
  let here = 'meadow', there = null, cross = 0, chosen = null;
  const wake = () => { PLACE[here].play(); if (there) PLACE[there].play(); };
  document.readyState === 'complete' ? wake() : addEventListener('load', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  function travel(to, dt) {
    if (!there && to !== here) { there = to; cross = 0; PLACE[to].play(); }
    if (!there || !PLACE[there].frame()) return;
    cross = still ? 1 : cross + dt / 1.5;
    if (cross >= 1) { PLACE[here].video.pause(); here = there; there = null; cross = 0; }
  }

  // ── 유리 ───────────────────────────────────────────────────────────────
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;
    uniform sampler2D view,soft,fog,hand,next;uniform vec2 px;uniform vec4 fit,fit2;uniform float cross;
    uniform vec3 tint,mistc;uniform vec4 air;uniform float time,home;   // air: 채도, 해, 밤, 비
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    vec3 light(vec3 x,vec2 u){
      float l=dot(x,vec3(.3,.59,.11));
      x=mix(vec3(l),x,air.x)*tint;
      x+=air.y*vec3(1.,.58,.24)*pow(max(0.,1.-distance(u*vec2(1.,.75),vec2(.92,.02))),2.)*(.16+l*.75);
      vec3 dark=vec3(l)*vec3(.17,.27,.47)+x*.05;
      return mix(x,dark,air.z);
    }
    // 유리에 맺힌 빗방울: 방울 안에서는 풍경이 거꾸로 휘어 보인다
    vec3 bead(vec2 c,float s,float seed){
      vec2 g=c/s,i=floor(g),f=fract(g);float a=h(i+seed),b=h(i+seed+7.3);
      float life=fract(time*(.03+.05*b)+a),r=(.1+.24*a*b)*smoothstep(0.,.12,life)*smoothstep(1.,.75,life);
      vec2 d=f-(.5+(vec2(a,b)-.5)*.5);float m=smoothstep(r,r*.55,length(d*vec2(1.,.88)));
      return vec3(-d*m,m);
    }
    vec3 run(vec2 c,float w,float seed){
      float i=floor(c.x/w),a=h(vec2(i,seed)),b=h(vec2(seed,i));
      float y=fract(time*(.035+.07*b)+a)*(px.y+500.)-100.,x=(i+.5+(a-.5)*.5)*w+sin(c.y*.021+a*20.)*5.;
      vec2 d=c-vec2(x,y);
      float m=smoothstep(8.,4.,length(d*vec2(1.,.62))),t=smoothstep(3.2,1.,abs(d.x))*step(d.y,0.)*smoothstep(-300.,0.,d.y);
      return vec3(-d/14.*m+vec2(-d.x*.05*t,0.),max(m,t*.55));
    }
    void main(){
      vec2 uv=v*fit.xy+fit.zw,c=v*px;
      vec3 w=vec3(0.);
      if(air.w>.01){w=bead(c,24.,1.)+bead(c+9.,46.,4.)+run(c,92.,2.)+run(c+41.,150.,9.);w*=air.w;}
      vec2 bend=w.xy*vec2(.16,.24);
      // 옮겨 갈 때는 김이 번지듯 얼룩지며 스며든다
      float seep=cross<=0.?0.:smoothstep(0.,1.,cross*1.9-.45+(n(c/210.)*.6+n(c/70.)*.4-.5)*1.5*(1.-abs(2.*cross-1.)));
      vec3 raw=light(mix(texture2D(view,uv+bend).rgb,texture2D(next,v*fit2.xy+fit2.zw+bend).rgb,seep),uv);
      vec2 o=vec2(.03,.05);
      vec3 b=(texture2D(soft,uv).rgb*2.+texture2D(soft,uv+o).rgb+texture2D(soft,uv-o).rgb+texture2D(soft,uv+vec2(o.x,-o.y)).rgb+texture2D(soft,uv+vec2(-o.x,o.y)).rgb)/6.;
      b=light(b,uv);
      raw=mix(raw,mix(raw,b,.5),air.w*(1.-clamp(w.z,0.,1.)));
      raw+=w.z*.05+smoothstep(.3,1.,w.z)*max(0.,-w.y)*.7;
      // 밤이면 오두막에 불이 켜진다
      vec2 q=(uv-HUT)*vec2(1.78,1.);
      float lamp=smoothstep(.0068,.0045,abs(q.x))*smoothstep(.0125,.0095,abs(q.y));
      raw+=home*air.z*(vec3(1.,.72,.34)*lamp+vec3(1.,.5,.16)*(.5*exp(-length(q)*26.)+.24*exp(-length(q)*7.)))*(.95+.05*sin(time*2.3));
      vec4 hd=texture2D(hand,v);
      float d=max(texture2D(fog,v).r,hd.g);
      float k=n(c/170.+time*.012)*.44+n(c/60.)*.32+n(c/19.)*.17+n(c/5.)*.07;
      float f=smoothstep(0.,1.,d+(k-.5)*1.25*(1.-abs(2.*d-1.)));
      vec3 mist=mix(b,mistc,.86)+(h(floor(c))-.5)*.02+(k-.5)*.04;
      float edge=f*(1.-f)*4.;
      float up=texture2D(hand,v-vec2(0.,9./px.y)).r;
      vec3 wet=raw*(.92-.35*clamp(hd.r-up,0.,1.));
      vec3 col=mix(raw,mist,f*.985)+step(.985,h(floor(c/2.)))*edge*.06;
      col=mix(col,wet,hd.r*smoothstep(.2,.8,d));
      gl_FragColor=vec4(col+(h(c+time)-.5)*.012,1.);
    }`.replace('HUT', 'vec2(.4505,.288)');
  const canvas = $('#glass');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  let U = null;
  const tex = {};
  function setup() {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
    ['view', 'soft', 'fog', 'hand', 'next'].forEach((k, i) => {
      tex[k] = [i, gl.createTexture()];
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k][1]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(p, k), i);
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    U = { px: gl.getUniformLocation(p, 'px'), fit: gl.getUniformLocation(p, 'fit') };
    ['tint', 'mistc', 'air', 'time', 'home', 'cross', 'fit2'].forEach(k => { U[k] = gl.getUniformLocation(p, k); });
  }
  const put = (k, src) => { gl.activeTexture(gl.TEXTURE0 + tex[k][0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); };

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const soft = mk(40, 24), sg = soft.getContext('2d');
  const hand = mk(2, 2), hg = hand.getContext('2d');       // R: 닦은 자리, G: 보는 사람의 입김
  const mine = mk(2, 2), mg = mine.getContext('2d');
  const rub = mk(2, 2), bg = rub.getContext('2d'); let rubbed = 0;
  const GW = 112, GH = 72, now_ = new Float32Array(GW * GH), want = new Float32Array(GW * GH), bytes = new Uint8Array(GW * GH);
  let vw = 0, vh = 0, crisp = 2;
  // 휴대폰은 주소창이 자리 잡으며 resize 없이도 크기가 바뀐다. 매번 재고, 달라졌을 때만 다시 잡는다
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === vw && h === vh)) return;
    vw = w; vh = h;
    grain();
    hand.width = mine.width = rub.width = Math.ceil(vw / 2); hand.height = mine.height = rub.height = Math.ceil(vh / 2);
  }
  // 창으로 줄어 있을 땐 화면에 보이는 크기만큼만, 비 오는 유리는 무거우니 조금 성기게 그린다
  function grain() {
    const s = Math.min(crisp, devicePixelRatio || 1) * (shrunk === 1 ? innerWidth <= 760 ? .88 : .55 : mood[3] > .4 ? .65 : 1), w = Math.round(vw * s), h = Math.round(vh * s);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
  }

  const breaths = $$('[data-breath]'), wipes = $$('[data-wipe]').map(el => ({ el, p: 0 }));
  const soften = t => t * t * (3 - 2 * t);
  // ── 하루의 빛 — 구간 가운데에서 다음 구간 가운데로 갈수록 섞인다 ─────
  // [채도, 해, 밤, 비,  색 r g b,  김 r g b]
  const MOOD = {
    morning: [.94, .42, 0, 0, 1.05, 1.01, .92, .965, .96, .92],
    noon:    [1.06, .08, 0, 0, 1, 1.02, .97, .95, .965, .935],
    rain:    [.5, 0, .1, 1, .66, .75, .82, .87, .90, .91],
    gold:    [1.08, 1, 0, 0, 1.12, .9, .6, .99, .94, .84],
    dusk:    [1.05, 1.25, 0, 0, 1.2, .66, .36, .985, .905, .83],
    night:   [.6, 0, 1, 0, .8, .9, 1, .68, .74, .81],
    late:    [.5, 0, 1, 0, .42, .5, .6, .7, .76, .83],
  };
  const moods = $$('[data-mood]');
  let mood = MOOD.noon.slice(), scenic = 'noon';
  function sky(dt) {
    // 화면보다 긴 구간은 안에 있는 동안 빛이 그대로고, 구간 사이에서만 섞인다
    const mid = innerHeight / 2, at = moods.map(el => { const r = el.getBoundingClientRect(), c = r.top + r.height / 2; return [Math.min(c, r.top + mid), Math.max(c, r.bottom - mid), el.dataset.mood]; });
    let a = at[0], b = at[0];
    for (const m of at) { if (m[0] <= mid) a = b = m; else { if (a[1] < mid) b = m; break; } }
    const span = b[0] - a[1], q = still ? 1 : 1 - Math.exp(-dt * 5);
    const t = a === b || span <= 0 ? 0 : soften(clamp((mid - a[1]) / span, 0, 1));
    mood = mood.map((v, i) => v + (MOOD[a[2]][i] + (MOOD[b[2]][i] - MOOD[a[2]][i]) * t - v) * q);
    const near = t < .5 ? a[2] : b[2];
    if (near !== scenic) { scenic = near; document.dispatchEvent(new CustomEvent('scenic', { detail: near })); }
  }

  // 김은 글과 같이 움직인다 — 스크롤한 만큼 밀어 준다
  let wasY = scrollY;
  function ride() {
    const d = (scrollY - wasY) / (vh / GH); wasY = scrollY;
    if (!d || shrunk) return;
    const from = now_.slice();
    for (let y = 0; y < GH; y++) {
      const Y = y + d, y0 = Math.floor(Y), f = Y - y0;
      for (let x = 0; x < GW; x++) {
        const g = r => r >= 0 && r < GH ? from[r * GW + x] : want[y * GW + x];
        now_[y * GW + x] = g(y0) * (1 - f) + g(y0 + 1) * f;
      }
    }
  }

  // 가득 찬 풍경이 줄어들어 맥 화면 속 창이 된다
  const scene = $('#scene'), mac = $('#mac');
  // 값이 바뀔 때만 스타일을 건드린다 — 매번 쓰면 스크롤이 무거워진다
  const wrote = {};
  const vary = (el, k, v) => { if (wrote[k] !== v) { wrote[k] = v; el.style.setProperty(k, v); } };
  const lines = $$('.mac__say > *');
  let shrunk = 0, now = 0;
  // 책상 장면에서는 스크롤이, 그 밖에서는 고른 곳이 정한다
  function whither() {
    const m = mac.getBoundingClientRect();
    if (m.top > -innerHeight * .1) return 'meadow';
    if (m.bottom > innerHeight * 1.02) return now < .355 ? 'meadow' : now < .475 ? 'fire' : now < .595 ? 'fog' : now < .73 ? 'lake' : chosen === 'own' ? 'own' : now < .905 ? chosen || 'lake' : 'meadow';
    return chosen === 'own' ? 'own' : 'meadow';
  }
  function shrink() {
    const r = mac.getBoundingClientRect(), run = r.height - innerHeight, q = clamp(-r.top / run, 0, 1);
    const e = r.top > 0 ? 0 : soften(clamp(q / .1, 0, 1)) * (1 - soften(clamp((q - .94) / .06, 0, 1)));
    // 주변이 어두워지면 창이 한 걸음 다가온다
    const near = soften(clamp((q - .23) / .14, 0, 1)), slim = innerWidth <= 760, k = slim ? .88 : .42 + near * .1, s = 1 - e * (1 - k);
    const x = e * innerWidth * (slim ? .06 : .95 - k), y = e * innerHeight * (slim ? .105 : .17 - near * .03);
    // 세로 화면에서는 아래를 접어 가로로 넓은 창을 만든다
    if (slim) scene.style.clipPath = e ? `inset(0 0 ${e * 57}% 0 round ${18 * Math.min(1, e * 4)}px)` : '';
    if (e || shrunk) {
      scene.style.transform = e ? `translate(${x}px,${y}px) scale(${s})` : '';
      scene.style.borderRadius = e ? `${16 / s * Math.min(1, e * 4)}px` : '';
      scene.classList.toggle('small', e > 0);
      now = q;
      const dim = soften(clamp((q - .23) / .07, 0, 1)) * (1 - soften(clamp((q - .92) / .06, 0, 1)));
      vary(mac, '--in', soften(clamp((e - .55) / .45, 0, 1)).toFixed(2));
      vary(document.body, '--dim', dim.toFixed(2));
      mac.classList.toggle('choosing', q >= .73);
      lines.forEach((l, i) => { const from = +l.dataset.at, to = lines[i + 1] ? +lines[i + 1].dataset.at : .915; l.classList.toggle('now', q >= from && q < to); l.classList.toggle('past', q >= to); });
    }
    shrunk = e;
  }

  function collect() {
    want.fill(0);
    if (shrunk) return;
    const cw = vw / GW, ch = vh / GH;
    for (const el of breaths) {
      if (el.hasAttribute('data-off')) continue;
      const r = el.getBoundingClientRect(), kind = el.dataset.breath;
      if (r.bottom < -160 || r.top > vh + 160 || !r.width) continue;
      if (kind === 'full') {
        for (let y = 0; y < GH; y++) {
          const Y = (y + .5) * ch, t = clamp(Math.min(Y - r.top, r.bottom - Y) / 150 + .75, 0, 1);
          if (t > 0) for (let x = 0, v = soften(t); x < GW; x++) if (v > want[y * GW + x]) want[y * GW + x] = v;
        }
        continue;
      }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // 글을 넉넉히 덮는 타원
      const rx = r.width * .54 + 26, ry = r.height * .54 + 22;
      const e = 2.5, a = 1, b = 1 + clamp(150 / Math.min(rx, ry), .3, .8);
      const x0 = Math.max(0, Math.floor((cx - rx * b) / cw)), x1 = Math.min(GW, Math.ceil((cx + rx * b) / cw));
      const y0 = Math.max(0, Math.floor((cy - ry * b) / ch)), y1 = Math.min(GH, Math.ceil((cy + ry * b) / ch));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const dx = Math.abs((x + .5) * cw - cx) / rx, dy = Math.abs((y + .5) * ch - cy) / ry;
        const t = clamp((b - (dx ** e + dy ** e) ** (1 / e)) / (b - a), 0, 1);
        const v = soften(t), i = y * GW + x;
        if (v > want[i]) want[i] = v;
      }
    }
  }
  function settle(dt) {
    // 서릴 땐 금방, 걷힐 땐 천천히
    const up = still ? 1 : 1 - Math.exp(-dt * 6.5), down = still ? 1 : 1 - Math.exp(-dt * 2.1);
    for (let i = 0; i < want.length; i++) { now_[i] += (want[i] - now_[i]) * (want[i] > now_[i] ? up : down); bytes[i] = now_[i] * 255; }
  }

  // 보는 사람의 입김
  const me = { x: 0, y: 0, down: false, t: 0, any: false, last: 0 };
  function breathe(dt) {
    if (me.down && (me.t += dt) > .16) {
      const x = me.x / 2, y = me.y / 2, r = 34 + Math.min(1.6, me.t) * 62;
      const g = mg.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,255,0,${clamp(dt * 3.4, 0, .3)})`); g.addColorStop(1, 'rgba(0,255,0,0)');
      mg.globalCompositeOperation = 'source-over'; mg.fillStyle = g; mg.fillRect(x - r, y - r, r * 2, r * 2);
      me.any = true; me.last = performance.now();
    }
    if (!me.any) return;
    const idle = performance.now() - me.last;
    if (idle > 5000 && (me.fade = (me.fade || 0) + dt) > .1) {
      me.fade = 0; mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = 'rgba(0,0,0,.05)'; mg.fillRect(0, 0, mine.width, mine.height);
      if (idle > 13000) { mg.clearRect(0, 0, mine.width, mine.height); me.any = false; }
    }
  }
  function touchGlass() {
    const blank = t => !t.closest('a,button,input,label,summary,header,.block,.day__in,.end__in,.mac,footer');
    addEventListener('pointerdown', e => { if (e.button || !blank(e.target)) return; me.down = true; me.t = 0; me.x = e.clientX; me.y = e.clientY; });
    const up = () => { me.down = false; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
    const rubs = t => !t.closest('header,h1,h2,p,ul,a,button,input,label,summary,.mac,.end__in,footer');
    addEventListener('pointermove', e => {
      // 김이 서린 데를 문지르면 닦인다. 조금 있으면 다시 서린다
      const near = Math.hypot(e.clientX - me.x, e.clientY - me.y) < 160;   // 멀리서 튀어 들어온 건 문지른 게 아니다
      if (!me.down && near && rubs(e.target)) {
        const wd = 27; bg.globalCompositeOperation = 'source-over'; bg.strokeStyle = 'rgba(255,0,0,.9)'; bg.lineCap = bg.lineJoin = 'round'; bg.lineWidth = wd;
        bg.beginPath(); bg.moveTo(me.x / 2, me.y / 2); bg.lineTo(e.clientX / 2, e.clientY / 2); bg.stroke(); rubbed = performance.now();
      }
      me.x = e.clientX; me.y = e.clientY;
    }, { passive: true });
    addEventListener('selectstart', e => { if (me.down) e.preventDefault(); });
  }

  function drawHand(dt) {
    hg.globalCompositeOperation = 'source-over'; hg.fillStyle = '#000'; hg.fillRect(0, 0, hand.width, hand.height);
    hg.globalCompositeOperation = 'lighter';
    if (me.any) hg.drawImage(mine, 0, 0);
    hg.fillStyle = '#f00';
    hg.strokeStyle = '#f00'; hg.lineCap = hg.lineJoin = 'round';
    for (const w of wipes) {
      const r = w.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) { if (r.top > vh) w.p = 0; continue; }
      if (r.top < vh * .86) w.p = still ? 1 : Math.min(1, w.p + dt / 2.2);
      if (!w.p) continue;
      // 손바닥으로 왔다 갔다 세 번 문지른 자국
      const lw = r.height * .4, seed = r.width * .37, rows = [.2, .5, .8];
      hg.lineWidth = lw / 2;
      rows.forEach((ry, k) => {
        const q = clamp(w.p * 3 - k, 0, 1); if (!q) return;
        const jag = n => Math.sin(seed + k * 4.1 + n * 7.7) * lw * .3, x0 = r.left + lw * .62 + jag(0), x1 = r.right - lw * .62 + jag(1), back = k % 2;
        hg.beginPath();
        for (let i = 0; i <= 12; i++) {
          const u = i / 12 * q, x = back ? x1 + (x0 - x1) * u : x0 + (x1 - x0) * u;
          const y = r.top + r.height * (ry + (back ? .07 : -.05) * (u - .5)) + Math.sin(u * 5 + seed + k) * lw * .07;
          hg[i ? 'lineTo' : 'moveTo'](x / 2, y / 2);
        }
        hg.stroke();
      });
    }
    if (rubbed) {
      if ((drawHand.f = (drawHand.f || 0) + dt) > .12) { drawHand.f = 0; bg.globalCompositeOperation = 'destination-out'; bg.fillStyle = 'rgba(0,0,0,.035)'; bg.fillRect(0, 0, rub.width, rub.height); }
      hg.drawImage(rub, 0, 0);
      if (performance.now() - rubbed > 14000) { bg.clearRect(0, 0, rub.width, rub.height); rubbed = 0; }
    }
  }

  const AIM = { meadow: .42, fire: .45, fog: .2, lake: .82 };   // 세로 화면에서 어디를 볼지
  let before = 0, softAt = -1e9, softKey = '', posted = null, postedAt = 0, nextUp = null, nextAt = 0;
  // 뿌연 배경과 창 불빛의 색은 장소마다 정지 사진에서 한 번만 줄여 둔다. 영상을 매번 되읽으면 크기만큼 버벅인다
  const small = p => {
    if (!p.small) {
      p.small = mk(soft.width, soft.height);
      const c = p.small.getContext('2d', { willReadFrequently: true });
      c.drawImage(p.photo() || p.frame(), 0, 0, soft.width, soft.height);
      const d = c.getImageData(0, 0, soft.width, soft.height).data;
      p.hue = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) p.hue[j] += d[i + j] / d.length * 4;
    }
    return p.small;
  };
  function draw(t) {
    const dt = clamp((t - before) / 1000, 0, .1); before = t;
    travel(whither(), dt);
    size(); if (!vw) return;
    const src = PLACE[here].frame(), to = there && PLACE[there].frame();
    if (!src) return;
    const wide = m => m.videoWidth || m.naturalWidth, tall = m => m.videoHeight || m.naturalHeight;
    // 새 장면이 왔을 때만 올린다
    const at = src.videoWidth ? src.currentTime : -1;
    if (src !== posted || at !== postedAt) { put('view', src); posted = src; postedAt = at; }
    if (!to) nextUp = null;
    else { const n = to.videoWidth ? to.currentTime : -1; if (to !== nextUp || n !== nextAt) { put('next', to); nextUp = to; nextAt = n; } }
    const key = here + PLACE[here].file + (to ? there + cross : '') + !!shrunk;
    if (key !== softKey && (!to || t - softAt > 60)) {
      softKey = key;
      softAt = t; sg.globalAlpha = 1; sg.drawImage(small(PLACE[here]), 0, 0);
      if (to) { sg.globalAlpha = cross; sg.drawImage(small(PLACE[there]), 0, 0); }
      put('soft', soft);
      if (shrunk) {   // 창밖의 빛깔
        const a = PLACE[here].hue, b = to ? PLACE[there].hue : a;
        vary(scene, '--glow', a.map((v, k) => Math.round(Math.min(255, (v + (b[k] - v) * (to ? cross : 0)) * 1.25) / 6) * 6).join(' '));
      }
    }
    shrink(); sky(dt); grain(); collect(); ride(); settle(dt); breathe(dt); drawHand(dt);
    gl.activeTexture(gl.TEXTURE0 + tex.fog[0]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
    put('hand', hand);
    const far = clamp(scrollY / Math.max(1, document.body.scrollHeight - innerHeight), 0, 1);
    const aim = (loc, m) => { const z = Math.max(vw / wide(m), vh / tall(m)) * 1.03, fx = vw / (wide(m) * z), fy = vh / (tall(m) * z); gl.uniform4f(loc, fx, fy, (1 - fx) * (vw < vh ? AIM[m === src ? here : there] || .5 : .42), (1 - fy) * .4); };
    aim(U.fit, src); aim(U.fit2, to || src); gl.uniform1f(U.cross, to ? cross : 0);
    const rain = document.body.dataset.dry ? 0 : mood[3];
    gl.uniform4f(U.air, mood[0], mood[1], mood[2], rain); gl.uniform3f(U.tint, mood[4], mood[5], mood[6]); gl.uniform3f(U.mistc, mood[7], mood[8], mood[9]); gl.uniform1f(U.home, (here === 'meadow' ? 1 - cross : 0) + (there === 'meadow' ? cross : 0)); gl.uniform1f(U.time, still ? 40 : (t / 1000) % 3600);
    gl.uniform2f(U.px, vw, vh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (canvas.style.visibility) { canvas.style.visibility = ''; root.classList.add('glass'); }
  }

  let glass = false;
  try { if (gl) { setup(); glass = true; } } catch (e) { console.warn(e); }
  if (glass) {
    size();
    canvas.style.visibility = 'hidden';   // 첫 장면이 올 때까지는 뒤의 사진과 옅은 바탕이 대신한다
    addEventListener('resize', () => { size(); if (still) requestAnimationFrame(draw); });
    if (still) {
      const once = () => requestAnimationFrame(draw);
      addEventListener('scroll', once, { passive: true }); PLACE.meadow.poster.decode().then(once, once); document.fonts.ready.then(once);
      new MutationObserver(once).observe(document.body, { subtree: true, attributes: true, childList: true });
    } else {
      touchGlass();
      // 멈춰 있을 땐 초당 30장, 스크롤할 땐 김이 글을 놓치지 않게 매번 그린다
      let last = 0, ly = -1, was = 0, late = 0, seen = 0;
      const loop = t => {
        // 버거운 기기에서는 선명함을 한 단계씩, 1.2 배까지만 낮춘다. 저전력 모드의 초당 30장은 버거운 게 아니다
        if (!document.hidden && was && t - was < 400) { seen++; if (t - was > 45) late++; if (seen === 90) { if (late > 25 && crisp > 1.5) { crisp -= .4; grain(); } seen = late = 0; } }
        was = t;
        if (!document.hidden && (scrollY !== ly || t - last > 30)) { last = t; ly = scrollY; draw(t); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    canvas.addEventListener('webglcontextlost', () => { canvas.hidden = true; root.classList.remove('glass'); });
  } else canvas.hidden = true;
  if (!glass) addEventListener('scroll', shrink, { passive: true });

  // ── 글씨는 보일 때 써진다 ─────────────────────────────────────────────
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.write').forEach(el => io.observe(el));

  // ── 소리 — 한동안 앱에 든 소리를 데모용으로 잘라 둔 것 ────────────────
  // 클립은 앞뒤 1.5초가 페이드라, 끝나기 1.5초 전에 다음 판을 겹쳐 이어 붙인다
  {
    const names = ['meadow', 'rain', 'thunder', 'wind'], state = {};
    const btn = $('#audio');
    let A = null, touched = false;
    names.forEach(k => { state[k] = { on: $(`[data-sound="${k}"]`).getAttribute('aria-pressed') === 'true', v: Number($(`[data-vol="${k}"]`).value) }; });
    function start() {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      const ctx = new C(), out = {};
      const load = k => fetch(`sound/${k}.m4a?v=20261223`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
      const shot = (buf, k, t) => { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(out[k]); s.start(t); };
      names.forEach(k => {
        out[k] = ctx.createGain(); out[k].gain.value = 0; out[k].connect(ctx.destination);
        load(k).then(buf => {
          if (k === 'thunder') {
            const boom = () => { if (state.thunder.on && ctx.state === 'running') shot(buf, k, ctx.currentTime); setTimeout(boom, 7000 + Math.random() * 9000); };
            return setTimeout(boom, 1200);
          }
          let t = ctx.currentTime + .05;
          const next = () => {
            if (ctx.state !== 'running') { t = Math.max(t, ctx.currentTime + .05); return setTimeout(next, 500); }
            t = Math.max(t, ctx.currentTime + .02);
            shot(buf, k, t); t += buf.duration - 1.5; setTimeout(next, Math.max(100, (t - ctx.currentTime - 2) * 1000));
          };
          next();
        }).catch(() => {});
      });
      A = { ctx, out };
      return true;
    }
    function apply() {
      names.forEach(k => {
        const { on, v } = state[k];
        $(`[data-sound="${k}"]`).setAttribute('aria-pressed', on);
        $(`[data-vol="${k}"]`).value = v;
        if (A) A.out[k].gain.setTargetAtTime(on ? v / 100 : 0, A.ctx.currentTime, touched ? .12 : .9);   // 0 은 꺼짐, 100 은 클립 그대로
      });
      // 비 소리를 끄면 유리의 빗방울도 그친다
      if (touched && !state.rain.on) document.body.dataset.dry = 1; else delete document.body.dataset.dry;
    }
    function power(on) {
      if (on && !A && !start()) { btn.textContent = '이 브라우저는 소리를 못 내요'; return; }
      if (!A) return;
      A.on = on; on ? A.ctx.resume() : A.ctx.suspend();
      btn.setAttribute('aria-pressed', on); btn.textContent = on ? '소리 끄기' : '소리 켜기';
      apply();
    }
    btn.addEventListener('click', () => power(!(A && A.on)));
    names.forEach(k => {
      const set = v => { touched = true; state[k].v = clamp(v, 0, 100); state[k].on = state[k].v > 0; apply(); };
      $(`[data-sound="${k}"]`).addEventListener('click', () => { touched = true; state[k].on = !state[k].on; if (state[k].on && !state[k].v) state[k].v = 30; apply(); });
      $(`[data-vol="${k}"]`).addEventListener('input', e => set(Number(e.target.value)));
    });
    // 손대기 전까지는 창밖 풍경을 따라 소리도 바뀐다
    const MIX = { rain: { rain: 55, thunder: 40 }, gold: { meadow: 35, wind: 20 }, dusk: { wind: 30 }, night: { wind: 15 }, late: { wind: 10 } };
    const follow = m => {
      if (touched) return;
      const mix = MIX[m] || { meadow: 40 };
      names.forEach(k => { state[k].on = k in mix; if (k in mix) state[k].v = mix[k]; }); apply();
    };
    document.addEventListener('scenic', e => follow(e.detail));
    follow('noon');
    apply();
  }

  // ── 고르기 — 내 영상은 이 브라우저 안에서만 연다 ─────────────────────
  {
    const btns = $$('[data-place]'), inp = $('#own'), lab = $('label[for=own]'), note = $('#ownnote'), text = note.textContent;
    const mark = () => { btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.place === (chosen || 'lake'))); lab.classList.toggle('on', chosen === 'own'); };
    if (!glass) $('.where').hidden = true;
    btns.forEach(b => b.addEventListener('click', () => { chosen = b.dataset.place; note.textContent = text; mark(); }));
    inp.addEventListener('change', () => {
      const f = inp.files[0]; if (!f) return;
      if (here === 'own' || there === 'own') { here = 'meadow'; there = null; cross = 0; }
      if (PLACE.own) { PLACE.own.video.removeAttribute('src'); URL.revokeObjectURL(PLACE.own.file); }
      const p = PLACE.own = place(URL.createObjectURL(f));
      p.video.addEventListener('error', () => { if (PLACE.own !== p || !p.video.src) return; if (there === 'own') there = null; chosen = null; mark(); note.textContent = '이 브라우저가 틀 수 없는 영상이에요. 다른 영상을 골라 주세요.'; });
      chosen = 'own'; mark(); note.textContent = '고른 영상은 이 브라우저 안에서만 틀고, 어디로도 보내지 않아요.';
    });
  }

  // 받기: 릴리즈 때 올라가는 download.json 으로 버튼을 그 판의 dmg 로. 못 읽으면 GitHub 릴리즈 페이지
  fetch('/handongan-releases/download.json', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(({ version, dmg }) => {
      if (dmg) $$('a[data-dl]').forEach(a => { a.href = dmg; });
      if (version) $$('[data-ver]').forEach(el => { el.textContent = el.dataset.ver.replace('{v}', version); });
    })
    .catch(() => {});
})();
