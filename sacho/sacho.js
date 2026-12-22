// 사초 — 새벽 안개 능선(캔버스), 회의 중 시연, 번역 언어, 회의록 근거
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 능선 ─────────────────────────────────────────────
  // 뒤에서 앞으로 짙어지는 능선. 스크롤하면 골짜기로 내려간다.
  // 앞 능선 가운데는 말소리처럼 잘게 출렁인다(아이콘과 같은 뜻).
  // 앱의 테마 세 가지(능선 · 동틀녘 호수 · 사바나 석양)를 고르면 색이 천천히 옮겨 간다.
  const cv = document.getElementById('scene');
  const g = cv.getContext('2d');
  const N = 14, WAVE = new Set([3, 8]);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  // 능선 색은 앞뒤 다섯 점을 이어 14단으로 편다
  const ramp = hs => {
    const at = [0, 2, 4, 7, 13], cs = hs.map(rgb);
    return Array.from({ length: N }, (_, i) => {
      const k = at.findIndex((p, n) => i <= at[n + 1]);
      return mix(cs[k], cs[k + 1], (i - at[k]) / (at[k + 1] - at[k]));
    });
  };
  const THEMES = {
    ridge:   { cols: ramp(['#B4C8CB', '#8FA9B3', '#557686', '#263E4B', '#0F1A20']), sky: ['#4F7281', '#84A2AC', '#D9E4E3'], glow: '#FFF3E2', mist: '#D9E4E3', low: '#6E8F9C', dark: '#142630', deep: '#14242D',
               note: '청회색 새벽 능선. 처음 열면 이 풍경이에요.' },
    lake:    { cols: ramp(['#D2C8E0', '#A99BC4', '#76669A', '#3A2F57', '#14101E']), sky: ['#54497A', '#9C8DBE', '#EEDCE6'], glow: '#FFD9E2', mist: '#EADFEC', low: '#8A7AA8', dark: '#1E162E', deep: '#1B1626',
               note: '보랏빛으로 밝아 오는 호수.' },
    savanna: { cols: ramp(['#EDCB8C', '#D29E56', '#A5672D', '#563015', '#1C1009']), sky: ['#A35E22', '#D8964A', '#F3D59C'], glow: '#FFF0C8', mist: '#F5E1B8', low: '#B07A40', dark: '#28160A', deep: '#22150C',
               note: '황금빛으로 저무는 사바나.' },
  };
  const flat = th => ({ cols: th.cols, sky: th.sky.map(rgb), glow: rgb(th.glow), mist: rgb(th.mist), low: rgb(th.low), dark: rgb(th.dark) });
  const ease = (cur, to, t) => { for (const k in cur) cur[k] = k === 'cols' || k === 'sky' ? cur[k].map((c, n) => mix(c, to[k][n], t)) : mix(cur[k], to[k], t); };
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const F = [1.1, 2.3, 4.7, 9.1], A = [.56, .27, .12, .05];
  const PH = Array.from({ length: N }, () => F.map(() => rnd() * 6.283));
  const DRIFT = [0, 1, 2, 3].map(() => ({ x: rnd(), y: .35 + rnd() * .5, r: .35 + rnd() * .3, v: .004 + rnd() * .006 }));
  let W = 0, H = 0, D = 1, s = 0, level = .25, target = .25, t0 = performance.now();
  let pal = flat(THEMES.ridge), goal = pal;

  function size() {
    D = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * D; cv.height = H * D;
  }
  function draw(now) {
    const t = (now - t0) / 1000;
    level += (target - level) * .06;
    if (pal !== goal) ease(pal, goal, still ? 1 : .07);
    g.setTransform(D, 0, 0, D, 0, 0);
    const e = 1 - (1 - s) * (1 - s);

    // 하늘: 위는 짙고 능선 쪽은 안개로 바램
    const sky = g.createLinearGradient(0, 0, 0, H * .62);
    pal.sky.forEach((c, n) => sky.addColorStop(n / 2, css(c)));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 오른쪽 위 빛
    const gy = H * (.2 - e * .5);
    const glow = g.createRadialGradient(W * .8, gy, 0, W * .8, gy, Math.max(W, H) * .55);
    glow.addColorStop(0, css(pal.glow, .5)); glow.addColorStop(.4, css(pal.glow, .14)); glow.addColorStop(1, css(pal.glow, 0));
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.fillStyle = css(pal.dark, .5 * e); g.fillRect(0, 0, W, H);

    const step = Math.max(4, W / 260), wide = Math.max(.42, Math.min(1, W / 1200));
    pal.cols.forEach((c, i) => {
      const base = H * (.47 + .11 * i - e * (.6 + .06 * i));
      if (base > H + 120) return;
      const amp = Math.min(H, 900) * (.062 + .004 * i);
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + step; x += step) {
        const u = x / W;
        let y = 0;
        for (let k = 0; k < 4; k++) y += A[k] * Math.sin(u * F[k] * wide * 6.283 * (1 + i * .04) + PH[i][k]);
        y = base - y * amp;
        if (WAVE.has(i)) {
          const env = Math.exp(-(((u - .5) / .17) ** 2));
          y += env * level * amp * .2 * Math.sin(u * 150 + t * 3.1) * Math.sin(u * 41 - t * 1.3);
        }
        g.lineTo(x, y);
      }
      g.lineTo(W, H); g.closePath();
      const top = base - amp, fog = i < 5 ? .5 : i < 9 ? .26 : .12;
      const fill = g.createLinearGradient(0, top, 0, top + H * .42);
      fill.addColorStop(0, css(c)); fill.addColorStop(1, css(mix(c, i < 5 ? pal.mist : pal.low, fog)));
      g.fillStyle = fill; g.fill();
      // 골짜기를 흐르는 안개
      if (i === 2 || i === 5 || i === 8) DRIFT.forEach((d, n) => {
        if ((n + i) % 2) return;
        const x = ((d.x + t * d.v * (n % 2 ? -1 : 1)) % 1.4 + 1.4) % 1.4 - .2;
        const y = base + H * (.05 + d.y * .08), r = W * d.r;
        g.save(); g.translate(x * W, y); g.scale(1, .16);
        const m = g.createRadialGradient(0, 0, 0, 0, 0, r);
        m.addColorStop(0, css(pal.mist, i < 5 ? .34 : .13)); m.addColorStop(1, css(pal.mist, 0));
        g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill(); g.restore();
      });
    });
    if (!still) requestAnimationFrame(draw);
  }
  const onScroll = () => {
    s = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
    if (still) draw(performance.now());
  };
  addEventListener('resize', () => { size(); onScroll(); });
  addEventListener('scroll', onScroll, { passive: true });
  size(); onScroll(); requestAnimationFrame(draw);

  // ── 테마 ─────────────────────────────────────────────
  const themeBtns = [...document.querySelectorAll('.seg--themes button')];
  const themeNote = document.getElementById('themeNote');
  const meta = document.querySelector('meta[name="theme-color"]');
  const setTheme = (name, now) => {
    const th = THEMES[name] || THEMES.ridge;
    goal = flat(th);
    if (now) pal = flat(th);
    document.documentElement.dataset.theme = name;
    document.documentElement.style.setProperty('--deep', th.deep);
    meta.content = th.sky[0];
    themeNote.textContent = th.note;
    themeBtns.forEach(b => { const on = b.dataset.theme === name; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    if (still) draw(performance.now());
  };
  themeBtns.forEach(b => b.addEventListener('click', () => {
    setTheme(b.dataset.theme);
    try { localStorage.setItem('sacho-theme', b.dataset.theme); } catch (_) {}
  }));
  try { const saved = new URLSearchParams(location.search).get('theme') || localStorage.getItem('sacho-theme'); if (THEMES[saved]) setTheme(saved, true); } catch (_) {}

  // ── 회의 중 시연 ─────────────────────────────────────
  const lines = document.getElementById('lines');
  const sum = document.getElementById('sum');
  const cap = document.getElementById('cap'), capTr = document.getElementById('capTr');
  const script = [
    [1, '14:02', '샘플은 다음 주 수요일까지 보내 드릴게요.'],
    [2, '14:04', '好的，收到以后我们三天内给反馈。', '네, 받으면 사흘 안에 의견 드릴게요.', '샘플은 다음 주 수요일까지'],
    [3, '14:07', '그럼 견적은 금요일에 다시 볼까요?'],
    [2, '14:08', '可以，周五下午两点。', '좋아요, 금요일 오후 두 시요.', '의견은 받고 사흘 안에'],
  ];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const add = ([w, time, text, tr], typed) => {
    const li = document.createElement('li');
    li.innerHTML = `<i>${w}</i><span class="meta">화자 ${w} · ${time}</span><span class="say"${w === 2 ? ' lang="zh-Hans"' : ''}></span>`;
    lines.append(li);
    const say = li.querySelector('.say');
    if (!typed) { say.textContent = text; if (tr) li.insertAdjacentHTML('beforeend', `<span class="tr">${tr}</span>`); }
    return [li, say];
  };
  const note = txt => { const li = document.createElement('li'); li.textContent = txt; sum.append(li); };
  async function play() {
    for (;;) {
      lines.textContent = ''; sum.textContent = '';
      for (const u of script) {
        const [li, say] = add(u, true);
        target = 1; capTr.textContent = '';
        cap.lang = u[0] === 2 ? 'zh-Hans' : 'ko';
        for (const ch of u[2]) { say.textContent += ch; cap.textContent = say.textContent; await wait(u[0] === 2 ? 90 : 58); }
        target = .25;
        if (u[3]) { await wait(320); li.insertAdjacentHTML('beforeend', `<span class="tr">${u[3]}</span>`); capTr.textContent = u[3]; }
        if (u[4]) { await wait(400); note(u[4]); }
        await wait(900);
      }
      note('견적은 금요일 오후 두 시에 다시');
      await wait(5200);
    }
  }
  if (still) { script.forEach(u => { add(u, false); if (u[4]) note(u[4]); }); const u = script[3]; cap.lang = 'zh-Hans'; cap.textContent = u[2]; capTr.textContent = u[3]; }
  else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: .3 }).observe(lines);

  const tabs = [...document.querySelectorAll('.app__right [role="tab"]')];
  tabs.forEach(b => b.addEventListener('click', () => tabs.forEach(x => {
    const on = x === b;
    x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on);
    document.getElementById(x.dataset.pane).hidden = !on;
  })));

  // ── 번역 언어 ────────────────────────────────────────
  const tv = document.getElementById('tv');
  const segs = [...document.querySelectorAll('#tv .seg button')];
  segs.forEach(b => b.addEventListener('click', () => {
    tv.dataset.lang = b.dataset.lang;
    segs.forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
  }));

  // ── 회의록: 시각 → 근거 ──────────────────────────────
  const chips = [...document.querySelectorAll('.chip')];
  const flowAt = document.getElementById('flowAt');
  const pick = chip => {
    chips.forEach(c => c.classList.toggle('is-on', c === chip));
    document.querySelectorAll('#rows li').forEach(r => r.classList.toggle('hit', r.id === chip.dataset.src));
    flowAt.style.left = chip.dataset.at + '%';
  };
  chips.forEach(c => c.addEventListener('click', () => pick(c)));
  pick(chips[0]);

  // ── 받기: 릴리즈 때 올라가는 download.json 으로 버튼을 최신 dmg 로 ─────
  // 못 읽으면 버튼은 GitHub 릴리즈 페이지로 간다
  fetch('/sacho-releases/download.json', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(({ version, dmg }) => {
      if (dmg) document.querySelectorAll('a[data-dl]').forEach(a => { a.href = dmg; });
      if (version) document.querySelectorAll('[data-ver]').forEach(el => { el.textContent = el.dataset.ver.replace('{v}', version); });
    })
    .catch(() => {});
})();
