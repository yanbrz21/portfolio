const ROBLOX_USER_ID = '72538349';

const universeIds = [
  "9277195104",
  "8606799872",
  "7640282930",
  "7089179560",
  "7364907416",
  "8894368318",
  "8837249061",
  "7559569212",
  "9106680644",
  "8220738785",
  "8814191591",
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const siteHeader = document.getElementById('siteHeader');
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelectorAll('.nav-link');

function updateHeader() {
  siteHeader.classList.toggle('scrolled', window.scrollY > 8);
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

function setNavOpen(open) {
  siteHeader.classList.toggle('nav-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
}

navToggle.addEventListener('click', () => {
  setNavOpen(!siteHeader.classList.contains('nav-open'));
});

navLinks.forEach(link => link.addEventListener('click', () => setNavOpen(false)));

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
    });
  });
}, {
  rootMargin: '-40% 0px -55% 0px'
});

document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));

const playerScreen = document.getElementById('playerScreen');
const playerMeta = document.getElementById('playerMeta');
const playerTitle = document.getElementById('playerTitle');
const playerText = document.getElementById('playerText');
const slots = [...document.querySelectorAll('.slot')];

function playIcon() {
  const span = el('span', 'play-button');
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  return span;
}

function playSlot(slot) {
  const { youtube, video } = slot.dataset;

  if (youtube) {
    const iframe = el('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`;
    iframe.title = slot.dataset.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    playerScreen.replaceChildren(iframe);
    return;
  }

  const media = el('video');
  media.src = video;
  media.poster = slot.dataset.poster;
  media.controls = true;
  media.playsInline = true;
  media.setAttribute('aria-label', slot.dataset.title);
  playerScreen.replaceChildren(media);
  media.play().catch(() => {});
}

function selectSlot(slot, autoplay = false) {
  const index = slots.indexOf(slot);

  slots.forEach(s => {
    const active = s === slot;
    s.classList.toggle('is-active', active);
    s.setAttribute('aria-pressed', String(active));
  });

  playerMeta.textContent = `Slot ${index + 1} of ${slots.length}, ${slot.dataset.meta}`;
  playerTitle.textContent = slot.dataset.title;
  playerText.textContent = slot.dataset.text;

  if (autoplay) {
    playSlot(slot);
    return;
  }

  const poster = el('button', 'player-poster');
  poster.type = 'button';
  poster.setAttribute('aria-label', `Play ${slot.dataset.title}`);
  const img = el('img');
  img.src = slot.dataset.poster;
  img.alt = '';
  poster.append(img, playIcon());
  poster.addEventListener('click', () => playSlot(slot));
  playerScreen.replaceChildren(poster);
}

if (slots.length) {
  slots.forEach(slot => slot.addEventListener('click', () => selectSlot(slot, true)));
  selectSlot(slots[0]);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setNavOpen(false);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    const slot = slots[Number(e.key) - 1];
    if (slot && !slot.classList.contains('is-active')) selectSlot(slot);
  });
}

const workGrid = document.getElementById('workGrid');

const compactFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const fullFormat = new Intl.NumberFormat('en');

function cleanName(name) {
  const cleaned = String(name || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || name;
}

async function fetchGames(retries = 2, delay = 400) {
  try {
    const res = await fetch(`/api/games?id=${universeIds.join(',')}`);
    const json = await res.json();
    if (!Array.isArray(json?.data) || json.data.length === 0) throw new Error('No data');
    return json.data;
  } catch (err) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, delay));
      return fetchGames(retries - 1, delay * 2);
    }
    return [];
  }
}

function stat(className, value, label) {
  const wrap = el('span', `game-stat ${className}`);
  wrap.append(el('b', null, value), label);
  return wrap;
}

function createRow(game, index) {
  const row = el('li', 'game');
  const link = el('a');
  link.dataset.tilt = '';
  link.href = game.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const thumb = el('span', 'game-thumb');
  thumb.dataset.tiltTarget = '';
  if (game.image) {
    const img = el('img');
    img.src = game.image;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 320;
    img.height = 180;
    thumb.appendChild(img);
  }

  const title = el('span');
  title.append(el('span', 'game-name', game.name));
  if (game.creator) title.append(el('span', 'game-studio', game.creator));

  const playing = stat('is-playing', fullFormat.format(game.playing), 'playing');
  if (game.playing > 0) playing.classList.add('is-live');

  link.append(
    el('span', 'game-rank', index + 1),
    thumb,
    title,
    stat('is-visits', compactFormat.format(game.visits), 'visits'),
    stat('is-favorites', compactFormat.format(game.favorites), 'favorites'),
    playing
  );
  row.appendChild(link);
  return row;
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const numbers = document.getElementById('numbers');
let numbersSeen = false;
let pendingTotals = null;

function countTo(node, to) {
  const from = Number(node.dataset.value) || 0;
  node.dataset.value = to;

  if (reduceMotion.matches || from === to) {
    node.textContent = fullFormat.format(to);
    return;
  }

  const duration = from === 0 ? 1400 : 600;
  const start = performance.now();

  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = fullFormat.format(Math.round(from + (to - from) * eased));
    if (t < 1 && Number(node.dataset.value) === to) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function showTotals(totals) {
  countTo(document.getElementById('statVisits'), totals.visits);
  countTo(document.getElementById('statFavorites'), totals.favorites);
  countTo(document.getElementById('statPlaying'), totals.playing);
}

if (numbers) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    numbersSeen = true;
    observer.disconnect();
    if (pendingTotals) showTotals(pendingTotals);
  }, { threshold: 0.35 }).observe(numbers);
}

function renderTotals(games) {
  const sum = (key) => games.reduce((total, g) => total + g[key], 0);

  pendingTotals = { visits: sum('visits'), favorites: sum('favorites'), playing: sum('playing') };
  document.getElementById('statGames').textContent = games.length;
  if (numbersSeen) showTotals(pendingTotals);
}

function renderFan(games) {
  const fan = document.getElementById('numberFan');
  if (!fan) return;
  const images = games.filter(g => g.image).slice(0, 3).map(g => {
    const img = el('img');
    img.src = g.image;
    img.alt = '';
    img.width = 320;
    img.height = 180;
    img.decoding = 'async';
    return img;
  });
  fan.replaceChildren(...images);
}

let tilted = null;

function resetTilt(node) {
  if (!node) return;
  node.style.removeProperty('--rx');
  node.style.removeProperty('--ry');
}

document.addEventListener('pointermove', (e) => {
  if (!finePointer.matches || reduceMotion.matches) return;
  const host = e.target.closest?.('[data-tilt]');
  const target = host ? host.querySelector('[data-tilt-target]') || host : null;

  if (target !== tilted) {
    resetTilt(tilted);
    tilted = target;
  }
  if (!host) return;

  const rect = host.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  target.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
  target.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`);
}, { passive: true });

document.documentElement.addEventListener('mouseleave', () => {
  resetTilt(tilted);
  tilted = null;
});

const flow = document.getElementById('flow');
const flowTrack = document.getElementById('flowTrack');
const FLOW_COPIES = 3;
let flowGames = [];
let flowItems = [];
let flowIndex = -1;
let flowTarget = null;
let flowQueued = false;
let flowDrag = null;
let flowDragged = false;
let flowSettle = 0;

function setFlowIndex(index) {
  if (index === flowIndex) return;
  flowIndex = index;
  const n = flowGames.length;
  const real = index % n;
  const game = flowGames[real];

  flowItems.forEach((item, i) => item.setAttribute('aria-current', String(i === index)));
  document.getElementById('flowCount').textContent = `${real + 1} of ${n}`;
  document.getElementById('flowName').textContent = game.name;
  document.getElementById('flowStudio').textContent = game.creator || '';
  document.getElementById('flowVisits').textContent = fullFormat.format(game.visits);
  document.getElementById('flowFavorites').textContent = fullFormat.format(game.favorites);
  document.getElementById('flowPlaying').textContent = fullFormat.format(game.playing);
}

function updateFlow() {
  flowQueued = false;
  const center = flowTrack.scrollLeft + flowTrack.clientWidth / 2;
  const flat = reduceMotion.matches;
  let best = 0;
  let bestDistance = Infinity;

  flowItems.forEach((item, i) => {
    const width = item.offsetWidth;
    const d = (item.offsetLeft + width / 2 - center) / width;
    if (Math.abs(d) < bestDistance) {
      bestDistance = Math.abs(d);
      best = i;
    }
    if (Math.abs(d) > 4) return;
    const c = Math.max(-2.5, Math.min(2.5, d));
    const a = Math.min(Math.abs(c), 2);
    const card = item.firstElementChild;
    card.style.transform = flat
      ? `scale(${(1 - a * 0.1).toFixed(3)})`
      : `perspective(1100px) translateX(${(-c * 4).toFixed(1)}%) rotateY(${(Math.max(-1, Math.min(1, c)) * 40).toFixed(1)}deg) scale(${(1 - a * 0.24).toFixed(3)})`;
    card.style.opacity = (1 - Math.min(Math.abs(c), 2.5) * 0.3).toFixed(2);
    item.style.zIndex = String(20 - Math.round(Math.abs(c) * 4));
  });

  if (best === flowTarget) flowTarget = null;
  setFlowIndex(best);
}

function queueFlow() {
  if (flowQueued) return;
  flowQueued = true;
  requestAnimationFrame(updateFlow);
}

function flowOffset(index) {
  const item = flowItems[index];
  return item.offsetLeft + item.offsetWidth / 2 - flowTrack.clientWidth / 2;
}

function flowTo(index, instant = false) {
  flowTarget = Math.max(0, Math.min(flowItems.length - 1, index));
  flowTrack.scrollTo({
    left: flowOffset(flowTarget),
    behavior: instant || reduceMotion.matches ? 'auto' : 'smooth'
  });
}

function flowStep(delta) {
  const next = (flowTarget ?? flowIndex) + delta;
  flowTo(next);
  return Math.max(0, Math.min(flowItems.length - 1, next));
}

function flowRecenter() {
  if (flowDrag) return;
  flowTarget = null;
  updateFlow();
  const n = flowGames.length;
  if (flowIndex >= n && flowIndex < n * 2) return;
  const shift = flowIndex < n ? n : -n;
  const focused = flowItems.indexOf(document.activeElement);
  flowTrack.scrollLeft += flowOffset(flowIndex + shift) - flowOffset(flowIndex);
  updateFlow();
  if (focused !== -1) flowItems[focused + shift]?.focus({ preventScroll: true });
}

function flowScrolled() {
  queueFlow();
  clearTimeout(flowSettle);
  flowSettle = setTimeout(flowRecenter, 160);
}

function renderFlow(games) {
  if (!flow || !games.length) return;
  const n = games.length;
  flowGames = games;
  flowItems = [];

  for (let copy = 0; copy < FLOW_COPIES; copy++) {
    games.forEach((game) => {
      const i = flowItems.length;
      const item = el('a', 'flow-item');
      item.href = game.url;
      item.target = '_blank';
      item.rel = 'noopener noreferrer';
      item.setAttribute('aria-label', game.name);
      if (copy !== 1) {
        item.tabIndex = -1;
        item.setAttribute('aria-hidden', 'true');
      }
      const card = el('span', 'flow-card');
      if (game.image) {
        const img = el('img');
        img.src = game.image;
        img.alt = '';
        img.width = 768;
        img.height = 432;
        img.draggable = false;
        img.decoding = 'async';
        card.append(img);
      }
      item.append(card);
      item.addEventListener('click', (e) => {
        if (flowDragged || i !== flowIndex) {
          e.preventDefault();
          if (!flowDragged) flowTo(i);
        }
      });
      item.addEventListener('focus', () => {
        if (i !== flowIndex && i !== flowTarget) flowTo(i);
      });
      flowItems.push(item);
    });
  }

  flowTrack.replaceChildren(...flowItems);
  flow.hidden = false;
  flowTrack.scrollLeft = flowOffset(n);
  updateFlow();

  flowTrack.addEventListener('scroll', flowScrolled, { passive: true });
  window.addEventListener('resize', () => {
    flowTrack.scrollLeft = flowOffset(flowIndex);
    queueFlow();
  });
  document.getElementById('flowPrev').addEventListener('click', () => flowStep(-1));
  document.getElementById('flowNext').addEventListener('click', () => flowStep(1));
  flowTrack.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    flowItems[flowStep(e.key === 'ArrowRight' ? 1 : -1)].focus({ preventScroll: true });
  });

  flowTrack.addEventListener('pointerdown', (e) => {
    flowTarget = null;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    flowDrag = { x: e.clientX, left: flowTrack.scrollLeft };
    flowDragged = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!flowDrag) return;
    const dx = e.clientX - flowDrag.x;
    if (!flowDragged && Math.abs(dx) > 5) {
      flowDragged = true;
      flowTrack.classList.add('is-dragging');
    }
    if (flowDragged) flowTrack.scrollLeft = flowDrag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!flowDrag) return;
    flowDrag = null;
    if (!flowDragged) return;
    flowTrack.classList.remove('is-dragging');
    updateFlow();
    flowTo(flowIndex);
    setTimeout(() => { flowDragged = false; }, 0);
  });
}

function initTitle(title) {
  const text = title.textContent.trim();
  const words = text.split(/\s+/).map(word => el('span', 'title-word', word));
  title.replaceChildren();
  words.forEach((w, i) => {
    if (i) title.append(' ');
    title.append(w);
  });

  const lines = [];
  let lineTop = null;
  words.forEach(w => {
    if (w.offsetTop !== lineTop) {
      lineTop = w.offsetTop;
      lines.push([]);
    }
    lines[lines.length - 1].push(w.textContent);
  });

  title.setAttribute('aria-label', text);
  title.replaceChildren(...lines.map((group, i) => {
    const line = el('span', 'title-line');
    line.setAttribute('aria-hidden', 'true');
    const inner = el('span', null, group.join(' '));
    inner.style.setProperty('--n', i);
    line.append(inner);
    return line;
  }));

  const last = title.lastElementChild.firstElementChild;
  last.addEventListener('animationend', () => {
    title.textContent = text;
    title.removeAttribute('aria-label');
  }, { once: true });
  title.classList.add('is-ready');
}

const introTitle = document.querySelector('.intro-title');
if (introTitle) {
  if (reduceMotion.matches) {
    introTitle.classList.add('is-ready');
  } else {
    const fontsReady = document.fonts ? document.fonts.load('700 1em Archivo').then(() => document.fonts.ready) : Promise.resolve();
    fontsReady.catch(() => {}).then(() => initTitle(introTitle));
  }
}

function renderWorkError() {
  const empty = el('li', 'games-empty', "Couldn't load live game data right now. ");
  const link = el('a', null, 'See my games on Roblox');
  link.href = `https://www.roblox.com/users/${ROBLOX_USER_ID}/profile`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  empty.append(link, '.');
  workGrid.replaceChildren(empty);
}

function toGames(data) {
  return data
    .map(g => ({
      name: cleanName(g.name),
      creator: g.creator,
      visits: g.visits || 0,
      favorites: g.favorites || 0,
      playing: g.playing || 0,
      image: g.thumbnail || g.icon,
      url: `https://www.roblox.com/games/${g.rootPlaceId || g.universeId}`
    }))
    .sort((a, b) => b.visits - a.visits);
}

async function refreshTotals() {
  if (document.hidden) return;
  const data = await fetchGames(0);
  if (data.length) renderTotals(toGames(data));
}

async function initWork() {
  const data = await fetchGames();

  if (data.length === 0) {
    renderWorkError();
    return;
  }

  const games = toGames(data);
  renderTotals(games);
  renderFan(games);
  renderFlow(games);
  workGrid.replaceChildren(...games.map(createRow));
  setInterval(refreshTotals, 60000);
}

async function fetchRobloxUser(id) {
  try {
    const res = await fetch(`/api/user?id=${id}`);
    const user = await res.json();

    if (!user || !user.id) return;

    if (user.avatarUrl) {
      const avatarImg = document.getElementById('robloxAvatar');
      avatarImg.onload = () => { avatarImg.hidden = false; };
      avatarImg.src = user.avatarUrl;
    }

    if (user.username) {
      document.getElementById('robloxUsername').textContent = user.username;
    }

    const profileUrl = `https://www.roblox.com/users/${user.id}/profile`;
    document.querySelectorAll('[data-roblox-link]').forEach(link => {
      link.href = profileUrl;
    });
  } catch (err) {
    console.error('Failed to fetch Roblox user:', err);
  }
}

document.getElementById('year').textContent = new Date().getFullYear();

fetchRobloxUser(ROBLOX_USER_ID);
initWork();
