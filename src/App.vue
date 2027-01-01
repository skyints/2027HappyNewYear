<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import HeroStage from './components/HeroStage.vue'
import CountdownPanel from './components/CountdownPanel.vue'
import NightSky from './components/NightSky.vue'
import CustomsSection from './components/CustomsSection.vue'
import LanternRiddles from './components/LanternRiddles.vue'
import CardStudio from './components/CardStudio.vue'
import { useFestiveAudio } from './composables/useFestiveAudio'
import { useToast } from './composables/useToast'

const {
  musicOn,
  sfxOn,
  musicLoading,
  availableTracks,
  currentTrack,
  detectBuiltInTracks,
  selectTrack,
  pickMusicFile,
  toggleMusic,
  toggleSfx,
  getEnergy,
  playLaunch,
  playBurst,
  playPaper,
  playBamboo,
  playTap,
  stopAll
} = useFestiveAudio()
const { message: toastMessage, showToast } = useToast()
const nightRef = ref(null)
const menuOpen = ref(false)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fireworksOn = ref(!reduceMotion)

function lightUpNight() {
  if (!fireworksOn.value) fireworksOn.value = true
  document.getElementById('night')?.scrollIntoView({ behavior: 'smooth' })
  setTimeout(() => nightRef.value?.celebrate(), 420)
}

async function onMusicToggle() {
  if (!currentTrack.value) {
    await detectBuiltInTracks()
    if (!currentTrack.value) {
      await pickMusicFile()
      return
    }
  }
  const ok = await toggleMusic()
  if (ok === false) showToast('音乐播放失败，请再点一次重试')
}

async function chooseTrack(track) {
  menuOpen.value = false
  showToast(`正在载入 · ${track.title}`)
  const ok = await selectTrack(track)
  if (ok === false) showToast('音乐播放失败，请再点一次重试')
}

async function chooseLocal() {
  menuOpen.value = false
  const ok = await pickMusicFile()
  if (ok === false) showToast('音乐播放失败，请再点一次重试')
}

let sfxExplained = false
function onSfxToggle() {
  toggleSfx()
  if (sfxOn.value && !sfxExplained) {
    sfxExplained = true
    showToast('互动音效已开启 · 覆盖烟花、红包与福签')
  }
}

function onBurst({ kind, pan }) {
  playBurst(kind, pan)
}

function onRiddleAnswer(ok) {
  if (ok) playBamboo()
  else playTap()
}

function onDocumentClick(e) {
  if (menuOpen.value && !e.target.closest('.music-control')) menuOpen.value = false
}

function onKeydown(e) {
  if (e.key === 'Escape') menuOpen.value = false
}

onMounted(() => {
  detectBuiltInTracks()
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
  stopAll()
})
</script>

<template>
  <div class="grain" aria-hidden="true"></div>

  <header class="topbar">
    <a class="topbar-mark" href="#hero">
      <span class="year">2027</span>
      <span class="cn">新年 · 丁未羊年</span>
    </a>
    <nav class="topbar-nav" aria-label="页面导航">
      <a href="#countdown">岁序</a>
      <a href="#night">夜空</a>
      <a href="#customs">年俗</a>
      <a href="#riddles">灯谜</a>
      <a href="#studio">致信</a>
    </nav>
    <div class="topbar-tools">
      <div class="music-control">
        <button
          type="button"
          class="tool-btn"
          :class="{ active: musicOn }"
          :aria-pressed="musicOn"
          title="播放或暂停新春音乐"
          @click="onMusicToggle"
        >
          音乐 · {{ musicLoading ? '载入中' : musicOn ? '播放中' : '关' }}
        </button>
        <button
          type="button"
          class="tool-btn track"
          :aria-expanded="menuOpen"
          :title="currentTrack ? '切换曲目' : '选择曲目'"
          @click="menuOpen = !menuOpen"
        >
          {{ currentTrack ? currentTrack.title : '曲目' }} <span aria-hidden="true">▾</span>
        </button>

        <div v-if="menuOpen" class="music-menu">
          <p class="menu-label">新春曲目</p>
          <button
            v-for="(track, i) in availableTracks"
            :key="track.id"
            type="button"
            class="menu-item"
            :class="{ active: currentTrack?.id === track.id }"
            @click="chooseTrack(track)"
          >
            <span class="menu-num">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="menu-title">{{ track.title }}</span>
            <span class="menu-artist">{{ track.artist }}</span>
          </button>
          <button type="button" class="menu-item local" @click="chooseLocal">
            <span class="menu-num">＋</span>
            <span class="menu-title">选择本地音频…</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        class="tool-btn"
        :class="{ active: sfxOn }"
        :aria-pressed="sfxOn"
        title="烟花升空与爆裂、开红包、摇福签等互动声音"
        @click="onSfxToggle"
      >
        音效 · {{ sfxOn ? '开' : '关' }}
      </button>
      <button
        type="button"
        class="tool-btn"
        :class="{ active: fireworksOn }"
        :aria-pressed="fireworksOn"
        title="夜空烟花的自动绽放与点按发射"
        @click="fireworksOn = !fireworksOn"
      >
        烟花 · {{ fireworksOn ? '开' : '关' }}
      </button>
    </div>
  </header>

  <main>
    <HeroStage @celebrate="lightUpNight" />
    <CountdownPanel @celebrate="lightUpNight" />
    <NightSky
      ref="nightRef"
      :enabled="fireworksOn"
      :get-energy="getEnergy"
      @launch="playLaunch"
      @burst="onBurst"
      @celebrate="lightUpNight"
    />
    <CustomsSection @open="playPaper" @draw="playBamboo" />
    <LanternRiddles @answer="onRiddleAnswer" />
    <CardStudio @export="playTap" @share="playTap" />
  </main>

  <footer class="colophon page">
    <span>2027 · 丁未羊年 · 二〇二七</span>
    <span>旧年翻篇，新年落笔</span>
    <a href="#hero">回到开头 ↑</a>
  </footer>

  <div class="toast" :class="{ show: !!toastMessage }" role="status" aria-live="polite">
    {{ toastMessage }}
  </div>
</template>

<style scoped>
.topbar-tools {
  display: flex;
  align-items: center;
  gap: clamp(12px, 1.6vw, 22px);
}

.music-control {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
}

.tool-btn {
  padding: 0;
  border: none;
  background: none;
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.06em;
  color: var(--ink-soft);
  white-space: nowrap;
  transition: color 0.2s;
}

.tool-btn:hover {
  color: var(--ink);
}

.tool-btn.active {
  color: var(--vermilion);
}

.tool-btn.track {
  padding-left: 12px;
  border-left: 1px solid var(--line);
  text-transform: none;
}

.music-menu {
  position: absolute;
  top: calc(100% + 12px);
  right: -12px;
  z-index: 45;
  width: 214px;
  padding: 14px 12px 10px;
  background: #fbf6ea;
  border: 1px solid var(--ink);
  box-shadow: 8px 8px 0 rgba(27, 23, 20, 0.06);
}

.menu-label {
  margin: 0 0 10px;
  padding: 0 6px 8px;
  border-bottom: 1px solid var(--line);
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  color: var(--ink-faint);
}

.menu-item {
  width: 100%;
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 8px 6px;
  border: none;
  background: transparent;
  text-align: left;
  text-transform: none;
  font-family: var(--serif);
  font-size: 15px;
  letter-spacing: 0.04em;
  transition: color 0.2s, background 0.2s;
}

.menu-item:hover,
.menu-item.active {
  color: var(--vermilion);
  background: rgba(196, 49, 43, 0.05);
}

.menu-num {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--ink-faint);
}

.menu-title {
  flex: 1;
}

.menu-artist {
  font-size: 12px;
  color: var(--ink-faint);
}

.menu-item.local {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  font-size: 14px;
}

.colophon {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding-top: 24px;
  padding-bottom: 48px;
  border-top: 1px solid var(--line-strong);
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.08em;
  color: var(--ink-faint);
}

.colophon a:hover {
  color: var(--vermilion);
}

@media (max-width: 860px) {
  .topbar-nav { display: none; }
}

@media (max-width: 600px) {
  .colophon { flex-wrap: wrap; gap: 10px; }
  .topbar-tools { gap: 8px; }
  .tool-btn { font-size: 11px; letter-spacing: 0; }
  .music-control { gap: 6px; }
  .tool-btn.track { padding-left: 6px; }
  .music-menu { right: -60px; }
}

@media (max-width: 360px) {
  .topbar-tools { gap: 6px; }
  .tool-btn { font-size: 10px; }
  .music-control { gap: 4px; }
  .tool-btn.track { padding-left: 4px; }
}
</style>
