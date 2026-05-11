// ==================== POMODORO TIMER LOGIC ====================
const POMO_CIRCUMFERENCE = 2 * Math.PI * 108; // r=108 in viewBox 240x240

let P = {
  running: false,
  phase: 'focus',       // 'focus' | 'break' | 'longBreak'
  currentRound: 1,      // 1-based current round within a session
  completedInSession: 0, // how many focus rounds completed this session
  totalSessionMs: 0,     // cumulative focus time this session
  elapsedMs: 0,          // elapsed time in current phase
  totalCompleted: 0,     // total tomatoes completed today
  lastTs: null,
  interval: null
};

const $p = id => document.getElementById(id);

// Initialize pomodoro page when navigated to
function initPomoPage() {
  // Update skill name
  updatePomoSkillName();

  // Count today's completed tomatoes (focus sessions >= focusMin from pomodoro)
  const today = todayStr();
  P.totalCompleted = D.history.filter(h => h.date === today && h.pomoComplete).length;

  // Reset session state if not running
  if (!P.running) {
    P.phase = 'focus';
    P.currentRound = 1;
    P.completedInSession = 0;
    P.totalSessionMs = 0;
    P.elapsedMs = 0;
  }

  renderPomoRoundDots();
  updatePomoDisplay();
  // 同步更新自由计时页面
  if (typeof updateDisplay === 'function') updateDisplay();
}

// Get current phase duration in ms
function getPomoPhaseDuration() {
  const s = D.settings;
  if (P.phase === 'focus') return s.focusMin * 60000;
  if (P.phase === 'break') return s.breakMin * 60000;
  if (P.phase === 'longBreak') return s.longBreakMin * 60000;
  return s.focusMin * 60000;
}

// Get remaining time in ms
function getPomoRemaining() {
  return Math.max(0, getPomoPhaseDuration() - P.elapsedMs);
}

// Format mm:ss
function fmtPomoTime(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Update skill name display
function updatePomoSkillName() {
  const skillName = $p('pomoSkillName');
  if (skillName) skillName.textContent = getProject(D.activeProject).name;
}

// Update all pomodoro display elements
function updatePomoDisplay() {
  const remaining = getPomoRemaining();
  const duration = getPomoPhaseDuration();
  const progress = duration > 0 ? P.elapsedMs / duration : 0;

  // Timer text
  const pomoTime = $p('pomoTime');
  if (pomoTime) pomoTime.textContent = fmtPomoTime(remaining);

  // Round text
  const roundText = $p('pomoRoundText');
  if (roundText) {
    if (P.phase === 'focus') {
      roundText.textContent = `第 ${P.currentRound} 轮`;
    } else if (P.phase === 'break') {
      roundText.textContent = '短休息';
    } else {
      roundText.textContent = '长休息';
    }
  }

  // Progress ring
  const ring = $p('pomoRingProgress');
  if (ring) {
    const offset = POMO_CIRCUMFERENCE * (1 - progress);
    ring.style.strokeDashoffset = offset;
    ring.classList.remove('break-mode', 'long-break-mode');
    if (P.phase === 'break') ring.classList.add('break-mode');
    if (P.phase === 'longBreak') ring.classList.add('long-break-mode');
  }

  // Phase indicator
  const phaseDot = $p('pomoPhaseDot');
  const phaseText = $p('pomoPhaseText');
  if (phaseDot) {
    phaseDot.classList.remove('focus', 'break', 'long-break');
    if (P.phase === 'focus') phaseDot.classList.add('focus');
    else if (P.phase === 'break') phaseDot.classList.add('break');
    else phaseDot.classList.add('long-break');
  }
  if (phaseText) {
    phaseText.textContent = P.phase === 'focus' ? '专注' : P.phase === 'break' ? '休息' : '长休息';
  }

  // Summary
  const totalTime = $p('pomoTotalTime');
  const completedCount = $p('pomoCompletedCount');
  const sessionsToday = $p('pomoSessionsToday');
  if (totalTime) totalTime.textContent = fmtDur(P.totalSessionMs + (P.running && P.phase === 'focus' ? P.elapsedMs : 0));
  if (completedCount) completedCount.textContent = P.completedInSession;
  if (sessionsToday) sessionsToday.textContent = P.totalCompleted;

  // Main button state
  const btnMain = $p('pomoBtnMain');
  const btnText = $p('pomoBtnText');
  if (btnMain) {
    btnMain.classList.remove('running', 'break-active');
    if (P.running) {
      btnMain.classList.add('running');
      if (P.phase !== 'focus') btnMain.classList.add('break-active');
    }
  }
  if (btnText) {
    if (P.running) {
      btnText.textContent = P.phase === 'focus' ? '专注中...' : '休息中...';
    } else {
      if (P.phase === 'focus') {
        btnText.textContent = P.elapsedMs > 0 ? '继续专注' : '开始专注';
      } else {
        btnText.textContent = '开始休息';
      }
    }
  }

  // Round dots
  renderPomoRoundDots();
}

// Render round indicator dots
function renderPomoRoundDots() {
  const container = $p('pomoRoundDots');
  if (!container) return;
  const total = D.settings.rounds;
  let html = '';
  for (let i = 1; i <= total; i++) {
    let cls = 'pomo-round-dot';
    if (i < P.currentRound || (i === P.currentRound && P.phase !== 'focus' && P.completedInSession >= i)) {
      cls += ' done';
    } else if (i === P.currentRound && P.phase === 'focus') {
      cls += ' current';
    }
    html += `<div class="${cls}"></div>`;
  }
  container.innerHTML = html;
}

// Toggle start/pause
function togglePomo() {
  P.running ? pausePomo() : startPomo();
}

// Start the timer
function startPomo() {
  // 如果自由计时正在运行，先暂停
  if (typeof T !== 'undefined' && T.running && T.mode === 'free') {
    pauseTimer();
    showToast('已暂停自由计时，开始番茄钟');
  }
  
  // 清除自由计时的 interval，防止两个 interval 同时运行
  if (typeof T !== 'undefined' && T.interval) {
    clearInterval(T.interval);
    T.interval = null;
  }
  
  // 同步到 T 对象，确保互斥和今日时长统计
  T.running = true;
  T.mode = 'pomo';
  T.isBreak = P.phase !== 'focus';
  T.elapsedMs = P.elapsedMs;
  T.lastTs = performance.now();
  
  P.running = true;
  P.lastTs = T.lastTs;

  P.interval = setInterval(() => {
    const now = performance.now();
    const delta = now - P.lastTs;
    P.elapsedMs += delta;
    P.lastTs = now;
    
    // 同步到 T
    T.elapsedMs = P.elapsedMs;
    T.lastTs = now;

    const duration = getPomoPhaseDuration();

    // Phase completed
    if (P.elapsedMs >= duration) {
      onPomoPhaseComplete();
      return;
    }

    updatePomoDisplay();
    // 同步更新自由计时页面的显示
    if (typeof updateDisplay === 'function') updateDisplay();
  }, 50);

  updatePomoDisplay();
  // 同步更新自由计时页面
  if (typeof updateDisplay === 'function') updateDisplay();
}

// Pause the timer
function pausePomo() {
  P.running = false;
  clearInterval(P.interval);
  P.interval = null;
  
  // 同步到 T
  T.running = false;
  T.elapsedMs = P.elapsedMs;

  // If pausing during focus and has enough time, save partial progress
  if (P.phase === 'focus' && P.elapsedMs >= 1000) {
    // Save partial focus time to active project
    const proj = getProject(D.activeProject);
    proj.accumulatedMs += P.elapsedMs;
    proj.sessions++;
    D.history.unshift({
      projectId: D.activeProject,
      name: proj.name,
      durationMs: P.elapsedMs,
      date: todayStr(),
      timestamp: Date.now(),
      pomoComplete: false  // 暂停，未完成
    });

    const today = todayStr();
    if (D.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      D.streak = D.lastActiveDate === yesterday ? D.streak + 1 : 1;
      D.lastActiveDate = today;
    }
    P.totalSessionMs += P.elapsedMs;
    saveData();
    showToast('✓ 已记录 ' + fmtDur(P.elapsedMs));
    P.elapsedMs = 0;
    T.elapsedMs = 0;
  }

  updatePomoDisplay();
  // 同步更新自由计时页面
  if (typeof updateDisplay === 'function') updateDisplay();
}

// When a phase completes
function onPomoPhaseComplete() {
  P.running = false;
  clearInterval(P.interval);
  P.interval = null;
  
  // 同步到 T
  T.running = false;
  T.elapsedMs = 0;

  if (P.phase === 'focus') {
    // Focus completed - save to history
    const focusMs = getPomoPhaseDuration();
    const proj = getProject(D.activeProject);
    proj.accumulatedMs += focusMs;
    proj.sessions++;
    D.history.unshift({
      projectId: D.activeProject,
      name: proj.name,
      durationMs: focusMs,
      date: todayStr(),
      timestamp: Date.now(),
      pomoComplete: true
    });
    const today = todayStr();
    if (D.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      D.streak = D.lastActiveDate === yesterday ? D.streak + 1 : 1;
      D.lastActiveDate = today;
    }
    P.totalSessionMs += focusMs;
    P.completedInSession++;
    P.totalCompleted++;
    saveData();

    // Play sound
    if (D.settings.soundFocus) playBeep();

    // Determine next phase
    const s = D.settings;
    const isLongBreak = P.completedInSession > 0 && P.completedInSession % s.longBreakInterval === 0;

    if (P.completedInSession >= s.rounds) {
      // Full session complete
      showToast('🎉 完成一轮番茄钟！');
      P.phase = 'focus';
      P.currentRound = 1;
      P.completedInSession = 0;
      P.elapsedMs = 0;
      updatePomoDisplay();
      return;
    }

    if (isLongBreak) {
      P.phase = 'longBreak';
    } else {
      P.phase = 'break';
    }
    P.currentRound = P.completedInSession + 1;
    P.elapsedMs = 0;

    if (D.settings.autoBreak) {
      showToast(P.phase === 'longBreak' ? `☕ 长休息 ${s.longBreakMin} 分钟` : `☕ 休息 ${s.breakMin} 分钟`);
      setTimeout(() => startPomo(), 500);
    } else {
      showToast(P.phase === 'longBreak' ? `☕ 建议长休息 ${s.longBreakMin} 分钟` : `☕ 建议休息 ${s.breakMin} 分钟`);
    }

  } else {
    // Break completed
    if (D.settings.soundBreak) playBeep();
    showToast('休息结束，准备下一轮！');
    P.phase = 'focus';
    P.elapsedMs = 0;

    if (D.settings.autoFocus) {
      setTimeout(() => startPomo(), 500);
    }
  }

  updatePomoDisplay();
}

// Reset entire pomodoro session
function resetPomo() {
  if (P.running) {
    P.running = false;
    clearInterval(P.interval);
    P.interval = null;
  }

  // If had focus time, save it
  if (P.phase === 'focus' && P.elapsedMs >= 1000) {
    const proj = getProject(D.activeProject);
    proj.accumulatedMs += P.elapsedMs;
    proj.sessions++;
    D.history.unshift({
      projectId: D.activeProject,
      name: proj.name,
      durationMs: P.elapsedMs,
      date: todayStr(),
      timestamp: Date.now(),
      pomoComplete: false  // 暂停/放弃，未完成
    });
    P.totalSessionMs += P.elapsedMs;
    saveData();
  }

  P.phase = 'focus';
  P.currentRound = 1;
  P.completedInSession = 0;
  P.elapsedMs = 0;

  // 同步重置 T 对象
  if (typeof T !== 'undefined') {
    T.elapsedMs = 0;
    T.isBreak = false;
    T.pomoRound = 0;
    T.running = false;
    if (T.interval) { clearInterval(T.interval); T.interval = null; }
  }

  updatePomoDisplay();
  showToast('已放弃本轮');
}

// Simple beep sound
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) {}
}
