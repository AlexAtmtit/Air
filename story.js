const root = document.documentElement;
const masthead = document.querySelector('.masthead');
const chapters = Array.from(document.querySelectorAll('.chapter'));
const navigation = Array.from(masthead.querySelectorAll('nav a'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.querySelector('meta[name="theme-color"]');

let frames = [];
let frameRequested = false;
let layoutChanged = true;
let scrollRange = 0;
let toneThreshold = 0;
let currentChapter;
let currentTone;

function renderStory() {
  frameRequested = false;
  const scroll = window.scrollY;
  const viewportHeight = window.innerHeight;
  const motion = !reducedMotion.matches;

  if (layoutChanged) {
    toneThreshold = masthead.offsetHeight / 2;
    scrollRange = root.scrollHeight - viewportHeight;
    frames = chapters.map(chapter => ({
      chapter,
      top: chapter.getBoundingClientRect().top + scroll,
      height: chapter.querySelector('.stage').offsetHeight,
    }));
    layoutChanged = false;
  }

  let active = frames[0].chapter;
  let tone = frames[0].chapter.dataset.tone;

  for (const { chapter, top, height } of frames) {
    const relative = (top - scroll) / viewportHeight;
    if (relative <= 0.47) active = chapter;
    if (top - scroll <= toneThreshold) tone = chapter.dataset.tone;
    if (!motion || relative > 1.05 || top + height + viewportHeight * 0.4 < scroll) continue;

    const entering = Math.max(0, Math.min(1, relative));
    const leaving = Math.max(0, Math.min(1, -relative));
    const travel = entering * 4.2 - leaving * 4.5;
    const distance = Math.min(1, entering / 0.62);
    chapter.style.setProperty('--camera-y', travel.toFixed(2) + '%');
    chapter.style.setProperty('--camera-scale', (1.055 + entering * 0.04 + leaving * 0.043).toFixed(3));
    chapter.style.setProperty('--copy-y', (distance * 31 - leaving * 19).toFixed(1) + 'px');
    chapter.style.setProperty('--copy-opacity', (1 - distance * 0.26).toFixed(3));
  }

  if (active !== currentChapter) {
    currentChapter = active;
    for (const link of navigation) {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  if (tone !== currentTone) {
    currentTone = tone;
    masthead.dataset.tone = tone;
    theme.content = tone === 'light' ? '#dfcfb4' : '#172125';
  }

  masthead.style.setProperty('--read', scrollRange > 0 ? Math.min(1, scroll / scrollRange) : 0);
}

function requestFrame() {
  if (frameRequested) return;
  frameRequested = true;
  window.requestAnimationFrame(renderStory);
}

function requestLayout() {
  layoutChanged = true;
  requestFrame();
}

function setMotion() {
  root.classList.toggle('has-motion', !reducedMotion.matches);
  requestLayout();
}

window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', requestLayout, { passive: true });
window.addEventListener('pageshow', requestLayout);
reducedMotion.addEventListener('change', setMotion);

document.querySelector('.story').addEventListener('focusin', ({ target }) => {
  const chapter = target.closest('.chapter');
  if (!chapter || !target.matches(':focus-visible')) return;

  window.requestAnimationFrame(() => {
    if (document.activeElement !== target) return;
    const bounds = target.getBoundingClientRect();
    const exposed = bounds.top > masthead.offsetHeight && bounds.bottom < window.innerHeight
      && target.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
    if (exposed) return;

    const stage = chapter.querySelector('.stage');
    const destination = stage.offsetHeight <= window.innerHeight ? chapter : target;
    destination.scrollIntoView({ block: destination === chapter ? 'start' : 'center', behavior: 'instant' });
  });
});

if ('ResizeObserver' in window) {
  const sizeObserver = new ResizeObserver(requestLayout);
  chapters.forEach(chapter => sizeObserver.observe(chapter.querySelector('.stage')));
}

const detailToggle = document.querySelector('.detail-toggle');
const detailImage = document.querySelector('#detail-image');
const vessel = document.querySelector('#vessel');
const vesselImage = vessel.querySelector('.vessel-image');
detailToggle.hidden = false;
vessel.dataset.detail = 'false';

detailToggle.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') vessel.dataset.preview = 'true';
});

detailToggle.addEventListener('pointerleave', () => {
  delete vessel.dataset.preview;
});

detailToggle.addEventListener('click', () => {
  const opened = detailToggle.getAttribute('aria-pressed') !== 'true';
  detailToggle.setAttribute('aria-pressed', String(opened));
  detailImage.setAttribute('aria-hidden', String(!opened));
  vesselImage.setAttribute('aria-hidden', String(opened));
  vessel.dataset.detail = String(opened);
  delete vessel.dataset.preview;
});

setMotion();
