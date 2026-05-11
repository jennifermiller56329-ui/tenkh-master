// ==================== DATA MANAGEMENT — 极简版 ====================
const STORE_KEY = '10kh_v5';
const GOAL_MS = 10000 * 3600000;
const MAX_SKILLS = 3;

let D = {
  projects: [{ id: 'default', name: '我的技能', accumulatedMs: 0, sessions: 0 }],
  activeProject: 'default',
  history: [],
  settings: { 
    focusMin: 25, breakMin: 5, rounds: 4, 
    longBreakMin: 15, longBreakInterval: 4,
    autoBreak: false, autoFocus: false, keepAwake: false,
    soundFocus: true, soundBreak: true, dailyReminder: false,
    dailyGoal: 60, weeklyGoal: 7
  },
  streak: 0,
  lastActiveDate: null
};

// Load data from localStorage
function loadData() { 
  try { 
    const s = localStorage.getItem(STORE_KEY); 
    if (s) D = { ...D, ...JSON.parse(s) }; 
  } catch(e) {} 
  if (!D.projects.length) D.projects.push({ id: 'default', name: '我的技能', accumulatedMs: 0, sessions: 0, groupId: null }); 
  if (!D.projects.find(p => p.id === D.activeProject)) D.activeProject = D.projects[0].id; 
  // Ensure groups array exists
  if (!D.groups) D.groups = [];
  // Ensure all projects have groupId
  D.projects.forEach(p => { if (p.groupId === undefined) p.groupId = null; });
  // Ensure history records have pomoComplete field
  if (D.history) {
    D.history.forEach(h => { if (h.pomoComplete === undefined) h.pomoComplete = false; });
  }
}

// 生成测试数据：180天每天1小时
function generateTestData() {
  // 如果已有历史数据则跳过
  if (D.history && D.history.length > 0) return;
  
  const projectId = D.activeProject || 'default';
  const oneHour = 3600000; // 1小时的毫秒数
  const now = Date.now();
  const dayMs = 86400000;
  
  D.history = [];
  
  const project = D.projects.find(p => p.id === projectId);
  
  for (let i = 179; i >= 0; i--) {
    const timestamp = now - i * dayMs + 12 * 3600000; // 每天12点
    D.history.push({
      id: 'test-' + i,
      projectId: projectId,
      name: project ? project.name : '我的技能',
      durationMs: oneHour,
      timestamp: timestamp,
      pomoComplete: false
    });
  }
  
  // 更新项目累计时长
  if (project) {
    project.accumulatedMs = 180 * oneHour;
    project.sessions = 180;
  }
  
  // 添加测试技能
  if (D.projects.length < 3) {
    D.projects.push({ id: 'skill1', name: '编程', accumulatedMs: 90 * oneHour, sessions: 90 });
    D.projects.push({ id: 'skill2', name: '绘画', accumulatedMs: 45 * oneHour, sessions: 45 });
  }
  
  saveData();
  console.log('已生成测试数据：180天每天1小时');
}

// Save data to localStorage
function saveData() { 
  try { localStorage.setItem(STORE_KEY, JSON.stringify(D)); } catch(e) {} 
}

// Get project by ID
function getProject(id) { return D.projects.find(p => p.id === id) || D.projects[0]; }

// Date helpers
function todayStr() { return new Date().toDateString(); }
function dateStr(d) { return new Date(d).toDateString(); }
function todayHistory() { const t = todayStr(); return D.history.filter(h => dateStr(h.timestamp) === t); }

// Format time (ms to H:MM:SS)
function fmtTime(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// Format duration (compact)
function fmtDur(ms) { 
  const totalMin = ms / 60000;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  
  if (h > 0) {
    return `${h}h${Math.round(m)}m`;
  } else if (m >= 1) {
    return `${Math.round(m)}m`;
  } else if (m >= 0.1) {
    return `${m.toFixed(1)}m`;
  } else if (m > 0) {
    const sec = Math.round(ms / 1000);
    return `${sec}s`;
  }
  return '0s';
}

// Format duration (full)
function fmtDurFull(ms) { 
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; 
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; 
}

// Export/Import data
function exportData() {
  const dataStr = JSON.stringify(D, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `10000-hours-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('数据已导出');
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.projects && data.history) {
          showConfirm('导入数据将覆盖当前所有数据，确定继续吗？', () => {
            D = { ...D, ...data };
            // Clean up imported data
            delete D.groups;
            if (D.projects) D.projects.forEach(p => delete p.groupId);
            saveData();
            loadSettings();
            updateProjectPill();
            updateDisplay();
            showToast('数据导入成功');
          });
        } else {
          showToast('无效的数据文件');
        }
      } catch (err) {
        showToast('文件解析失败');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function clearAllData() { 
  if (T.running) return; 
  showConfirm('确定要清除所有数据吗？此操作不可恢复！', () => {
    localStorage.removeItem(STORE_KEY); 
    D = { 
      projects: [{ id: 'default', name: '我的技能', accumulatedMs: 0, sessions: 0 }], 
      activeProject: 'default', 
      history: [], 
      settings: { 
        focusMin: 25, breakMin: 5, rounds: 4, 
        longBreakMin: 15, longBreakInterval: 4,
        autoBreak: false, autoFocus: false, keepAwake: false,
        soundFocus: true, soundBreak: true, dailyReminder: false,
        dailyGoal: 60, weeklyGoal: 7
      }, 
      streak: 0, 
      lastActiveDate: null 
    }; 
    saveData(); 
    loadSettings(); 
    updateProjectPill(); 
    updateDisplay(); 
    showToast('已清除所有数据'); 
  });
}
