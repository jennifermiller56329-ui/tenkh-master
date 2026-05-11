// ==================== SETTINGS PAGE ====================
function toggleSettingsGroup(header) {
  const group = header.parentElement;
  group.classList.toggle('expanded');
}

function saveSettings() { 
  const setFocus = document.getElementById('setFocus');
  const setBreak = document.getElementById('setBreak');
  const setRounds = document.getElementById('setRounds');
  const setLongBreak = document.getElementById('setLongBreak');
  const setLongBreakInterval = document.getElementById('setLongBreakInterval');
  const setAutoBreak = document.getElementById('setAutoBreak');
  const setAutoFocus = document.getElementById('setAutoFocus');
  const setKeepAwake = document.getElementById('setKeepAwake');
  const setSoundFocus = document.getElementById('setSoundFocus');
  const setSoundBreak = document.getElementById('setSoundBreak');
  const setDailyReminder = document.getElementById('setDailyReminder');
  const setDailyGoal = document.getElementById('setDailyGoal');
  const setWeeklyGoal = document.getElementById('setWeeklyGoal');
  
  if (setFocus) D.settings.focusMin = Math.max(1, parseInt(setFocus.value) || 25); 
  if (setBreak) D.settings.breakMin = Math.max(1, parseInt(setBreak.value) || 5); 
  if (setRounds) D.settings.rounds = Math.max(1, parseInt(setRounds.value) || 4);
  if (setLongBreak) D.settings.longBreakMin = Math.max(1, parseInt(setLongBreak.value) || 15);
  if (setLongBreakInterval) D.settings.longBreakInterval = Math.max(2, parseInt(setLongBreakInterval.value) || 4);
  if (setAutoBreak) D.settings.autoBreak = setAutoBreak.checked;
  if (setAutoFocus) D.settings.autoFocus = setAutoFocus.checked;
  if (setKeepAwake) D.settings.keepAwake = setKeepAwake.checked;
  if (setSoundFocus) D.settings.soundFocus = setSoundFocus.checked;
  if (setSoundBreak) D.settings.soundBreak = setSoundBreak.checked;
  if (setDailyReminder) D.settings.dailyReminder = setDailyReminder.checked;
  if (setDailyGoal) D.settings.dailyGoal = Math.max(5, parseInt(setDailyGoal.value) || 60);
  if (setWeeklyGoal) D.settings.weeklyGoal = Math.max(1, parseInt(setWeeklyGoal.value) || 7);
  
  saveData(); 
  updatePomoDots(); 
  // Apply screen wake lock if enabled
  if (D.settings.keepAwake) requestWakeLock();
}

function loadSettings() { 
  const setFocus = document.getElementById('setFocus');
  const setBreak = document.getElementById('setBreak');
  const setRounds = document.getElementById('setRounds');
  const setLongBreak = document.getElementById('setLongBreak');
  const setLongBreakInterval = document.getElementById('setLongBreakInterval');
  const setAutoBreak = document.getElementById('setAutoBreak');
  const setAutoFocus = document.getElementById('setAutoFocus');
  const setKeepAwake = document.getElementById('setKeepAwake');
  const setSoundFocus = document.getElementById('setSoundFocus');
  const setSoundBreak = document.getElementById('setSoundBreak');
  const setDailyReminder = document.getElementById('setDailyReminder');
  const setDailyGoal = document.getElementById('setDailyGoal');
  const setWeeklyGoal = document.getElementById('setWeeklyGoal');
  
  if (setFocus) setFocus.value = D.settings.focusMin; 
  if (setBreak) setBreak.value = D.settings.breakMin; 
  if (setRounds) setRounds.value = D.settings.rounds;
  if (setLongBreak) setLongBreak.value = D.settings.longBreakMin || 15;
  if (setLongBreakInterval) setLongBreakInterval.value = D.settings.longBreakInterval || 4;
  if (setAutoBreak) setAutoBreak.checked = D.settings.autoBreak || false;
  if (setAutoFocus) setAutoFocus.checked = D.settings.autoFocus || false;
  if (setKeepAwake) setKeepAwake.checked = D.settings.keepAwake || false;
  if (setSoundFocus) setSoundFocus.checked = D.settings.soundFocus !== false;
  if (setSoundBreak) setSoundBreak.checked = D.settings.soundBreak !== false;
  if (setDailyReminder) setDailyReminder.checked = D.settings.dailyReminder || false;
  if (setDailyGoal) setDailyGoal.value = D.settings.dailyGoal || 60;
  if (setWeeklyGoal) setWeeklyGoal.value = D.settings.weeklyGoal || 7;
}

// Screen wake lock
let wakeLock = null;
async function requestWakeLock() {
  if (!D.settings.keepAwake || !('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) {}
}
async function releaseWakeLock() {
  if (wakeLock) {
    try { await wakeLock.release(); } catch (e) {}
    wakeLock = null;
  }
}

// ==================== THEME ====================
function toggleTheme(isLight) {
  const root = document.documentElement;
  if (isLight) {
    root.classList.add('light');
  } else {
    root.classList.remove('light');
  }
  D.settings.lightTheme = isLight;
  saveData();
}

function setTheme(theme) {
  const root = document.documentElement;
  // 移除所有主题类
  root.classList.remove('theme-ocean', 'theme-forest', 'theme-coffee', 'theme-violet', 'theme-coral');
  // 添加新主题
  if (theme !== 'default') {
    root.classList.add('theme-' + theme);
  }
  // 更新选中状态
  document.querySelectorAll('.theme-option').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.theme === theme);
  });
  D.settings.theme = theme;
  saveData();
}

function loadTheme() {
  const root = document.documentElement;
  // 加载亮色模式
  if (D.settings.lightTheme) {
    root.classList.add('light');
    const el = document.getElementById('setLightTheme');
    if (el) el.checked = true;
  }
  // 加载配色方案
  const theme = D.settings.theme || 'default';
  if (theme !== 'default') {
    root.classList.add('theme-' + theme);
  }
  // 更新选中状态
  document.querySelectorAll('.theme-option').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.theme === theme);
  });
}
