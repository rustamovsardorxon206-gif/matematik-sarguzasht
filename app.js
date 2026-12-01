/* ===== Sinflar konfiguratsiyasi ===== */
const GRADES = [
  { id: 1, label: '1-sinf', age: '6–7 yosh', c1: '#ff6b4a', c2: '#ff9f1c', icon: '🐣', time: 20 },
  { id: 2, label: '2-sinf', age: '7–8 yosh', c1: '#10b981', c2: '#84cc16', icon: '🐥', time: 22 },
  { id: 3, label: '3-sinf', age: '8–9 yosh', c1: '#0ea5e9', c2: '#4f46e5', icon: '🦉', time: 25 },
  { id: 4, label: '4-sinf', age: '9–10 yosh', c1: '#8b5cf6', c2: '#d946ef', icon: '🦊', time: 28 },
  { id: 5, label: '5-sinf', age: '10–11 yosh', c1: '#f43f5e', c2: '#f59e0b', icon: '🦁', time: 30 },
];

const DIFF_LABELS = { 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' };
const STORAGE_KEY = 'math_adventure_v2';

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

/* ===== LocalStorage holati (yulduzlar va yechilgan savollar) ===== */
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stars: Number(parsed.stars) || 0,
        sound: parsed.sound !== false,
        solved: parsed.solved || { 1: [], 2: [], 3: [], 4: [], 5: [] }
      };
    }
  } catch (e) {}
  return { stars: 0, sound: true, solved: { 1: [], 2: [], 3: [], 4: [], 5: [] } };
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

/* ===== Aqlli chalg‘ituvchi javoblar (distractors) generatori ===== */
function buildChoices(correctStr) {
  const ans = String(correctStr).trim();

  // 1. Taqqoslash belgilari (<, >, =)
  if (ans === '<' || ans === '>' || ans === '=') {
    return shuffle(['<', '>', '=']);
  }

  // 2. Oddiy kasrlar (masalan: 3/4, 17/20)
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

  // 3. O‘nli kasrlar (masalan: 23.9)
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

  // 4. Butun sonlar (1-sinfdan 5-sinfgacha barcha diapazonlarga mos)
  const num = Number(ans);
  if (!Number.isNaN(num)) {
    const set = new Set([num]);
    const abs = Math.abs(num);
    const stepBase = abs < 15 ? 1 : abs < 60 ? 2 : abs < 300 ? 5 : abs < 2000 ? 10 : 100;
    const nearby = [
      num + 1, num - 1,
      num + 2, num - 2,
      num + 10, num - 10,
      num + stepBase, num - stepBase,
      num + stepBase * 2, num - stepBase * 2,
      num + 100, num - 100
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

/* ===== Ovoz effektlari (Web Audio API) ===== */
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

/* ===== UI boshqaruvi ===== */
const screens = {
  start: document.getElementById('screen-start'),
  game: document.getElementById('screen-game'),
  end: document.getElementById('screen-end'),
};

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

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

function renderStartStats() {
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
    btn.addEventListener('click', () => startGame(g, btn));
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

async function startGame(gradeObj, triggerBtn) {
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

  // Tanlangan qiyinlik bo‘yicha filtrlash
  let filtered = selectedDiff === 'mix'
    ? bank
    : bank.filter(item => String(item.d) === selectedDiff);
  if (filtered.length < roundLen) filtered = bank;

  // Avval yechilmagan savollarni birinchi o‘ringa qo‘yish
  const solvedSet = new Set(progress.solved[gradeObj.id] || []);
  const unsolved = shuffle(filtered.filter(item => !solvedSet.has(item.id)));
  const alreadySolved = shuffle(filtered.filter(item => solvedSet.has(item.id)));
  const queue = [...unsolved, ...alreadySolved].slice(0, roundLen);

  state = {
    gradeObj,
    queue,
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
  document.getElementById('gradeBadge').textContent = gradeObj.label;
  document.getElementById('timerRow').hidden = (gameMode === 'zen');

  renderHearts();
  updateStreakUI();
  showScreen('game');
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
    btn.innerHTML = `<span class="key-badge">${idx + 1}</span><span>${choiceVal}</span>`;
    btn.addEventListener('click', () => submitAnswer(btn, choiceVal, false));
    choicesBox.appendChild(btn);
  });

  if (gameMode === 'timed') {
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
  // Javobni ochib qo‘ymasdan yo‘nalish berish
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

  if (isCorrect) {
    if (btn) btn.classList.add('correct');
    const bonus = state.streak * 2;
    state.score += 10 + bonus;
    state.streak++;
    state.correct++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);

    // Yechilgan savolni saqlash
    const gId = state.gradeObj.id;
    progress.solved[gId] = progress.solved[gId] || [];
    if (!progress.solved[gId].includes(state.current.id)) {
      progress.solved[gId].push(state.current.id);
    }
    progress.stars += 1;
    saveProgress();

    fbBox.className = 'feedback-box ok';
    fbStatus.textContent = bonus > 0 ? `✅ Barakalla! +${10 + bonus} ball` : '✅ To‘g‘ri javob!';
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
      q: state.current.q,
      your: isTimeout ? 'Vaqt tugadi' : val,
      right: state.current.a,
      exp: state.current.e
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

  // To‘g‘ri javobda tezroq, xato javobda tushuntirishni o‘qish uchun biroz ko‘proq vaqt
  const delay = isCorrect ? 1050 : 2300;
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

function endGame() {
  clearInterval(timerInterval);
  clearTimeout(advanceTimeout);
  showScreen('end');

  const answeredCount = Math.max(1, state.i);
  const acc = Math.round((state.correct / state.queue.length) * 100);
  const avgSec = (state.totalTimeMs / answeredCount / 1000).toFixed(1);

  document.getElementById('statScore').textContent = state.score;
  document.getElementById('statAcc').textContent = `${acc}%`;
  document.getElementById('statStreak').textContent = state.bestStreak;
  document.getElementById('statTime').textContent = `${avgSec}s`;

  let title, msg, trophy;
  if (acc >= 90) {
    title = 'Ajoyib natija! 🌟';
    msg = 'Siz haqiqiy matematika chempionisiz!';
    trophy = '🏆';
    playTone('win');
    burstConfetti(32);
  } else if (acc >= 70) {
    title = 'Zo‘r ishladingiz! 👏';
    msg = 'Yana biroz mashq qilsangiz, 100% natijaga erishasiz.';
    trophy = '🥈';
    playTone('win');
  } else if (acc >= 45) {
    title = 'Yaxshi urinish! 💪';
    msg = 'Davom eting, har bir mashq sizni kuchliroq qiladi.';
    trophy = '🥉';
  } else {
    title = 'Mashq qilishda davom eting! 🌱';
    msg = 'Xatolarni ko‘rib chiqing va yana bir bor urinib ko‘ring.';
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
        <div class="rq">${m.q}</div>
        <div class="ra">Sizning javob: ${m.your} • To‘g‘ri: ${m.right} (${m.exp})</div>
      </div>
    `).join('');
  } else {
    revSec.hidden = true;
    revList.innerHTML = '';
  }
}

/* ===== Klaviatura yordamchilari ===== */
document.addEventListener('keydown', e => {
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

document.getElementById('btnHome').addEventListener('click', () => {
  clearInterval(timerInterval);
  clearTimeout(advanceTimeout);
  renderStartStats();
  showScreen('start');
});
document.getElementById('btnAgain').addEventListener('click', () => startGame(state.gradeObj));
document.getElementById('btnChangeGrade').addEventListener('click', () => {
  renderStartStats();
  showScreen('start');
});

/* Boshlang‘ich ishga tushirish */
updateSoundButtons();
renderStartStats();
