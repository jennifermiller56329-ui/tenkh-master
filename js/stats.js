// ==================== STATS PAGE — 技能切换版 ====================

let currentStatsProject = null; // 当前选中的技能

function renderStats() {
  if (typeof D === 'undefined' || !D.projects) {
    setTimeout(renderStats, 100);
    return;
  }
  // 默认选中当前活跃技能
  if (!currentStatsProject || !D.projects.find(p => p.id === currentStatsProject)) {
    currentStatsProject = D.activeProject;
  }
  renderStatsContent();
}

function renderStatsContent() {
  const container = document.querySelector('.stats-content');
  if (!container) return;

  // 获取当前技能数据
  const project = getProject(currentStatsProject);
  if (!project) return;

  const projectHistory = D.history.filter(h => h.projectId === currentStatsProject);
  const todayProjectMs = projectHistory.filter(h => {
    const d = new Date(h.timestamp);
    return d.toDateString() === new Date().toDateString();
  }).reduce((sum, h) => sum + h.durationMs, 0);

  // 总专注时长（小时）
  const totalHours = project.accumulatedMs / 3600000;
  // 连续打卡天数
  const streak = calculateStreak();

  let html = '';

  // ===== 页面标题 =====
  html += `
    <div class="page-title">数据统计</div>
    <div class="page-desc">Statistics</div>
  `;

  // ===== 技能切换状态栏 =====
  html += `<div class="skill-tabs">`;
  D.projects.forEach(p => {
    const isActive = p.id === currentStatsProject;
    const isDefault = p.id === 'default';
    const badgeClass = isActive ? 'skill-tab-badge active' : 'skill-tab-badge';
    html += `
      <div class="skill-tab${isActive ? ' active' : ''}" onclick="switchStatsProject('${p.id}')">
        <span class="skill-tab-name">${p.name}</span>
        ${isDefault ? `<span class="${badgeClass}">主</span>` : ''}
      </div>
    `;
  });
  html += `</div>`;

  // ===== 内容区包裹层（水滴融合） =====
  html += `<div class="stats-overview">`;

  // ===== 主要指标 =====
  html += `
    <div class="stats-hero">
      <div class="stats-hero-num">${streak}</div>
      <div class="stats-hero-label">连续打卡天数</div>
    </div>
  `;

  // ===== 2x2 网格卡片 =====
  html += `
    <div class="stats-grid">
      <div class="stats-card" onclick="switchPage('ProgressChart')">
        <div class="stats-card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 3v18h18"/><path d="M19 9l-5 5-4-4-3 3"/>
          </svg>
        </div>
        <div class="stats-card-title">总练习进度</div>
        <div class="stats-card-desc">查看累计时长趋势</div>
      </div>
      <div class="stats-card" onclick="switchPage('Calendar')">
        <div class="stats-card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
        </div>
        <div class="stats-card-title">专注日历</div>
        <div class="stats-card-desc">每日专注时间分布</div>
      </div>
      <div class="stats-card" onclick="switchPage('AllRecords')">
        <div class="stats-card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="stats-card-title">全部记录</div>
        <div class="stats-card-desc">${projectHistory.length}条记录</div>
      </div>
      <div class="stats-card" onclick="showCompletionDaysFromCard()">
        <div class="stats-card-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
        </div>
        <div class="stats-card-title">预计完成</div>
        <div class="stats-card-desc">按当前速度</div>
      </div>
    </div>
  `;

  // ===== 关闭内容区包裹层 =====
  html += `</div>`;

  container.innerHTML = html;
}

// 切换技能
function switchStatsProject(projectId) {
  currentStatsProject = projectId;
  renderStatsContent();
}

// 格式化小时数（支持小数点后无限位，永远不使用科学计数法）
function formatHours(hours) {
  if (hours === 0) return '0';
  // 始终显示为普通小数，不用科学计数法
  if (hours < 0.0001) return hours.toFixed(8).replace(/\.?0+$/, '');
  if (hours < 0.01) return hours.toFixed(6).replace(/\.?0+$/, '');
  if (hours < 1) return hours.toFixed(4).replace(/\.?0+$/, '');
  if (hours < 10) return hours.toFixed(2).replace(/\.?0+$/, '');
  if (hours < 100) return hours.toFixed(1).replace(/\.?0+$/, '');
  return hours.toFixed(0);
}

// ==================== 技能详情弹窗（保留但不再主动调用） ====================
function showSkillStatsDetail(projectId) {
  const p = getProject(projectId);
  if (!p) return;

  const pct = Math.min(p.accumulatedMs / GOAL_MS * 100, 100);
  const isDefault = p.id === 'default';

  const skillRecords = D.history.filter(h => h.projectId === projectId);
  const skillTodayMs = skillRecords.filter(h => {
    const d = new Date(h.timestamp);
    return d.toDateString() === new Date().toDateString();
  }).reduce((sum, h) => sum + h.durationMs, 0);

  let existing = document.getElementById('skillDetailModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'skillDetailModal';
  modal.className = 'modal-overlay show';
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

  modal.innerHTML = `
    <div class="modal" style="width:320px">
      <h3>${p.name}${isDefault ? ' <span style="font-size:11px;color:var(--text3)">(主技能)</span>' : ''}</h3>
      <div class="skill-detail-stats">
        <div class="detail-stat-row">
          <span class="detail-stat-label">累计时长</span>
          <span class="detail-stat-val">${formatHours(p.accumulatedMs / 3600000)} 小时</span>
        </div>
        <div class="detail-stat-row">
          <span class="detail-stat-label">今日时长</span>
          <span class="detail-stat-val">${fmtDurFull(skillTodayMs)}</span>
        </div>
        <div class="detail-stat-row">
          <span class="detail-stat-label">练习次数</span>
          <span class="detail-stat-val">${p.sessions} 次</span>
        </div>
        <div class="detail-stat-row">
          <span class="detail-stat-label">完成进度</span>
          <span class="detail-stat-val">${pct.toFixed(4)}%</span>
        </div>
        <div class="detail-stat-row">
          <span class="detail-stat-label">预计完成</span>
          <span class="detail-stat-val">${calculateCompletionDays(p)} 天</span>
        </div>
      </div>
      <div class="skill-detail-progress">
        <div class="detail-progress-bar">
          <div class="detail-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="detail-progress-label">${(GOAL_MS/3600000 - p.accumulatedMs/3600000).toFixed(1)} 小时剩余</div>
      </div>
      <div class="modal-actions" style="margin-top:16px">
        <button class="cancel" onclick="document.getElementById('skillDetailModal').remove()">关闭</button>
      </div>
    </div>
  `;

  document.querySelector('.content').appendChild(modal);
}

// ==================== 进度图表页面 — 累计专注时长折线图 ====================
function renderProgressChart() {
  const container = document.getElementById('progressChart');
  if (!container) return;

  const projectId = currentStatsProject || D.activeProject;

  // 按日期聚合（使用 YYYY-MM-DD 格式便于排序）
  const dailyData = {};
  D.history.filter(h => h.projectId === projectId).forEach(h => {
    const d = new Date(h.timestamp);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    if (!dailyData[dateKey]) dailyData[dateKey] = { ms: 0, date: d };
    dailyData[dateKey].ms += h.durationMs;
  });

  // 按日期键排序（字符串格式 YYYY-MM-DD 可直接排序）
  const dates = Object.keys(dailyData).sort();
  if (dates.length === 0) {
    container.innerHTML = '<div class="empty-chart">暂无练习记录</div>';
    return;
  }

  // 计算累计时长
  let cumulative = 0;
  const cumulativeData = dates.map(dateKey => {
    cumulative += dailyData[dateKey].ms;
    return { date: dateKey, dateObj: dailyData[dateKey].date, hours: cumulative / 3600000 };
  });

  const chartData = cumulativeData;
  const maxHours = Math.min(Math.max(...chartData.map(d => d.hours), 1), 10000);

  const width = container.clientWidth - 40;
  const height = 320;
  const padding = { top: 20, right: 16, bottom: 90, left: 46 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Y轴刻度
  const yTicks = 5;
  let yStep;
  if (maxHours <= 10) yStep = 2;
  else if (maxHours <= 50) yStep = 10;
  else if (maxHours <= 200) yStep = 50;
  else if (maxHours <= 1000) yStep = 200;
  else if (maxHours <= 5000) yStep = 1000;
  else yStep = 2000;
  const yMax = Math.min(yStep * yTicks, 10000);

  // 数据点坐标
  const points = chartData.map((d, i) => {
    const x = padding.left + (i / (chartData.length - 1 || 1)) * chartWidth;
    const y = padding.top + chartHeight - (d.hours / yMax) * chartHeight;
    return { x, y, hours: d.hours, date: d.date };
  });

  // Y轴标签
  let yLabels = '';
  for (let i = 0; i <= yTicks; i++) {
    const val = yStep * i;
    const y = padding.top + chartHeight - (chartHeight / yTicks) * i;
    const label = val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val + 'h';
    yLabels += `<text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" fill="var(--text3)" font-size="10">${label}</text>`;
  }

  // ===== 动态X轴刻度（尺子式：长=年，中=月，短=日） =====
  const firstDate = cumulativeData[0].dateObj;
  const lastDate = cumulativeData[cumulativeData.length - 1].dateObj;
  const totalDays = (lastDate - firstDate) / 86400000 + 1;

  // 根据数据跨度决定标注密度
  let showYear = false, showMonth = false, showDay = false;
  if (totalDays <= 14) { showDay = true; }
  else if (totalDays <= 90) { showMonth = true; showDay = true; }
  else if (totalDays <= 730) { showMonth = true; }
  else { showYear = true; showMonth = true; }

  // 生成X轴刻度
  let xTicks = '';
  let xLabels = '';

  // 辅助：日期转X坐标
  function dateToX(d) {
    const t = (d - firstDate) / (lastDate - firstDate || 1);
    return padding.left + t * chartWidth;
  }

  // ===== 年份标注线（起点 + 每个跨年处） =====
  // 总是显示年份标注，让用户清楚时间范围
  const yearMarkers = [];
  
  // 起点：标注开始年份
  yearMarkers.push({ date: firstDate, year: firstDate.getFullYear(), isStart: true });
  
  // 跨年处：找出所有年份变化点（1月1日）
  let prevYear = firstDate.getFullYear();
  let cur = new Date(firstDate.getFullYear(), 0, 1);
  cur.setFullYear(cur.getFullYear() + 1); // 下一年1月1日
  
  while (cur <= lastDate) {
    if (cur.getFullYear() > prevYear) {
      yearMarkers.push({ date: new Date(cur), year: cur.getFullYear(), isStart: false });
    }
    prevYear = cur.getFullYear();
    cur.setFullYear(cur.getFullYear() + 1);
  }

  // 找出所有需要标注年份的X坐标
  const yearXSet = new Set();
  yearMarkers.forEach(marker => {
    const x = dateToX(marker.date);
    if (x >= padding.left - 1 && x <= padding.left + chartWidth + 1) {
      yearXSet.add(Math.round(x));
    }
  });

  // 月份标签（用小圆点代替刻度线）
  if (showMonth) {
    const monthNames = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
    let curM = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
    const endM = new Date(lastDate.getFullYear(), lastDate.getMonth() + 1, 1);
    while (curM <= endM) {
      if (curM < firstDate) { curM.setMonth(curM.getMonth() + 1); continue; }
      const x = dateToX(curM);
      if (x >= padding.left - 1 && x <= padding.left + chartWidth + 1) {
        const isYearMark = yearXSet.has(Math.round(x));
        // 用小圆点代替刻度线，年份位置用大黑点，其他用小灰点
        const r = isYearMark ? 3 : 2;
        const fill = isYearMark ? 'var(--text)' : 'var(--text2)';
        xTicks += `<circle cx="${x}" cy="${padding.top + chartHeight + 8}" r="${r}" fill="${fill}"/>`;
        // 月份标签
        xLabels += `<text x="${x}" y="${padding.top + chartHeight + 26}" text-anchor="middle" fill="var(--text3)" font-size="9">${monthNames[curM.getMonth()]}</text>`;
      }
      curM.setMonth(curM.getMonth() + 1);
    }
  }

  // 年份标签（黑色胶囊背景+白字）
  yearMarkers.forEach(marker => {
    const x = dateToX(marker.date);
    if (x < padding.left - 1 || x > padding.left + chartWidth + 1) return;
    // 仅原点：连接线从X轴到年份胶囊
    if (marker.isStart) {
      xLabels += `<line x1="${x}" y1="${padding.top + chartHeight}" x2="${x}" y2="${padding.top + chartHeight + 34}" stroke="var(--text)" stroke-width="1" stroke-dasharray="2,2" opacity="0.3"/>`;
    }
    // 黑色圆角背景
    const yearText = marker.year.toString();
    const bgWidth = yearText.length * 7 + 10;
    xLabels += `<rect x="${x - bgWidth/2}" y="${padding.top + chartHeight + 36}" width="${bgWidth}" height="16" rx="8" fill="var(--text)"/>`;
    // 白色年份文字
    xLabels += `<text x="${x}" y="${padding.top + chartHeight + 48}" text-anchor="middle" fill="var(--bg)" font-size="10" font-weight="500">${marker.year}</text>`;
  });

  // 短刻度：日期（仅在短跨度时显示，用更小的点）
  if (showDay) {
    const dayCount = cumulativeData.length;
    const step = Math.max(1, Math.ceil(dayCount / 8));
    cumulativeData.forEach((d, i) => {
      if (i % step !== 0 && i !== dayCount - 1) return;
      const dd = d.dateObj;
      const x = dateToX(dd);
      if (x < padding.left - 1 || x > padding.left + chartWidth + 1) return;
      // 小灰点
      xTicks += `<circle cx="${x}" cy="${padding.top + chartHeight + 4}" r="1.5" fill="var(--text3)"/>`;
      // 日期标签
      const label = dd.getDate() + '日';
      xLabels += `<text x="${x}" y="${padding.top + chartHeight + 58}" text-anchor="middle" fill="var(--text3)" font-size="9">${label}</text>`;
    });
  }

  // 网格线
  let gridLines = '';
  for (let i = 0; i <= yTicks; i++) {
    const y = padding.top + (chartHeight / yTicks) * i;
    gridLines += `<line x1="${padding.left}" y1="${y}" x2="${padding.left + chartWidth}" y2="${y}" stroke="var(--border)" stroke-width="1"/>`;
  }

  // 曲线和面积
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `M ${padding.left} ${padding.top + chartHeight} L ${linePath.replace('M ', '')} L ${points[points.length - 1].x} ${padding.top + chartHeight} Z`;
  const dots = points.length <= 60 ? points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="2.5" fill="var(--text)" stroke="var(--bg)" stroke-width="1.5"/>`).join('') : '';

  // 10000h目标线
  const goalY = padding.top + chartHeight - (10000 / yMax) * chartHeight;
  const goalLine = goalY >= padding.top ?
    `<line x1="${padding.left}" y1="${goalY}" x2="${padding.left + chartWidth}" y2="${goalY}" stroke="var(--text2)" stroke-width="1" stroke-dasharray="4,4"/>
     <text x="${padding.left + chartWidth}" y="${goalY - 4}" text-anchor="end" fill="var(--text3)" font-size="9">10000h</text>` : '';

  // 统计数据
  const totalHours = cumulativeData[cumulativeData.length - 1].hours;
  const totalMs = cumulative;
  const activeDays = chartData.length;
  const avgMsPerDay = activeDays > 0 ? totalMs / activeDays : 0;

  // 根据是否显示多层刻度调整底部padding
  const bottomOffset = (showYear && showMonth) ? 48 : (showMonth && showDay) ? 48 : 24;

  container.innerHTML = `
    <div class="chart-header">
      <div class="chart-stat"><span class="chart-stat-val">${formatSmartDur(totalMs)}</span><span class="chart-stat-lbl">总时长</span></div>
      <div class="chart-stat"><span class="chart-stat-val">${activeDays}</span><span class="chart-stat-lbl">天</span></div>
      <div class="chart-stat"><span class="chart-stat-val">${formatSmartDur(avgMsPerDay)}</span><span class="chart-stat-lbl">日均</span></div>
    </div>
    <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:${height}px">
      ${gridLines}
      <path d="${areaPath}" fill="rgba(0,0,0,0.03)"/>
      <path d="${linePath}" fill="none" stroke="var(--text)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
      ${goalLine}
      ${yLabels}
      <!-- X轴基线 -->
      <line x1="${padding.left}" y1="${padding.top + chartHeight}" x2="${padding.left + chartWidth}" y2="${padding.top + chartHeight}" stroke="var(--text2)" stroke-width="1"/>
      ${xTicks}
      ${xLabels}
    </svg>
    <div class="chart-legend">
      <span>完成: ${(totalHours / 10000 * 100).toFixed(4)}%</span>
    </div>
  `;
}

// ==================== 日历页面 ====================
// 日历视图状态: 'day' | 'month' | 'year'
let calendarViewMode = 'day';
let calendarCurrentDate = new Date();

function renderCalendar() {
  const header = document.getElementById('calendarHeader');
  const grid = document.getElementById('calendarGrid');
  if (!header || !grid) return;

  // 绑定双击事件
  grid.ondblclick = () => {
    if (calendarViewMode === 'day') {
      calendarViewMode = 'month';
    } else if (calendarViewMode === 'month') {
      calendarViewMode = 'year';
    }
    renderCalendar();
  };

  switch (calendarViewMode) {
    case 'day':
      renderDayView(header, grid);
      break;
    case 'month':
      renderMonthView(header, grid);
      break;
    case 'year':
      renderYearView(header, grid);
      break;
  }
}

// 日视图 - 原有的日历
function renderDayView(header, grid) {
  const projectId = currentStatsProject || D.activeProject;
  const year = calendarCurrentDate.getFullYear();
  const month = calendarCurrentDate.getMonth();

  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  header.innerHTML = `<div class="calendar-title" onclick="onCalendarTitleClick()">${year}年 ${monthNames[month]}</div>`;

  // 该技能的每日练习时长
  const dailyMs = {};
  D.history.filter(h => h.projectId === projectId).forEach(h => {
    const date = dateStr(h.timestamp);
    dailyMs[date] = (dailyMs[date] || 0) + h.durationMs;
  });

  const dailyGoalMs = (D.settings?.dailyGoal || 60) * 60000;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date().getDate();
  const isCurrentMonth = year === new Date().getFullYear() && month === new Date().getMonth();

  let html = '<div class="calendar-weekdays">';
  ['日', '一', '二', '三', '四', '五', '六'].forEach(d => {
    html += `<div class="calendar-weekday">${d}</div>`;
  });
  html += '</div><div class="calendar-days">';

  for (let i = 0; i < firstDay; i++) {
    html += '<div class="calendar-day empty"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr_val = new Date(year, month, day).toDateString();
    const ms = dailyMs[dateStr_val] || 0;
    const hasFocus = ms > 0;
    const goalMet = ms >= dailyGoalMs;
    const isToday = isCurrentMonth && day === today;

    let stateClass = '';
    if (goalMet) stateClass = 'goal-met';
    else if (hasFocus) stateClass = 'has-focus';

    const tooltipContent = ms > 0 ? fmtDur(ms) : '无记录';

    html += `
      <div class="calendar-day${isToday ? ' today' : ''} ${stateClass}">
        <span class="day-num">${day}</span>
        ${hasFocus ? `<div class="day-tooltip">${tooltipContent}</div>` : ''}
      </div>
    `;
  }

  html += '</div>';
  grid.innerHTML = html;

  // 更新目标进度显示（日视图）
  updateGoalProgress('day', year, month);
}

// 更新目标进度显示
function updateGoalProgress(viewMode, year, month) {
  const dailyGoalMs = (D.settings?.dailyGoal || 60) * 60000;
  const projectId = currentStatsProject || D.activeProject;
  
  const goalTitle = document.getElementById('goalTitle');
  const goalLabel = document.getElementById('goalLabel');
  const goalText = document.getElementById('dailyGoalText');
  const goalPct = document.getElementById('dailyGoalPct');
  const goalBar = document.getElementById('dailyGoalBar');
  
  if (!goalTitle || !goalLabel || !goalText || !goalPct || !goalBar) return;
  
  let progressMs = 0;
  let goalMs = 0;
  let titleLabel = '';
  let unitLabel = '';
  
  switch (viewMode) {
    case 'day':
      // 今日进度
      const today = new Date().toDateString();
      progressMs = D.history
        .filter(h => h.projectId === projectId && dateStr(h.timestamp) === today)
        .reduce((sum, h) => sum + h.durationMs, 0);
      goalMs = dailyGoalMs;
      titleLabel = '今日目标';
      unitLabel = '每日目标';
      break;
      
    case 'month':
      // 本月进度
      progressMs = D.history
        .filter(h => {
          const d = new Date(h.timestamp);
          return h.projectId === projectId && d.getFullYear() === year && d.getMonth() === month;
        })
        .reduce((sum, h) => sum + h.durationMs, 0);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      goalMs = dailyGoalMs * daysInMonth;
      titleLabel = '本月目标';
      unitLabel = '本月目标';
      break;
      
    case 'year':
      // 本年进度
      progressMs = D.history
        .filter(h => {
          const d = new Date(h.timestamp);
          return h.projectId === projectId && d.getFullYear() === year;
        })
        .reduce((sum, h) => sum + h.durationMs, 0);
      goalMs = dailyGoalMs * 365;
      titleLabel = '本年目标';
      unitLabel = '本年目标';
      break;
  }
  
  const pct = Math.min(progressMs / goalMs * 100, 100);
  const goalHours = Math.round(goalMs / 3600000);
  
  goalTitle.textContent = titleLabel + '进度';
  goalLabel.innerHTML = `${unitLabel} <span id="dailyGoalText">${goalHours}</span> 小时`;
  goalPct.textContent = pct.toFixed(0) + '%';
  goalBar.style.width = pct + '%';
}

// 月视图 - 显示12个月，含每月目标进度
function renderMonthView(header, grid) {
  const projectId = currentStatsProject || D.activeProject;
  const year = calendarCurrentDate.getFullYear();
  const dailyGoalMs = (D.settings?.dailyGoal || 60) * 60000;

  header.innerHTML = `<div class="calendar-title" onclick="onCalendarTitleClick()">${year}年</div>`;

  // 计算每月专注时长
  const monthlyMs = {};
  D.history.filter(h => h.projectId === projectId).forEach(h => {
    const d = new Date(h.timestamp);
    if (d.getFullYear() === year) {
      const key = d.getMonth();
      monthlyMs[key] = (monthlyMs[key] || 0) + h.durationMs;
    }
  });

  const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const currentMonth = new Date().getMonth();
  const isCurrentYear = year === new Date().getFullYear();

  let html = '<div class="month-grid">';
  for (let i = 0; i < 12; i++) {
    const ms = monthlyMs[i] || 0;
    const isToday = isCurrentYear && i === currentMonth;
    
    // 计算每月目标进度
    const daysInMonth = new Date(year, i + 1, 0).getDate();
    const monthGoalMs = dailyGoalMs * daysInMonth;
    const progressPct = Math.min(ms / monthGoalMs * 100, 100);
    const goalMet = progressPct >= 100;
    const hasFocus = ms > 0;
    
    const durationLabel = ms > 0 ? formatShortDur(ms) : '';
    const pctLabel = hasFocus ? Math.round(progressPct) + '%' : '';

    let stateClass = '';
    if (goalMet) stateClass = 'goal-met';
    else if (hasFocus) stateClass = 'has-focus';

    html += `
      <div class="month-item${isToday ? ' today' : ''} ${stateClass}" onclick="selectMonth(${i})">
        <span class="month-name">${monthNames[i]}</span>
        ${hasFocus ? `<span class="month-duration">${durationLabel}</span>` : ''}
        ${hasFocus ? `<span class="month-pct">${pctLabel}</span>` : ''}
      </div>
    `;
  }
  html += '</div>';
  grid.innerHTML = html;
  
  // 更新目标进度显示（月视图 - 显示当前实际月份的目标）
  const now = new Date();
  updateGoalProgress('month', now.getFullYear(), now.getMonth());
}

// 年视图 - 显示所有年份，含每年目标进度
function renderYearView(header, grid) {
  const projectId = currentStatsProject || D.activeProject;
  const dailyGoalMs = (D.settings?.dailyGoal || 60) * 60000;
  const yearGoalMs = dailyGoalMs * 365;

  // 获取所有有记录的年份
  const years = [...new Set(D.history
    .filter(h => h.projectId === projectId)
    .map(h => new Date(h.timestamp).getFullYear()))]
    .sort((a, b) => b - a);

  // 至少显示当前年份
  const currentYear = new Date().getFullYear();
  if (years.length === 0) years.push(currentYear);
  if (!years.includes(currentYear)) years.unshift(currentYear);

  header.innerHTML = `<div class="calendar-title">选择年份</div>`;

  // 计算每年专注时长
  const yearlyMs = {};
  D.history.filter(h => h.projectId === projectId).forEach(h => {
    const year = new Date(h.timestamp).getFullYear();
    yearlyMs[year] = (yearlyMs[year] || 0) + h.durationMs;
  });

  let html = '<div class="year-grid">';
  years.forEach(year => {
    const ms = yearlyMs[year] || 0;
    const isToday = year === currentYear;
    
    // 计算每年目标进度
    const progressPct = Math.min(ms / yearGoalMs * 100, 100);
    const goalMet = progressPct >= 100;
    const hasFocus = ms > 0;
    
    const durationLabel = ms > 0 ? formatShortDur(ms) : '';
    const pctLabel = hasFocus ? Math.round(progressPct) + '%' : '';

    let stateClass = '';
    if (goalMet) stateClass = 'goal-met';
    else if (hasFocus) stateClass = 'has-focus';

    html += `
      <div class="year-item${isToday ? ' today' : ''} ${stateClass}" onclick="selectYear(${year})">
        <span class="year-name">${year}年</span>
        ${hasFocus ? `<span class="year-duration">${durationLabel}</span>` : ''}
        ${hasFocus ? `<span class="year-pct">${pctLabel}</span>` : ''}
      </div>
    `;
  });
  html += '</div>';
  grid.innerHTML = html;
  
  // 更新目标进度显示（年视图 - 显示当前实际年份的目标）
  const now = new Date();
  updateGoalProgress('year', now.getFullYear(), 0);
}

// 点击标题切换视图
function onCalendarTitleClick() {
  if (calendarViewMode === 'day') {
    calendarViewMode = 'month';
  } else if (calendarViewMode === 'month') {
    calendarViewMode = 'year';
  }
  renderCalendar();
}

// 选择月份
function selectMonth(month) {
  calendarCurrentDate.setMonth(month);
  calendarViewMode = 'day';
  renderCalendar();
}

// 选择年份
function selectYear(year) {
  calendarCurrentDate.setFullYear(year);
  calendarViewMode = 'month';
  renderCalendar();
}

// 格式化智能时长（s→m→h 自动切换）
function formatSmartDur(ms) {
  if (ms <= 0) return '0s';
  const totalSec = ms / 1000;
  if (totalSec < 60) {
    // 秒级，保留小数
    return totalSec < 10 ? totalSec.toFixed(1) + 's' : Math.round(totalSec) + 's';
  }
  const totalMin = totalSec / 60;
  if (totalMin < 60) {
    // 分钟级
    return totalMin < 10 ? totalMin.toFixed(1) + 'm' : Math.round(totalMin) + 'm';
  }
  const totalH = totalMin / 60;
  // 小时级
  return totalH < 100 ? totalH.toFixed(1) + 'h' : totalH.toFixed(0) + 'h';
}

// 格式化短时长（用于月/年视图）
function formatShortDur(ms) {
  const hours = ms / 3600000;
  if (hours >= 1) {
    return `${hours.toFixed(1)}h`;
  }
  const mins = ms / 60000;
  if (mins >= 1) {
    return `${Math.round(mins)}m`;
  }
  return `${Math.round(ms / 1000)}s`;
}

// ==================== 全部记录页面 ====================
function renderAllRecords() {
  const container = document.getElementById('allRecordsList');
  if (!container) return;

  // 初始化日期筛选器
  initDateFilter();

  const projectHistory = getFilteredRecords();

  if (projectHistory.length === 0) {
    container.innerHTML = '<div class="empty-records">暂无练习记录</div>';
    return;
  }

  const grouped = {};
  projectHistory.slice().reverse().forEach(h => {
    const date = dateStr(h.timestamp);
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(h);
  });

  let html = '';
  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

  sortedDates.forEach((date, idx) => {
    const records = grouped[date];
    const totalMs = records.reduce((sum, r) => sum + r.durationMs, 0);
    const isToday = new Date(date).toDateString() === new Date().toDateString();
    const dateLabel = isToday ? '今天' : formatDateFull(date);
    const expanded = idx < 3 ? 'expanded' : '';

    html += `
      <div class="record-group ${expanded}">
        <div class="record-group-header" onclick="toggleRecordGroup(this)">
          <div class="record-group-left">
            <svg class="record-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            <span class="record-date">${dateLabel}</span>
          </div>
          <span class="record-total">${fmtDur(totalMs)}</span>
        </div>
        <div class="record-list">
          ${records.map(r => {
            const isPomo = r.pomoComplete === true || r.pomoComplete === 'true' || r.pomoComplete === 1;
            const tag = isPomo 
              ? '<span class="record-tag pomo">番茄</span>' 
              : '<span class="record-tag free">自由</span>';
            return `
              <div class="record-item">
                <div class="record-info">
                  <span class="record-name">${r.name}${tag}</span>
                  <span class="record-time">${new Date(r.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <span class="record-duration">${fmtDur(r.durationMs)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function toggleRecordGroup(header) {
  const group = header.closest('.record-group');
  group.classList.toggle('expanded');
}

function formatDateFull(dateStr_val) {
  const d = new Date(dateStr_val);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

function searchRecords() {
  const query = document.getElementById('recordSearch')?.value?.toLowerCase() || '';
  const container = document.getElementById('allRecordsList');
  if (!container) return;

  const projectId = currentStatsProject || D.activeProject;
  let filtered = D.history.filter(h => h.projectId === projectId);

  if (query) {
    filtered = filtered.filter(h =>
      h.name?.toLowerCase().includes(query) ||
      dateStr(h.timestamp).includes(query)
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-records">未找到匹配记录</div>';
    return;
  }

  let html = '';
  filtered.slice().reverse().forEach(r => {
    const isPomo = r.pomoComplete === true || r.pomoComplete === 'true' || r.pomoComplete === 1;
    const tag = isPomo ? '<span class="record-tag pomo">番茄</span>' : '<span class="record-tag free">自由</span>';
    html += `
      <div class="record-item">
        <div class="record-info">
          <span class="record-name">${r.name}${tag}</span>
          <span class="record-time">${formatDateFull(dateStr(r.timestamp))}</span>
        </div>
        <span class="record-duration">${fmtDur(r.durationMs)}</span>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ==================== DATE FILTER ====================

// 筛选状态
let filterState = { year: '', month: '', day: '' };
let currentPickerType = null;
let pickerTempValue = '';

function initDateFilter() {
  // 不再需要初始化 select，改为更新 pill 显示
  updateFilterPills();
}

function updateFilterPills() {
  const yearLabel = document.getElementById('filterYearLabel');
  const monthLabel = document.getElementById('filterMonthLabel');
  const dayLabel = document.getElementById('filterDayLabel');
  const yearPill = document.getElementById('filterYearPill');
  const monthPill = document.getElementById('filterMonthPill');
  const dayPill = document.getElementById('filterDayPill');

  if (yearLabel) yearLabel.textContent = filterState.year ? filterState.year + '年' : '年份';
  if (monthLabel) monthLabel.textContent = filterState.month ? filterState.month + '月' : '月份';
  if (dayLabel) dayLabel.textContent = filterState.day ? filterState.day + '日' : '日期';

  if (yearPill) yearPill.classList.toggle('active', !!filterState.year);
  if (monthPill) monthPill.classList.toggle('active', !!filterState.month);
  if (dayPill) dayPill.classList.toggle('active', !!filterState.day);
}

function openPicker(type) {
  currentPickerType = type;
  const overlay = document.getElementById('pickerOverlay');
  const sheet = document.getElementById('pickerSheet');
  const title = document.getElementById('pickerTitle');
  const body = document.getElementById('pickerBody');
  if (!overlay || !sheet || !title || !body) return;

  let options = [];
  let selectedValue = '';

  switch (type) {
    case 'year':
      title.textContent = '选择年份';
      const projectId = currentStatsProject || D.activeProject;
      const years = [...new Set(D.history
        .filter(h => h.projectId === projectId)
        .map(h => new Date(h.timestamp).getFullYear()))]
        .sort((a, b) => b - a);
      if (years.length === 0) years.push(new Date().getFullYear());
      options = years.map(y => ({ value: String(y), label: y + '年' }));
      selectedValue = filterState.year;
      break;

    case 'month':
      title.textContent = '选择月份';
      if (!filterState.year) {
        showToast('请先选择年份');
        return;
      }
      options = Array.from({length: 12}, (_, i) => ({ value: String(i + 1), label: (i + 1) + '月' }));
      selectedValue = filterState.month;
      break;

    case 'day':
      title.textContent = '选择日期';
      if (!filterState.year || !filterState.month) {
        showToast('请先选择年份和月份');
        return;
      }
      const daysInMonth = new Date(filterState.year, filterState.month, 0).getDate();
      options = Array.from({length: daysInMonth}, (_, i) => ({ value: String(i + 1), label: (i + 1) + '日' }));
      selectedValue = filterState.day;
      break;
  }

  pickerTempValue = selectedValue;

  body.innerHTML = options.map(opt =>
    `<div class="picker-option${opt.value === selectedValue ? ' selected' : ''}" data-value="${opt.value}" onclick="selectPickerOption(this)">${opt.label}</div>`
  ).join('');

  overlay.classList.add('show');
  sheet.classList.add('show');
}

function selectPickerOption(el) {
  // 移除之前的选中
  el.parentElement.querySelectorAll('.picker-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  pickerTempValue = el.dataset.value;
}

function closePicker() {
  const overlay = document.getElementById('pickerOverlay');
  const sheet = document.getElementById('pickerSheet');
  if (overlay) overlay.classList.remove('show');
  if (sheet) sheet.classList.remove('show');
  currentPickerType = null;
}

function confirmPicker() {
  if (!currentPickerType) { closePicker(); return; }

  const prevValue = filterState[currentPickerType];
  filterState[currentPickerType] = pickerTempValue;

  // 如果年份变了，清空月份和日期
  if (currentPickerType === 'year' && prevValue !== pickerTempValue) {
    filterState.month = '';
    filterState.day = '';
  }
  // 如果月份变了，清空日期
  if (currentPickerType === 'month' && prevValue !== pickerTempValue) {
    filterState.day = '';
  }

  closePicker();
  updateFilterPills();
  renderAllRecords();
}

function clearDateFilter() {
  filterState = { year: '', month: '', day: '' };
  updateFilterPills();
  renderAllRecords();
}

function getFilteredRecords() {
  const projectId = currentStatsProject || D.activeProject;
  let filtered = D.history.filter(h => h.projectId === projectId);

  if (filterState.year) {
    filtered = filtered.filter(h => new Date(h.timestamp).getFullYear() === parseInt(filterState.year));
  }
  if (filterState.month) {
    filtered = filtered.filter(h => new Date(h.timestamp).getMonth() + 1 === parseInt(filterState.month));
  }
  if (filterState.day) {
    filtered = filtered.filter(h => new Date(h.timestamp).getDate() === parseInt(filterState.day));
  }

  return filtered;
}

// ==================== HELPERS ====================

function calculateStreak() {
  if (!D.history.length) return 0;
  const dates = [...new Set(D.history.map(h => dateStr(h.timestamp)))].sort();
  if (!dates.length) return 0;
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const lastDate = dates[dates.length - 1];
  if (lastDate !== today && lastDate !== yesterday) return 0;
  let streak = 1;
  for (let i = dates.length - 1; i > 0; i--) {
    const curr = new Date(dates[i]);
    const prev = new Date(dates[i - 1]);
    const diffDays = (curr - prev) / 86400000;
    if (diffDays === 1) streak++;
    else break;
  }
  return streak;
}

function calculateCompletionDays(project) {
  if (project.accumulatedMs >= GOAL_MS) return 0;
  const thirtyDaysAgo = Date.now() - 30 * 86400000;
  const recentHistory = D.history.filter(h => h.projectId === project.id && h.timestamp > thirtyDaysAgo);
  if (recentHistory.length === 0) {
    const totalDays = Math.max(1, (Date.now() - (D.history[0]?.timestamp || Date.now())) / 86400000);
    const avgDaily = project.accumulatedMs / totalDays;
    if (avgDaily === 0) return '∞';
    return Math.ceil((GOAL_MS - project.accumulatedMs) / avgDaily);
  }
  const recentMs = recentHistory.reduce((sum, h) => sum + h.durationMs, 0);
  const avgDaily = recentMs / 30;
  if (avgDaily === 0) return '∞';
  return Math.ceil((GOAL_MS - project.accumulatedMs) / avgDaily);
}

function formatDate(timestamp) {
  const d = new Date(timestamp);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return '今天';
  if (d.toDateString() === new Date(now - 86400000).toDateString()) return '昨天';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function formatDateLabel(dateStr_val) {
  const d = new Date(dateStr_val);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return '今天';
  if (d.toDateString() === new Date(now - 86400000).toDateString()) return '昨天';
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

// 兼容旧函数
function renderStatsMenu() { renderStatsContent(); }
function switchStatsSkill(projectId) { switchStatsProject(projectId); }
function showCompletionDaysFromCard() {
  const project = getProject(currentStatsProject || D.activeProject);
  if (!project) return;

  // 已完成时长（精确到秒）
  const totalSec = project.accumulatedMs / 1000;
  const totalHours = project.accumulatedMs / 3600000;
  let completedLabel;
  if (totalHours >= 1) {
    completedLabel = `${totalHours.toFixed(totalHours >= 100 ? 1 : 2)} 小时`;
  } else if (totalSec >= 60) {
    completedLabel = `${(totalSec / 60).toFixed(2)} 分钟`;
  } else {
    completedLabel = `${totalSec.toFixed(1)} 秒`;
  }

  // 计算日均专注时长（精确显示）
  const thirtyDaysAgo = Date.now() - 30 * 86400000;
  const recentHistory = D.history.filter(h => h.projectId === project.id && h.timestamp > thirtyDaysAgo);
  let avgDailyMs, avgDailyLabel;

  if (recentHistory.length > 0) {
    const recentMs = recentHistory.reduce((sum, h) => sum + h.durationMs, 0);
    avgDailyMs = recentMs / 30;
  } else {
    const totalDays = Math.max(1, (Date.now() - (D.history[0]?.timestamp || Date.now())) / 86400000);
    avgDailyMs = project.accumulatedMs / totalDays;
  }

  // 日均时长精确显示
  const avgSec = avgDailyMs / 1000;
  if (avgDailyMs >= 3600000) {
    avgDailyLabel = `${(avgDailyMs / 3600000).toFixed(2)} 小时`;
  } else if (avgDailyMs >= 60000) {
    avgDailyLabel = `${(avgSec / 60).toFixed(2)} 分钟`;
  } else if (avgSec >= 1) {
    avgDailyLabel = `${avgSec.toFixed(2)} 秒`;
  } else if (avgDailyMs > 0) {
    avgDailyLabel = `${avgDailyMs.toFixed(0)} 毫秒`;
  } else {
    avgDailyLabel = '0';
  }

  // 计算预计完成天数
  const remainingMs = GOAL_MS - project.accumulatedMs;
  let days;
  if (remainingMs <= 0) {
    days = 0;
  } else if (avgDailyMs <= 0) {
    days = Infinity;
  } else {
    days = Math.ceil(remainingMs / avgDailyMs);
  }

  // 转换为年
  const years = (days / 365.25).toFixed(1);

  // 格式化天数显示
  let daysText;
  if (days === 0) {
    daysText = '🎉 已完成 1 万小时目标！';
  } else if (!isFinite(days)) {
    daysText = '暂无数据，开始练习后即可预估';
  } else if (days >= 10000) {
    daysText = `预计 ${days.toLocaleString()} 天后完成 1 万小时`;
  } else {
    daysText = `预计 ${days} 天后完成 1 万小时`;
  }

  let yearsText = '';
  if (days > 0 && isFinite(days)) {
    yearsText = `约 ${years} 年`;
  }

  // 使用已有的 showConfirm 弹窗
  const message = `已完成：${completedLabel}\n日均：${avgDailyLabel}\n\n${daysText}${yearsText ? '\n' + yearsText : ''}`;
  showConfirm(message, null, true);
}
