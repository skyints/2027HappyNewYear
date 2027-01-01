<script setup>
import { ref, computed, onMounted } from 'vue'
import { RIDDLES } from '../data/festival'
import SectionHeading from './SectionHeading.vue'

const emit = defineEmits(['answer'])

const DECK_SIZE = 6
const round = ref([])
const idx = ref(0)
const picked = ref(-1)
const score = ref(0)
const streak = ref(0)
const bestStreak = ref(0)
const done = ref(false)

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function newRound() {
  round.value = shuffle(RIDDLES)
    .slice(0, DECK_SIZE)
    .map((r) => {
      const order = shuffle([0, 1, 2])
      return { q: r.q, hint: r.hint, note: r.note, opts: order.map((i) => r.options[i]), correctAt: order.indexOf(r.answer) }
    })
  idx.value = 0
  picked.value = -1
  score.value = 0
  streak.value = 0
  bestStreak.value = 0
  done.value = false
}

const current = computed(() => round.value[idx.value])

function pick(i) {
  if (picked.value >= 0) return
  picked.value = i
  if (i === current.value.correctAt) {
    score.value += 1
    streak.value += 1
    bestStreak.value = Math.max(bestStreak.value, streak.value)
    emit('answer', true)
  } else {
    streak.value = 0
    emit('answer', false)
  }
}

function next() {
  if (idx.value < round.value.length - 1) {
    idx.value += 1
    picked.value = -1
  } else {
    done.value = true
  }
}

const title = computed(() => {
  const s = score.value
  if (s === DECK_SIZE) return '谜林魁首'
  if (s >= 5) return '灯下智者'
  if (s >= 3) return '猜谜好手'
  return '新春学徒'
})

const verdict = computed(() => {
  const s = score.value
  if (s === DECK_SIZE) return '六题全对，满彩！灯下再无人是你的对手。'
  if (s >= 5) return '只差一步登顶，明年灯会请你坐镇出题。'
  if (s >= 3) return '有几分眼力，再练一年便是好手。'
  return '重在参与，新春的快乐从来不止猜谜。'
})

onMounted(newRound)
</script>

<template>
  <section class="section page" id="riddles">
    <SectionHeading index="04" title="灯谜" :note="`题库 ${RIDDLES.length} 题 · 每轮抽 ${DECK_SIZE} 题`" />

    <div v-if="!done && current" class="riddle-grid">
      <div class="riddle-side">
        <p class="progress mono">第 {{ idx + 1 }} / {{ round.length }} 题 · 答对 {{ score }} · 连胜 {{ streak }}</p>
        <p class="riddle-q">{{ current.q }}</p>
        <p class="riddle-hint mono">{{ current.hint }}</p>
      </div>

      <div class="answer-side">
        <div class="options">
          <button
            v-for="(opt, i) in current.opts"
            :key="`${idx}-${i}`"
            type="button"
            class="option"
            :class="{
              hit: picked >= 0 && i === current.correctAt,
              miss: picked === i && i !== current.correctAt,
              dim: picked >= 0 && picked !== i && i !== current.correctAt
            }"
            @click="pick(i)"
          >
            <span class="opt-index mono">{{ ['甲', '乙', '丙'][i] }}</span>
            <span class="opt-text">{{ opt }}</span>
            <span v-if="picked >= 0 && i === current.correctAt" class="opt-mark mono">✓</span>
            <span v-else-if="picked === i && i !== current.correctAt" class="opt-mark mono">×</span>
          </button>
        </div>

        <p v-if="picked >= 0" class="riddle-note">
          {{ picked === current.correctAt ? '猜中了。' : '差一点。' }}{{ current.note }}
        </p>

        <button v-if="picked >= 0" type="button" class="btn btn-primary next-btn" @click="next">
          {{ idx === round.length - 1 ? '查看成绩 ↗' : '下一题 ↗' }}
        </button>
        <p v-else class="option-hint mono">选出你认为对的谜底</p>
      </div>
    </div>

    <div v-else-if="done" class="settle">
      <p class="settle-label mono">本局结算 · 答对 {{ score }} / {{ round.length }} · 最高连胜 {{ bestStreak }}</p>
      <p class="settle-title">{{ title }}</p>
      <p class="settle-verdict">{{ verdict }}</p>
      <div class="settle-actions">
        <button type="button" class="btn btn-primary" @click="newRound">再猜一轮 ↗</button>
        <button type="button" class="btn-text" @click="newRound">换一批题</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.mono {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--ink-faint);
}

.riddle-grid {
  display: grid;
  grid-template-columns: minmax(280px, 6fr) minmax(0, 6fr);
  gap: clamp(36px, 6vw, 90px);
  align-items: start;
}

.progress {
  margin: 0 0 30px;
}

.riddle-q {
  margin: 0 0 22px;
  font-size: clamp(30px, 3.8vw, 48px);
  font-weight: 700;
  line-height: 1.55;
  letter-spacing: 0.06em;
}

.riddle-hint {
  margin: 0;
  padding-left: 14px;
  border-left: 2px solid var(--vermilion);
  color: var(--vermilion);
}

.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 15px 18px;
  border: 1px solid var(--line-strong);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, opacity 0.2s;
}

.option:hover:not(.hit):not(.miss):not(.dim) {
  border-color: var(--vermilion);
  background: rgba(196, 49, 43, 0.04);
}

.opt-index {
  color: var(--ink-faint);
  flex-shrink: 0;
}

.opt-text {
  font-size: 18px;
  letter-spacing: 0.08em;
}

.opt-mark {
  margin-left: auto;
  color: var(--vermilion);
}

.option.hit {
  border-color: var(--vermilion);
  background: rgba(196, 49, 43, 0.07);
}

.option.hit .opt-text {
  color: var(--vermilion);
  font-weight: 700;
}

.option.miss {
  opacity: 0.5;
}

.option.miss .opt-text {
  text-decoration: line-through;
}

.option.dim {
  opacity: 0.35;
}

.riddle-note {
  margin: 20px 0 0;
  font-size: 15px;
  line-height: 1.8;
  letter-spacing: 0.05em;
  color: var(--ink-soft);
  padding-left: 14px;
  border-left: 1px solid var(--line-strong);
}

.next-btn {
  margin-top: 26px;
}

.option-hint {
  margin: 24px 0 0;
}

.settle {
  padding: clamp(36px, 6vw, 72px) 0;
  border-top: 1px solid var(--line-strong);
  text-align: center;
}

.settle-label {
  margin: 0 0 18px;
}

.settle-title {
  margin: 0 0 16px;
  font-family: var(--serif);
  font-size: clamp(40px, 5.6vw, 64px);
  font-weight: 800;
  letter-spacing: 0.14em;
  color: var(--vermilion);
}

.settle-verdict {
  margin: 0 0 30px;
  font-size: 16px;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}

.settle-actions {
  display: flex;
  justify-content: center;
  gap: 22px;
  align-items: center;
}

@media (max-width: 860px) {
  .riddle-grid {
    grid-template-columns: 1fr;
    gap: 34px;
  }
}
</style>
