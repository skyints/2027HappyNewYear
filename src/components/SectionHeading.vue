<script setup>
defineProps({
  index: { type: String, required: true },
  title: { type: String, required: true },
  note: { type: String, default: '' }
})
</script>

<template>
  <div class="section-bar">
    <span class="section-index">{{ index }}</span>
    <h2 class="section-name">{{ title }}</h2>
    <span v-if="note" class="section-note">{{ note }}</span>
  </div>
</template>
