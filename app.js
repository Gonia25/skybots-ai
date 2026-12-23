// Round 3: Studio Waveform Scrubber + Hero Quick-Switcher + Now-Playing Dock + Playback Speed + Keyboard Shortcuts
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const toggleBtn = document.querySelector('.nav-toggle');
const mobileMenu = document.getElementById('mobile-menu');
if (toggleBtn && mobileMenu) {
  toggleBtn.addEventListener('click', () => {
    const open = !mobileMenu.hidden;
    mobileMenu.hidden = open;
    toggleBtn.setAttribute('aria-expanded', String(!open));
  });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    mobileMenu.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
  }));
}

const fmt = s => !isFinite(s) ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const playSvg = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><polygon points="4,2 14,8 4,14"/></svg>';
const pauseSvg = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';

const audio = new Audio();
const speeds = [1, 1.25, 1.5];
let speedIdx = 0;
let demos = [];
let currentIdx = -1;
let heroIdx = 0;

function makeWaveBars(seed, count = 42) {
  let bars = '';
  for (let i = 0; i < count; i++) {
    const v = Math.abs(Math.sin((i + 1) * 0.43 + seed * 1.7) * 0.55 + Math.cos((i + 2) * 0.91 + seed * 2.3) * 0.32 + 0.13);
    const h = Math.max(18, Math.min(96, Math.round(v * 92)));
    bars += `<span class="wf-bar" style="height:${h}%" data-bar-i="${i}"></span>`;
  }
  return bars;
}

function renderCard(d, idx, cardClass, playerTheme, showPresenter = false) {
  const presenterHtml = showPresenter && d.presenter ? `
      <figure class="demo-presenter-media">
        <img src="${d.presenter}" alt="Skybots mascot presenting ${d.title}" width="1600" height="900" loading="lazy" decoding="async">
      </figure>` : '';
  const bodyOpen = showPresenter ? '<div class="demo-card-body">' : '';
  const bodyClose = showPresenter ? '</div>' : '';
  return `
    <article class="${cardClass}" data-demo-card="${idx}">
      ${presenterHtml}
      ${bodyOpen}
      <div>
        <div class="demo-card-top">
          <span class="demo-card-badge">${d.badge} · ${d.scenario}</span>
          <span class="live-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        </div>
        <h3 class="demo-card-tagline">${d.tagline}</h3>
        <p class="demo-card-scenario">${d.title}</p>
        <p class="demo-card-desc">${d.description}</p>
      </div>
      <div class="studio-player ${playerTheme}">
        <button class="play-btn-md" type="button" data-play="${idx}" aria-label="Play ${d.title}">${playSvg}</button>
        <div class="waveform-col">
          <div class="waveform-bars" data-wave="${idx}" role="slider" tabindex="0" aria-label="Seek ${d.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
            ${makeWaveBars(idx + 1, 36)}
          </div>
          <div class="player-meta-row">
            <span class="timecode"><span data-cur="${idx}">0:00</span> <span class="sep">/</span> <span data-dur="${idx}">${d.durationLabel}</span></span>
            <button class="speed-pill" type="button" data-speed-toggle aria-label="Playback speed">${speeds[speedIdx]}×</button>
          </div>
        </div>
      </div>
      ${bodyClose}
    </article>
  `;
}

function setHeroTrack(idx) {
  const d = demos[idx];
  if (!d) return;
  heroIdx = idx;
  const stage = document.getElementById('hero-demo-stage');
  if (stage) stage.dataset.demoCard = String(idx);
  const badge = document.getElementById('hero-badge');
  const title = document.getElementById('hero-track-title');
  const sub = document.getElementById('hero-track-sub');
  const playBtn = document.getElementById('hero-play-btn');
  const wave = document.getElementById('hero-wave');
  const cur = document.getElementById('hero-cur');
  const dur = document.getElementById('hero-dur');
  if (badge) badge.textContent = `${d.badge} · ${d.scenario}`;
  if (title) title.textContent = d.title;
  if (sub) sub.textContent = d.description;
  if (playBtn) { playBtn.dataset.play = String(idx); playBtn.setAttribute('aria-label', `Play ${d.title}`); }
  if (wave) { wave.dataset.wave = String(idx); wave.innerHTML = makeWaveBars(idx + 1, 44); }
  if (cur) { cur.dataset.cur = String(idx); cur.textContent = idx === currentIdx ? fmt(audio.currentTime) : '0:00'; }
  if (dur) { dur.dataset.dur = String(idx); dur.textContent = d.durationLabel; }
  document.querySelectorAll('[data-hero-track]').forEach(b => {
    const active = Number(b.dataset.heroTrack) === idx;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  syncUI();
  updateWaveProgress(idx, idx === currentIdx && audio.duration ? audio.currentTime / audio.duration : 0);
}

function updateWaveProgress(idx, ratio) {
  const clamped = Math.max(0, Math.min(1, ratio || 0));
  document.querySelectorAll(`[data-wave="${idx}"]`).forEach(wave => {
    const bars = wave.querySelectorAll('.wf-bar');
    const cutoff = Math.round(clamped * bars.length);
    bars.forEach((b, i) => b.classList.toggle('is-played', i < cutoff));
    wave.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
  });
}

function syncUI() {
  const isPlaying = currentIdx !== -1 && !audio.paused;
  document.querySelectorAll('[data-demo-card]').forEach(card => {
    card.classList.toggle('is-playing', Number(card.dataset.demoCard) === currentIdx && isPlaying);
  });
  document.querySelectorAll('[data-play]').forEach(btn => {
    const playing = Number(btn.dataset.play) === currentIdx && isPlaying;
    btn.innerHTML = playing ? pauseSvg : playSvg;
    btn.setAttribute('aria-pressed', String(playing));
  });
  const dock = document.getElementById('now-playing-dock');
  const dockPlay = document.getElementById('dock-play');
  const dockTitle = document.getElementById('dock-title');
  const dockSub = document.getElementById('dock-sub');
  if (dock && currentIdx !== -1 && demos[currentIdx]) {
    dock.hidden = false;
    if (dockPlay) dockPlay.innerHTML = isPlaying ? pauseSvg : playSvg;
    if (dockTitle) dockTitle.textContent = demos[currentIdx].title;
    if (dockSub) dockSub.textContent = `${demos[currentIdx].scenario} · ${fmt(audio.currentTime)} / ${demos[currentIdx].durationLabel}`;
  }
}

function playTrack(idx, autoPlay = true) {
  if (!demos[idx]) return;
  if (currentIdx !== idx) {
    if (currentIdx !== -1) updateWaveProgress(currentIdx, 0);
    currentIdx = idx;
    audio.src = demos[idx].url;
    audio.playbackRate = speeds[speedIdx];
    audio.currentTime = 0;
  }
  if (autoPlay) {
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }
  syncUI();
}

function seekByRatio(idx, ratio) {
  if (!demos[idx]) return;
  const clamped = Math.max(0, Math.min(1, ratio));
  if (currentIdx !== idx) {
    currentIdx = idx;
    audio.src = demos[idx].url;
    audio.playbackRate = speeds[speedIdx];
  }
  const dur = isFinite(audio.duration) ? audio.duration : demos[idx].duration;
  if (dur > 0) {
    audio.currentTime = clamped * dur;
    updateWaveProgress(idx, clamped);
    document.querySelectorAll(`[data-cur="${idx}"]`).forEach(el => { el.textContent = fmt(audio.currentTime); });
  }
  syncUI();
}

fetch('data/audios.json')
  .then(r => r.json())
  .then(list => {
    demos = list;
    const heroWave = document.getElementById('hero-wave');
    if (heroWave) heroWave.innerHTML = makeWaveBars(1, 44);
    const spotWave = document.getElementById('spotlight-wave');
    if (spotWave) spotWave.innerHTML = makeWaveBars(2, 42);
    const featEl = document.getElementById('featured-demo-grid');
    const scenEl = document.getElementById('scenario-demo-grid');
    if (featEl) featEl.innerHTML = demos.slice(0, 3).map((d, i) => renderCard(d, i, 'demo-showcase-card', 'light-player', true)).join('');
    if (scenEl) scenEl.innerHTML = demos.slice(3).map((d, i) => renderCard(d, i + 3, 'scenario-card', 'dark-player')).join('');
  });

document.addEventListener('click', e => {
  const switchBtn = e.target.closest('[data-hero-track]');
  if (switchBtn) {
    const idx = Number(switchBtn.dataset.heroTrack);
    setHeroTrack(idx);
    if (currentIdx !== -1 && !audio.paused) playTrack(idx, true);
    return;
  }
  const playBtn = e.target.closest('[data-play]');
  if (playBtn) {
    playTrack(Number(playBtn.dataset.play), true);
    return;
  }
  const quickBtn = e.target.closest('[data-quick-play]');
  if (quickBtn) {
    const idx = Number(quickBtn.dataset.quickPlay);
    playTrack(idx, true);
    return;
  }
  const speedBtn = e.target.closest('[data-speed-toggle]');
  if (speedBtn) {
    speedIdx = (speedIdx + 1) % speeds.length;
    audio.playbackRate = speeds[speedIdx];
    document.querySelectorAll('[data-speed-toggle]').forEach(b => { b.textContent = `${speeds[speedIdx]}×`; });
    return;
  }
  const wave = e.target.closest('[data-wave]');
  if (wave) {
    const rect = wave.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    seekByRatio(Number(wave.dataset.wave), ratio);
    if (audio.paused) audio.play().catch(() => {});
    return;
  }
  if (e.target.closest('#dock-play') && currentIdx !== -1) {
    playTrack(currentIdx, true);
  } else if (e.target.closest('#dock-prev') && demos.length) {
    playTrack((currentIdx - 1 + demos.length) % demos.length, true);
  } else if (e.target.closest('#dock-next') && demos.length) {
    playTrack((currentIdx + 1) % demos.length, true);
  } else if (e.target.closest('#dock-close')) {
    audio.pause();
    const dock = document.getElementById('now-playing-dock');
    if (dock) dock.hidden = true;
    syncUI();
  } else if (e.target.closest('#dock-progress-wrap') && currentIdx !== -1) {
    const wrap = document.getElementById('dock-progress-wrap');
    const rect = wrap.getBoundingClientRect();
    seekByRatio(currentIdx, (e.clientX - rect.left) / rect.width);
  }
});

document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.code === 'Space' && currentIdx !== -1) {
    e.preventDefault();
    playTrack(currentIdx, true);
  } else if (e.code === 'ArrowRight' && currentIdx !== -1 && isFinite(audio.duration)) {
    audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
  } else if (e.code === 'ArrowLeft' && currentIdx !== -1 && isFinite(audio.duration)) {
    audio.currentTime = Math.max(0, audio.currentTime - 10);
  }
});

audio.addEventListener('timeupdate', () => {
  if (currentIdx === -1) return;
  const dur = isFinite(audio.duration) ? audio.duration : (demos[currentIdx]?.duration || 0);
  const ratio = dur > 0 ? audio.currentTime / dur : 0;
  updateWaveProgress(currentIdx, ratio);
  document.querySelectorAll(`[data-cur="${currentIdx}"]`).forEach(el => { el.textContent = fmt(audio.currentTime); });
  const fill = document.getElementById('dock-progress-fill');
  if (fill) fill.style.width = `${(ratio * 100).toFixed(2)}%`;
  const dockSub = document.getElementById('dock-sub');
  if (dockSub && demos[currentIdx]) {
    dockSub.textContent = `${demos[currentIdx].scenario} · ${fmt(audio.currentTime)} / ${demos[currentIdx].durationLabel}`;
  }
});

audio.addEventListener('ended', syncUI);
audio.addEventListener('pause', syncUI);
audio.addEventListener('play', syncUI);

// Round 5: Interactive Plan Selector Wiring
function setSelectedPlan(planName) {
  const input = document.getElementById('selected-plan-input');
  if (input) input.value = planName;
  document.querySelectorAll('[data-plan-choice]').forEach(btn => {
    const active = btn.dataset.planChoice === planName;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-checked', String(active));
  });
}
document.addEventListener('click', e => {
  const planTrigger = e.target.closest('[data-select-plan]');
  if (planTrigger) {
    setSelectedPlan(planTrigger.dataset.selectPlan);
  }
  const pill = e.target.closest('[data-plan-choice]');
  if (pill) {
    setSelectedPlan(pill.dataset.planChoice);
  }
});

// Round 6: Restrained Scroll-Reveal Choreography & Local Nav Scrollspy
const revealEls = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.08 });
  revealEls.forEach(el => revealObs.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('is-visible'));
}

const spyLinks = [...document.querySelectorAll('[data-spy]')];
const spySections = spyLinks.map(a => document.getElementById(a.dataset.spy)).filter(Boolean);
if ('IntersectionObserver' in window && spySections.length) {
  const spyObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        spyLinks.forEach(a => a.classList.toggle('is-current', a.dataset.spy === id));
      }
    });
  }, { rootMargin: '-30% 0px -55% 0px', threshold: 0.01 });
  spySections.forEach(sec => spyObs.observe(sec));
}

// Round 7: Contact Form Validation + Legal Modal Sheets
const contactForm = document.getElementById('contact-form');
const formFeedback = document.getElementById('form-feedback');
if (contactForm && formFeedback) {
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/skybotsai@gmail.com';
  const submitBtn = contactForm.querySelector('button[type="submit"]');
  const submitLabel = submitBtn ? submitBtn.textContent : 'Request a callback';
  const showFeedback = (kind, text) => {
    formFeedback.hidden = false;
    formFeedback.className = 'form-feedback ' + (kind === 'success' ? 'is-success' : 'is-error');
    formFeedback.textContent = text;
  };
  contactForm.addEventListener('submit', async ev => {
    ev.preventDefault();
    const val = n => (contactForm.elements.namedItem(n)?.value || '').trim();
    const name = val('name');
    const email = val('email');
    const phone = val('phone');
    const business = val('business');
    const message = val('message');
    const plan = val('plan') || 'Growth';
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFeedback('error', 'Please enter your name and a valid email address.');
      return;
    }
    if (val('_honey')) return; // honeypot tripped: silently ignore bots
    const payload = {
      name, email, phone, business, plan, message,
      _subject: 'New Skybots website inquiry',
      _template: 'table',
      _captcha: 'false',
      _honey: val('_honey')
    };
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      });
      let data = null;
      try { data = await res.json(); } catch (_) {}
      const ok = res.ok && (!data || String(data.success) !== 'false');
      if (!ok) throw new Error('FormSubmit responded ' + res.status);
      showFeedback('success', `Thanks, ${name}. Your ${plan} inquiry was sent. We’ll be in touch soon.`);
      contactForm.reset();
      setSelectedPlan(plan);
    } catch (err) {
      showFeedback('error', 'Sorry, your message couldn’t be sent right now. Please try again in a moment, or email skybotsai@gmail.com.');
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitLabel; }
    }
  });
}

let lastFocused = null;
function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach(m => { m.hidden = true; });
  if (lastFocused) { lastFocused.focus(); lastFocused = null; }
}
document.addEventListener('click', e => {
  const opener = e.target.closest('[data-modal-open]');
  if (opener) {
    lastFocused = opener;
    const modal = document.getElementById(opener.dataset.modalOpen);
    if (modal) {
      modal.hidden = false;
      modal.querySelector('.modal-close')?.focus();
    }
    return;
  }
  if (e.target.closest('[data-modal-close]') || e.target.classList.contains('modal-backdrop')) {
    closeAllModals();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAllModals();
});

// Round 9: Full-Screen Mobile Drawer Scroll Lock + Mobile Accordion Footer Init
if (toggleBtn && mobileMenu) {
  const closeDrawer = () => {
    mobileMenu.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  };
  toggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('menu-open', !mobileMenu.hidden);
  });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mobileMenu.hidden) closeDrawer(); });
}

function syncFooterAccordions() {
  const isMobile = window.innerWidth <= 720;
  document.querySelectorAll('.footer-col').forEach(col => {
    if (isMobile) col.removeAttribute('open');
    else col.setAttribute('open', '');
  });
}
syncFooterAccordions();
window.addEventListener('resize', syncFooterAccordions);

// Round 10: Screen-Reader Live Announcements & Focused Waveform Keyboard Scrubbing
const announcer = document.getElementById('audio-announcer');
function announce(msg) {
  if (announcer) announcer.textContent = msg;
}
audio.addEventListener('play', () => {
  if (demos[currentIdx]) announce(`Playing ${demos[currentIdx].title}`);
});
audio.addEventListener('pause', () => {
  if (demos[currentIdx] && audio.currentTime > 0 && !audio.ended) announce(`Paused ${demos[currentIdx].title}`);
});

document.addEventListener('keydown', e => {
  const wave = document.activeElement?.closest?.('[data-wave]');
  if (!wave) return;
  const idx = Number(wave.dataset.wave);
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    playTrack(idx, true);
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const dur = isFinite(audio.duration) && currentIdx === idx ? audio.duration : (demos[idx]?.duration || 0);
    if (!dur) return;
    const cur = currentIdx === idx ? audio.currentTime : 0;
    const next = Math.max(0, Math.min(dur, cur + (e.key === 'ArrowRight' ? 10 : -10)));
    seekByRatio(idx, next / dur);
  }
});
