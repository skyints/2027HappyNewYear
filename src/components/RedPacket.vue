<script setup>
import { ref } from 'vue'
import { drawRedPacket } from '../data/festival'

const emit = defineEmits(['open'])
const opened = ref(false)
const result = ref(null)

function open() {
  result.value = drawRedPacket()
  opened.value = false
  requestAnimationFrame(() => {
    opened.value = true
    emit('open')
  })
}
</script>

<template>
  <div class="customs-col">
    <p class="col-label mono">A / 开岁红包</p>

    <div class="packet-stage">
      <button type="button" class="packet" :class="{ opened }" aria-label="拆开新年红包" @click="open">
        <span class="packet-slip"><span>福</span></span>
        <span class="packet-body">
          <span class="packet-inner-rule"></span>
          <span class="packet-text">吉羊献瑞</span>
        </span>
        <span class="packet-flap"></span>
        <span class="packet-seal">福</span>
      </button>

      <Transition name="fade">
        <div v-if="opened && result" :key="result.amount + result.blessing" class="packet-result">
          <p class="result-amount">
            <span>{{ result.amount }}</span><small>福气值</small>
            <b v-if="result.rare" class="rare-tag">手气王</b>
          </p>
          <p class="result-blessing">{{ result.blessing }}</p>
          <button type="button" class="btn-text" @click="open">再拆一个 ↗</button>
        </div>
        <p v-else class="packet-hint">轻点拆开，收下新年第一份好彩头</p>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.mono {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--ink-faint);
}

.col-label {
  margin: 0 0 26px;
}

.packet-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 72px;
  min-height: 380px;
}

.packet {
  position: relative;
  width: 168px;
  height: 222px;
  padding: 0;
  border: none;
  background: transparent;
  perspective: 700px;
  transition: transform 0.3s ease;
}

.packet:hover {
  transform: translateY(-4px);
}

.packet-slip,
.packet-body,
.packet-flap,
.packet-seal {
  position: absolute;
  display: block;
}

.packet-slip {
  left: 14px;
  right: 14px;
  top: 20px;
  height: 174px;
  background: #fbf6ea;
  border: 1px solid var(--gold);
  display: grid;
  place-items: center;
  font-size: 64px;
  font-weight: 900;
  color: var(--vermilion);
  transform: translateY(0);
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.1s;
  z-index: 2;
}

.packet.opened .packet-slip {
  transform: translateY(-76px);
}

.packet-body {
  inset: 0;
  background: var(--vermilion);
  border: 1px solid var(--ink);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: 3;
}

.packet-inner-rule {
  position: absolute;
  inset: 8px;
  border: 1px solid rgba(255, 246, 232, 0.4);
}

.packet-text {
  margin-top: 44px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.32em;
  color: #fff6e8;
}

.packet-flap {
  top: 0;
  left: 0;
  right: 0;
  height: 86px;
  background: #b02722;
  border: 1px solid var(--ink);
  border-bottom: none;
  transform-origin: 50% 0;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 4;
}

.packet.opened .packet-flap {
  transform: rotateX(165deg);
}

.packet-seal {
  top: 64px;
  left: 50%;
  width: 42px;
  height: 42px;
  transform: translateX(-50%);
  display: grid;
  place-items: center;
  background: #fbf6ea;
  color: var(--vermilion);
  border: 1px solid var(--ink);
  font-size: 25px;
  font-weight: 900;
  transition: opacity 0.25s, transform 0.35s;
  z-index: 5;
}

.packet.opened .packet-seal {
  opacity: 0;
  transform: translateX(-50%) scale(0.4);
}

.packet-result {
  margin-top: 34px;
  text-align: center;
}

.result-amount {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 10px;
  margin: 0 0 6px;
}

.result-amount span {
  font-family: var(--display);
  font-weight: 800;
  font-size: 64px;
  line-height: 1;
  color: var(--vermilion);
}

.result-amount small {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--ink-faint);
}

.rare-tag {
  margin-left: 6px;
  padding: 3px 8px;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: #fff6e8;
  background: var(--vermilion);
  transform: translateY(-6px);
}

.result-blessing {
  margin: 0 0 16px;
  font-size: 16px;
  letter-spacing: 0.1em;
  color: var(--ink-soft);
}

.packet-hint {
  margin: 34px 0 0;
  font-size: 14px;
  letter-spacing: 0.14em;
  color: var(--ink-faint);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.28s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
