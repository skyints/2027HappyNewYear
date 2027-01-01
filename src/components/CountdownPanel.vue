<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { NEW_YEAR, SPRING_FESTIVAL } from '../data/festival'
import SectionHeading from './SectionHeading.vue'

const emit = defineEmits(['celebrate'])
const now = ref(Date.now())
let timer = 0
const pad = (n) => String(Math.max(0, n)).padStart(2, '0')

function tick() {
  now.value = Date.now()
}

// 对齐到墙钟秒边界触发，保证秒数不跳变、无累积误差
function schedule() {
  clearTimeout(timer)
  const delay = 1000 - (Date.now() % 1000) + 4
  timer = setTimeout(() => {
    tick()
    schedule()
  }, delay)
}

function onVisibility() {
  if (!document.hidden) tick()
}

const state = computed(() => {
  const date = new Date(now.value)
  const diff = SPRING_FESTIVAL - date
  if (diff <= 0) {
    const elapsed = Math.max(0, date - SPRING_FESTIVAL)
    const passedDays = Math.floor(elapsed / 86400000)
    return {
      note: passedDays === 0 ? '丁未羊年正月初一 · 今日开岁' : '丁未羊年新春已至',
      days: Math.floor(elapsed / 86400000),
      hours: Math.floor((elapsed % 86400000) / 3600000),
      minutes: Math.floor((elapsed % 3600000) / 60000),
      seconds: Math.floor((elapsed % 60000) / 1000),
      arrived: true,
      progress: 100
    }
  }
  const total = Math.floor(diff / 1000)
  return {
    note: date < NEW_YEAR ? '距 2027 年与丁未羊年春节' : '距丁未羊年正月初一',
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    arrived: false,
    progress: Math.max(0, Math.min(100, ((date - NEW_YEAR) / (SPRING_FESTIVAL - NEW_YEAR)) * 100))
  }
})

watch(
  () => state.value.arrived,
  (arrived) => {
    if (arrived) emit('celebrate')
  }
)

onMounted(() => {
  tick()
  schedule()
  document.addEventListener('visibilitychange', onVisibility)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <section class="section page" id="countdown">
    <SectionHeading index="01" title="岁序" note="2027.02.06 · 农历正月初一 · 除夕 02.05" />

    <div class="countdown-body">
      <p class="countdown-note">{{ state.note }}</p>
      <div class="counter" role="timer" aria-label="2027 春节倒计时">
        <div class="counter-cell">
          <span class="counter-num">{{ pad(state.days) }}</span>
          <span class="counter-unit">天 &nbsp;DAYS</span>
        </div>
        <span class="counter-rule" aria-hidden="true"></span>
        <div class="counter-cell">
          <span class="counter-num">{{ pad(state.hours) }}</span>
          <span class="counter-unit">时 &nbsp;HRS</span>
        </div>
        <span class="counter-rule" aria-hidden="true"></span>
        <div class="counter-cell">
          <span class="counter-num">{{ pad(state.minutes) }}</span>
          <span class="counter-unit">分 &nbsp;MIN</span>
        </div>
        <span class="counter-rule" aria-hidden="true"></span>
        <div class="counter-cell">
          <span class="counter-num">{{ pad(state.seconds) }}</span>
          <span class="counter-unit">秒 &nbsp;SEC</span>
        </div>
      </div>
      <div class="track" aria-hidden="true"><span :style="{ width: `${state.progress}%` }"></span></div>
      <p class="track-note">
        {{ state.arrived ? `开岁第 ${state.days + 1} 天 · 愿日日皆好景` : `迎春进度 · ${Math.round(state.progress)}%` }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.countdown-body {
  padding: clamp(10px, 2vw, 24px) 0;
}

.countdown-note {
  margin: 0 0 28px;
  font-size: 16px;
  letter-spacing: 0.2em;
  color: var(--ink-soft);
}

.counter {
  display: flex;
  align-items: stretch;
  gap: clamp(12px, 2.6vw, 36px);
}

.counter-cell {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.counter-num {
  font-family: var(--display);
  font-weight: 800;
  font-size: clamp(64px, 10vw, 140px);
  line-height: 0.95;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}

.counter-unit {
  margin-top: 12px;
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--ink-faint);
}

.counter-rule {
  width: 1px;
  background: var(--line);
  align-self: stretch;
  margin: 4px 0 28px;
}

.track {
  height: 1px;
  margin-top: 36px;
  background: var(--line);
}

.track span {
  display: block;
  height: 2px;
  margin-top: -1px;
  background: var(--vermilion);
  transition: width 0.6s ease;
}

.track-note {
  margin: 10px 0 0;
  font-family: var(--mono);
  font-size: 13px;
  color: var(--ink-faint);
}

@media (max-width: 600px) {
  .counter {
    gap: 8px;
  }

  .counter-num {
    font-size: clamp(38px, 11.5vw, 64px);
  }

  .counter-unit {
    font-size: 11px;
    letter-spacing: 0.06em;
  }

  .counter-cell:first-child {
    flex: 1.4;
  }
}
</style>
