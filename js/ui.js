// ==================== UI UTILITIES ====================
let toastT = null;

function showToast(msg) { 
  const t = document.getElementById('toast'); 
  if (!t) return;
  t.textContent = msg; 
  t.classList.add('show'); 
  clearTimeout(toastT); 
  toastT = setTimeout(() => t.classList.remove('show'), 2500); 
}

// 技能选择器 - 在 projects.js 中定义
// showSkillPicker 函数已移至 projects.js

// Initialize app
(function initApp() {
  loadData();
  loadSettings();
  loadTheme();
  
  // 基础更新
  if (typeof updateProjectPill === 'function') updateProjectPill();
  if (typeof updateDisplay === 'function') updateDisplay();
  if (typeof updatePomoDots === 'function') updatePomoDots();
  if (typeof initBlackHole === 'function') setTimeout(initBlackHole, 100);
})();
