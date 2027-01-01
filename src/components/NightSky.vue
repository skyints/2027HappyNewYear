<script setup>
import { ref } from 'vue'
import FireworkCanvas from './FireworkCanvas.vue'

defineProps({
  enabled: { type: Boolean, default: true },
  getEnergy: { type: Function, default: null }
})
const emit = defineEmits(['burst', 'launch', 'celebrate'])
const canvasRef = ref(null)

function celebrate() {
  canvasRef.value?.celebrate(6)
}

defineExpose({ celebrate })
</script>

<template>
  <section class="night" id="night">
    <FireworkCanvas
      ref="canvasRef"
      :enabled="enabled"
      :get-energy="getEnergy"
      @burst="emit('burst', $event)"
      @launch="emit('launch')"
    />
    <div class="night-ui">
      <div class="night-head">
        <span class="mono">02 / 夜空</span>
        <span class="mono">点按夜空 · 放一朵烟花</span>
      </div>
      <div class="night-foot">
        <p class="night-quote">火光落处，旧岁远去。</p>
        <button type="button" class="night-action" @click="emit('celebrate')">连放一组 ↗</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.night {
  position: relative;
  height: clamp(420px, 62vh, 620px);
  background: var(--night);
  overflow: hidden;
  color: #efe9dc;
  scroll-margin-top: 48px;
}

.night::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at 50% 100%, rgba(196, 49, 43, 0.09), transparent 65%);
}

.night-ui {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 22px var(--gutter) 24px;
  pointer-events: none;
}

.night-head,
.night-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}

.mono {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.08em;
  color: rgba(239, 233, 220, 0.52);
}

.night-quote {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.2em;
  color: rgba(239, 233, 220, 0.78);
}

.night-action {
  pointer-events: auto;
  padding: 0 0 4px;
  border: none;
  border-bottom: 1px solid rgba(239, 233, 220, 0.45);
  background: transparent;
  color: #efe9dc;
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.08em;
  transition: color 0.2s, border-color 0.2s;
}

.night-action:hover {
  color: #f0b98a;
  border-color: #f0b98a;
}
</style>
