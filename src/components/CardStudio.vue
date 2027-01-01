<script setup>
import { ref, computed, onMounted } from 'vue'
import { CARD_PRESETS } from '../data/festival'
import { copyText, useToast } from '../composables/useToast'
import { renderCardImage } from '../utils/cardImage'
import SectionHeading from './SectionHeading.vue'

const emit = defineEmits(['export', 'share'])
const { showToast } = useToast()

const recipient = ref('亲爱的朋友')
const sender = ref('惦记你的人')
const message = ref(CARD_PRESETS[2].text)

const card = computed(() => ({
  recipient: recipient.value.trim() || '亲爱的朋友',
  message: message.value.trim() || '新年快乐，愿你平安顺遂、万事胜意。',
  sender: sender.value.trim() || '惦记你的人'
}))

function applyHash() {
  if (!location.hash.startsWith('#card=')) return
  try {
    const data = JSON.parse(decodeURIComponent(location.hash.slice(6)))
    if (typeof data.r === 'string' && data.r.trim()) recipient.value = data.r.slice(0, 20)
    if (typeof data.m === 'string' && data.m.trim()) message.value = data.m.slice(0, 120)
    if (typeof data.s === 'string' && data.s.trim()) sender.value = data.s.slice(0, 20)
    showToast('已载入这份专属祝福')
    emit('share')
  } catch (_) {
    showToast('分享链接格式有误')
  }
}

async function copyBlessing() {
  const d = card.value
  const text = `${d.recipient}：\n${d.message}\n—— ${d.sender}\n2027 · 丁未羊年`
  showToast((await copyText(text)) ? '祝福文案已复制' : '复制失败，请手动选择文本')
}

async function shareLink() {
  const d = card.value
  const payload = encodeURIComponent(JSON.stringify({ r: d.recipient, m: d.message, s: d.sender }))
  const url = `${location.href.split('#')[0]}#card=${payload}`
  showToast((await copyText(url)) ? '分享链接已复制，发给 TA 吧' : '复制失败，请手动复制地址栏链接')
  emit('share')
}

function downloadImage() {
  try {
    const canvas = renderCardImage(card.value)
    const link = document.createElement('a')
    link.download = '2027-新年贺卡.png'
    link.href = canvas.toDataURL('image/png')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('贺卡图片已生成')
    emit('export')
  } catch (_) {
    showToast('生成图片失败，请重试')
  }
}

onMounted(() => {
  applyHash()
  window.addEventListener('hashchange', applyHash)
})
</script>

<template>
  <section class="section page" id="studio">
    <SectionHeading index="05" title="致信" note="写一张拜年贺卡" />

    <div class="studio-grid">
      <form class="studio-form" @submit.prevent>
        <label class="field">
          <span class="field-label">TO / 送给谁</span>
          <input v-model="recipient" type="text" maxlength="20" class="line-input" placeholder="例如：家人、朋友" />
        </label>

        <label class="field">
          <span class="field-label">MESSAGE / 祝福语</span>
          <textarea v-model="message" rows="4" maxlength="120" class="line-textarea" placeholder="写下你的新年祝福"></textarea>
        </label>

        <div class="preset-row">
          <span class="field-label">快捷：</span>
          <button v-for="p in CARD_PRESETS" :key="p.label" type="button" class="preset-link" @click="message = p.text">
            {{ p.label }}
          </button>
        </div>

        <label class="field">
          <span class="field-label">FROM / 落款</span>
          <input v-model="sender" type="text" maxlength="20" class="line-input" placeholder="你的名字" />
        </label>

        <div class="actions">
          <button type="button" class="btn btn-primary" @click="downloadImage">保存图片</button>
          <button type="button" class="btn" @click="shareLink">生成分享链接</button>
          <button type="button" class="btn-text" @click="copyBlessing">复制文案 ↗</button>
        </div>
      </form>

      <div class="preview-wrap">
        <div class="card-preview">
          <div class="card-top">
            <span class="mono">2027.02.06 · 丁未羊年</span>
            <span class="seal">丁未</span>
          </div>
          <p class="card-year">2027</p>
          <p class="card-title">新年快乐</p>
          <div class="card-letter">
            <p class="card-to">{{ card.recipient }}：</p>
            <p class="card-message">{{ card.message }}</p>
            <p class="card-from">—— {{ card.sender }}</p>
          </div>
          <div class="card-bottom">
            <span>旧年翻篇，新年落笔</span>
            <span class="mono">SKYINTS / 2027</span>
          </div>
        </div>
        <p class="preview-note">预览与导出图片一致 · 点击页面空白处可放烟花</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.studio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(36px, 6vw, 96px);
  align-items: start;
}

.studio-form {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px 14px;
}

.preset-link {
  padding: 0;
  border: none;
  border-bottom: 1px solid var(--line);
  background: none;
  font-size: 14px;
  letter-spacing: 0.1em;
  color: var(--ink-soft);
}

.preset-link:hover {
  color: var(--vermilion);
  border-color: var(--vermilion);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
}

.mono {
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--ink-faint);
}

.card-preview {
  padding: clamp(22px, 3vw, 36px);
  background: #fbf6ea;
  border: 1px solid var(--ink);
  display: flex;
  flex-direction: column;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}

.card-top .seal {
  width: 36px;
  height: 36px;
  font-size: 18px;
}

.card-year {
  margin: 18px 0 0;
  text-align: right;
  font-family: var(--display);
  font-weight: 800;
  font-size: clamp(80px, 11vw, 140px);
  line-height: 0.9;
  letter-spacing: -0.05em;
  color: var(--vermilion);
}

.card-title {
  margin: 12px 0 26px;
  font-size: clamp(26px, 3.2vw, 38px);
  font-weight: 900;
  letter-spacing: 0.28em;
}

.card-letter {
  min-height: 210px;
  padding: 22px 0;
  border-top: 1px solid var(--line-strong);
  border-bottom: 1px solid var(--line);
  display: flex;
  flex-direction: column;
}

.card-to {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 700;
  color: var(--vermilion);
}

.card-message {
  margin: 0;
  flex: 1;
  font-size: 17px;
  line-height: 2;
  letter-spacing: 0.04em;
  white-space: pre-wrap;
  word-break: break-word;
}

.card-from {
  margin: 16px 0 0;
  text-align: right;
  font-size: 15px;
  color: var(--ink-soft);
}

.card-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  font-size: 13px;
  letter-spacing: 0.14em;
  color: var(--ink-faint);
}

.preview-note {
  margin: 14px 0 0;
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--ink-faint);
}

@media (max-width: 860px) {
  .studio-grid { grid-template-columns: 1fr; }
}
</style>
