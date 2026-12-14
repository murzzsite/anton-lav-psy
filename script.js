const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/V2SDT6N9NV';
const TG_LINK = 'https://t.me/Psychologof_love';
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const safe = fn => { try { fn(); } catch (e) { console.error(e); } };

  // коврик с фигурами в первом экране
  safe(() => {
    const field = $('#field'), tags = $$('.tag', field), ask = $('#ask');
    const pos = [{ x: -1.5, z: .7 }, { x: 1.5, z: -.2 }, { x: -.2, z: -1.7 }];
    let view = null;
    const dist = (a, b) => Math.hypot(pos[a].x - pos[b].x, pos[a].z - pos[b].z);
    const question = () => {
      const he = dist(0, 1), past = dist(0, 2);
      if (past < 1.4 && past < he) return 'Прошлое стоит совсем рядом. Что в нём пока не завершено?';
      if (he < 1.1) return 'Вы вплотную. Остаётся ли место для ваших желаний?';
      if (he > 3.2) return 'Вы с партнёром отдалились друг от друга. Какая просьба осталась невысказанной?';
      if (dist(1, 2) < he && dist(1, 2) < past) return 'Прошлое ближе к партнёру, чем к вам. Знакомый сюжет?';
      if (past < he) return 'Прошлое ближе, чем партнёр. Куда уходит ваше внимание?';
      return 'Партнёр ближе прошлого. Что вы чувствуете на таком расстоянии?';
    };
    const flat = p => ({ x: 50 + p.x * 13.5, y: 50 + p.z * 16 });
    const place = () => {
      tags.forEach((t, i) => {
        const p = view ? view.screen(pos[i]) : flat(pos[i]);
        const half = t.offsetWidth / 2 / field.clientWidth * 100;
        t.style.left = clamp(p.x, half, 100 - half) + '%'; t.style.top = p.y + '%';
      });
      view && view.draw(pos);
    };
    const move = (i, x, z) => {
      const r = Math.hypot(x, z), k = r > 2.7 ? 2.7 / r : 1;
      pos[i] = { x: x * k, z: z * k }; place(); ask.textContent = question();
    };
    tags.forEach((t, i) => {
      let drag = false;
      t.addEventListener('pointerdown', e => { drag = true; t.setPointerCapture(e.pointerId); });
      t.addEventListener('pointermove', e => {
        if (!drag) return;
        const r = field.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        const g = view ? view.ground(nx, ny) : { x: (nx * 100 - 50) / 13.5, z: (ny * 100 - 50) / 16 };
        if (g) move(i, g.x, g.z);
      });
      ['pointerup', 'pointercancel'].forEach(n => t.addEventListener(n, () => { drag = false; }));
      t.addEventListener('keydown', e => {
        const d = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.3], ArrowDown: [0, .3] }[e.key];
        if (d) { e.preventDefault(); move(i, pos[i].x + d[0], pos[i].z + d[1]); }
      });
    });
    addEventListener('resize', () => { view && view.size(); place(); });
    field.classList.add('flat'); place();

    import('https://unpkg.com/three@0.160.0/build/three.module.js').then(T => {
      const renderer = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1.28, .1, 60);
      scene.add(new T.HemisphereLight(0xffffff, 0x8fa39d, 2.1));
      const sun = new T.DirectionalLight(0xfff2e0, 1.7); sun.position.set(-3, 7, 3); scene.add(sun);
      const mat = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r });
      // плоский круг без боковой грани и пятен под фишками: на экране они читались как лишние дуги
      const disc = new T.Mesh(new T.CircleGeometry(3.15, 128), new T.MeshBasicMaterial({ color: 0xD3E0DB }));
      disc.rotation.x = -Math.PI / 2; scene.add(disc);
      const profile = [[0, 0], [.4, 0], [.42, .08], [.3, .2], [.18, .75], [.24, .86], [0, .9]].map(p => new T.Vector2(p[0], p[1]));
      const figs = [[0xB8325A, 1.08], [0xC99A62, 1.15], [0x6F8597, .88]].map(([color, s]) => {
        const g = new T.Group(), m = mat(color, .45);
        const body = new T.Mesh(new T.LatheGeometry(profile, 40), m), head = new T.Mesh(new T.SphereGeometry(.27, 32, 24), m), nose = new T.Mesh(new T.ConeGeometry(.09, .22, 16), m);
        head.position.y = 1.08; nose.position.set(0, 1.08, .31); nose.rotation.x = Math.PI / 2;
        [body, head, nose].forEach(o => g.add(o)); g.scale.setScalar(s); scene.add(g); return g;
      });
      const thread = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({ color: 0x182A3A, dashSize: .12, gapSize: .12 }));
      thread.frustumCulled = false; scene.add(thread);
      const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -1.95);
      view = {
        size() {
          const w = field.clientWidth, h = field.clientHeight;
          renderer.setSize(w, h, false); cam.aspect = w / h;
          cam.position.set(0, 7.6, 8.4); cam.lookAt(0, .25, .15); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        },
        screen(p) { const v = new T.Vector3(p.x, 1.95, p.z).project(cam); return { x: (v.x + 1) * 50, y: (1 - v.y) * 50 }; },
        ground(nx, ny) {
          ray.setFromCamera(new T.Vector2(nx * 2 - 1, 1 - ny * 2), cam);
          const v = new T.Vector3(); return ray.ray.intersectPlane(plane, v) ? { x: v.x, z: v.z } : null;
        },
        draw(p) {
          figs.forEach((g, i) => { g.position.set(p[i].x, 0, p[i].z); });
          [[0, 1], [1, 0], [2, 0]].forEach(([a, b]) => { figs[a].rotation.y = Math.atan2(p[b].x - p[a].x, p[b].z - p[a].z); });
          thread.geometry.setFromPoints([new T.Vector3(p[0].x, .06, p[0].z), new T.Vector3(p[1].x, .06, p[1].z)]);
          thread.computeLineDistances(); renderer.render(scene, cam);
        }
      };
      view.size(); field.classList.remove('flat'); place();
    }).catch(e => console.warn('3D недоступно, остаётся плоский вид', e.message));
  });

  // сцена по скроллу: фигуры расставляются под каждую привычку
  safe(() => {
    const sec = $('#habits'), items = $$('#list li');
    // x, y, поворот, масштаб, прозрачность
    const off = { past: [200, 70, 180, .8, 0], g1: [60, 110, 0, 1, 0], g2: [340, 110, 0, 1, 0] };
    const S = [
      { ...off, me: [95, 215, 90, 1, 1], he: [305, 190, 20, 1, 1], head: [95, 215, 0, 1, 0] },
      { ...off, me: [175, 220, 90, .62, 1], he: [275, 200, -90, 1.45, 1], head: [175, 220, 0, 1, 0] },
      { me: [200, 290, 0, 1, 1], he: [200, 120, 180, 1, 1], past: [95, 190, 120, .9, 1], head: [200, 290, 0, 1, 0], g1: [90, 105, 0, 1.4, 1], g2: [320, 170, 0, 1.4, 1] },
      { ...off, me: [200, 220, -90, 1, 1], he: [320, 220, -90, 1, 1], past: [75, 220, 90, 1.2, 1], head: [200, 220, 0, 1, 0] },
      { ...off, me: [125, 285, 60, 1, 1], he: [305, 170, -120, 1, 1], head: [150, 100, 0, 1.3, 1] }
    ];
    const ids = { me: '#bMe', he: '#bHe', past: '#bPast', head: '#bHead', g1: '#bG1', g2: '#bG2' };
    const els = Object.fromEntries(Object.entries(ids).map(([k, v]) => [k, $(v)]));
    const link = $('#bLink');
    const cur = JSON.parse(JSON.stringify(S[0]));
    let idx = 0, raf = 0;
    const paint = () => {
      for (const k in els) {
        const [x, y, a, s, o] = cur[k], el = els[k];
        el.setAttribute('transform', `translate(${x} ${y}) scale(${s})`); el.style.opacity = o;
        $$('path', el).forEach(p => p.setAttribute('transform', `rotate(${a})`));
      }
      const to = idx === 3 ? cur.past : idx === 4 ? cur.head : cur.he;
      link.setAttribute('d', `M${cur.me[0]} ${cur.me[1]}L${to[0]} ${to[1]}`);
    };
    const tick = () => {
      let far = 0;
      for (const k in cur) cur[k] = cur[k].map((v, i) => { const d = S[idx][k][i] - v; far = Math.max(far, Math.abs(d)); return v + d * (reduce ? 1 : .13); });
      paint(); raf = far > .05 ? requestAnimationFrame(tick) : 0;
    };
    paint();
    const root = document.documentElement, pin = $('.habits__pin'), head = $('.habits__head'), board = $('.board'), list = $('#list');
    items[0].classList.add('on');
    // липкий режим только там, где заголовок, круг и текст помещаются целиком, иначе обычный список
    const fit = () => {
      root.classList.add('pinned');
      const p = pin.getBoundingClientRect();
      if (head.getBoundingClientRect().top < p.top - 1 || list.getBoundingClientRect().bottom > p.bottom + 1 || board.getBoundingClientRect().height < 90) root.classList.remove('pinned');
    };
    const onScroll = () => {
      if (!root.classList.contains('pinned')) return;
      const r = sec.getBoundingClientRect(), i = clamp(Math.floor((64 - r.top) / (r.height - innerHeight) * 5), 0, 4);
      if (i === idx) return;
      idx = i; items.forEach((li, n) => li.classList.toggle('on', n === i));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { fit(); onScroll(); });
    fit(); onScroll();
    document.fonts && document.fonts.ready.then(() => { fit(); onScroll(); });
  });

  safe(() => {
    const boxes = $$('#week input'), out = $('#count');
    boxes.forEach(b => b.addEventListener('change', () => {
      const n = boxes.filter(x => x.checked).length;
      out.textContent = n === 7 ? 'Неделя пройдена' : `Пока ${n} из 7`;
    }));
  });

  $$('[data-svc]').forEach(b => b.addEventListener('click', () => {
    $('#svc').value = b.dataset.svc;
    $('#form').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  const form = $('#leadForm');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]'), orig = btn.textContent, msg = $('#msg');
    const payload = Object.fromEntries(new FormData(form));
    if (payload._gotcha) return;
    msg.textContent = '';
    if (!payload.name.trim() || !payload.contact.trim()) { msg.textContent = 'Укажите имя и ник в Telegram или телефон.'; return; }
    if (!form.consent.checked) { msg.textContent = 'Отметьте согласие на обработку персональных данных.'; return; }
    payload.phone = payload.contact;
    payload.comment = 'Услуга: ' + payload.service + (payload.comment ? '. ' + payload.comment : '');
    delete payload.consent;
    btn.disabled = true; btn.textContent = 'Отправляем...';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      msg.textContent = 'Заявка отправлена. Отвечу и предложу время.'; form.reset();
    } catch (err) {
      console.warn(err);
      msg.textContent = 'Заявка не ушла. Напишите, пожалуйста, в Telegram: ';
      const a = document.createElement('a'); a.href = TG_LINK; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '@Psychologof_love';
      msg.append(a);
    } finally { clearTimeout(timer); btn.disabled = false; btn.textContent = orig; }
  });
})();
