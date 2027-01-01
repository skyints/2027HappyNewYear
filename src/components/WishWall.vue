<script setup>
import { ref, onMounted } from 'vue'
import { checkWish } from '../utils/moderate'
import { loadLexicon } from '../utils/lexicon'
import { useWishStore } from '../composables/useWishStore'
import { useToast } from '../composables/useToast'
import SectionHeading from './SectionHeading.vue'

const emit = defineEmits(['launch'])
const { showToast } = useToast()
const { wishes, storeState, cloudMode, githubMode, init, addWish, exportWishes, importWishes } = useWishStore()

onMounted(() => {
  init()
  loadLexicon()
})

const input = ref('')
const lastSubmitAt = ref(0)
const fileInput = ref(null)

const storeLabel = {
  loading: '云端心愿载入中…',
  ready: githubMode
    ? '心愿已自动同步 GitHub 仓库 · 永久保存，所有人可见'
    : '心愿已存档云端 · 永久保留，所有人可见',
  error: '云端暂不可用 · 新心愿暂存本机，恢复后自动补同步',
  local: '心愿保存在本机浏览器 · 支持导出备份'
}

async function submit() {
  const now = Date.now()
  if (now - lastSubmitAt.value < 30000) {
    showToast('许愿太频繁了，休息半分钟再来')
    return
  }
  const check = checkWish(input.value)
  if (!check.ok) {
    showToast(check.reason)
    return
  }
  const text = check.text
  if (wishes.value.some((w) => w.text === text)) {
    showToast('这句心愿已经有人许过了')
    return
  }
  lastSubmitAt.value = now
  await addWish(text)
  input.value = ''
  emit('launch')
  showToast(
    storeState.value === 'ready'
      ? (githubMode ? '心愿已同步 GitHub' : '心愿已存档云端')
      : '心愿已记下'
  )
}

function onImport(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  importWishes(file).then((ok) => {
    showToast(ok ? '备份已导入' : '备份文件格式有误')
  })
}
</script>

<template>
  <section class="section page" id="wishes">
    <SectionHeading index="04" title="寄愿" note="把一句话留在 2027" />

    <div class="wish-grid">
      <div class="wish-form-side">
        <p class="wish-lead">新的一年，<br />想对谁说点什么？</p>
        <form class="wish-form" @submit.prevent="submit">
          <label class="field-label" for="wishInput">YOUR WISH / 心愿</label>
          <input
            id="wishInput"
            v-model="input"
            type="text"
            maxlength="40"
            class="line-input"
            placeholder="写下一句想留下的话…"
          />
          <button type="submit" class="btn btn-primary wish-submit">记下这句 ↗</button>
        </form>
        <p class="wish-footnote">{{ storeLabel[storeState] }}</p>
        <p class="wish-rule">请文明许愿：不收录不文明用语、推广引流与联系方式，40 字以内。</p>
        <div v-if="storeState === 'local' || (githubMode && storeState === 'error')" class="backup-row">
          <button type="button" class="btn-text" @click="exportWishes">导出备份 ↗</button>
          <button type="button" class="btn-text" @click="fileInput?.click()">导入备份 ↗</button>
          <input ref="fileInput" type="file" accept="application/json" hidden @change="onImport" />
        </div>
      </div>

      <div class="wish-list" aria-label="心愿列表">
        <div v-for="(w, i) in wishes.slice(0, 10)" :key="w.id" class="wish-row" :class="{ mine: w.mine }">
          <span class="wish-index">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="wish-text">{{ w.text }}</span>
          <span v-if="w.mine" class="wish-dot" aria-hidden="true"></span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.wish-grid {
  display: grid;
  grid-template-columns: minmax(260px, 5fr) minmax(0, 7fr);
  gap: clamp(36px, 6vw, 100px);
  align-items: start;
}

.wish-lead {
  margin: 0 0 40px;
  font-size: clamp(28px, 3.6vw, 44px);
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0.08em;
}

.wish-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wish-submit {
  align-self: flex-start;
  margin-top: 22px;
}

.wish-footnote {
  margin: 18px 0 0;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
}

.wish-rule {
  margin: 6px 0 0;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--ink-faint);
}

.backup-row {
  display: flex;
  gap: 18px;
  margin-top: 12px;
}

.wish-list {
  border-top: 1px solid var(--line-strong);
}

.wish-row {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 22px;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);
}

.wish-index {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink-faint);
  flex-shrink: 0;
}

.wish-text {
  font-size: 15px;
  letter-spacing: 0.06em;
  line-height: 1.7;
}

.wish-row.mine .wish-text {
  color: var(--vermilion);
}

.wish-dot {
  width: 5px;
  height: 5px;
  margin-left: auto;
  background: var(--vermilion);
  animation: rise 3.6s ease-in-out infinite;
}

@keyframes rise {
  0% { transform: translateY(4px); opacity: 0; }
  40% { opacity: 1; }
  100% { transform: translateY(-10px); opacity: 0; }
}

@media (max-width: 860px) {
  .wish-grid {
    grid-template-columns: 1fr;
    gap: 44px;
  }
}
</style>
