// ==================== TIMER LOGIC ====================
const ARC_CIRCUMFERENCE = 2 * Math.PI * 120;

let T = { 
  running: false, 
  elapsedMs: 0, 
  lastTs: null, 
  interval: null, 
  mode: 'free', 
  isBreak: false, 
  pomoRound: 0, 
  pomoSession: 0 
};

const $ = id => document.getElementById(id);

// Navigation
function switchPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pageEl = $('page' + name);
  
  if (pageEl) pageEl.classList.add('active');
  document.querySelectorAll('.nav-item').forEach((n, i) => {
    const pages = ['Timer', 'Projects', 'Stats'];
    n.classList.toggle('active', pages[i] === name);
  });
  
  if (typeof D === 'undefined') {
    setTimeout(() => switchPage(name), 100);
    return;
  }
  
  if (name === 'Projects') {
    setTimeout(() => {
      if (typeof renderProjects === 'function') {
        renderProjects();
      }
    }, 50);
  }
  if (name === 'Stats') {
    if (typeof renderStats === 'function') renderStats();
  }
  if (name === 'AllRecords') {
    if (typeof renderAllRecords === 'function') renderAllRecords();
  }
  if (name === 'ProgressChart') {
    if (typeof renderProgressChart === 'function') renderProgressChart();
  }
  if (name === 'Calendar') {
    if (typeof renderCalendar === 'function') renderCalendar();
  }
  if (name === 'Pomodoro') initPomoPage();
}

// Mode switching
function setMode(mode) {
  if (T.mode === mode) return;
  T.mode = mode; 
  T.isBreak = false; 
  T.pomoRound = 0; 
  T.pomoSession = 0;
  document.querySelectorAll('.opt-pill[data-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  const pomoDots = $('pomoDots');
  if (pomoDots) pomoDots.style.opacity = mode === 'pomo' ? '1' : '0';
  updatePomoDots(); 
  updateDisplay();
}

// 切换到番茄钟页面（如果正在自由计时则先暂停）
function switchToPomo() {
  if (T.running && T.mode === 'free') {
    pauseTimer();
    showToast('已暂停自由计时，切换到番茄钟');
  }
  switchPage('Pomodoro');
}

// 从番茄钟返回自由计时页面（如果番茄钟正在计时则先暂停）
function switchToFree() {
  if (typeof P !== 'undefined' && P.running) {
    pausePomo();
    showToast('已暂停番茄钟，切换到自由计时');
  }
  switchPage('Timer');
}

// Timer controls
function toggleTimer() { 
  T.running ? pauseTimer() : startTimer(); 
}

function startTimer() {
  // 如果番茄钟正在运行，先暂停
  if (typeof P !== 'undefined' && P.running) {
    pausePomo();
    showToast('已暂停番茄钟，开始自由计时');
  }
  
  T.running = true; 
  T.lastTs = performance.now();
  BH.isRunning = true;
  BH.pauseRequested = false;
  
  const btnMain = $('btnMain');
  const btnText = $('btnText');
  const timerLabel = $('timerLabel');
  
  if (btnMain) btnMain.classList.add('running');
  if (btnText) btnText.textContent = T.isBreak ? '休息中' : '专注中';
  
  // 恢复线条样式和动画
  document.querySelectorAll('.arc-track').forEach(e => {
    e.classList.remove('paused');
    e.style.animation = '';
    e.style.strokeWidth = '';
    e.style.opacity = '';
    e.removeAttribute('stroke-width');
  });
  
  if (timerLabel) timerLabel.textContent = T.isBreak ? '休息倒计时' : (T.mode === 'pomo' ? `专注 #${T.pomoRound + 1}` : '当前专注时长');

  T.interval = setInterval(() => {
    const now = performance.now(); 
    T.elapsedMs += now - T.lastTs; 
    T.lastTs = now;
    
    // Pomodoro logic
    if (T.mode === 'pomo' && !T.isBreak && T.elapsedMs >= D.settings.focusMin * 60000) {
      T.pomoRound++;
      completeSession(); // Record the completed focus session
      if (T.pomoRound >= D.settings.rounds) { 
        T.pomoRound = 0; 
        pauseTimer(); 
        showToast('🎉 完成一轮番茄钟！'); 
        T.elapsedMs = 0; 
        updateDisplay(); 
        return; 
      }
      // Check if long break is needed
      const isLongBreak = T.pomoRound % D.settings.longBreakInterval === 0;
      if (D.settings.autoBreak) {
        startBreak(isLongBreak);
      } else {
        pauseTimer();
        showToast(isLongBreak ? `☕ 建议长休息 ${D.settings.longBreakMin} 分钟` : `☕ 建议休息 ${D.settings.breakMin} 分钟`);
      }
      return;
    } else if (T.mode === 'pomo' && T.isBreak && T.elapsedMs >= T.breakDuration * 60000) {
      pauseTimer(); 
      showToast('休息结束，准备下一轮！'); 
      T.isBreak = false; 
      T.elapsedMs = 0; 
      if (D.settings.autoFocus) {
        setTimeout(() => startTimer(), 500);
      }
      updateDisplay(); 
      return;
    }
    updateDisplay();
  }, 16);
}

function startBreak(isLongBreak = false) { 
  pauseTimer(); 
  T.isBreak = true; 
  T.breakDuration = isLongBreak ? D.settings.longBreakMin : D.settings.breakMin;
  T.elapsedMs = 0; 
  updatePomoDots(); 
  showToast(isLongBreak ? `☕ 长休息 ${T.breakDuration} 分钟` : `☕ 休息 ${T.breakDuration} 分钟`); 
  setTimeout(() => startTimer(), 500); 
}

function pauseTimer(skipAutoSave) {
  // Auto-save session when pausing (if has accumulated time)
  if (!skipAutoSave && T.running && T.elapsedMs >= 1000 && !T.isBreak) {
    const proj = getProject(D.activeProject);
    proj.accumulatedMs += T.elapsedMs; 
    proj.sessions++;
    D.history.unshift({ 
      projectId: D.activeProject, 
      name: proj.name, 
      durationMs: T.elapsedMs, 
      date: todayStr(), 
      timestamp: Date.now(),
      pomoComplete: false // 暂停 = 未完成
    });

    const today = todayStr();
    if (D.lastActiveDate !== today) { 
      const yesterday = new Date(Date.now() - 86400000).toDateString(); 
      D.streak = D.lastActiveDate === yesterday ? D.streak + 1 : 1; 
      D.lastActiveDate = today; 
    }
    saveData();
    showToast('✓ 已记录 ' + fmtDur(T.elapsedMs));
    // Reset timer so next session starts from 0
    T.elapsedMs = 0;
  }
  
  T.running = false; 
  clearInterval(T.interval);
  BH.pauseRequested = true; // 请求暂停，让圆环继续呼吸一个周期直到最细
  
  const btnMain = $('btnMain');
  const btnText = $('btnText');
  const timerLabel = $('timerLabel');
  
  if (btnMain) btnMain.classList.remove('running');
  if (btnText) btnText.textContent = T.elapsedMs > 0 ? '继续' : '开始';
  
  // 暂停时：让圆环继续呼吸一个周期直到最细，然后停止
  const tracks = document.querySelectorAll('.arc-track');
  tracks.forEach(e => {
    // 不立即添加 paused 类，让动画继续
    
    // 监听动画周期，在 stroke-width 达到最小值（1px）时停止
    function checkMinWidth() {
      const style = getComputedStyle(e);
      const currentWidth = parseFloat(style.strokeWidth) || 1;
      
      // 当宽度接近最小值 1px 时停止动画
      if (currentWidth <= 1.05) {
        e.classList.add('paused');
        e.style.animation = 'none';
        // 定格在最细状态
        e.setAttribute('stroke-width', '1');
        e.style.opacity = '0.5';
        return;
      }
      
      // 继续检查（每 50ms 检查一次）
      requestAnimationFrame(checkMinWidth);
    }
    
    requestAnimationFrame(checkMinWidth);
  });
  
  if (timerLabel) timerLabel.textContent = T.isBreak ? '休息倒计时' : (T.mode === 'pomo' ? `专注 #${T.pomoRound + 1}` : '当前专注时长');
  updateDisplay();
}

function resetTimer() {
  if (T.running) pauseTimer();
  showConfirm('确定要重置所有数据吗？\n\n这将清除：\n- 所有练习记录\n- 所有项目数据\n- 历史统计\n\n此操作不可恢复！', () => {
    // Clear all data
    D.projects = [{ id: 'default', name: '我的技能', accumulatedMs: 0, sessions: 0, groupId: null }];
    D.activeProject = 'default';
    D.history = [];
    D.streak = 0;
    D.lastActiveDate = null;
    
    // Reset timer
    T.elapsedMs = 0; 
    T.isBreak = false; 
    T.pomoRound = 0;
    
    saveData();
    
    const btnText = $('btnText');
    if (btnText) btnText.textContent = '开始';
    updatePomoDots(); 
    updateProjectPill();
    updateDisplay();
    showToast('已重置所有数据');
  });
}

function completeSession() {
  if (!T.running && T.elapsedMs === 0) return;
  // Save elapsedMs before pausing (pauseTimer would reset it)
  const savedMs = T.elapsedMs;
  const savedMode = T.mode;
  if (T.running) pauseTimer(true); // skip auto-save, we handle it below
  if (T.isBreak || savedMs < 1000) { 
    T.elapsedMs = 0; 
    updateDisplay(); 
    return; 
  }
  const proj = getProject(D.activeProject);
  proj.accumulatedMs += savedMs; 
  proj.sessions++;
  D.history.unshift({ 
    projectId: D.activeProject, 
    name: proj.name, 
    durationMs: savedMs, 
    date: todayStr(), 
    timestamp: Date.now(),
    pomoComplete: savedMode === 'pomo'
  });

  const today = todayStr();
  if (D.lastActiveDate !== today) { 
    const yesterday = new Date(Date.now() - 86400000).toDateString(); 
    D.streak = D.lastActiveDate === yesterday ? D.streak + 1 : 1; 
    D.lastActiveDate = today; 
  }
  T.elapsedMs = 0; 
  T.isBreak = false; 
  // Don't reset pomoRound here — caller handles round tracking
  const btnText = $('btnText');
  if (btnText) btnText.textContent = '开始';
  updatePomoDots(); 
  saveData(); 
  updateDisplay(); 
  showToast('✓ 本次练习已记录');
}

function updateDisplay() {
  const timerTime = $('timerTime');
  if (timerTime) timerTime.textContent = fmtTime(T.elapsedMs);
  
  const proj = getProject(D.activeProject);
  const totalMs = proj.accumulatedMs + (T.running && !T.isBreak ? T.elapsedMs : 0);
  const pct = Math.min(totalMs / GOAL_MS * 100, 100);
  
  const sProgress = $('sProgress');
  if (sProgress) sProgress.textContent = pct.toFixed(6) + ' %';
  
  // Stats
  const th = todayHistory();
  const todayMs = th.reduce((s, h) => s + h.durationMs, 0) + (T.running && !T.isBreak ? T.elapsedMs : 0);
  
  const sSessions = $('sSessions');
  const sToday = $('sToday');
  if (sSessions) sSessions.textContent = proj.sessions;
  if (sToday) sToday.textContent = fmtDurFull(todayMs);
  
  // Update black hole size
  updateBlackHoleSize(totalMs);
}

function updatePomoDots() {
  if (T.mode !== 'pomo') return;
  const pomoDots = $('pomoDots');
  if (!pomoDots) return;
  let html = '';
  for (let i = 0; i < D.settings.rounds; i++) {
    const cls = i < T.pomoRound ? 'done' : i === T.pomoRound ? 'current' : '';
    html += `<div class="pomo-dot ${cls}"></div>`;
  }
  pomoDots.innerHTML = html;
}

function updateProjectPill() { 
  const projectPill = $('projectPill');
  if (projectPill) {
    projectPill.innerHTML = `${getProject(D.activeProject).name} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>`; 
  }
}
