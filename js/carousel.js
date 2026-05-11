// ===== 3D滚筒式技能选择器 =====
console.log('[DEBUG] carousel.js loaded');

let carouselState = {
  currentIndex: 0,
  projects: [],
  touchStartX: 0,
  isDragging: false,
  translateX: 0,
  onSelect: null
};

function openSkillCarousel(onSelect) {
  if (typeof D === 'undefined' || !D.projects) {
    showToast('加载中，请稍候...');
    return;
  }
  
  carouselState.projects = D.projects.filter(p => p.id !== 'default');
  carouselState.currentIndex = 0;
  carouselState.onSelect = onSelect;
  
  if (carouselState.projects.length === 0) {
    showToast('暂无技能，请先添加');
    return;
  }
  
  renderCarouselCards();
  const carousel = document.getElementById('skillCarousel');
  if (carousel) carousel.classList.add('active');
  
  const activeIndex = carouselState.projects.findIndex(p => p.id === D.activeProject);
  if (activeIndex > 0) {
    setTimeout(() => {
      carouselState.currentIndex = activeIndex;
      updateCarouselPosition(false);
    }, 100);
  }
}

function closeSkillCarousel() {
  const carousel = document.getElementById('skillCarousel');
  if (carousel) carousel.classList.remove('active');
}

function renderCarouselCards() {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  track.innerHTML = '';
  
  carouselState.projects.forEach((p, i) => {
    const pct = Math.min(p.accumulatedMs / GOAL_MS * 100, 100);
    const card = document.createElement('div');
    card.className = 'carousel-card' + (i === carouselState.currentIndex ? ' active' : '');
    card.dataset.index = i;
    card.innerHTML = `
      <div class="carousel-card-inner">
        <div class="carousel-card-name">${p.name}</div>
        <div class="carousel-card-meta">
          <span>${p.sessions} 次练习</span>
          <span>${fmtDur(p.accumulatedMs)}</span>
        </div>
        <div class="carousel-card-bar">
          <div class="carousel-card-bar-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
    card.addEventListener('click', () => selectCarouselCard(i));
    track.appendChild(card);
  });
  
  updateCarouselPosition(false);
}

function updateCarouselPosition(animate) {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  const cards = track.querySelectorAll('.carousel-card');
  const cardWidth = 256;
  
  track.style.transition = animate ? 'transform .4s cubic-bezier(.4,0,.2,1)' : 'none';
  track.style.transform = `translateX(${-carouselState.currentIndex * cardWidth}px)`;
  
  cards.forEach((card, i) => {
    card.classList.toggle('active', i === carouselState.currentIndex);
  });
}

function selectCarouselCard(index) {
  const project = carouselState.projects[index];
  if (project && carouselState.onSelect) {
    carouselState.onSelect(project);
  }
  closeSkillCarousel();
}

// ===== 卡片堆叠布局（技能页面）=====
let stackedCardsState = {
  currentIndex: 0,
  projects: []
};

function initStackedCards() {
  console.log('[DEBUG] initStackedCards called');
  
  const container = document.getElementById('stackedCardsContainer');
  if (!container) {
    console.error('[DEBUG] container not found');
    return;
  }
  
  if (typeof D === 'undefined' || !D.projects) {
    setTimeout(initStackedCards, 100);
    return;
  }
  
  stackedCardsState.projects = D.projects.filter(p => p.id !== 'default');
  
  if (stackedCardsState.projects.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text2)">还没有技能，点击下方添加</div>';
    return;
  }
  
  const activeIndex = stackedCardsState.projects.findIndex(p => p.id === D.activeProject);
  stackedCardsState.currentIndex = activeIndex >= 0 ? activeIndex : 0;
  
  renderStackedCards();
}

function renderStackedCards() {
  const container = document.getElementById('stackedCardsContainer');
  if (!container) return;
  
  const projects = stackedCardsState.projects;
  if (projects.length === 0) return;
  
  // 显示当前技能卡片
  const p = projects[stackedCardsState.currentIndex];
  const pct = Math.min(p.accumulatedMs / GOAL_MS * 100, 100);
  
  container.innerHTML = `
    <div class="stacked-cards-wrapper">
      <div class="stacked-card active" onclick="handleStackedCardSelect()">
        <div class="stacked-card-inner">
          <div class="stacked-card-name">${p.name}</div>
          <div class="stacked-card-meta">${p.sessions} 次 · ${fmtDur(p.accumulatedMs)} · ${pct.toFixed(2)}%</div>
          <div class="stacked-card-bar">
            <div class="stacked-card-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      </div>
    </div>
    <div class="stacked-cards-nav">
      ${projects.map((_, i) => `<div class="stacked-nav-dot${i === stackedCardsState.currentIndex ? ' active' : ''}" onclick="goToStackedCard(${i})"></div>`).join('')}
    </div>
  `;
}

function handleStackedCardSelect() {
  const p = stackedCardsState.projects[stackedCardsState.currentIndex];
  if (p && typeof selectProject === 'function') {
    selectProject(p.id);
    showToast('已选择 ' + p.name);
  }
}

function goToStackedCard(index) {
  if (index < 0 || index >= stackedCardsState.projects.length) return;
  stackedCardsState.currentIndex = index;
  renderStackedCards();
}

// 上下滑动切换
document.addEventListener('DOMContentLoaded', function() {
  let touchStartY = 0;
  const container = document.getElementById('stackedCardsContainer');
  if (container) {
    container.addEventListener('touchstart', function(e) {
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    
    container.addEventListener('touchend', function(e) {
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      if (deltaY < -50 && stackedCardsState.currentIndex < stackedCardsState.projects.length - 1) {
        goToStackedCard(stackedCardsState.currentIndex + 1);
      } else if (deltaY > 50 && stackedCardsState.currentIndex > 0) {
        goToStackedCard(stackedCardsState.currentIndex - 1);
      }
    }, { passive: true });
  }
});
