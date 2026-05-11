// ==================== PROJECTS PAGE — 极简版，最多3个技能 ====================
let modalCb = null;
let editingProjectId = null;

function renderProjects() {
  if (typeof D === 'undefined' || !D.projects) {
    setTimeout(renderProjects, 100);
    return;
  }
  renderProjectList();
}

function renderProjectList() {
  const el = document.getElementById('projectList');
  if (!el) return;

  const canAdd = D.projects.length < MAX_SKILLS;

  let html = '';

  // 技能卡片列表
  D.projects.forEach(p => {
    html += renderCard(p);
  });

  // 添加按钮（如果未满3个）
  if (canAdd) {
    html += `<button class="skill-add-btn" onclick="showAddProject()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 5v14M5 12h14"/></svg>
      <span>添加技能 (${D.projects.length}/${MAX_SKILLS})</span>
    </button>`;
  } else {
    html += `<div class="skill-limit-hint">最多 ${MAX_SKILLS} 个技能，专注于精</div>`;
  }

  el.innerHTML = html;
}

function renderCard(p) {
  const pct = Math.min(p.accumulatedMs / GOAL_MS * 100, 100);
  const sel = p.id === D.activeProject ? ' selected' : '';
  const isDefault = p.id === 'default';
  const defaultTag = isDefault ? '<span class="default-tag">主</span>' : '';

  return `<div class="skill-card${sel}" data-project-id="${p.id}"
    ontouchstart="handleCardTouchStart(this, '${p.id}')"
    ontouchend="handleCardTouchEnd(this)"
    onmousedown="handleCardMouseDown(this, '${p.id}')"
    onmouseup="handleCardMouseUp(this)"
    onmouseleave="handleCardMouseLeave(this)"
    onclick="handleCardClick(this, '${p.id}')">
    <div class="skill-card-main">
      <div class="skill-name-row">
        <span class="skill-name">${p.name}${defaultTag}</span>
        <span class="skill-duration-pill">${formatHours(p.accumulatedMs / 3600000)}h</span>
      </div>
      <div class="skill-progress-row">
        <div class="skill-progress-bar">
          <div class="skill-progress-fill" style="width:${pct}%"></div>
        </div>
        <span class="skill-pct">${pct.toFixed(2)}%</span>
      </div>
    </div>
  </div>`;
}

// ==================== LONG PRESS ====================
let cardLPTimer = null;
let cardIsLP = false;

function handleCardTouchStart(card, id) {
  cardIsLP = false;
  cardLPTimer = setTimeout(() => {
    cardIsLP = true;
    showCardActions(card, id);
    if (navigator.vibrate) navigator.vibrate(30);
  }, 500);
}
function handleCardTouchEnd(card) { clearTimeout(cardLPTimer); }
function handleCardMouseDown(card, id) {
  cardIsLP = false;
  cardLPTimer = setTimeout(() => { cardIsLP = true; showCardActions(card, id); }, 500);
}
function handleCardMouseUp(card) { clearTimeout(cardLPTimer); }
function handleCardMouseLeave(card) { clearTimeout(cardLPTimer); }
function handleCardClick(card, id) {
  if (cardIsLP) { cardIsLP = false; return; }
  selectProject(id);
}

// 长按显示编辑/删除图标
function showCardActions(card, id) {
  // 先隐藏其他卡片的操作按钮
  document.querySelectorAll('.skill-card-actions').forEach(el => el.remove());
  document.querySelectorAll('.skill-card.show-actions').forEach(el => el.classList.remove('show-actions'));
  
  const canDelete = D.projects.length > 1;
  
  const actions = document.createElement('div');
  actions.className = 'skill-card-actions';
  actions.innerHTML = `
    <div class="card-action-btn edit" onclick="event.stopPropagation();editProject('${id}');hideCardActions()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
    </div>
    ${canDelete ? `<div class="card-action-btn delete" onclick="event.stopPropagation();deleteProject('${id}');hideCardActions()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
    </div>` : ''}
  `;
  
  card.classList.add('show-actions');
  card.appendChild(actions);
  
  // 点击其他地方隐藏
  setTimeout(() => {
    document.addEventListener('click', hideCardActions, { once: true });
  }, 10);
}

function hideCardActions() {
  document.querySelectorAll('.skill-card-actions').forEach(el => el.remove());
  document.querySelectorAll('.skill-card.show-actions').forEach(el => el.classList.remove('show-actions'));
}

// ==================== CONTEXT MENU ====================
function showCardCtxMenu(projectId) {
  const p = getProject(projectId);
  if (!p) return;
  closeCtxMenu();

  const pct = Math.min(p.accumulatedMs / GOAL_MS * 100, 100);
  const isDefault = p.id === 'default';
  const canDelete = D.projects.length > 1;

  const overlay = document.createElement('div');
  overlay.className = 'ctx-menu-overlay';
  overlay.id = 'ctxMenuOverlay';
  overlay.onclick = (e) => { if (e.target === overlay) closeCtxMenu(); };

  overlay.innerHTML = `
    <div class="ctx-menu">
      <div class="ctx-menu-header">
        <div class="ctx-menu-name">${p.name}${isDefault ? ' <span style="font-size:12px;color:var(--text3)">(主技能)</span>' : ''}</div>
        <div class="ctx-menu-meta">${p.sessions} 次 · ${fmtDurFull(p.accumulatedMs)}</div>
        <div class="ctx-menu-progress">
          <div class="ctx-menu-progress-bar"><div class="ctx-menu-progress-fill" style="width:${pct}%"></div></div>
          <div class="ctx-menu-progress-pct">${pct.toFixed(4)}% / 10000h</div>
        </div>
      </div>
      <div class="ctx-menu-actions">
        <div class="ctx-menu-item" onclick="closeCtxMenu();editProject('${p.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          编辑名称
        </div>
        ${canDelete ? `<div class="ctx-menu-item danger" onclick="closeCtxMenu();deleteProject('${p.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          删除技能
        </div>` : ''}
        <div class="ctx-menu-item cancel" onclick="closeCtxMenu()">取消</div>
      </div>
    </div>`;

  document.querySelector('.content').appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('show'));
}

function closeCtxMenu() {
  const el = document.getElementById('ctxMenuOverlay');
  if (el) el.remove();
}

// ==================== PROJECT CRUD ====================
function selectProject(id) {
  if (T.running) {
    const targetName = getProject(id).name;
    showConfirm(
      `当前正在计时中，切换技能将停止本次计时。\n确定切换到「${targetName}」吗？`,
      () => {
        pauseTimer();
        D.activeProject = id;
        saveData();
        renderProjects();
        updateProjectPill();
        updateDisplay();
        closeSkillPicker();
      }
    );
    return;
  }
  D.activeProject = id;
  saveData();
  renderProjects();
  updateProjectPill();
  updateDisplay();
  closeSkillPicker();
}

function showAddProject() {
  if (D.projects.length >= MAX_SKILLS) {
    showToast(`最多只能有 ${MAX_SKILLS} 个技能`);
    return;
  }

  const modalTitle = document.getElementById('modalTitle');
  const modalMessage = document.getElementById('modalMessage');
  const modalInput = document.getElementById('modalInput');
  const modalOverlay = document.getElementById('modalOverlay');

  if (modalTitle) { modalTitle.textContent = '添加新技能'; modalTitle.style.display = 'block'; }
  if (modalMessage) modalMessage.style.display = 'none';
  if (modalInput) { modalInput.style.display = 'block'; modalInput.value = ''; modalInput.placeholder = '例如：钢琴、编程、写作…'; }

  editingProjectId = null;
  modalCb = (name) => {
    if (!name.trim()) return;
    if (D.projects.length >= MAX_SKILLS) {
      showToast(`最多只能有 ${MAX_SKILLS} 个技能`);
      return;
    }
    D.projects.push({
      id: 'p_' + Date.now(),
      name: name.trim(),
      accumulatedMs: 0,
      sessions: 0
    });
    saveData();
    renderProjects();
    showToast('✓ 已添加「' + name.trim() + '」');
  };

  if (modalOverlay) modalOverlay.classList.add('show');
  setTimeout(() => { if (modalInput) modalInput.focus(); }, 100);
}

function editProject(id) {
  if (T.running) { showToast('请先停止计时'); return; }
  const project = D.projects.find(p => p.id === id);
  if (!project) return;
  editingProjectId = id;
  showProjectEditModal(project);
}

function showProjectEditModal(project) {
  let existing = document.getElementById('projectEditModal');
  if (existing) existing.remove();

  const isDefault = project.id === 'default';
  const defaultHint = isDefault ? '<div style="font-size:11px;color:var(--text3);margin-bottom:12px">这是你的主技能，编辑后将在计时器显示</div>' : '';

  const modal = document.createElement('div');
  modal.id = 'projectEditModal';
  modal.className = 'modal-overlay show';
  modal.innerHTML = `
    <div class="modal">
      <h3>编辑技能名称</h3>
      ${defaultHint}
      <input type="text" id="editProjectName" value="${project.name}" placeholder="技能名称" style="margin-bottom:16px">
      <div class="modal-actions">
        <button class="cancel" onclick="closeProjectEditModal()">取消</button>
        <button class="confirm" onclick="saveProjectEdit('${project.id}')">保存</button>
      </div>
    </div>`;

  document.querySelector('.content').appendChild(modal);
  setTimeout(() => document.getElementById('editProjectName').focus(), 100);
}

function closeProjectEditModal() {
  const modal = document.getElementById('projectEditModal');
  if (modal) modal.remove();
  editingProjectId = null;
}

function saveProjectEdit(id) {
  const nameInput = document.getElementById('editProjectName');
  if (!nameInput) return;
  const name = nameInput.value.trim();
  if (!name) { showToast('请输入技能名称'); return; }
  if (D.projects.some(p => p.id !== id && p.name === name)) { showToast('技能名称已存在'); return; }

  const project = D.projects.find(p => p.id === id);
  if (project) {
    project.name = name;
    D.history.forEach(h => { if (h.projectId === id) h.name = name; });
    saveData();
    renderProjects();
    updateProjectPill();
    showToast('✓ 已更新');
  }
  closeProjectEditModal();
}

function deleteProject(id) {
  if (T.running) return;
  if (D.projects.length <= 1) {
    showToast('至少保留一个技能');
    return;
  }

  const project = D.projects.find(p => p.id === id);
  if (!project) return;

  showConfirm(`确定要删除「${project.name}」吗？\n\n该技能的所有练习记录也将被删除。`, () => {
    D.projects = D.projects.filter(p => p.id !== id);
    D.history = D.history.filter(h => h.projectId !== id);
    if (D.activeProject === id) {
      D.activeProject = D.projects[0].id;
      T.elapsedMs = 0;
      T.isBreak = false;
      T.pomoRound = 0;
      const btnText = document.getElementById('btnText');
      if (btnText) btnText.textContent = '开始';
    }
    saveData();
    renderProjects();
    updateProjectPill();
    updateDisplay();
    updateBlackHoleSize(getProject(D.activeProject).accumulatedMs);
    showToast('已删除');
  });
}

// ==================== MODAL HELPERS ====================
function showConfirm(message, onConfirm, isInfo = false) {
  const modalTitle = document.getElementById('modalTitle');
  const modalMessage = document.getElementById('modalMessage');
  const modalInput = document.getElementById('modalInput');
  const modalOverlay = document.getElementById('modalOverlay');
  const modalActions = document.querySelector('.modal-actions');

  if (modalTitle) {
    modalTitle.textContent = isInfo ? '预计完成时间' : '确认';
    modalTitle.style.display = 'block';
  }
  if (modalMessage) {
    modalMessage.textContent = message;
    modalMessage.style.display = 'block';
    modalMessage.style.whiteSpace = 'pre-line';
  }
  if (modalInput) modalInput.style.display = 'none';

  if (modalActions) {
    const cancelBtn = modalActions.querySelector('.cancel');
    if (cancelBtn) cancelBtn.style.display = isInfo ? 'none' : 'block';
    const confirmBtn = modalActions.querySelector('.confirm');
    if (confirmBtn) confirmBtn.textContent = isInfo ? '知道了' : '确认';
  }

  modalCb = () => { if (onConfirm) onConfirm(); };
  if (modalOverlay) modalOverlay.classList.add('show');
}

function closeModal() {
  const modalOverlay = document.getElementById('modalOverlay');
  if (modalOverlay) modalOverlay.classList.remove('show');
  modalCb = null;
}

function confirmModal() {
  const modalInput = document.getElementById('modalInput');
  if (modalCb && modalInput) modalCb(modalInput.value);
  closeModal();
}

// ==================== SKILL PICKER ====================
let skillPickerCallback = null;

function showSkillPicker(callback, anchorEl) {
  let existing = document.getElementById('skillPickerDropdown');
  if (existing) { 
    existing.remove(); 
    return; 
  }

  let html = '';
  D.projects.forEach(p => {
    const isActive = p.id === D.activeProject;
    const isDefault = p.id === 'default';
    const tag = isDefault ? ' <span style="font-size:10px;color:#999">主</span>' : '';
    html += `<div class="dd-item${isActive ? ' active' : ''}" data-skill-id="${p.id}">${p.name}${tag}</div>`;
  });

  const dropdown = document.createElement('div');
  dropdown.id = 'skillPickerDropdown';
  dropdown.className = 'skill-dropdown';
  dropdown.innerHTML = html;

  // 使用事件委托处理点击
  dropdown.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    const item = e.target.closest('.dd-item');
    if (item) {
      pickSkill(item.dataset.skillId);
    }
  });

  if (anchorEl) {
    const rect = anchorEl.getBoundingClientRect();
    const contentEl = document.querySelector('.content');
    const contentRect = contentEl.getBoundingClientRect();
    dropdown.style.position = 'absolute';
    // 水平居中对齐锚点
    const left = (rect.left - contentRect.left) + (rect.width / 2);
    dropdown.style.left = left + 'px';
    dropdown.style.top = (rect.bottom - contentRect.top + 6) + 'px';
    dropdown.style.minWidth = Math.max(rect.width, 160) + 'px';
    // 初始状态：居中 + 向上偏移 + 缩小
    dropdown.style.transform = 'translateX(-50%) translateY(-6px) scale(.96)';
  }

  document.querySelector('.content').appendChild(dropdown);
  skillPickerCallback = callback;
  
  // 立即添加 show 类，启用 pointer-events
  dropdown.classList.add('show');
  dropdown.style.transform = 'translateX(-50%)';
}

function pickSkill(id) {
  if (T.running) {
    const targetName = getProject(id).name;
    showConfirm(
      `当前正在计时中，切换技能将停止本次计时。\n确定切换到「${targetName}」吗？`,
      () => {
        pauseTimer();
        D.activeProject = id;
        saveData();
        updateProjectPill();
        updateDisplay();
        updatePomoSkillName();
        if (skillPickerCallback) skillPickerCallback(id);
        closeSkillPicker();
        showToast('✓ 已切换到「' + targetName + '」');
      }
    );
    return;
  }
  D.activeProject = id;
  saveData();
  updateProjectPill();
  updateDisplay();
  updatePomoSkillName();
  if (skillPickerCallback) skillPickerCallback(id);
  closeSkillPicker();
  showToast('✓ 已切换到「' + getProject(id).name + '」');
}

function closeSkillPicker() {
  const picker = document.getElementById('skillPickerDropdown');
  if (picker) picker.remove();
  skillPickerCallback = null;
}

// ==================== EVENT LISTENERS ====================
// 直接处理函数（从 HTML onclick 调用）
function handleProjectPillClick(e) {
  e.stopPropagation();
  try {
    const projectPill = document.getElementById('projectPill');
    showSkillPicker(null, projectPill);
  } catch (err) {
    console.error('Error in handleProjectPillClick:', err);
  }
}

function handlePomoSkillClick(e) {
  e.stopPropagation();
  try {
    const pomoSkill = document.querySelector('.pomo-skill');
    showSkillPicker(null, pomoSkill);
  } catch (err) {
    console.error('Error in handlePomoSkillClick:', err);
  }
}

// 使用事件委托处理技能选择按钮点击
document.addEventListener('click', (e) => {
  // 点击其他地方关闭下拉菜单
  if (!e.target.closest('.skill-dropdown') && !e.target.closest('#projectPill') && !e.target.closest('.pomo-skill')) {
    closeSkillPicker();
  }
});

document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.skill-card')) {
    e.preventDefault();
  }
});

(function setupModal() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupModal);
    return;
  }
  const modalInput = document.getElementById('modalInput');
  const modalOverlay = document.getElementById('modalOverlay');

  if (modalInput) {
    modalInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') confirmModal();
      if (e.key === 'Escape') closeModal();
    });
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', e => {
      if (e.target === modalOverlay) closeModal();
    });
  }
})();
