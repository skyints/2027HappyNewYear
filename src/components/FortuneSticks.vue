<script setup>
import { ref } from 'vue'
import { FORTUNES } from '../data/festival'
import { copyText, useToast } from '../composables/useToast'

const emit = defineEmits(['draw'])
const { showToast } = useToast()
const shaking = ref(false)
const fortune = ref(null)
let lastIndex = -1
let timer = 0

function draw() {
  if (shaking.value) return
  shaking.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    let index = Math.floor(Math.random() * FORTUNES.length)
    if (index === lastIndex) index = (index + 1) % FORTUNES.length
    lastIndex = index
    fortune.value = FORTUNES[index]
    shaking.value = false
    emit('draw')
  }, 660)
}

async function copyFortune() {
  if (!fortune.value) return
  const f = fortune.value
  const text = `【2027 · ${f.rank}】${f.text}（${f.advice}）`
  showToast((await copyText(text)) ? '签文已复制' : '复制失败，请手动选择文本')
}
</script>

<template>
  <div class="customs-col">
    <p class="col-label mono">B / 丁未福签</p>

    <div class="fortune-body">
      <div class="tube-wrap">
        <div class="tube" :class="{ shaking }">
          <span class="stick s1">福</span>
          <span class="stick s2">吉</span>
          <span class="stick s3" :class="{ raised: !!fortune }">上</span>
          <span class="stick s4">春</span>
          <span class="stick s5">喜</span>
          <div class="tube-cup"><span>福签</span></div>
        </div>
        <button type="button" class="btn-text" :disabled="shaking" @click="draw">
          {{ shaking ? '摇签中…' : fortune ? '再摇一签 ↗' : '摇一摇 ↗' }}
        </button>
      </div>

      <div class="fortune-slip">
        <template v-if="fortune">
          <div class="slip-head">
            <span class="slip-rank">{{ fortune.rank }}</span>
            <span class="mono">2027 / 丁未</span>
          </div>
          <p class="slip-text">{{ fortune.text }}</p>
          <p class="slip-advice">{{ fortune.advice }}</p>
          <button type="button" class="btn-text" @click="copyFortune">复制签文 ↗</button>
        </template>
        <template v-else>
          <div class="slip-head">
            <span class="slip-rank">待签</span>
            <span class="mono">2027 / 丁未</span>
          </div>
          <p class="slip-empty">摇一摇签筒，看新年写下第一句。</p>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mono,
.col-label {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--ink-faint);
}

.col-label {
  margin: 0 0 26px;
}

.fortune-body {
  display: grid;
  grid-template-columns: 142px minmax(0, 1fr);
  gap: clamp(20px, 3vw, 40px);
  align-items: start;
}

.tube-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}

.tube {
  position: relative;
  width: 126px;
  height: 188px;
  display: flex;
  justify-content: center;
  align-items: flex-end;
}

.tube.shaking {
  animation: shake 0.16s ease-in-out 4;
}

@keyframes shake {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
}

.stick {
  position: absolute;
  bottom: 60px;
  width: 15px;
  height: 96px;
  background: #fbf6ea;
  border: 1px solid var(--ink);
  font-size: 10px;
  font-weight: 700;
  color: var(--vermilion);
  display: grid;
  place-items: center;
  padding-bottom: 28px;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 1;
}

.s1 { left: 24px; transform: rotate(-13deg); }
.s2 { left: 43px; transform: rotate(-6deg); }
.s3 { left: 62px; }
.s4 { left: 81px; transform: rotate(6deg); }
.s5 { left: 100px; transform: rotate(13deg); }
.s3.raised { transform: translateY(-32px); }

.tube-cup {
  position: relative;
  z-index: 2;
  width: 106px;
  height: 112px;
  background: var(--ink);
  border: 1px solid var(--ink);
  display: grid;
  place-items: center;
}

.tube-cup span {
  writing-mode: vertical-rl;
  font-size: 15px;
  letter-spacing: 0.25em;
  color: var(--paper);
}

.fortune-slip {
  min-height: 240px;
  padding: 22px 24px;
  background: #fbf6ea;
  border: 1px solid var(--line-strong);
  display: flex;
  flex-direction: column;
}

.slip-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 18px;
}

.slip-rank {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: var(--vermilion);
}

.slip-text {
  margin: 0 0 14px;
  font-size: 17px;
  font-weight: 500;
  line-height: 1.9;
  letter-spacing: 0.04em;
  flex: 1;
}

.slip-advice {
  margin: 0 0 18px;
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--ink-faint);
}

.slip-empty {
  margin: auto 0;
  font-size: 14px;
  letter-spacing: 0.12em;
  color: var(--ink-faint);
}

@media (max-width: 600px) {
  .fortune-body {
    grid-template-columns: 1fr;
  }

  .tube-wrap {
    flex-direction: row;
    justify-content: flex-start;
    gap: 30px;
  }
}
</style>
