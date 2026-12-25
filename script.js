(() => {
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Language
  function setLang(l) {
    root.lang = l;
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    document.title = l === 'en' ? 'Teppei Yamaguchi | Portfolio' : '山口 哲平 | Yamaguchi Teppei - Portfolio';
    $('.photo img').alt = l === 'en' ? 'Photo of Teppei Yamaguchi' : '山口 哲平の写真';
    $('.status').textContent = '';
  }
  setLang(root.lang === 'en' ? 'en' : 'ja');
  $$('.lang button').forEach(b => b.onclick = () => { setLang(b.dataset.lang); save('lang', b.dataset.lang); });

  // Theme
  const theme = $('.theme');
  theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  theme.onclick = () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = t; save('theme', t);
    theme.setAttribute('aria-pressed', t === 'dark');
  };

  // Mobile menu
  const menu = $('.menu'), nav = $('#nav');
  const openMenu = (o) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
  menu.onclick = () => openMenu(!nav.classList.contains('open'));
  nav.onclick = (e) => { if (e.target.closest('a')) openMenu(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });

  // Progress bar and current section
  const links = $$('#nav a');
  function onScroll() {
    const max = root.scrollHeight - innerHeight;
    $('.progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    let cur;
    links.forEach(a => { if ($(a.hash).getBoundingClientRect().top < innerHeight * .4) cur = a; });
    if (max - scrollY < 4) cur = links[links.length - 1];
    links.forEach(a => a.classList.toggle('active', a === cur));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal on scroll, count up
  function countUp(el) {
    if (still) return;
    const to = +el.dataset.to, start = performance.now();
    (function step(now) {
      const p = Math.min(Math.max((now - start) / 1200, 0), 1);
      el.textContent = Math.round(to * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      e.target.querySelectorAll('.count').forEach(countUp);
    }), { threshold: .1 });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  // Typing effect
  if (!still) {
    const words = ['Natural Language Processing', 'Emotion Analysis', 'Web Development'];
    const el = $('.typed');
    let w = 0, n = words[0].length, dir = -1;
    (function type() {
      let wait = dir > 0 ? 70 : 35;
      n += dir; el.textContent = words[w].slice(0, n);
      if (n <= 0) { dir = 1; w = (w + 1) % words.length; }
      else if (n >= words[w].length) { dir = -1; wait = 2000; }
      setTimeout(type, wait);
    })();
  }

  // Seat demo
  $$('.seats button').forEach(b => b.onclick = () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    $$('.free').forEach(f => f.textContent = $$('.seats button[aria-pressed="false"]').length);
  });

  // Copy email
  $('.copy').onclick = async (e) => {
    const en = root.lang === 'en';
    let ok = true;
    try { await navigator.clipboard.writeText(e.currentTarget.dataset.mail); } catch (err) { ok = false; }
    $('.status').textContent = ok ? (en ? 'Copied!' : 'コピーしました') : (en ? 'Could not copy' : 'コピーできませんでした');
  };

  // Hero background: drifting characters linked like a network
  const canvas = $('.hero canvas'), ctx = canvas.getContext('2d');
  const chars = ['言', '語', '感', '情', '読', 'N', 'L', 'P', 'あ', 'a'];
  let W = 0, H = 0, pts = [], mouse = null, visible = true;
  function resize() {
    const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1;
    W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    pts = Array.from({ length: Math.min(60, Math.round(W * H / 18000)) }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, c: chars[i % chars.length]
    }));
    draw();
  }
  function draw() {
    const color = getComputedStyle(root).getPropertyValue('--accent');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ctx.strokeStyle = color; ctx.font = '14px sans-serif';
    pts.forEach((p, i) => {
      if (!still) {
        p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H;
      }
      ctx.globalAlpha = .35; ctx.fillText(p.c, p.x - 7, p.y + 5);
      const others = mouse ? pts.slice(i + 1).concat(mouse) : pts.slice(i + 1);
      others.forEach(q => {
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 120) {
          ctx.globalAlpha = (1 - dist / 120) * .3;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      });
    });
  }
  addEventListener('resize', resize);
  canvas.parentElement.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.parentElement.onpointerleave = () => { mouse = null; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  resize();
  if (!still) (function loop() { if (visible) draw(); requestAnimationFrame(loop); })();
})();
