(() => {
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));

  // ---- 100人の顔 ----
  // 下の shapes に形を足すと、顔の並び方を増やせます。座標は 0〜100 です。
  const captions = {
    crowd: ['同じ記事を読んでも、感じ方は人それぞれ。', 'One article, one hundred ways to feel.'],
    chart: ['感情の分布のイメージ（実際の研究結果ではありません）', 'An illustration of a distribution, not real results'],
    plane: ['管制官と飛ぶフライトシミュレータ', 'A flight simulator with air traffic control'],
    hole: ['ブラックホールになって星を喰らうゲーム', 'Become a black hole and devour the stars'],
    planet: ['言葉から惑星が生まれるアプリ', 'Your words become a planet'],
    liar: ['ウソつきの鼻が伸びるパーティーゲーム', 'A party game where the liar’s nose grows']
  };
  const feelings = [['喜び', 'Joy'], ['驚き', 'Surprise'], ['悲しみ', 'Sadness'], ['怒り', 'Anger'], ['無関心', 'None']];
  const redraw = [];   // 言語や明暗を変えたときに呼ぶ
  function startStage(box) {
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d'), N = 100, buttons = [...box.querySelectorAll('.shapes button')];
  let shape = box.dataset.start, size = 0, mouse = null, visible = true, clock = 0;

  // 図形の内側に、ちょうど n 個の点をほぼ等間隔に置く
  function fill(path, n) {
    const p = new Path2D(path), at = (step) => {
      const out = [];
      for (let y = step / 2, r = 0; y < 100; y += step * .866, r++)
        for (let x = r % 2 ? step : step / 2; x < 100; x += step) if (ctx.isPointInPath(p, x, y)) out.push([x, y]);
      return out;
    };
    let step = 14, pts = at(step);
    while (pts.length < n && step > 2) pts = at(step -= .05);
    while (pts.length > n) pts.splice(Math.floor(pts.length * .618), 1);
    return pts.map(([x, y]) => ({ x, y, r: step * .47 }));
  }
  const spin = (t, cx, cy, rx, ry, tilt, r) => {
    const x = Math.cos(t) * rx, y = Math.sin(t) * ry, c = Math.cos(tilt), s = Math.sin(tilt);
    return { x: cx + x * c - y * s, y: cy + x * s + y * c, r: r * (1 + Math.sin(t) * .22), back: Math.sin(t) < 0 };
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const rows = Array.from({ length: N }, (_, i) => ({ x: 6.5 + (i % 10) * 9.67, y: 6.5 + Math.floor(i / 10) * 9.67, r: 4.2 }));
  const jet = new Path2D();
  jet.addPath(new Path2D('M50 0C57 4 59 12 59 22L59 36L98 62L98 74L59 62L58 80L73 91L73 99L50 94L27 99L27 91L42 80L41 62L2 74L2 62L41 36L41 22C41 12 43 4 50 0Z'), new DOMMatrix().translate(50, 50).rotate(38).scale(.86).translate(-50, -50));
  const plane = fill(jet, N);
  const globe = fill('M50 22A28 28 0 1 0 50 78A28 28 0 1 0 50 22Z', 64);
  const head = fill('M36 18A32 32 0 1 0 36 82A32 32 0 1 0 36 18Z', 84);
  // 感情の人数（イメージ）。喜び・驚き・悲しみ・怒り・無関心の順で、合計100
  const share = [28, 16, 25, 13, 18];
  const order = rows.map((_, i) => i * 37 % N), moodOf = [], slot = [];
  { let m = 0, k = 0; order.forEach(i => { moodOf[i] = m; slot[i] = k++; if (k === share[m]) { m++; k = 0; } }); }
  const shapes = {
    chart: (i) => ({ x: 4 + moodOf[i] * 20.2 + (slot[i] % 3) * 5.9, y: 86 - Math.floor(slot[i] / 3) * 5.9, r: 2.8 }),
    crowd: (i) => rows[i],
    plane: (i, t) => ({ ...plane[i], y: plane[i].y + Math.sin(t * 1.4) * 1.5 }),
    hole: (i, t) => i < 34 ? spin(i / 34 * 6.283 + t * .5, 50, 50, 21, 21, 0, 2.3)
      : i < 64 ? spin(i / 30 * 6.283 + t * .35, 50, 50, 33, 10, -.3, 3) : spin(i / 36 * 6.283 + t * .22, 50, 50, 46, 16, -.3, 3.3),
    planet: (i, t) => i < 64 ? globe[i] : spin((i - 64) / 36 * 6.283 + t * .3, 50, 50, 47, 12, -.35, 3),
    liar: (i, t) => i < 84 ? head[i] : { x: 40 + ((i - 84) >> 1) * 7.4, y: 53 + (i % 2) * 6.4 - ((i - 84) >> 1) * 1.1, r: 3.6, nose: 1 }
  };
  const people = rows.map((p, i) => ({ x: p.x, y: p.y, r: p.r, mood: moodOf[i], wait: (i * 37 % 100) / 100 }));

  function face(p, q) {
    const k = size / 100, x = p.x * k, y = p.y * k, r = p.r * k, near = mouse ? Math.hypot(mouse.x - x, mouse.y - y) : 1e9;
    let dx = 0, dy = 0;
    if (mouse) { dx = (mouse.x - x) / Math.max(near, 40) * r * .22; dy = (mouse.y - y) / Math.max(near, 40) * r * .22; }
    const col = q.nose ? 2 : [1, 4, 3, 2, 5][p.mood];   // 色は感情に対応
    ctx.fillStyle = colors[col]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = ctx.strokeStyle = colors[0]; ctx.lineWidth = Math.max(1, r * .13); ctx.lineCap = 'round';
    const mood = near < r * 3.2 ? 1 : p.mood, ex = r * .34, ey = y - r * .14 + dy, X = x + dx, my = y + r * .36 + dy;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(X + s * ex, ey, r * (mood === 1 ? .15 : .11), 0, 7); ctx.fill(); });
    ctx.beginPath();
    if (mood === 0) ctx.arc(X, my - r * .22, r * .36, .4, 2.74);            // うれしい
    else if (mood === 1) ctx.ellipse(X, my, r * .14, r * .18, 0, 0, 7);     // おどろき
    else if (mood === 2) ctx.arc(X, my + r * .3, r * .3, 3.7, 5.72);        // かなしい
    else if (mood === 3) {                                                   // おこり
      ctx.moveTo(X - r * .22, my + r * .06); ctx.lineTo(X + r * .22, my + r * .06);
      ctx.moveTo(X - r * .52, ey - r * .36); ctx.lineTo(X - r * .2, ey - r * .2);
      ctx.moveTo(X + r * .52, ey - r * .36); ctx.lineTo(X + r * .2, ey - r * .2);
    } else { ctx.moveTo(X - r * .2, my); ctx.lineTo(X + r * .2, my); }      // ふつう
    ctx.stroke();
  }
  let colors = [];
  function readColors() {
    const s = getComputedStyle(root);
    colors = ['--eye', '--face1', '--face2', '--face3', '--face4', '--face5'].map(v => s.getPropertyValue(v).trim());
  }
  let since = 9;
  function draw(dt) {
    clock += dt; since += dt;
    ctx.clearRect(0, 0, size, size);
    const jobs = people.map((p, i) => {
      const q = shapes[shape](i, still ? 0 : clock);
      const k = dt === 0 ? 1 : since < p.wait * .5 ? 0 : 1 - Math.exp(-dt * 7);
      p.x += (q.x - p.x) * k; p.y += (q.y - p.y) * k; p.r += (q.r - p.r) * k;
      return [p, q];
    });
    jobs.filter(j => j[1].back).forEach(j => face(...j));
    if (shape === 'hole') {
      ctx.fillStyle = '#14204d'; ctx.globalAlpha = Math.min(1, since);
      ctx.beginPath(); ctx.arc(size / 2, size / 2, size * .18, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (shape === 'chart') {
      ctx.fillStyle = getComputedStyle(box).color; ctx.textAlign = 'center'; ctx.globalAlpha = Math.min(1, since);
      ctx.font = `700 ${Math.max(12, size * .031)}px "M PLUS 1", sans-serif`;
      feelings.forEach((f, m) => ctx.fillText(f[root.lang === 'en' ? 1 : 0], (9.9 + m * 20.2) * size / 100, size * .965)); ctx.globalAlpha = 1;
    }
    const front = jobs.filter(j => !j[1].back);
    if (shape === 'liar') {   // 大きな目と口を、鼻の前に描く
      front.slice(0, 84).forEach(j => face(...j)); front.splice(0, 84);
      const k = size / 100; ctx.globalAlpha = Math.min(1, since);
      [[27, 37], [50, 37]].forEach(([x, y]) => {
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14204d'; ctx.lineWidth = 2.2 * k;
        ctx.beginPath(); ctx.arc(x * k, y * k, 9 * k, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#14204d'; ctx.beginPath(); ctx.arc((x + 3) * k, (y + 1) * k, 3.6 * k, 0, 7); ctx.fill();
      });
      ctx.lineWidth = 3 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(37 * k, 60 * k, 12 * k, .5, 2.6); ctx.stroke(); ctx.globalAlpha = 1;
    }
    front.forEach(j => face(...j));
  }
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    size = canvas.clientWidth; canvas.width = canvas.height = size * d;
    ctx.setTransform(d, 0, 0, d, 0, 0); draw(0);
  }
  function caption() { box.querySelector('.caption').textContent = captions[shape][root.lang === 'en' ? 1 : 0]; }
  function gather(name) {
    shape = name; since = 0; caption();
    press(buttons, buttons.find(b => b.dataset.shape === name));
    if (still) draw(0);
  }
  // 画面に入ったら一巡だけ見せる。ボタンを押すとその形で止まる
  let tour = still ? [] : box.dataset.tour.split(','), timer, begun = false;
  const next = () => { if (tour.length) { gather(tour.shift()); timer = setTimeout(next, 3600); } };
  buttons.forEach(b => b.onclick = () => { clearTimeout(timer); tour = []; gather(b.dataset.shape); });
  canvas.onpointermove = (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; if (still) draw(0); };
  canvas.onpointerleave = canvas.onpointercancel = () => { mouse = null; };
  readColors(); fit();
  addEventListener('resize', fit);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting;
    if (visible && !begun) { begun = true; if (tour.length) timer = setTimeout(next, 2600); }
  }, { threshold: .2 }).observe(canvas);
  redraw.push(() => { readColors(); caption(); if (still) draw(0); });
  caption();
  if (!still) {
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min(Math.max((now - last) / 1000, 1e-6), .05); last = now;
      if (visible) draw(dt);
      requestAnimationFrame(loop);
    })(last);
  }

  }
  $$('.stage').forEach(startStage);

  // ---- 言語 ----
  function setLang(l) {
    root.lang = l;
    press($$('.lang button'), $(`.lang [data-lang="${l}"]`));
    document.title = l === 'en' ? 'Teppei Yamaguchi' : '山口 哲平 | Teppei Yamaguchi';
    $('#portrait').alt = l === 'en' ? 'Photo of Teppei Yamaguchi' : '山口 哲平の写真';
    $('.status').textContent = ''; redraw.forEach(f => f());
  }
  setLang(root.lang === 'en' ? 'en' : 'ja');
  $$('.lang button').forEach(b => b.onclick = () => { setLang(b.dataset.lang); save('lang', b.dataset.lang); });

  // ---- 明るい・暗い表示 ----
  const theme = $('.theme');
  theme.onclick = () => { const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; save('theme', t); };
  const onTheme = () => { theme.setAttribute('aria-pressed', root.dataset.theme === 'dark'); redraw.forEach(f => f()); };
  new MutationObserver(onTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  onTheme();

  // ---- メニューと現在位置 ----
  const menu = $('.menu'), nav = $('#nav');
  const openMenu = (o) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
  menu.onclick = () => openMenu(!nav.classList.contains('open'));
  nav.onclick = (e) => { if (e.target.closest('a')) openMenu(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });
  const spy = new IntersectionObserver(es => es.forEach(e => {
    $(`#nav a[href="#${e.target.id}"]`).classList.toggle('active', e.isIntersecting);
  }), { rootMargin: '-40% 0px -59% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  // ---- 作品のしぼりこみ ----
  $$('.filter button').forEach(b => b.onclick = () => {
    press($$('.filter button'), b);
    $$('.grid article').forEach(a => { a.hidden = b.dataset.kind !== 'all' && a.dataset.kind !== b.dataset.kind; });
  });

  // ---- 座席のデモ ----
  $$('.seats button').forEach(b => b.onclick = () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    $('.free').textContent = $$('.seats button[aria-pressed="false"]').length;
  });

  // ---- メールアドレスのコピー ----
  $('.copy').onclick = async (e) => {
    const en = root.lang === 'en';
    let ok = true;
    try { await navigator.clipboard.writeText(e.currentTarget.dataset.mail); } catch (err) { ok = false; }
    $('.status').textContent = ok ? (en ? 'Copied' : 'コピーしました') : (en ? 'Could not copy. Please select the address.' : 'コピーできませんでした。アドレスを選択してください。');
  };

  // ---- GitHubからの自動更新 ----
  // ページを開くたびに公開リポジトリを調べ、次のことをします（同じ人には30分に1回だけ問い合わせ）。
  //   ・新しいリポジトリを追加。GitHub Pagesで公開中なら「作品」に、それ以外は「そのほか」に入る
  //   ・削除や非公開にしたリポジトリを隠す
  // 説明文は GitHub の About、分類は Topics（game / ai、それ以外はツール）から取ります。
  // 画像は images/works/リポジトリ名.webp があればそれを、なければ GitHub の紹介画像を使います。
  // 載せたくないリポジトリは、下の skip に名前を足してください。
  const user = 'yamaguchiteppei';
  const skip = ['yamaguchiteppei', 'DECOPON', 'Practice_Git_Bash', 'PBL-_TeamB', '-PBL-_TeamB'];
  const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; };
  const both = (el, ja, en) => { [['ja', ja], ['en', en]].forEach(([l, s]) => { const x = make('span', l, s); x.lang = l; el.append(x); }); return el; };
  const link = (href, cls) => { const a = make('a', cls); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };

  function addWork(r, code) {
    const url = `https://${user}.github.io/${encodeURIComponent(r.name)}/`;
    const card = make('article'), shot = link(url, 'shot'), img = make('img'), go = make('p', 'go');
    card.dataset.repo = r.name;
    card.dataset.kind = ['game', 'ai'].find(k => (r.topics || []).includes(k)) || 'tool';
    shot.tabIndex = -1; shot.setAttribute('aria-hidden', 'true');
    img.alt = ''; img.width = 900; img.height = 563; img.loading = 'lazy';
    img.onerror = () => { img.onerror = () => shot.remove(); img.src = `https://opengraph.githubassets.com/1/${user}/${encodeURIComponent(r.name)}`; };
    img.src = `images/works/${encodeURIComponent(r.name)}.webp`;
    shot.append(img);
    go.append(both(link(url, 'open'), r.name + 'をひらく', 'Open ' + r.name), both(link(code), 'コードを見る', 'View code'));
    card.append(shot, make('h3', '', r.name), make('p', '', r.description), make('p', 'tech', r.language), go);
    if (Date.now() - new Date(r.created_at) < 30 * 864e5) card.insertBefore(both(make('span', 'new'), '新着', 'New'), card.children[2]);
    $('.grid').prepend(card);
  }
  function addRow(r, code) {
    const li = make('li'), a = link(code);
    li.dataset.repo = r.name; a.textContent = r.name;
    li.append(a, make('p', '', r.description), make('p', 'tech', r.language));
    $('.repos').prepend(li);
  }
  function sync(list) {
    if (!Array.isArray(list) || !list.length) return;
    const live = new Set(list.map(r => r.name.toLowerCase())), items = $$('[data-repo]');
    if (list.length < 100) items.forEach(el => { if (!live.has(el.dataset.repo.toLowerCase())) el.remove(); });
    const shown = new Set(items.map(el => el.dataset.repo.toLowerCase()));
    list.filter(r => !r.archived && !skip.includes(r.name) && !shown.has(r.name.toLowerCase()) && (r.description || r.language || r.has_pages))
      .sort((a, b) => a.created_at.localeCompare(b.created_at))   // 新しいものほど先頭になる
      .forEach(r => (r.has_pages ? addWork : addRow)(r, `https://github.com/${user}/${encodeURIComponent(r.name)}`));
    const last = list.map(r => r.pushed_at).filter(Boolean).sort().pop();
    if (last) {
      const d = new Date(last), time = $('.synced time');
      time.dateTime = last; time.textContent = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; $('.synced').hidden = false;
    }
    const on = $('.filter [aria-pressed="true"]'); if (on) on.click();
  }
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem('repos')); } catch (e) {}
  if (kept && Date.now() - kept.at < 30 * 6e4) sync(kept.list);
  else fetch(`https://api.github.com/users/${user}/repos?per_page=100&sort=created`)
    .then(r => { if (!r.ok) throw r.status; return r.json(); })
    .then(list => {
      list = list.map(({ name, description, language, topics, has_pages, archived, created_at, pushed_at }) => ({ name, description, language, topics, has_pages, archived, created_at, pushed_at }));
      save('repos', JSON.stringify({ at: Date.now(), list })); sync(list);
    })
    .catch(() => { if (kept) sync(kept.list); });   // つながらないときは、前回の内容か、もとの一覧のまま
})();
