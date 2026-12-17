document.querySelector('#year').textContent = new Date().getFullYear();
const scenes = [...document.querySelectorAll('.scene, #studio')];
const tabs = [...document.querySelectorAll('.tabs a')];
const dock = document.querySelector('.dock');
let current = 0;
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    current = scenes.indexOf(entry.target);
    const studio = current === tabs.length;
    dock.inert = studio;
    document.body.classList.toggle('about', studio);
    document.querySelectorAll('nav a').forEach((a,i) => a.classList.toggle('current', i === Number(studio)));
    tabs.forEach((tab,i) => tab.setAttribute('aria-current', String(i === current)));
    dock.querySelector('strong').textContent = String(current+1).padStart(2,'0');
    scenes.forEach(scene => scene.classList.toggle('visible', scene === entry.target));
  }
}, {rootMargin:'-45% 0px -45% 0px'});
scenes.forEach(scene => observer.observe(scene));
document.querySelectorAll('.gallery').forEach(button => {
  button.onclick = () => button.closest('.scene').querySelector('.gf-shots a').click();
});
document.querySelectorAll('.arrows button').forEach((button,i) => {
  button.onclick = () => scenes[(current + (i ? 1 : -1) + tabs.length) % tabs.length].scrollIntoView();
});
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey) return;
  const direction = {ArrowDown:1,ArrowUp:-1}[e.key];
  if (direction && scenes[current+direction]) {
    e.preventDefault();
    scenes[current+direction].scrollIntoView();
  }
});

(function () {
  const dlg = document.getElementById('lightbox');
  if (!dlg || typeof dlg.showModal !== 'function') return; // links/buttons fall back gracefully
  const media = dlg.querySelector('.lb-media');
  const text = dlg.querySelector('.lb-text');
  const count = dlg.querySelector('.lb-count');
  const prev = dlg.querySelector('.lb-prev');
  const next = dlg.querySelector('.lb-next');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let list = [];
  let idx = 0;
  let opener = null;

  function render(dir) {
    const item = list[idx];
    media.classList.remove('from-next', 'from-prev');
    void media.offsetWidth; // restart the entry animation
    if (dir) media.classList.add(dir > 0 ? 'from-next' : 'from-prev');
    media.replaceChildren();
    let el;
    if (item.video) {
      el = document.createElement('video');
      Object.assign(el, { src: item.video, controls: true, playsInline: true, autoplay: true, preload: 'auto' });
      if (item.poster) el.poster = item.poster;
    } else {
      el = document.createElement('img');
      el.src = item.src;
      el.alt = item.alt;
      el.decoding = 'async';
      // warm the neighbours so arrows feel instant
      [idx - 1, idx + 1].forEach((j) => { const n = list[(j + list.length) % list.length]; if (n && n.src) new Image().src = n.src; });
    }
    media.append(el);
    text.textContent = item.caption || item.alt || '';
    const many = list.length > 1;
    count.textContent = many ? (idx + 1) + ' / ' + list.length : '';
    prev.hidden = next.hidden = !many;
  }

  function open(items, start, from) {
    list = items; idx = start; opener = from.matches("[data-lightbox]") ? from.closest(".scene").querySelector(".gallery") : from;
    render(0);
    dlg.classList.remove('closing');
    dlg.showModal();
  }

  function close() {
    if (!dlg.open) return;
    const finish = () => {
      dlg.classList.remove('closing');
      media.replaceChildren(); // stops any video and frees memory
      dlg.close();
    };
    if (reduce.matches) return finish();
    dlg.classList.add('closing');
    setTimeout(finish, 220);
  }

  function go(d) {
    if (list.length < 2) return;
    idx = (idx + d + list.length) % list.length;
    render(d);
  }

  // galleries
  const groups = {};
  document.querySelectorAll('[data-lightbox]').forEach((a) => {
    const g = a.dataset.lightbox;
    (groups[g] = groups[g] || []).push(a);
  });
  Object.values(groups).forEach((anchors) => {
    const items = anchors.map((a) => ({ src: a.getAttribute('href'), alt: a.querySelector('img')?.alt || '' }));
    anchors.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); open(items, i, a); }));
  });
  // trailers
  document.querySelectorAll('[data-video]').forEach((b) => {
    b.addEventListener('click', () => open([{ video: b.dataset.video, poster: b.querySelector('img')?.currentSrc, caption: b.dataset.caption }], 0, b));
  });

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  dlg.querySelector('.lb-close').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === media || e.target.classList.contains('lb-stage')) close(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); // Esc animates out too
  dlg.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  });

  // swipe on touch screens
  let x0 = null;
  dlg.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  dlg.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });
})();
