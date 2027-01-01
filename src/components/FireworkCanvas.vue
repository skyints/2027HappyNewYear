<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  enabled: { type: Boolean, default: true },
  getEnergy: { type: Function, default: null }
})
const emit = defineEmits(['burst', 'launch'])

const canvasRef = ref(null)
let ctx = null
let width = 0
let height = 0
let dpr = 1
let rafId = 0
let rockets = []
let particles = []
let hazes = []
let nextPhraseAt = 0
let lastBeatAt = 0
let phraseIndex = 0
let alive = true

const GOLD = ['#f6e4bd', '#e8c17c', '#fff6e5', '#d6a35c']
const WARM = ['#f6e4bd', '#e8c17c', '#e2926c', '#c85a4a', '#fff6e5']
const MAX_PARTICLES = 760

function resize() {
  if (!canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = rect.width
  height = rect.height
  canvasRef.value.width = Math.floor(width * dpr)
  canvasRef.value.height = Math.floor(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const rand = (a, b) => a + Math.random() * (b - a)

function addParticle(p) {
  if (particles.length >= MAX_PARTICLES) return
  particles.push({ px: p.x, py: p.y, trail: [], phase: Math.random() * 6.28, ...p })
}

function burst(x, y, kind) {
  emit('burst', { kind, pan: width ? (x / width) * 2 - 1 : 0 })
  hazes.push({ x, y, r: 8, life: 1, decay: 0.014, color: kind === 'willow' ? '234,193,124' : '246,228,189' })

  // 中心瞬光
  addParticle({ x, y, vx: 0, vy: 0, life: 1, decay: 0.09, size: 4, color: '#fff6e5', gravity: 0, drag: 1, kind: 'flash' })

  if (kind === 'willow') {
    const count = 74
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.06, 0.06)
      const speed = rand(1.1, 3.4)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.0048, 0.0072), size: rand(0.7, 1.3),
        color: pick(GOLD), gravity: 0.042, drag: 0.989, kind: 'willow'
      })
    }
    // 少量沉落余烬
    for (let i = 0; i < 14; i++) {
      addParticle({
        x: x + rand(-6, 6), y: y + rand(-6, 6),
        vx: rand(-0.5, 0.5), vy: rand(-0.4, 0.3),
        life: 1, decay: rand(0.006, 0.011), size: rand(0.6, 1.2),
        color: pick(GOLD), gravity: 0.028, drag: 0.992, kind: 'glitter'
      })
    }
  } else if (kind === 'chrysanthemum') {
    // 两波错开点燃，避免机械的完美圆
    for (const [count, minS, maxS, decay] of [[38, 1.2, 2.4, 0.013], [64, 2.2, 4.3, 0.010]]) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.09, 0.09)
        const speed = rand(minS, maxS)
        addParticle({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 1, decay: decay * rand(0.8, 1.25), size: rand(0.8, 1.5),
          color: pick(WARM), gravity: 0.026, drag: 0.978, kind: 'star'
        })
      }
    }
  } else if (kind === 'peony') {
    const count = 80
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.12, 0.12)
      const speed = rand(1.3, 3.0)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.016, 0.025), size: rand(1.0, 1.8),
        color: pick(WARM), gravity: 0.016, drag: 0.962, kind: 'dot'
      })
    }
  } else if (kind === 'crossette') {
    // 数枚主星飞出后二次分裂，结构自然不规则
    const count = 8
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.22, 0.22)
      const speed = rand(2.3, 3.5)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: 0.022, size: 1.6, color: pick(GOLD),
        gravity: 0.028, drag: 0.982, kind: 'primary', split: true
      })
    }
  } else if (kind === 'strobe') {
    for (let i = 0; i < 46; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = rand(0.4, 2.0)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.006, 0.011), size: rand(0.7, 1.4),
        color: pick(['#fff6e5', '#f6e4bd', '#e8c17c']),
        gravity: 0.008, drag: 0.96, kind: 'glitter'
      })
    }
  } else if (kind === 'saturn') {
    // 致密核心 + 倾斜椭圆光环，颗颗带消散微闪
    for (let i = 0; i < 54; i++) {
      const angle = (Math.PI * 2 * i) / 54 + rand(-0.08, 0.08)
      const speed = rand(0.6, 1.6)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.010, 0.016), size: rand(0.9, 1.5),
        color: pick(GOLD), gravity: 0.016, drag: 0.972, kind: 'star',
        crackle: Math.random() < 0.22
      })
    }
    const tilt = rand(-0.55, 0.55)
    for (let i = 0; i < 46; i++) {
      const t = (Math.PI * 2 * i) / 46
      const rx = 3.3
      const ry = 1.0
      const vx = Math.cos(t) * rx
      const vy = Math.sin(t) * ry
      addParticle({
        x, y,
        vx: vx * Math.cos(tilt) - vy * Math.sin(tilt),
        vy: vx * Math.sin(tilt) + vy * Math.cos(tilt),
        life: 1, decay: rand(0.009, 0.014), size: rand(0.8, 1.3),
        color: '#fff6e5', gravity: 0.010, drag: 0.976, kind: 'star',
        crackle: Math.random() < 0.3
      })
    }
  } else if (kind === 'heart') {
    // 心形参数曲线：x=16sin³t，y=13cost−5cos2t−2cos3t−cos4t（y 轴翻转）
    const scale = rand(0.26, 0.33)
    const count = 66
    for (let i = 0; i < count; i++) {
      const t = (Math.PI * 2 * i) / count
      const hx = 16 * Math.pow(Math.sin(t), 3)
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      addParticle({
        x, y, vx: hx * scale, vy: hy * scale,
        life: 1, decay: rand(0.008, 0.013), size: rand(1.0, 1.7),
        color: pick(['#c85a4a', '#e2926c', '#f6e4bd', '#e8c17c']),
        gravity: 0.010, drag: 0.985, kind: 'star',
        crackle: Math.random() < 0.2
      })
    }
    // 心口几点闪星
    for (let i = 0; i < 8; i++) {
      addParticle({
        x: x + rand(-10, 10), y: y + rand(-10, 10),
        vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4),
        life: 1, decay: rand(0.010, 0.016), size: rand(0.7, 1.2),
        color: '#fff6e5', gravity: 0.006, drag: 0.98, kind: 'glitter'
      })
    }
  } else if (kind === 'comet') {
    // 三枚彗星头拖长尾缓慢滑行，沿途洒落余烬
    for (let i = 0; i < 3; i++) {
      const angle = Math.PI * 2 * (i / 3) + rand(-0.5, 0.5)
      const speed = rand(1.5, 2.4)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.0055, 0.0085), size: 1.5,
        color: '#fff6e5', gravity: 0.018, drag: 0.993, kind: 'cometHead', crackle: true
      })
    }
    for (let i = 0; i < 26; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = rand(0.3, 1.2)
      addParticle({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 1, decay: rand(0.006, 0.012), size: rand(0.6, 1.1),
        color: pick(GOLD), gravity: 0.02, drag: 0.99, kind: 'glitter'
      })
    }
  } else if (kind === 'doubleRing') {
    // 内外两圈反向倾转的星环，圈间呼吸错开
    for (const [count, speedMax, color, decay] of [
      [36, 2.0, GOLD, 0.012],
      [54, 3.4, ['#fff6e5', '#f6e4bd'], 0.009]
    ]) {
      const tilt = rand(-0.45, 0.45)
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count
        const speed = speedMax * (0.86 + 0.14 * Math.sin(i * 2.4))
        const vx = Math.cos(angle) * speed
        const vy = Math.sin(angle) * speed
        addParticle({
          x, y,
          vx: vx * Math.cos(tilt) - vy * Math.sin(tilt),
          vy: vx * Math.sin(tilt) + vy * Math.cos(tilt),
          life: 1, decay: decay * rand(0.85, 1.15), size: rand(0.8, 1.4),
          color: pick(color), gravity: 0.012, drag: 0.978, kind: 'star',
          crackle: Math.random() < 0.24
        })
      }
    }
  }
}

function splitCrossette(p) {
  const base = Math.atan2(p.vy, p.vx)
  for (let j = 0; j < 4; j++) {
    const angle = base + (j - 1.5) * 0.36 + rand(-0.12, 0.12)
    const speed = rand(1.0, 2.2)
    addParticle({
      x: p.x, y: p.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 1, decay: rand(0.02, 0.032), size: 0.9,
      color: pick(WARM), gravity: 0.03, drag: 0.975, kind: 'star'
    })
  }
}

function launchAt(targetX, targetY, kind) {
  if (!props.enabled || !alive || !width) return
  const x = Math.max(24, Math.min(width - 24, targetX))
  const y = Math.max(24, Math.min(height - 24, targetY))
  const chosen = kind || pick(['willow', 'chrysanthemum', 'crossette', 'peony', 'strobe', 'saturn', 'heart', 'comet', 'doubleRing'])
  rockets.push({
    startX: x + rand(-70, 70),
    startY: height + 8,
    targetX: x,
    targetY: y,
    t: 0,
    frames: rand(28, 42),
    wobble: rand(0, 6.28),
    trail: [],
    kind: chosen
  })
  emit('launch')
}

function celebrate(count = 8) {
  const kinds = ['willow', 'saturn', 'crossette', 'peony', 'heart', 'chrysanthemum', 'strobe', 'doubleRing', 'comet']
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      if (!alive || !props.enabled || document.hidden) return
      const kind = kinds[i % kinds.length]
      const x = width * (0.16 + Math.random() * 0.68)
      const y = height * (kind === 'willow' ? 0.22 : 0.16 + Math.random() * 0.3)
      launchAt(x, y, kind)
    }, i * 260)
  }
}

function drawPolyline(points, alpha, lineWidth, color) {
  if (points.length < 2) return
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.stroke()
}

function frame(now) {
  if (!props.enabled || !alive) return
  rafId = requestAnimationFrame(frame)
  if (!ctx) return

  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
  ctx.fillRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'lighter'

  // 编排好的错落乐句，而非随机均匀发射
  if (now >= nextPhraseAt && !document.hidden) {
    const phrases = [
      [{ x: 0.3, y: 0.24, kind: 'willow', wait: 0 }],
      [{ x: 0.72, y: 0.34, kind: 'peony', wait: 0 }, { x: 0.58, y: 0.22, kind: 'crossette', wait: 620 }],
      [{ x: 0.44, y: 0.26, kind: 'heart', wait: 0 }],
      [{ x: 0.62, y: 0.30, kind: 'saturn', wait: 0 }, { x: 0.34, y: 0.22, kind: 'strobe', wait: 760 }],
      [{ x: 0.2, y: 0.36, kind: 'strobe', wait: 0 }, { x: 0.78, y: 0.2, kind: 'willow', wait: 840 }],
      [{ x: 0.5, y: 0.28, kind: 'doubleRing', wait: 0 }, { x: 0.24, y: 0.34, kind: 'comet', wait: 900 }]
    ]
    const phrase = phrases[phraseIndex % phrases.length]
    phraseIndex += 1
    phrase.forEach((shot) => {
      setTimeout(() => {
        if (alive && props.enabled && !document.hidden) {
          launchAt(width * (shot.x + rand(-0.04, 0.04)), height * (shot.y + rand(-0.03, 0.03)), shot.kind)
        }
      }, shot.wait)
    })
    nextPhraseAt = now + Math.max(...phrase.map((s) => s.wait)) + 2600 + Math.random() * 1800
  }

  // 音乐播放时，随低频节拍点缀一朵，不打断原有编排
  if (props.getEnergy && now - lastBeatAt > 900) {
    const energy = props.getEnergy()
    if (energy > 0.6) {
      lastBeatAt = now
      launchAt(width * rand(0.18, 0.82), height * rand(0.16, 0.36), pick(['peony', 'strobe', 'chrysanthemum', 'saturn', 'heart', 'doubleRing']))
    }
  }

  // 余烟
  for (let i = hazes.length - 1; i >= 0; i--) {
    const h = hazes[i]
    h.r += 0.55
    h.life -= h.decay
    if (h.life <= 0) {
      hazes.splice(i, 1)
      continue
    }
    const grad = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r)
    grad.addColorStop(0, `rgba(${h.color}, ${0.055 * h.life})`)
    grad.addColorStop(1, `rgba(${h.color}, 0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 升空火箭：轻微摆动 + 尾星
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]
    r.t += 1
    const p = Math.min(r.t / r.frames, 1)
    const drift = Math.sin(r.t * 0.35 + r.wobble) * 1.6 * p
    const x = r.startX + (r.targetX - r.startX) * p + drift
    const y = r.startY + (r.targetY - r.startY) * (1 - (1 - p) * (1 - p))
    r.trail.push({ x, y })
    if (r.trail.length > 12) r.trail.shift()

    drawPolyline(r.trail, 0.36, 1.1, '#f6e4bd')
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.arc(x, y, 1.5, 0, Math.PI * 2)
    ctx.fillStyle = '#fff6e5'
    ctx.fill()

    if (Math.random() > 0.55) {
      addParticle({
        x, y, vx: rand(-0.3, 0.3), vy: rand(0.2, 0.8),
        life: 1, decay: rand(0.05, 0.09), size: 0.6,
        color: pick(GOLD), gravity: 0.02, drag: 0.98, kind: 'dot'
      })
    }

    if (p >= 1) {
      rockets.splice(i, 1)
      burst(r.targetX, r.targetY, r.kind)
    }
  }

  // 星体
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.px = p.x
    p.py = p.y
    p.x += p.vx
    p.y += p.vy
    p.vx *= p.drag
    p.vy = p.vy * p.drag + p.gravity
    p.life -= p.decay

    if (p.kind === 'willow' || p.kind === 'primary' || p.kind === 'cometHead') {
      p.trail.push({ x: p.x, y: p.y })
      if (p.trail.length > (p.kind === 'willow' ? 6 : p.kind === 'cometHead' ? 14 : 3)) p.trail.shift()
    }

    if (p.life <= 0) {
      if (p.split) splitCrossette(p)
      // 消散微闪：星光熄灭时的一点白闪，像碎裂的火星
      if (p.crackle) {
        addParticle({
          x: p.x, y: p.y, vx: 0, vy: 0,
          life: 1, decay: 0.18, size: 1.7,
          color: '#fff6e5', gravity: 0, drag: 1, kind: 'flash'
        })
      }
      particles.splice(i, 1)
      continue
    }

    let alpha = Math.max(0, p.life)
    if (p.kind === 'glitter') alpha *= 0.35 + 0.65 * Math.abs(Math.sin(now * 0.018 + p.phase))
    if (p.kind === 'star') alpha *= 0.86 + 0.14 * Math.sin(now * 0.02 + p.phase)
    if (p.kind === 'flash') {
      // 绽放光晕：径向渐变的大范围瞬亮，替代单一小圆点
      const r = Math.max(0.1, p.size * 3.6 * p.life)
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      grad.addColorStop(0, `rgba(255, 246, 229, ${0.9 * p.life})`)
      grad.addColorStop(0.4, `rgba(246, 228, 189, ${0.35 * p.life})`)
      grad.addColorStop(1, 'rgba(246, 228, 189, 0)')
      ctx.globalAlpha = 1
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      ctx.fill()
      continue
    }

    if (p.trail.length > 1) {
      drawPolyline(p.trail, alpha * 0.75, p.size * Math.max(0.4, p.life), p.color)
    } else if (p.kind !== 'dot' && p.kind !== 'glitter' && p.kind !== 'flash') {
      drawPolyline([{ x: p.px, y: p.py }, { x: p.x, y: p.y }], alpha * 0.8, p.size, p.color)
    }

    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.kind === 'flash' ? p.size * p.life : p.size * 0.62, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function startLoop() {
  cancelAnimationFrame(rafId)
  nextPhraseAt = performance.now() + 400
  rafId = requestAnimationFrame(frame)
}

function stopLoop() {
  cancelAnimationFrame(rafId)
  rockets = []
  particles = []
  hazes = []
  if (ctx) ctx.clearRect(0, 0, width, height)
}

function onCanvasClick(e) {
  if (!props.enabled || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  launchAt(e.clientX - rect.left, e.clientY - rect.top)
}

function onVisibility() {
  if (!document.hidden && props.enabled) nextPhraseAt = performance.now() + 400
}

watch(
  () => props.enabled,
  (on) => (on ? startLoop() : stopLoop())
)

onMounted(() => {
  ctx = canvasRef.value.getContext('2d')
  resize()
  canvasRef.value.addEventListener('click', onCanvasClick)
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  if (props.enabled) startLoop()
})

onBeforeUnmount(() => {
  alive = false
  stopLoop()
  canvasRef.value?.removeEventListener('click', onCanvasClick)
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVisibility)
})

defineExpose({ celebrate, launchAt })
</script>

<template>
  <canvas ref="canvasRef" class="night-canvas" :class="{ disabled: !enabled }" aria-hidden="true"></canvas>
</template>

<style scoped>
.night-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  cursor: crosshair;
}

.night-canvas.disabled {
  cursor: default;
}
</style>
