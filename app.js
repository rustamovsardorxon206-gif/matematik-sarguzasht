/* ===== Sinflar va medallar konfiguratsiyasi ===== */
const GRADES = [
  { id: 1, label: '1-sinf', age: '6–7 yosh', c1: '#ff6b4a', c2: '#ff9f1c', icon: '🐣', time: 20 },
  { id: 2, label: '2-sinf', age: '7–8 yosh', c1: '#10b981', c2: '#84cc16', icon: '🐥', time: 22 },
  { id: 3, label: '3-sinf', age: '8–9 yosh', c1: '#0ea5e9', c2: '#4f46e5', icon: '🦉', time: 25 },
  { id: 4, label: '4-sinf', age: '9–10 yosh', c1: '#8b5cf6', c2: '#d946ef', icon: '🦊', time: 28 },
  { id: 5, label: '5-sinf', age: '10–11 yosh', c1: '#f43f5e', c2: '#f59e0b', icon: '🦁', time: 30 },
];

const AVATARS = ['🚀', '🦁', '🦊', '🦉', '🐼', '🦄', '🤖', '🐱'];
const DIFF_LABELS = { 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' };
const DAILY_TARGET = 20;
const STORAGE_KEY = 'math_adventure_v2';

const BADGE_DEFS = [
  { id: 'first_game', ico: '🌱', title: 'Ilk qadam', desc: 'Birinchi o‘yinni yakunlash' },
  { id: 'streak_5', ico: '🔥', title: 'Olovli seriya', desc: 'Ketma-ket 5 ta to‘g‘ri javob' },
  { id: 'perfect_100', ico: '🎯', title: 'Mergan aql', desc: 'Raundni 100% aniqlik bilan tugatish' },
  { id: 'fast_mind', ico: '⚡', title: 'Chaqqon hisobchi', desc: 'O‘rtacha 6 soniyadan tez (70%+ aniqlik)' },
  { id: 'stars_50', ico: '⭐', title: 'Yulduzlar ustasi', desc: 'Jami 50 ta yulduz to‘plash' },
  { id: 'stars_100', ico: '👑', title: 'Matematika qiroli', desc: 'Jami 100 ta yulduz to‘plash' },
];

/* ===== Yordamchi funksiyalar ===== */
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = arr => arr[rnd(0, arr.length - 1)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function formatSchool(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d+$/.test(s)) return `${s}-maktab`;
  return s;
}
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ===== LocalStorage holati ===== */
function loadProgress() {
  const defaults = {
    stars: 0,
    sound: true,
    solved: { 1: [], 2: [], 3: [], 4: [], 5: [] },
    profile: null,
    badges: [],
    leaderboard: [],
    daily: { date: todayKey(), count: 0 }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const daily = p.daily && p.daily.date === todayKey()
        ? p.daily
        : { date: todayKey(), count: 0 };
      return {
        stars: Number(p.stars) || 0,
        sound: p.sound !== false,
        solved: p.solved || { 1: [], 2: [], 3: [], 4: [], 5: [] },
        profile: p.profile || null,
        badges: Array.isArray(p.badges) ? p.badges : [],
        leaderboard: Array.isArray(p.leaderboard) ? p.leaderboard : [],
        daily
      };
    }
  } catch (e) {}
  return defaults;
}
let progress = loadProgress();
function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {}
}

/* ===== Sinf bazasini dinamik (lazy) yuklash ===== */
window.__MATH_BANK = window.__MATH_BANK || {};
const loadingPromises = {};

function loadGradeBank(gradeId) {
  if (window.__MATH_BANK[gradeId]) {
    return Promise.resolve(window.__MATH_BANK[gradeId]);
  }
  if (loadingPromises[gradeId]) {
    return loadingPromises[gradeId];
  }
  loadingPromises[gradeId] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `data/grade-${gradeId}.js`;
    s.onload = () => {
      if (window.__MATH_BANK[gradeId]) resolve(window.__MATH_BANK[gradeId]);
      else reject(new Error('Ma’lumot yuklanmadi'));
    };
    s.onerror = () => reject(new Error('Fayl topilmadi'));
    document.head.appendChild(s);
  });
  return loadingPromises[gradeId];
}

/* ===== Aqlli chalg‘ituvchi javoblar generatori ===== */
function buildChoices(correctStr) {
  const ans = String(correctStr).trim();
  if (ans === '<' || ans === '>' || ans === '=') {
    return shuffle(['<', '>', '=']);
  }
  if (/^\d+\/\d+$/.test(ans)) {
    const [n, d] = ans.split('/').map(Number);
    const set = new Set([ans]);
    const candidates = [
      `${n + 1}/${d}`,
      `${Math.max(1, n - 1)}/${d}`,
      `${n}/${d + 1}`,
      `${n}/${Math.max(2, d - 1)}`,
      `${n + 2}/${d}`,
      `${d}/${n === 0 ? 1 : n}`,
      `${n + 1}/${d + 2}`
    ];
    for (const c of shuffle(candidates)) {
      if (set.size >= 4) break;
      const [cn, cd] = c.split('/').map(Number);
      if (cn !== cd && cn > 0 && cd > 1) set.add(c);
    }
    let k = 1;
    while (set.size < 4) {
      set.add(`${n + k}/${d + k + 1}`);
      k++;
    }
    return shuffle([...set]);
  }
  if (/^-?\d+\.\d+$/.test(ans)) {
    const val = parseFloat(ans);
    const set = new Set([ans]);
    const deltas = [-10, -2, -1, -0.5, -0.2, -0.1, 0.1, 0.2, 0.5, 1, 2, 10];
    let guard = 0;
    while (set.size < 4 && guard < 100) {
      guard++;
      const cand = +(val + pick(deltas)).toFixed(1);
      if (cand >= 0 && !Number.isInteger(cand)) {
        set.add(cand.toFixed(1));
      }
    }
    let step = 0.3;
    while (set.size < 4) {
      set.add((val + step).toFixed(1));
      step += 0.3;
    }
    return shuffle([...set]);
  }
  const num = Number(ans);
  if (!Number.isNaN(num)) {
    const set = new Set([num]);
    const abs = Math.abs(num);
    const stepBase = abs < 15 ? 1 : abs < 60 ? 2 : abs < 300 ? 5 : abs < 2000 ? 10 : 100;
    const nearby = [
      num + 1, num - 1, num + 2, num - 2,
      num + 10, num - 10, num + stepBase, num - stepBase,
      num + stepBase * 2, num - stepBase * 2, num + 100, num - 100
    ];
    for (const cand of shuffle(nearby)) {
      if (set.size >= 4) break;
      if (cand >= 0 && cand !== num) set.add(cand);
    }
    let f = 1;
    while (set.size < 4) {
      set.add(num + f * Math.max(1, stepBase));
      f++;
    }
    return shuffle([...set].map(String));
  }
  return [ans];
}

/* ===== Ovoz effektlari ===== */
let audioCtx;
function playTone(type) {
  if (!progress.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'good') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'bad') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.24);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.value = freq;
        o.connect(g);
        g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0.13, now + idx * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
        o.start(now + idx * 0.1);
        o.stop(now + idx * 0.1 + 0.35);
      });
    }
  } catch (e) {}
}

/* ===== Ekranlar va mobil Orqaga / Surish (History API) boshqaruvi ===== */
const screens = {
  profile: document.getElementById('screen-profile'),
  start: document.getElementById('screen-start'),
  game: document.getElementById('screen-game'),
  end: document.getElementById('screen-end'),
};

const ROUTE_HASH = {
  profile: '#profil',
  start: '#bosh-sahifa',
  game: '#oyin',
  end: '#natija',
  modalBadges: '#yutuqlar',
  modalLeaderboard: '#reyting',
};

let currentScreen = 'start';
let activeModalId = null;
let isEditingProfile = false;
let historyDepth = 0;

function showScreen(name) {
  currentScreen = name;
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

function hideAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach(el => {
    el.hidden = true;
  });
  activeModalId = null;
}

function pushAppHistory(stateObj, hashKey) {
  try {
    history.pushState({ appNav: true, ...stateObj }, '', ROUTE_HASH[hashKey] || '');
    historyDepth++;
  } catch (e) {}
}

function replaceAppHistory(stateObj, hashKey) {
  try {
    history.replaceState({ appNav: true, ...stateObj }, '', ROUTE_HASH[hashKey] || '');
  } catch (e) {}
}

function goBackToStart() {
  clearInterval(timerInterval);
  clearTimeout(advanceTimeout);
  hideAllModals();
  if (historyDepth > 0 && history.state && history.state.appNav) {
    history.back();
  } else {
    renderStartStats();
    showScreen('start');
    replaceAppHistory({ view: 'start', modal: null }, 'start');
  }
}

window.addEventListener('popstate', e => {
  if (historyDepth > 0) historyDepth--;
  const st = e.state;

  // Agar modal ochiq bo‘lgan bo‘lsa, avval faqat modalni yopamiz
  if (activeModalId && (!st || !st.modal)) {
    hideAllModals();
    if (st && st.view && screens[st.view] && st.view !== currentScreen) {
      if (st.view === 'start') {
        clearInterval(timerInterval);
        clearTimeout(advanceTimeout);
        renderStartStats();
      }
      showScreen(st.view);
    }
    return;
  }

  // O‘yin, natija yoki profil tahrirlash oynasidan orqaga bosilganda bosh menyuga qaytish
  if (currentScreen === 'game' || currentScreen === 'end' || (currentScreen === 'profile' && isEditingProfile)) {
    clearInterval(timerInterval);
    clearTimeout(advanceTimeout);
    hideAllModals();
    isEditingProfile = false;
    renderStartStats();
    showScreen('start');
    return;
  }

  // Agar oldinga bosib modalga o‘tilgan bo‘lsa
  if (st && st.modal) {
    if (st.modal === 'modalBadges') renderBadgesModal(true);
    else if (st.modal === 'modalLeaderboard') renderLeaderboardModal(true);
    return;
  }

  // Boshqa holatlarda bosh sahifani ko‘rsatish
  if (progress.profile) {
    hideAllModals();
    renderStartStats();
    showScreen('start');
  }
});

/* ===== Profil formasi ===== */
let pickedAvatar = AVATARS[0];
const avatarPicker = document.getElementById('avatarPicker');

function renderAvatarPicker() {
  avatarPicker.innerHTML = '';
  AVATARS.forEach(av => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'avatar-opt' + (av === pickedAvatar ? ' active' : '');
    b.textContent = av;
    b.addEventListener('click', () => {
      pickedAvatar = av;
      renderAvatarPicker();
    });
    avatarPicker.appendChild(b);
  });
}

function openProfileForm(isEditing) {
  isEditingProfile = Boolean(isEditing);
  const p = progress.profile;
  document.getElementById('profileFormTitle').textContent = isEditingProfile
    ? 'Profilni tahrirlash ✏️'
    : 'Tanishib olaylik! 👋';
  document.getElementById('btnCancelProfile').hidden = !isEditingProfile;
  document.getElementById('profileError').hidden = true;

  if (p) {
    pickedAvatar = p.avatar || AVATARS[0];
    document.getElementById('inputProfileName').value = p.name || '';
    document.getElementById('inputProfileAge').value = p.age || '';
    document.getElementById('inputProfileRegion').value = p.region || '';
    document.getElementById('inputProfileDistrict').value = p.district || '';
    document.getElementById('inputProfileSchool').value = p.school || '';
    document.getElementById('inputProfileClass').value = p.classLabel || '';
  } else {
    pickedAvatar = AVATARS[0];
  }
  renderAvatarPicker();
  showScreen('profile');

  if (isEditingProfile) {
    pushAppHistory({ view: 'profile', isEdit: true, modal: null }, 'profile');
  } else {
    replaceAppHistory({ view: 'profile', isEdit: false, modal: null }, 'profile');
  }
}

document.getElementById('profileForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('inputProfileName').value.trim();
  const age = Number(document.getElementById('inputProfileAge').value);
  const region = document.getElementById('inputProfileRegion').value.trim();
  const district = document.getElementById('inputProfileDistrict').value.trim();
  const school = document.getElementById('inputProfileSchool').value.trim();
  const classLabel = document.getElementById('inputProfileClass').value.trim();
  const errEl = document.getElementById('profileError');

  if (name.length < 2) {
    errEl.textContent = 'Iltimos, ismingizni to‘liqroq kiriting.';
    errEl.hidden = false;
    return;
  }
  if (!age || age < 5 || age > 18) {
    errEl.textContent = 'Yoshingizni 5 dan 18 gacha kiriting.';
    errEl.hidden = false;
    return;
  }
  if (!region) {
    errEl.textContent = 'Iltimos, hududingizni (viloyat/shahar) tanlang.';
    errEl.hidden = false;
    return;
  }
  if (!school) {
    errEl.textContent = 'Iltimos, maktab raqamingizni kiriting.';
    errEl.hidden = false;
    return;
  }

  errEl.hidden = true;
  progress.profile = {
    avatar: pickedAvatar,
    name,
    age,
    region,
    district,
    school,
    classLabel
  };
  saveProgress();

  if (isEditingProfile) {
    goBackToStart();
  } else {
    renderStartStats();
    showScreen('start');
    replaceAppHistory({ view: 'start', modal: null }, 'start');
  }
});

document.getElementById('btnCancelProfile').addEventListener('click', () => {
  goBackToStart();
});
document.getElementById('btnEditProfile').addEventListener('click', () => openProfileForm(true));
document.getElementById('profileSummaryBtn').addEventListener('click', () => openProfileForm(true));

/* ===== Ovoz tugmalari ===== */
function updateSoundButtons() {
  document.querySelectorAll('.sound-toggle').forEach(btn => {
    btn.textContent = progress.sound ? '🔊' : '🔇';
  });
}
document.querySelectorAll('.sound-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    progress.sound = !progress.sound;
    saveProgress();
    updateSoundButtons();
  });
});

/* ===== Bosh sahifa ko‘rsatkichlari ===== */
function getFirstName() {
  if (!progress.profile || !progress.profile.name) return 'Do‘stim';
  return progress.profile.name.split(/\s+/)[0];
}

function getProfileLocationLine(p) {
  if (!p) return '';
  const parts = [];
  if (p.age) parts.push(`${p.age} yosh`);
  if (p.school) parts.push(formatSchool(p.school) + (p.classLabel ? ` (${p.classLabel})` : ''));
  if (p.region) parts.push(p.district ? `${p.region}, ${p.district}` : p.region);
  return parts.join(' • ');
}

function renderStartStats() {
  const p = progress.profile;
  if (p) {
    document.getElementById('headerAvatar').textContent = p.avatar || '🚀';
    document.getElementById('headerName').textContent = p.name;
    document.getElementById('headerSub').textContent = getProfileLocationLine(p);
    document.getElementById('welcomeGreeting').textContent =
      `Salom, ${getFirstName()}! Sinfingizni tanlang va chempion bo‘ling!`;
  }

  if (!progress.daily || progress.daily.date !== todayKey()) {
    progress.daily = { date: todayKey(), count: 0 };
  }
  const dCount = progress.daily.count;
  const dPct = Math.min(100, Math.round((dCount / DAILY_TARGET) * 100));
  document.getElementById('dailyGoalText').textContent = dCount >= DAILY_TARGET
    ? `✅ Bajarildi! (${dCount} ta)`
    : `${dCount} / ${DAILY_TARGET} to‘g‘ri javob`;
  document.getElementById('dailyGoalBar').style.width = `${dPct}%`;

  document.getElementById('totalStarsBanner').innerHTML =
    `⭐ Jami yulduzlar: <strong>${progress.stars}</strong>`;

  const grid = document.getElementById('gradeGrid');
  grid.innerHTML = '';
  GRADES.forEach(g => {
    const solvedCount = (progress.solved[g.id] || []).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'grade-tile';
    btn.style.background = `linear-gradient(135deg, ${g.c1}, ${g.c2})`;
    btn.innerHTML = `
      <span class="ico">${g.icon}</span>
      ${g.label}
      <span class="age">${g.age}</span>
      <span class="solved-tag">${solvedCount} / 1200</span>
    `;
    btn.addEventListener('click', () => startGame(g, btn, null, false));
    grid.appendChild(btn);
  });
}

let selectedDiff = 'mix';
let roundLen = 10;
let gameMode = 'timed';

function bindSegmented(containerId, attr, onChange) {
  const el = document.getElementById(containerId);
  el.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset[attr] === undefined) return;
    el.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    onChange(btn.dataset[attr]);
  });
}
bindSegmented('diffOptions', 'diff', v => { selectedDiff = v; });
bindSegmented('lengthOptions', 'len', v => { roundLen = Number(v); });
bindSegmented('modeOptions', 'mode', v => { gameMode = v; });

/* ===== O‘yin mantig‘i ===== */
let timerInterval = null;
let advanceTimeout = null;
let state = {};

async function startGame(gradeObj, triggerBtn, customQueue, isRestartFromEnd) {
  let queue;
  let isReviewMode = false;

  if (Array.isArray(customQueue) && customQueue.length > 0) {
    queue = customQueue;
    isReviewMode = true;
  } else {
    if (triggerBtn) triggerBtn.style.opacity = '0.75';
    let bank;
    try {
      bank = await loadGradeBank(gradeObj.id);
    } catch (err) {
      alert('Masalalar bazasini yuklashda xatolik yuz berdi. Fayllar to‘liq yuklanganini tekshiring.');
      if (triggerBtn) triggerBtn.style.opacity = '1';
      return;
    }
    if (triggerBtn) triggerBtn.style.opacity = '1';

    let filtered = selectedDiff === 'mix'
      ? bank
      : bank.filter(item => String(item.d) === selectedDiff);
    if (filtered.length < roundLen) filtered = bank;

    const solvedSet = new Set(progress.solved[gradeObj.id] || []);
    const unsolved = shuffle(filtered.filter(item => !solvedSet.has(item.id)));
    const alreadySolved = shuffle(filtered.filter(item => solvedSet.has(item.id)));
    queue = [...unsolved, ...alreadySolved].slice(0, roundLen);
  }

  state = {
    gradeObj,
    queue,
    isReviewMode,
    i: 0,
    score: 0,
    lives: 3,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    mistakes: [],
    totalTimeMs: 0,
    qStartMs: 0,
    answered: false,
    current: null,
  };

  document.documentElement.style.setProperty('--accent', gradeObj.c1);
  document.documentElement.style.setProperty('--accent2', gradeObj.c2);
  document.getElementById('gradeBadge').textContent = isReviewMode
    ? `${gradeObj.label} • Xatolar`
    : gradeObj.label;
  document.getElementById('timerRow').hidden = (gameMode === 'zen' || isReviewMode);

  renderHearts();
  updateStreakUI();
  showScreen('game');

  if (isRestartFromEnd) {
    replaceAppHistory({ view: 'game', modal: null }, 'game');
  } else {
    pushAppHistory({ view: 'game', modal: null }, 'game');
  }

  nextQuestion();
}

function renderHearts() {
  document.getElementById('hearts').textContent =
    '❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, 3 - state.lives));
}

function updateStreakUI() {
  const pill = document.getElementById('streakPill');
  if (state.streak >= 2) {
    pill.hidden = false;
    document.getElementById('streakNum').textContent = state.streak;
  } else {
    pill.hidden = true;
  }
}

function nextQuestion() {
  clearInterval(timerInterval);
  clearTimeout(advanceTimeout);

  if (state.i >= state.queue.length || state.lives <= 0) {
    return endGame();
  }

  const item = state.queue[state.i];
  const choices = buildChoices(item.a);
  state.current = { ...item, choices };
  state.answered = false;
  state.qStartMs = performance.now();

  document.getElementById('qIndex').textContent = `${state.i + 1} / ${state.queue.length}`;
  document.getElementById('progressBar').style.width = `${(state.i / state.queue.length) * 100}%`;
  document.getElementById('scoreLabel').textContent = `⭐ ${state.score}`;
  document.getElementById('topicTag').textContent = item.t;

  const diffBadge = document.getElementById('diffBadge');
  diffBadge.textContent = DIFF_LABELS[item.d] || 'O‘rta';
  diffBadge.className = `diff-dot d-${item.d}`;

  const qEl = document.getElementById('questionText');
  qEl.textContent = item.q;
  qEl.classList.toggle('word-q', item.q.length > 34);

  const aidEl = document.getElementById('visualAid');
  aidEl.hidden = true;
  aidEl.textContent = '';

  const fbBox = document.getElementById('feedbackBox');
  fbBox.hidden = true;
  fbBox.className = 'feedback-box';

  const choicesBox = document.getElementById('choices');
  choicesBox.innerHTML = '';
  choices.forEach((choiceVal, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.dataset.val = choiceVal;
    btn.innerHTML = `<span class="key-badge">${idx + 1}</span><span>${escapeHtml(choiceVal)}</span>`;
    btn.addEventListener('click', () => submitAnswer(btn, choiceVal, false));
    choicesBox.appendChild(btn);
  });

  if (gameMode === 'timed' && !state.isReviewMode) {
    const totalSec = state.gradeObj.time;
    let remainingMs = totalSec * 1000;
    const bar = document.getElementById('timerBar');
    const secLabel = document.getElementById('timerSec');
    bar.style.width = '100%';
    bar.classList.remove('danger');
    secLabel.textContent = `${totalSec}s`;

    timerInterval = setInterval(() => {
      remainingMs -= 100;
      const pct = Math.max(0, (remainingMs / (totalSec * 1000)) * 100);
      bar.style.width = `${pct}%`;
      secLabel.textContent = `${Math.ceil(remainingMs / 1000)}s`;
      if (pct <= 28) bar.classList.add('danger');
      if (remainingMs <= 0) {
        clearInterval(timerInterval);
        submitAnswer(null, null, true);
      }
    }, 100);
  }
}

document.getElementById('btnHint').addEventListener('click', () => {
  if (!state.current) return;
  const aidEl = document.getElementById('visualAid');
  const exp = state.current.e || '';
  const hintOnly = exp.includes('=')
    ? `Maslahat: ${exp.split('=')[0].trim()} = ?`
    : `Mavzu: ${state.current.t}. Shoshilmasdan hisoblang!`;
  aidEl.textContent = `💡 ${hintOnly}`;
  aidEl.hidden = false;
});

function submitAnswer(btn, val, isTimeout) {
  if (state.answered) return;
  state.answered = true;
  clearInterval(timerInterval);

  const elapsed = Math.min(60000, performance.now() - state.qStartMs);
  state.totalTimeMs += elapsed;

  const buttons = document.querySelectorAll('#choices .choice-btn');
  buttons.forEach(b => { b.disabled = true; });

  const isCorrect = !isTimeout && String(val) === String(state.current.a);
  const fbBox = document.getElementById('feedbackBox');
  const fbStatus = document.getElementById('fbStatus');
  const fbExplain = document.getElementById('fbExplain');
  const fname = getFirstName();

  if (isCorrect) {
    if (btn) btn.classList.add('correct');
    const bonus = state.streak * 2;
    state.score += 10 + bonus;
    state.streak++;
    state.correct++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);

    const gId = state.gradeObj.id;
    progress.solved[gId] = progress.solved[gId] || [];
    if (!progress.solved[gId].includes(state.current.id)) {
      progress.solved[gId].push(state.current.id);
    }
    progress.stars += 1;
    if (!progress.daily || progress.daily.date !== todayKey()) {
      progress.daily = { date: todayKey(), count: 0 };
    }
    progress.daily.count += 1;
    saveProgress();

    fbBox.className = 'feedback-box ok';
    fbStatus.textContent = bonus > 0
      ? `✅ Barakalla, ${fname}! +${10 + bonus} ball`
      : `✅ To‘g‘ri, ${fname}!`;
    fbExplain.textContent = state.current.e;
    playTone('good');
    burstConfetti(14);
  } else {
    if (btn) btn.classList.add('wrong');
    buttons.forEach(b => {
      if (b.dataset.val === String(state.current.a)) b.classList.add('correct');
    });
    state.streak = 0;
    state.lives--;
    renderHearts();

    state.mistakes.push({
      item: {
        id: state.current.id,
        q: state.current.q,
        a: state.current.a,
        e: state.current.e,
        t: state.current.t,
        d: state.current.d
      },
      your: isTimeout ? 'Vaqt tugadi' : val,
    });

    fbBox.className = 'feedback-box err';
    fbStatus.textContent = isTimeout
      ? `⏰ Vaqt tugadi! To‘g‘ri javob: ${state.current.a}`
      : `❌ Noto‘g‘ri! To‘g‘ri javob: ${state.current.a}`;
    fbExplain.textContent = state.current.e;
    playTone('bad');
  }

  document.getElementById('scoreLabel').textContent = `⭐ ${state.score}`;
  updateStreakUI();
  fbBox.hidden = false;
  state.i++;

  const delay = isCorrect ? 1050 : 2350;
  advanceTimeout = setTimeout(() => {
    nextQuestion();
  }, delay);
}

document.getElementById('btnNext').addEventListener('click', () => {
  clearTimeout(advanceTimeout);
  nextQuestion();
});

function burstConfetti(count) {
  const layer = document.getElementById('confettiLayer');
  const colors = [state.gradeObj.c1, state.gradeObj.c2, '#ffd166', '#06d6a0', '#4cc9f0'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = rnd(2, 98) + 'vw';
    el.style.background = pick(colors);
    el.style.animationDuration = (rnd(11, 20) / 10) + 's';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
}

/* ===== Yutuqlar (Badges) tekshiruvi ===== */
function checkAndUnlockBadges(acc, avgSec) {
  const unlocked = new Set(progress.badges || []);
  const newlyUnlocked = [];
  function grant(id) {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      const def = BADGE_DEFS.find(b => b.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }
  grant('first_game');
  if (state.bestStreak >= 5) grant('streak_5');
  if (acc === 100 && state.queue.length >= 10) grant('perfect_100');
  if (acc >= 70 && avgSec <= 6.0 && state.queue.length >= 10) grant('fast_mind');
  if (progress.stars >= 50) grant('stars_50');
  if (progress.stars >= 100) grant('stars_100');

  progress.badges = [...unlocked];
  return newlyUnlocked;
}

/* ===== Natija va reytingga yozish ===== */
let lastResultSummary = null;

function endGame() {
  clearInterval(timerInterval);
  clearTimeout(advanceTimeout);
  showScreen('end');
  replaceAppHistory({ view: 'end', modal: null }, 'end');

  const answeredCount = Math.max(1, state.i);
  const acc = Math.round((state.correct / state.queue.length) * 100);
  const avgSecNum = state.totalTimeMs / answeredCount / 1000;
  const avgSec = avgSecNum.toFixed(1);
  const p = progress.profile || { name: 'O‘quvchi', avatar: '🚀', age: '', school: '', region: '', district: '' };

  lastResultSummary = {
    profile: { ...p },
    gradeId: state.gradeObj.id,
    gradeLabel: state.gradeObj.label,
    score: state.score,
    acc,
    bestStreak: state.bestStreak,
    avgSec,
    date: new Date().toLocaleDateString('uz-UZ')
  };

  if (!state.isReviewMode && state.score > 0) {
    progress.leaderboard = progress.leaderboard || [];
    progress.leaderboard.push({
      name: p.name,
      avatar: p.avatar || '🚀',
      age: p.age,
      school: formatSchool(p.school),
      region: p.region,
      gradeId: state.gradeObj.id,
      gradeLabel: state.gradeObj.label,
      score: state.score,
      acc,
      ts: Date.now()
    });
    progress.leaderboard.sort((a, b) => b.score - a.score || b.acc - a.acc);
    progress.leaderboard = progress.leaderboard.slice(0, 50);
  }

  const newBadges = checkAndUnlockBadges(acc, avgSecNum);
  saveProgress();

  document.getElementById('statScore').textContent = state.score;
  document.getElementById('statAcc').textContent = `${acc}%`;
  document.getElementById('statStreak').textContent = state.bestStreak;
  document.getElementById('statTime').textContent = `${avgSec}s`;
  document.getElementById('endStudentPill').textContent =
    `${p.avatar || '🚀'} ${p.name} • ${getProfileLocationLine(p)}`;

  const newBanner = document.getElementById('newBadgesBanner');
  if (newBadges.length > 0) {
    newBanner.hidden = false;
    newBanner.textContent = `🎉 Yangi yutuq ochildi: ${newBadges.map(b => `${b.ico} ${b.title}`).join(', ')}`;
  } else {
    newBanner.hidden = true;
  }

  let title, msg, trophy;
  const fname = getFirstName();
  if (acc >= 90) {
    title = `Ajoyib natija, ${fname}! 🌟`;
    msg = 'Siz haqiqiy matematika chempionisiz!';
    trophy = '🏆';
    playTone('win');
    burstConfetti(32);
  } else if (acc >= 70) {
    title = `Zo‘r ishladingiz, ${fname}! 👏`;
    msg = 'Yana biroz mashq qilsangiz, 100% natijaga erishasiz.';
    trophy = '🥈';
    playTone('win');
  } else if (acc >= 45) {
    title = `Yaxshi urinish, ${fname}! 💪`;
    msg = 'Davom eting, har bir mashq sizni kuchliroq qiladi.';
    trophy = '🥉';
  } else {
    title = `Mashq qilishda davom eting, ${fname}! 🌱`;
    msg = 'Xatolarni qayta ishlab ko‘ring, albatta uddalaysiz.';
    trophy = '📘';
  }

  document.getElementById('endTitle').textContent = title;
  document.getElementById('endMsg').textContent = msg;
  document.getElementById('trophyIcon').textContent = trophy;

  const revSec = document.getElementById('reviewSection');
  const revList = document.getElementById('reviewList');
  if (state.mistakes.length > 0) {
    revSec.hidden = false;
    revList.innerHTML = state.mistakes.map(m => `
      <div class="review-item">
        <div class="rq">${escapeHtml(m.item.q)}</div>
        <div class="ra">Sizning javob: ${escapeHtml(m.your)} • To‘g‘ri: ${escapeHtml(m.item.a)} (${escapeHtml(m.item.e)})</div>
      </div>
    `).join('');
  } else {
    revSec.hidden = true;
    revList.innerHTML = '';
  }
}

/* ===== Xato qilingan savollarni qayta ishlash ===== */
document.getElementById('btnRetryMistakes').addEventListener('click', () => {
  if (!state.mistakes || state.mistakes.length === 0) return;
  const retryItems = state.mistakes.map(m => m.item);
  startGame(state.gradeObj, null, retryItems, true);
});

/* ===== Faxriy diplom generatsiyasi (Canvas PNG) ===== */
document.getElementById('btnDownloadCert').addEventListener('click', () => {
  if (!lastResultSummary) return;
  const r = lastResultSummary;
  const p = r.profile;

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 1200, 840);
  bg.addColorStop(0, '#0f1742');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 840);

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(42, 42, 1116, 756);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 10;
  ctx.strokeRect(58, 58, 1084, 724);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.strokeRect(74, 74, 1052, 692);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('★   MATEMATIK SARGUZASHT   ★', 600, 132);

  const rankTitle = r.acc >= 90 ? 'OLTIN DIPLOM' : r.acc >= 70 ? 'KUMUSH DIPLOM' : r.acc >= 50 ? 'BRONZA DIPLOM' : 'FAXRIY YORLIQ';
  ctx.fillStyle = '#1e1b4b';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(rankTitle, 600, 212);

  ctx.fillStyle = '#64618a';
  ctx.font = '600 24px sans-serif';
  ctx.fillText('Ushbu diplom matematika fanidan yuqori bilimi uchun taqdirlanadi:', 600, 266);

  ctx.fillStyle = '#ff5e3a';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(p.name || 'O‘quvchi', 600, 355);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(260, 382);
  ctx.lineTo(940, 382);
  ctx.stroke();

  const infoParts = [];
  if (p.region) infoParts.push(p.district ? `${p.region}, ${p.district}` : p.region);
  if (p.school) infoParts.push(formatSchool(p.school) + (p.classLabel ? ` (${p.classLabel})` : ''));
  if (p.age) infoParts.push(`${p.age} yosh`);
  ctx.fillStyle = '#1e1b4b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(infoParts.join('  •  '), 600, 434);

  const stats = [
    { lbl: 'SINF', val: r.gradeLabel },
    { lbl: 'TO‘PLANGAN BALL', val: `${r.score}` },
    { lbl: 'ANIQLIK', val: `${r.acc}%` },
    { lbl: 'ENG UZUN SERIYA', val: `${r.bestStreak}` }
  ];
  const boxW = 225, boxH = 115, gap = 28;
  const startX = (1200 - (boxW * 4 + gap * 3)) / 2;
  stats.forEach((st, idx) => {
    const x = startX + idx * (boxW + gap);
    const y = 492;
    ctx.fillStyle = '#fff8eb';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, boxW, boxH);

    ctx.fillStyle = '#ea580c';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(st.val, x + boxW / 2, y + 58);

    ctx.fillStyle = '#64618a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(st.lbl, x + boxW / 2, y + 92);
  });

  ctx.fillStyle = '#64618a';
  ctx.font = '600 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Sana: ${r.date}`, 120, 710);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#16a34a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('✓ Matematik Sarguzasht Platformasi', 1080, 710);

  const link = document.createElement('a');
  const safeName = (p.name || 'oquvchi').toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  link.download = `diplom_${safeName}_${r.gradeId}sinf.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

/* ===== Modallar: Yutuqlar va Reyting ===== */
function openModal(id, skipHistory) {
  document.getElementById(id).hidden = false;
  activeModalId = id;
  if (!skipHistory) {
    pushAppHistory({ view: currentScreen, modal: id }, id);
  }
}

function requestCloseModal(id) {
  if (historyDepth > 0 && history.state && history.state.modal === id) {
    history.back();
  } else {
    document.getElementById(id).hidden = true;
    activeModalId = null;
  }
}

document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', () => requestCloseModal(btn.dataset.close));
});
document.querySelectorAll('.modal-backdrop').forEach(bg => {
  bg.addEventListener('click', e => {
    if (e.target === bg) requestCloseModal(bg.id);
  });
});

function renderBadgesModal(skipHistory) {
  const unlocked = new Set(progress.badges || []);
  const grid = document.getElementById('badgesGrid');
  grid.innerHTML = BADGE_DEFS.map(b => {
    const isOk = unlocked.has(b.id);
    return `
      <div class="badge-item ${isOk ? 'unlocked' : ''}">
        <div class="badge-ico">${b.ico}</div>
        <div class="badge-title">${b.title}</div>
        <div class="badge-desc">${b.desc}</div>
      </div>
    `;
  }).join('');
  openModal('modalBadges', skipHistory);
}

let activeLbFilter = 'all';
function renderLeaderboardModal(skipHistory) {
  const listEl = document.getElementById('lbList');
  const items = (progress.leaderboard || []).filter(row =>
    activeLbFilter === 'all' ? true : String(row.gradeId) === activeLbFilter
  ).slice(0, 20);

  if (items.length === 0) {
    listEl.innerHTML = `<div class="lb-empty">Hozircha natijalar yo‘q. O‘yin o‘ynab birinchi o‘rinni egallang! 🚀</div>`;
  } else {
    const medals = ['🥇', '🥈', '🥉'];
    listEl.innerHTML = items.map((row, idx) => `
      <div class="lb-row">
        <div class="lb-rank">${medals[idx] || (idx + 1)}</div>
        <div class="profile-avatar" style="width:36px;height:36px;font-size:19px;">${escapeHtml(row.avatar || '🚀')}</div>
        <div class="lb-info">
          <div class="lb-name">${escapeHtml(row.name)}</div>
          <div class="lb-meta">${escapeHtml(row.gradeLabel)} • ${escapeHtml(row.school || '')}${row.region ? ' • ' + escapeHtml(row.region) : ''}</div>
        </div>
        <div class="lb-score">
          <div class="lb-pts">⭐ ${row.score}</div>
          <div class="lb-acc">${row.acc}%</div>
        </div>
      </div>
    `).join('');
  }
  openModal('modalLeaderboard', skipHistory);
}

document.getElementById('lbFilters').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || !btn.dataset.lb) return;
  document.querySelectorAll('#lbFilters .lb-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  activeLbFilter = btn.dataset.lb;
  renderLeaderboardModal(true);
});

document.getElementById('btnClearLb').addEventListener('click', () => {
  if (confirm('Reyting jadvalidagi barcha yozuvlarni o‘chirmoqchimisiz?')) {
    progress.leaderboard = [];
    saveProgress();
    renderLeaderboardModal(true);
  }
});

document.getElementById('btnOpenBadges').addEventListener('click', () => renderBadgesModal(false));
document.getElementById('btnOpenLeaderboard').addEventListener('click', () => renderLeaderboardModal(false));
document.getElementById('btnEndLeaderboard').addEventListener('click', () => renderLeaderboardModal(false));

/* ===== Klaviatura yordamchilari ===== */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && activeModalId) {
    requestCloseModal(activeModalId);
    return;
  }
  if (!screens.game.classList.contains('active')) return;
  if (['1', '2', '3', '4'].includes(e.key) && !state.answered) {
    const idx = Number(e.key) - 1;
    const btns = document.querySelectorAll('#choices .choice-btn');
    if (btns[idx]) btns[idx].click();
  } else if (e.key === 'Enter' && state.answered) {
    clearTimeout(advanceTimeout);
    nextQuestion();
  }
});

document.getElementById('btnHome').addEventListener('click', goBackToStart);
document.getElementById('btnAgain').addEventListener('click', () => startGame(state.gradeObj, null, null, true));
document.getElementById('btnChangeGrade').addEventListener('click', goBackToStart);

/* ===== Boshlang‘ich ishga tushirish ===== */
updateSoundButtons();
if (!progress.profile) {
  openProfileForm(false);
} else {
  renderStartStats();
  showScreen('start');
  replaceAppHistory({ view: 'start', modal: null }, 'start');
}
