<script setup>
import SectionHeading from './SectionHeading.vue'
import RedPacket from './RedPacket.vue'
import FortuneSticks from './FortuneSticks.vue'

const emit = defineEmits(['open', 'draw'])
</script>

<template>
  <section class="section page" id="customs">
    <SectionHeading index="03" title="年俗" note="开岁红包 · 丁未福签" />
    <div class="customs-grid">
      <RedPacket @open="emit('open')" />
      <FortuneSticks @draw="emit('draw')" />
    </div>
  </section>
</template>

<style scoped>
.customs-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: clamp(32px, 5vw, 72px);
}

.customs-grid > :first-child {
  border-right: 1px solid var(--line);
  padding-right: clamp(32px, 5vw, 72px);
}

@media (max-width: 860px) {
  .customs-grid {
    grid-template-columns: 1fr;
  }

  .customs-grid > :first-child {
    border-right: none;
    border-bottom: 1px solid var(--line);
    padding-right: 0;
    padding-bottom: 44px;
  }
}
</style>
