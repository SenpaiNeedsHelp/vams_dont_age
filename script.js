const revealBlocks = document.querySelectorAll('.reveal');
const summonBtn = document.getElementById('summonBtn');
const bgmAudio = document.getElementById('bgmAudio');
const screamAudio = document.getElementById('screamAudio');
const letterSeal = document.getElementById('letterSeal');
const letterPaper = document.getElementById('letterPaper');
const letterSection = document.getElementById('letterSection');
const emberField = document.getElementById('emberField');
let isLetterOpen = false;
let bgmRestoreTimeout;

let audioCtx;
let masterGain;
let sfxGain;

const isSmallScreen = () => window.matchMedia('(max-width: 640px)').matches;
const scaledBurst = (intensity) => (isSmallScreen() ? Math.max(4, Math.round(intensity * 0.58)) : intensity);

const revealOnScroll = () => {
  const triggerPoint = window.innerHeight * 0.88;
  revealBlocks.forEach((block) => {
    const top = block.getBoundingClientRect().top;
    if (top < triggerPoint) {
      block.classList.add('on');
    }
  });
};

window.addEventListener('scroll', revealOnScroll, { passive: true });
window.addEventListener('load', () => {
  revealOnScroll();
  tryStartBgm();
});

function ensureAudio() {
  if (audioCtx) {
    return;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return;
  }

  audioCtx = new AudioCtx();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0001;
  masterGain.connect(audioCtx.destination);

  sfxGain = audioCtx.createGain();
  sfxGain.gain.value = 0.65;
  sfxGain.connect(masterGain);
}

function playTone({
  frequency,
  start,
  duration,
  type,
  gain,
  endFrequency,
  bus
}) {
  if (!audioCtx || !bus) {
    return;
  }

  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency && endFrequency !== frequency) {
    osc.frequency.linearRampToValueAtTime(endFrequency, start + duration);
  }

  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(amp);
  amp.connect(bus);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function tryStartBgm() {
  if (!bgmAudio) {
    return;
  }

  bgmAudio.volume = 0.45;
  const playPromise = bgmAudio.play();
  if (playPromise) {
    playPromise.catch(() => {
      // Autoplay can be blocked until a user gesture.
    });
  }
}

async function unlockAudioOnInteraction() {
  ensureAudio();
  if (!audioCtx) {
    return;
  }

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  if (masterGain) {
    masterGain.gain.value = 0.95;
  }

  tryStartBgm();
}

function playSummonSfx() {
  if (screamAudio) {
    screamAudio.currentTime = 0;
    screamAudio.volume = isSmallScreen() ? 0.62 : 0.75;
    const screamPromise = screamAudio.play();
    if (screamPromise) {
      screamPromise.catch(() => {
        // Ignore play interruptions.
      });
    }

    if (bgmAudio) {
      bgmAudio.volume = 0.22;
      clearTimeout(bgmRestoreTimeout);
      bgmRestoreTimeout = setTimeout(() => {
        bgmAudio.volume = 0.45;
      }, 1700);
    }
  }

  if (!audioCtx || !sfxGain) {
    return;
  }

  const now = audioCtx.currentTime + 0.01;
  playTone({
    frequency: 130,
    start: now,
    duration: 0.19,
    type: 'sawtooth',
    gain: 0.1,
    endFrequency: 210,
    bus: sfxGain
  });
  playTone({
    frequency: 180,
    start: now + 0.08,
    duration: 0.2,
    type: 'triangle',
    gain: 0.08,
    endFrequency: 120,
    bus: sfxGain
  });
}

function playBurnSfx() {
  if (!audioCtx || !sfxGain) {
    return;
  }

  const now = audioCtx.currentTime + 0.01;
  for (let i = 0; i < 7; i += 1) {
    const start = now + i * 0.045;
    const freq = 360 + Math.random() * 620;
    playTone({
      frequency: freq,
      start,
      duration: 0.07,
      type: 'square',
      gain: 0.055,
      endFrequency: freq * 0.6,
      bus: sfxGain
    });
  }

  playTone({
    frequency: 120,
    start: now,
    duration: 0.5,
    type: 'triangle',
    gain: 0.1,
    endFrequency: 95,
    bus: sfxGain
  });
}

function spawnEmberBurst(intensity = 28) {
  for (let i = 0; i < intensity; i += 1) {
    const ember = document.createElement('span');
    ember.className = 'ember';

    const left = Math.random() * 100;
    const duration = 2.7 + Math.random() * 2.8;
    const delay = Math.random() * 0.35;
    const xShift = `${Math.round((Math.random() - 0.5) * 120)}px`;

    ember.style.left = `${left}vw`;
    ember.style.bottom = `${Math.random() * 18 - 6}vh`;
    ember.style.animationDuration = `${duration}s`;
    ember.style.animationDelay = `${delay}s`;
    ember.style.setProperty('--xShift', xShift);

    emberField.appendChild(ember);
    setTimeout(() => ember.remove(), (duration + delay) * 1000 + 120);
  }
}

summonBtn.addEventListener('click', () => {
  unlockAudioOnInteraction();
  document.body.classList.add('intense');
  spawnEmberBurst(scaledBurst(48));
  playSummonSfx();

  setTimeout(() => {
    document.body.classList.remove('intense');
  }, 700);
});

function openSealedLetter() {
  if (isLetterOpen || !letterSeal) {
    return;
  }

  unlockAudioOnInteraction();
  isLetterOpen = true;
  letterSeal.classList.add('burning');
  spawnEmberBurst(scaledBurst(34));
  playBurnSfx();

  setTimeout(() => {
    letterSection.classList.add('unsealed');
    letterPaper.classList.add('open');
    letterSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    spawnEmberBurst(scaledBurst(20));
  }, 750);
}

if (letterSeal) {
  letterSeal.addEventListener('click', openSealedLetter);
  letterSeal.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openSealedLetter();
    }
  });
}

['click', 'touchstart', 'keydown'].forEach((eventName) => {
  window.addEventListener(eventName, unlockAudioOnInteraction, { once: true, passive: true });
});

setInterval(() => spawnEmberBurst(scaledBurst(7)), isSmallScreen() ? 2600 : 2000);
