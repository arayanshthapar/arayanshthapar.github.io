const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
const header = document.querySelector('.site-header');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  menu.querySelector('span').textContent = '＋';
  nav.classList.remove('open');
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  menu.querySelector('span').textContent = open ? '−' : '＋';
  nav.classList.toggle('open', open);
});
nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
const desktop = matchMedia('(min-width: 701px)');
desktop.addEventListener('change', event => { if (event.matches) closeMenu(); });
function updateHeader() { header.classList.toggle('scrolled', scrollY > 40); }
addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

// the songs are his own files, some mp3 and some m4a
const file = song => '../songs/' + song + (song === 'afterglow' || song === 'lapata' ? '.m4a' : '.mp3');
const dialog = document.querySelector('#video-dialog');
const frame = document.querySelector('#video-frame');
let lastVideo;
let previousOverflow;
document.querySelectorAll('[data-video]').forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
  event.preventDefault();
  lastVideo = link;
  document.querySelector('#video-title').textContent = link.dataset.title;
  document.querySelector('.video-fallback').hidden = false;
  document.querySelector('#youtube-fallback').href = link.href;
  const iframe = document.createElement('iframe');
  iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(link.dataset.video) + '?autoplay=1&rel=0&playsinline=1' + (link.dataset.playlist ? '&list=' + encodeURIComponent(link.dataset.playlist) : '');
  iframe.title = link.dataset.title;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.replaceChildren(iframe);
  previousOverflow = document.body.style.overflow;
  dialog.showModal();
  document.body.style.overflow = 'hidden';
}));
// my songs play from their own files, so everyone hears them in full
document.querySelectorAll('[data-song]').forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
  event.preventDefault();
  lastVideo = link;
  const queue = [link.dataset.song, ...(link.dataset.queue ? link.dataset.queue.split(',') : [])];
  const title = document.querySelector('#video-title');
  document.querySelector('.video-fallback').hidden = true;
  const box = document.createElement('div');
  box.className = 'own-song';
  const cover = document.createElement('img');
  cover.src = (link.querySelector('img') || document.querySelector('.album-art-link img')).src;
  cover.alt = '';
  const audio = document.createElement('audio');
  audio.controls = true;
  let whole = '';
  const load = async () => { // where the host can't send part of a file, Safari needs the whole song first
    if (whole) return;
    try { whole = URL.createObjectURL(await (await fetch(file(queue[0]))).blob()); audio.src = whole; await audio.play(); } catch (error) { /* the controls are still there to try again */ }
  };
  const start = () => {
    whole = '';
    title.textContent = document.querySelector('[data-song="' + queue[0] + '"]').dataset.title;
    audio.src = file(queue[0]);
    audio.play().catch(() => {});
  };
  audio.addEventListener('error', load);
  audio.addEventListener('ended', () => { if (queue.length > 1) { queue.shift(); start(); } });
  box.append(cover, audio);
  frame.replaceChildren(box);
  previousOverflow = document.body.style.overflow;
  dialog.showModal();
  document.body.style.overflow = 'hidden';
  start();
}));
dialog.addEventListener('close', () => {
  frame.replaceChildren();
  document.body.style.overflow = previousOverflow || '';
  lastVideo?.focus();
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.06 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  document.documentElement.classList.add('motion');
}
