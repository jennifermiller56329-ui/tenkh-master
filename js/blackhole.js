// ==================== BLACK HOLE PARTICLE SYSTEM ====================
const BH = {
  canvas: null, ctx: null, dpr: 1,
  particles: [],
  currentRadius: 0, targetRadius: 0,
  THRESHOLD_MS: 10 * 3600000,
  MIN_RADIUS: 12,
  MAX_RADIUS: 120,
  initialized: false,
  isRunning: false,
  fadeAlpha: 1,
  ringLineWidth: 2,       // 当前圆环线宽
  targetRingLineWidth: 2, // 目标圆环线宽
  ringAlpha: 0.25,       // 圆环透明度
  targetRingAlpha: 0.25, // 目标圆环透明度
  pauseRequested: false, // 是否请求暂停
  // The ring radius in CANVAS pixels - set by resizeBH
  ringPixelRadius: 100
};

function initBlackHole() {
  BH.canvas = document.getElementById('blackHoleCanvas');
  if (!BH.canvas) return;
  BH.ctx = BH.canvas.getContext('2d');
  BH.dpr = window.devicePixelRatio || 1;
  resizeBH();
  for (let i = 0; i < 40; i++) spawnParticle();
  BH.initialized = true;
  requestAnimationFrame(animateBlackHole);
}

function resizeBH() {
  if (!BH.canvas) return;
  const container = BH.canvas.parentElement;
  const rect = container.getBoundingClientRect();
  const containerW = rect.width;
  const containerH = rect.height;
  
  // Canvas covers the full container
  BH.canvas.width = containerW * BH.dpr;
  BH.canvas.height = containerH * BH.dpr;
  BH.canvas.style.width = containerW + 'px';
  BH.canvas.style.height = containerH + 'px';
  BH.canvas.style.left = '0px';
  BH.canvas.style.top = '0px';
  BH.ctx.setTransform(BH.dpr, 0, 0, BH.dpr, 0, 0);
  
  // Center of canvas = center of container
  BH.cx = containerW / 2;
  BH.cy = containerH / 2;
  
  // Get the ACTUAL rendered radius of the SVG circle
  // SVG viewBox is 280x280, circle cx=140 cy=140 r=120
  // The SVG element fills the container (width:100%, height:100%)
  // So the scale factor = containerW / 280
  const svgScale = containerW / 280;
  // The SVG circle center is at viewBox (140,140) -> pixel (140 * svgScale, 140 * svgScale)
  // The SVG circle radius is 120 -> pixel 120 * svgScale
  BH.ringPixelRadius = 120 * svgScale;
}

function spawnParticle() {
  const angle = Math.random() * Math.PI * 2;
  // Spawn from 30% to 95% of ring radius
  const maxDist = BH.ringPixelRadius * 0.95;
  const minDist = Math.max(BH.currentRadius * 1.5, BH.ringPixelRadius * 0.30);
  const safeMaxDist = Math.max(maxDist, minDist + 1);
  const dist = minDist + Math.random() * (safeMaxDist - minDist);
  
  BH.particles.push({
    x: BH.cx + Math.cos(angle) * dist,
    y: BH.cy + Math.sin(angle) * dist,
    vx: 0, vy: 0,
    baseSize: 1 + Math.random() * 3.5, // More size variety: 1 to 4.5
    opacity: 0.15 + Math.random() * 0.35, // Higher base opacity for more saturation
    life: 1,
    decay: 0.001 + Math.random() * 0.004, // More random decay
    speed: 0.5 + Math.random() * 1.0, // More speed variety
    angle: angle,
    spiralSpeed: (Math.random() - 0.5) * 0.04
  });
}

function updateBlackHoleSize(totalMs) {
  if (totalMs < BH.THRESHOLD_MS) {
    BH.targetRadius = BH.MIN_RADIUS * (totalMs / BH.THRESHOLD_MS);
    if (BH.targetRadius < 3) BH.targetRadius = 3;
  } else {
    const progress = (totalMs - BH.THRESHOLD_MS) / (GOAL_MS - BH.THRESHOLD_MS);
    BH.targetRadius = BH.MIN_RADIUS + (BH.MAX_RADIUS - BH.MIN_RADIUS) * Math.min(progress, 1);
  }
}

function animateBlackHole() {
  if (!BH.initialized || !BH.ctx) return;
  const ctx = BH.ctx;
  const w = BH.canvas.width / BH.dpr;
  const h = BH.canvas.height / BH.dpr;
  ctx.clearRect(0, 0, w, h);

  // Fade alpha
  if (BH.pauseRequested) {
    // 请求暂停时：继续呼吸直到最细，同时粒子消散
    BH.fadeAlpha += (1 - BH.fadeAlpha) * 0.02;
    BH.targetRingLineWidth = 2; // 继续呼吸到最细
    BH.targetRingAlpha = 0.25;
    
    // 当线宽接近最细（2px）时，真正暂停
    if (BH.ringLineWidth >= 1.9) {
      BH.pauseRequested = false;
      BH.isRunning = false; // 真正暂停
    }
  } else if (BH.isRunning) {
    BH.fadeAlpha += (0.7 - BH.fadeAlpha) * 0.03;
    BH.targetRingLineWidth = 2;
    BH.targetRingAlpha = 0.25;
  } else {
    // 真正暂停后：定格在最细状态，缓慢变透明
    BH.fadeAlpha += (1 - BH.fadeAlpha) * 0.02;
    BH.targetRingLineWidth = 2;
    BH.targetRingAlpha = 0.03; // 缓慢变透明
  }

  BH.currentRadius += (BH.targetRadius - BH.currentRadius) * 0.02;
  // 圆环线宽缓动
  BH.ringLineWidth += (BH.targetRingLineWidth - BH.ringLineWidth) * 0.05;
  // 圆环透明度缓动（缓慢）
  BH.ringAlpha += (BH.targetRingAlpha - BH.ringAlpha) * 0.015;
  const r = Math.max(BH.currentRadius, 1);

  // Draw black hole
  const bhAlpha = BH.fadeAlpha;
  const isLight = document.documentElement.classList.contains('light');
  const bhColor = isLight ? '0,0,0' : '255,255,255';
  const grad = ctx.createRadialGradient(BH.cx, BH.cy, 0, BH.cx, BH.cy, r);
  grad.addColorStop(0, `rgba(${bhColor},${0.95 * bhAlpha})`);
  grad.addColorStop(0.5, `rgba(${bhColor},${0.8 * bhAlpha})`);
  grad.addColorStop(0.75, `rgba(${bhColor},${0.4 * bhAlpha})`);
  grad.addColorStop(1, `rgba(${bhColor},0)`);
  ctx.beginPath();
  ctx.arc(BH.cx, BH.cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  if (r > 2) {
    ctx.beginPath();
    ctx.arc(BH.cx, BH.cy, r * 0.95, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${bhColor},${BH.ringAlpha * bhAlpha})`;
    ctx.lineWidth = BH.ringLineWidth;
    ctx.stroke();
  }

  // Particle boundary = 85% of ring radius (safely inside)
  const boundary = BH.ringPixelRadius * 0.85;
  const absorptionRadius = Math.max(r, 8);
  
  for (let i = BH.particles.length - 1; i >= 0; i--) {
    const p = BH.particles[i];

    if (!BH.isRunning || BH.pauseRequested) {
      p.life -= 0.006;
      if (p.life <= 0) { BH.particles.splice(i, 1); continue; }
      const dist = Math.sqrt((p.x - BH.cx) ** 2 + (p.y - BH.cy) ** 2);
      const distRatio = Math.min(dist / boundary, 1);
      const size = p.baseSize * (0.3 + distRatio * 0.7) * p.life;
      const saturation = (1 - distRatio) * 0.8 + 0.2;
      const alpha = p.opacity * p.life * saturation * BH.fadeAlpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(size, 0.5), 0, Math.PI * 2);
      const pColor = document.documentElement.classList.contains('light') ? '0,0,0' : '255,255,255';
      ctx.fillStyle = `rgba(${pColor},${Math.min(alpha, 0.9)})`;
      ctx.fill();
      continue;
    }

    const dx = BH.cx - p.x;
    const dy = BH.cy - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Absorption check
    if (dist <= absorptionRadius) {
      BH.particles.splice(i, 1);
      spawnParticle();
      continue;
    }

    // Gravitational pull
    const distFactor = 1 + Math.max(0, 1 - dist / BH.ringPixelRadius) * 4;
    const force = p.speed * distFactor / Math.max(dist, 1);
    p.vx += dx * force * 0.02;
    p.vy += dy * force * 0.02;

    // Spiral
    p.angle += p.spiralSpeed;
    const perpX = -Math.sin(p.angle) * p.spiralSpeed * dist * 0.1;
    const perpY = Math.cos(p.angle) * p.spiralSpeed * dist * 0.1;
    p.vx += perpX * 0.05;
    p.vy += perpY * 0.05;

    // Damping
    p.vx *= 0.97;
    p.vy *= 0.97;

    // Move
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;

    // HARD BOUNDARY: must stay inside the ring
    const pdx = p.x - BH.cx;
    const pdy = p.y - BH.cy;
    const pdist = Math.sqrt(pdx * pdx + pdy * pdy);
    if (pdist > boundary) {
      p.x = BH.cx + (pdx / pdist) * boundary * 0.98;
      p.y = BH.cy + (pdy / pdist) * boundary * 0.98;
      // Kill outward velocity
      const nx = pdx / pdist;
      const ny = pdy / pdist;
      const dot = p.vx * nx + p.vy * ny;
      if (dot > 0) {
        p.vx -= dot * nx;
        p.vy -= dot * ny;
      }
    }

    // Post-move absorption
    const postDist = Math.sqrt((BH.cx - p.x) ** 2 + (BH.cy - p.y) ** 2);
    if (postDist <= absorptionRadius) {
      BH.particles.splice(i, 1);
      spawnParticle();
      continue;
    }

    if (p.life <= 0) { BH.particles.splice(i, 1); spawnParticle(); continue; }

    const distRatio = Math.min(dist / boundary, 1);
    const size = p.baseSize * (0.3 + distRatio * 0.7) * p.life;
    const saturation = (1 - distRatio) * 0.8 + 0.2;
    const alpha = p.opacity * p.life * saturation;

    // Stretch deformation
    const vel = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    const stretch = 1 + Math.min(vel * 0.15, 1.2);
    const drawAngle = Math.atan2(p.vy, p.vx);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(drawAngle);
    ctx.scale(stretch, 1 / Math.sqrt(stretch));
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(size, 0.5), 0, Math.PI * 2);
    const pColor = document.documentElement.classList.contains('light') ? '0,0,0' : '255,255,255';
    ctx.fillStyle = `rgba(${pColor},${Math.min(alpha, 0.9)})`;
    ctx.fill();
    ctx.restore();
  }

  if (BH.isRunning) {
    while (BH.particles.length < 35) spawnParticle();
    if (BH.particles.length > 60) BH.particles.splice(0, BH.particles.length - 60);
  }

  requestAnimationFrame(animateBlackHole);
}
