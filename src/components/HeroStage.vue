<script setup>
const emit = defineEmits(['celebrate'])

function go(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <section class="hero page" id="hero">
    <div class="hero-top">
      <span class="mono">NO. 01 / 新春特刊</span>
      <span class="mono">SKYINTS · 丁未羊年</span>
    </div>

    <div class="hero-grid">
      <div class="hero-left">
        <p class="hero-kicker">旧年翻篇，新年落笔</p>
        <p class="hero-vertical">骏马踏云辞旧岁 · 吉羊衔福贺新春</p>
        <div class="title-wrap">
          <h1 class="hero-title">新年快乐</h1>
          <span class="seal hero-seal" aria-hidden="true">羊</span>
        </div>
      </div>

      <div class="hero-right">
        <div class="year-row">
          <span class="accent-rule" aria-hidden="true"></span>
          <p class="hero-year">2027</p>
        </div>
        <p class="hero-date mono">
          <span class="date-seg">2027.02.06</span>
          <span class="date-sep" aria-hidden="true">/</span>
          <span class="date-seg">农历正月初一</span>
          <span class="date-sep" aria-hidden="true">/</span>
          <span class="date-seg">丁未羊年</span>
        </p>
        <p class="hero-copy">
          把想说的话，写进这一年的第一张纸里。<br />
          点一朵烟花，或留下一句心愿。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" @click="emit('celebrate')">点亮烟花</button>
          <button type="button" class="btn-text" @click="go('night')">去夜空 ↓</button>
        </div>
      </div>
    </div>

    <div class="hero-foot mono">
      <span>2027 HAPPY NEW YEAR</span>
      <button type="button" class="btn-text" @click="go('countdown')">向下翻阅</button>
    </div>
  </section>
</template>

<style scoped>
.mono {
  font-family: var(--mono);
  font-size: 15px;
  letter-spacing: 0.08em;
  color: var(--ink-faint);
}

.hero {
  position: relative;
  min-height: calc(100svh - 48px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: 26px;
  padding-bottom: 24px;
}

.hero-top,
.hero-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.hero-top {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.hero-foot {
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(260px, 5fr) minmax(0, 7fr);
  align-items: center;
  gap: clamp(32px, 6vw, 96px);
  padding: clamp(40px, 7vw, 90px) 0;
}

.hero-left {
  position: relative;
  display: grid;
  grid-template-columns: auto auto;
  grid-template-areas:
    'kicker kicker'
    'couplet title';
  align-items: center;
  justify-content: start;
  column-gap: clamp(20px, 2.6vw, 40px);
  row-gap: 26px;
}

.hero-kicker {
  grid-area: kicker;
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.28em;
  color: var(--ink-soft);
}

.title-wrap {
  grid-area: title;
  position: relative;
  align-self: flex-start;
}

.hero-title {
  margin: 0;
  font-size: clamp(56px, 7vw, 100px);
  font-weight: 900;
  line-height: 1.08;
  letter-spacing: 0.06em;
  writing-mode: vertical-rl;
  text-orientation: upright;
  white-space: nowrap;
  max-height: none;
}

.hero-seal {
  position: absolute;
  right: -26px;
  bottom: 8px;
  width: 44px;
  height: 44px;
  font-size: 26px;
}

.hero-vertical {
  grid-area: couplet;
  align-self: center;
  margin: 0;
  font-size: clamp(13.5px, 1.15vw, 16px);
  line-height: 1.4;
  letter-spacing: 0.24em;
  color: var(--ink-soft);
  writing-mode: vertical-rl;
  text-orientation: upright;
  white-space: nowrap;
}

.hero-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
}

.year-row {
  display: flex;
  align-items: stretch;
  gap: clamp(14px, 2vw, 28px);
  width: 100%;
  justify-content: flex-end;
}

.accent-rule {
  width: 2px;
  background: var(--vermilion);
  align-self: stretch;
  margin: 10px 0;
}

.hero-year {
  margin: 0;
  font-family: var(--display);
  font-weight: 800;
  font-size: clamp(128px, 21vw, 320px);
  line-height: 0.84;
  letter-spacing: -0.055em;
  color: var(--ink);
}

.hero-date {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-end;
  margin: 26px 0 0;
  color: var(--ink-soft);
}

.date-seg,
.date-sep {
  white-space: nowrap;
}

.date-sep {
  margin: 0 10px;
  color: var(--ink-faint);
}

.hero-copy {
  margin: 22px 0 30px;
  font-size: 17px;
  line-height: 2.1;
  letter-spacing: 0.08em;
  color: var(--ink-soft);
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 24px;
}

@media (max-width: 860px) {
  .hero {
    min-height: calc(100svh - 58px);
    padding-top: 18px;
    padding-bottom: 18px;
  }

  .hero-top {
    padding-bottom: 12px;
  }

  .hero-foot {
    padding-top: 12px;
  }

  .hero-top .mono,
  .hero-foot .mono {
    white-space: nowrap;
    font-size: clamp(11px, 4vw, 15px);
    letter-spacing: 0.06em;
  }

  .hero-grid {
    grid-template-columns: 1fr;
    gap: 28px;
    padding: 22px 0;
  }

  .hero-left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }

  .hero-kicker {
    order: 1;
    font-size: 13.5px;
    letter-spacing: 0.26em;
  }

  .title-wrap {
    order: 2;
    display: flex;
    align-items: flex-end;
    align-self: flex-start;
    gap: 12px;
  }

  .hero-title {
    writing-mode: horizontal-tb;
    max-height: none;
    font-size: clamp(44px, 11.5vw, 88px);
    letter-spacing: 0.12em;
  }

  .hero-seal {
    position: static;
    width: 40px;
    height: 40px;
    font-size: 23px;
    margin-bottom: 2px;
  }

  .hero-vertical {
    order: 3;
    align-self: flex-start;
    writing-mode: horizontal-tb;
    text-orientation: mixed;
    white-space: nowrap;
    font-size: clamp(12px, 3.3vw, 15px);
    letter-spacing: 0.12em;
    line-height: 1.6;
  }

  .hero-right {
    align-items: flex-start;
    text-align: left;
  }

  .year-row {
    justify-content: flex-start;
  }

  .accent-rule {
    display: none;
  }

  .hero-year {
    font-size: clamp(96px, 30vw, 260px);
  }

  .hero-date {
    justify-content: flex-start;
    margin-top: 18px;
    font-size: 13px;
    letter-spacing: 0.05em;
  }

  .date-sep {
    margin: 0 7px;
  }

  .hero-copy {
    margin: 16px 0 24px;
    font-size: 15px;
    line-height: 1.9;
    letter-spacing: 0.02em;
  }

  .hero-actions {
    flex-wrap: wrap;
    gap: 18px;
  }
}
</style>
