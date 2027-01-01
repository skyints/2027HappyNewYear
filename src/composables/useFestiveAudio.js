import { ref } from 'vue'
import { TRACKS, FIREWORK_SOUNDS, FIREWORK_SOUND_CAPS, FIREWORK_SOUND_OFFSETS } from '../data/festival'

const musicOn = ref(false)
const sfxOn = ref(false)
const musicLoading = ref(false)
const availableTracks = ref([])
const currentTrack = ref(null)

let musicEl = null
let objectUrl = ''
let ctx = null
let playSeq = 0
let noise = null
let analyser = null
let freqData = null
let reverb = null
let revSend = null
let lastBurst = 0
const soundBuffers = new Map()
let activeSources = 0
let buffersRequested = false

const soundFiles = [...new Set(Object.values(FIREWORK_SOUNDS))]

// 拉取并解码烟花实录音源；失败时保持空值，回退合成音效
async function loadFireworkBuffers() {
  if (buffersRequested || !ensureContext() || !ctx) return
  buffersRequested = true
  await Promise.all(
    soundFiles.map(async (file) => {
      try {
        const url = new URL(`./fireworks/${encodeURIComponent(file)}`, document.baseURI).href
        const res = await fetch(url)
        if (!res.ok) return
        const type = res.headers.get('content-type') || ''
        if (!type.includes('audio') && !type.includes('octet-stream')) return
        const buf = await ctx.decodeAudioData(await res.arrayBuffer())
        soundBuffers.set(file, buf)
      } catch (_) {
        soundBuffers.delete(file)
      }
    })
  )
}

function pickSoundFile(kind) {
  const mapped = FIREWORK_SOUNDS[kind] && soundBuffers.get(FIREWORK_SOUNDS[kind])
  if (mapped) return FIREWORK_SOUNDS[kind]
  for (const file of soundFiles) {
    if (soundBuffers.get(file)) return file
  }
  return null
}

function playFireworkFile(file, pan, kind) {
  const buffer = soundBuffers.get(file)
  if (!buffer || activeSources >= 3) return false
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = 0.92 + Math.random() * 0.16
  // 并发越多整体越轻（ducking），避免多朵齐炸时糊成一团
  const duck = 1 / (1 + activeSources * 0.3)
  const gain = ctx.createGain()
  gain.gain.value = 0.65 * duck
  connectOut(gain, pan)
  src.connect(gain)
  activeSources += 1
  src.onended = () => {
    activeSources = Math.max(0, activeSources - 1)
  }
  // 按形态截短音尾，并从爆炸起点起播（跳过录音引子），声画同帧
  const cap = FIREWORK_SOUND_CAPS[kind]
  const dur = cap ? Math.min(cap, (buffer.duration - (FIREWORK_SOUND_OFFSETS[file] || 0)) / src.playbackRate.value) : buffer.duration
  src.start(0, FIREWORK_SOUND_OFFSETS[file] || 0, dur + 0.05)
  return true
}

// 起爆瞬间的低频闷响叠层：补足实录音头部的「咚」，让声画对得上
function playRumble(pan, strength = 1) {
  noiseBurst({ start: ctx.currentTime, duration: 0.16, type: 'lowpass', freq: 130, q: 0.8, volume: 0.075 * strength, attack: 0.006, pan: pan * 0.5 })
}

// 次低频正弦下坠（150→46Hz）：真实的胸腔冲击感
function playThump(pan, strength = 1) {
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(150, t)
  osc.frequency.exponentialRampToValueAtTime(46, t + 0.26)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.3 * strength, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
  connectOut(g, pan * 0.5)
  osc.connect(g)
  osc.start(t)
  osc.stop(t + 0.32)
}

// 噼啪尾：爆裂后 0.1~1s 随机散落的高频碎响，跟星光的 crackle 微闪对位
function playCrackleTail(pan, kind) {
  const cap = FIREWORK_SOUND_CAPS[kind] || 1.2
  const t = ctx.currentTime
  const n = 6 + Math.floor(Math.random() * 5)
  for (let i = 0; i < n; i++) {
    noiseBurst({
      start: t + 0.08 + Math.random() * cap * 0.72,
      duration: 0.01 + Math.random() * 0.025,
      freq: 2400 + Math.random() * 4200,
      q: 1.8,
      volume: 0.008 + Math.random() * 0.016,
      attack: 0.001,
      pan: pan + (Math.random() - 0.5) * 0.5
    })
  }
}

function ensureContext() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (AudioCtx) {
      ctx = new AudioCtx()
      const len = Math.floor(ctx.sampleRate * 2)
      noise = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
      // 合成脉冲响应的卷积混响：给烟花声一点夜空里的空间感
      const irLen = Math.floor(ctx.sampleRate * 1.5)
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch)
        for (let i = 0; i < irLen; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6)
        }
      }
      reverb = ctx.createConvolver()
      reverb.buffer = ir
      revSend = ctx.createGain()
      revSend.gain.value = 0.42
      reverb.connect(ctx.destination)
      revSend.connect(reverb)
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume()
  return ctx
}

// 输出到干声 + 混响两条总线
function connectOut(node, pan) {
  if (ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan))
    node.connect(panner)
    panner.connect(ctx.destination)
    if (revSend) panner.connect(revSend)
  } else {
    node.connect(ctx.destination)
    if (revSend) node.connect(revSend)
  }
}

function attachAnalyser() {
  if (analyser || !ctx || !musicEl) return
  try {
    const source = ctx.createMediaElementSource(musicEl)
    analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.72
    freqData = new Uint8Array(analyser.frequencyBinCount)
    source.connect(analyser).connect(ctx.destination)
  } catch (_) {
    analyser = null
  }
}

// 返回低频能量 0~1，供烟花节拍联动使用
function getEnergy() {
  if (!analyser || !musicOn.value || !freqData) return 0
  analyser.getByteFrequencyData(freqData)
  let sum = 0
  for (let i = 1; i <= 10; i++) sum += freqData[i]
  return sum / (10 * 255)
}

// 带滤波、包络与声像的噪声片段
function noiseBurst({ start, duration, type = 'bandpass', freq = 1000, endFreq, q = 1, volume = 0.03, attack = 0.006, pan = 0 }) {
  if (!ctx || !noise) return
  const src = ctx.createBufferSource()
  src.buffer = noise
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(freq, start)
  if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, start + duration)
  filter.Q.value = q
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  connectOut(gain, pan)
  src.connect(filter).connect(gain)
  src.start(start, Math.random() * 1.2, duration + 0.02)
}

function playLaunch() {
  if (!sfxOn.value || !ensureContext()) return
  const now = ctx.currentTime
  noiseBurst({ start: now, duration: 0.34, freq: 520, endFreq: 2100, q: 2.2, volume: 0.022, attack: 0.05 })
  // 升空哨鸣：正弦扫频渐升，随烟花爬升收尾
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(430, now)
  osc.frequency.exponentialRampToValueAtTime(1350, now + 0.5)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.015, now + 0.09)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52)
  connectOut(g, 0)
  osc.connect(g)
  osc.start(now)
  osc.stop(now + 0.55)
}

function playBurst(kind = 'chrysanthemum', pan = 0) {
  if (!sfxOn.value) return
  const nowMs = performance.now()
  if (nowMs - lastBurst < 130) return
  lastBurst = nowMs
  if (!ensureContext()) return

  // 优先使用实录音源，叠起爆闷响、次低频冲击与噼啪尾，保证「咚—砰—啪」一气呵成
  const file = pickSoundFile(kind)
  if (file && playFireworkFile(file, pan, kind)) {
    playThump(pan, kind === 'peony' || kind === 'doubleRing' ? 0.85 : 1.1)
    playRumble(pan, kind === 'peony' || kind === 'doubleRing' ? 0.9 : 1)
    playCrackleTail(pan, kind)
    return
  }

  const now = ctx.currentTime
  playThump(pan, 0.9)

  noiseBurst({ start: now, duration: 0.48, type: 'lowpass', freq: 190, q: 0.7, volume: 0.085, attack: 0.012, pan: pan * 0.4 })
  const crackles = kind === 'crossette' ? 12 : 7 + Math.floor(Math.random() * 5)
  for (let i = 0; i < crackles; i++) {
    const offset = 0.02 + Math.random() * (kind === 'crossette' ? 0.75 : 0.45)
    noiseBurst({
      start: now + offset,
      duration: 0.012 + Math.random() * 0.03,
      freq: 1800 + Math.random() * 3800,
      q: 1.6,
      volume: 0.01 + Math.random() * 0.022,
      attack: 0.002,
      pan: pan + (Math.random() - 0.5) * 0.3
    })
  }
  if (kind === 'willow') {
    noiseBurst({ start: now + 0.06, duration: 0.7, freq: 3400, q: 3, volume: 0.012, attack: 0.06, pan })
  }
}

function playPaper() {
  if (!sfxOn.value || !ensureContext()) return
  const now = ctx.currentTime
  noiseBurst({ start: now, duration: 0.16, freq: 1350, endFreq: 900, q: 0.8, volume: 0.024, attack: 0.02 })
}

function playBamboo() {
  if (!sfxOn.value || !ensureContext()) return
  const now = ctx.currentTime
  noiseBurst({ start: now, duration: 0.045, freq: 760, q: 7, volume: 0.042, attack: 0.002 })
  noiseBurst({ start: now + 0.07, duration: 0.04, freq: 1120, q: 8, volume: 0.03, attack: 0.002 })
}

function playTap() {
  if (!sfxOn.value || !ensureContext()) return
  const now = ctx.currentTime
  noiseBurst({ start: now, duration: 0.05, freq: 920, q: 8, volume: 0.032, attack: 0.002 })
}

function toggleSfx() {
  sfxOn.value = !sfxOn.value
  if (sfxOn.value) {
    loadFireworkBuffers()
    playTap()
  }
}

function getMusicEl() {
  if (!musicEl) {
    musicEl = new Audio()
    musicEl.loop = true
    musicEl.volume = 0.72
    musicEl.preload = 'none'
    musicEl.addEventListener('waiting', () => {
      musicLoading.value = true
    })
    musicEl.addEventListener('playing', () => {
      musicLoading.value = false
      musicOn.value = true
    })
    musicEl.addEventListener('pause', () => {
      musicLoading.value = false
      musicOn.value = false
    })
    musicEl.addEventListener('error', () => {
      musicLoading.value = false
      musicOn.value = false
    })
  }
  return musicEl
}

async function playCurrent() {
  const el = getMusicEl()
  const seq = ++playSeq
  if (!el.getAttribute('src') && currentTrack.value?.file) {
    el.src = new URL(`./audio/${encodeURIComponent(currentTrack.value.file)}`, document.baseURI).href
  }
  // play() 必须在点击调用栈内同步触发（移动端自动播放策略要求），
  // 音频上下文与节拍分析器只做同步准备，resume 不阻塞播放。
  const c = ensureContext()
  if (c && c.state === 'suspended') {
    try {
      c.resume().catch(() => {})
    } catch (_) {
      // 忽略，回退到原生播放
    }
  }
  attachAnalyser()
  musicLoading.value = true
  try {
    // 不再用固定超时判失败：大文件在慢网络下缓冲可能超过 10 秒，
    // play() 会在真正起播时 resolve，缓冲中的「载入中」状态由 waiting/playing 事件维护。
    await el.play()
    if (seq !== playSeq) return false
    musicOn.value = true
    musicLoading.value = false
    return true
  } catch (_) {
    if (seq !== playSeq) return false
    musicOn.value = false
    musicLoading.value = false
    return false
  }
}

async function selectTrack(track) {
  if (!track) return false
  const el = getMusicEl()
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }
  el.src = new URL(`./audio/${encodeURIComponent(track.file)}`, document.baseURI).href
  currentTrack.value = track
  return playCurrent()
}

async function detectBuiltInTracks() {
  const found = []
  for (const track of TRACKS) {
    const url = new URL(`./audio/${encodeURIComponent(track.file)}`, document.baseURI).href
    try {
      const res = await fetch(url, { method: 'HEAD' })
      const type = res.headers.get('content-type') || ''
      if (res.ok && (type.includes('audio') || type.includes('octet-stream'))) found.push(track)
    } catch (_) {
      // 忽略不可用音源
    }
  }
  availableTracks.value = found
  if (found.length) {
    currentTrack.value = found[0]
    getMusicEl().src = new URL(`./audio/${encodeURIComponent(found[0].file)}`, document.baseURI).href
  }
  return found.length > 0
}

async function selectMusicFile(file) {
  if (!file) return false
  const el = getMusicEl()
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl = URL.createObjectURL(file)
  el.src = objectUrl
  currentTrack.value = { id: 'local', title: file.name.replace(/\.[^.]+$/, ''), artist: '本地音频', file: '' }
  return playCurrent()
}

function pickMusicFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'audio/*'
    input.addEventListener('change', async () => {
      const ok = await selectMusicFile(input.files?.[0])
      resolve(ok)
    })
    input.click()
  })
}

async function toggleMusic() {
  const el = getMusicEl()
  if (!currentTrack.value) {
    await detectBuiltInTracks()
    if (!currentTrack.value) return pickMusicFile()
  }
  // 载入中点按 = 取消本次播放
  if (musicLoading.value) {
    playSeq += 1
    el.pause()
    musicLoading.value = false
    musicOn.value = false
    return true
  }
  if (musicOn.value) {
    el.pause()
    musicOn.value = false
    return true
  }
  return playCurrent()
}

function stopAll() {
  musicOn.value = false
  sfxOn.value = false
  if (musicEl) musicEl.pause()
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  if (ctx) ctx.close()
  ctx = null
  noise = null
  analyser = null
  reverb = null
  revSend = null
}

export function useFestiveAudio() {
  return {
    musicOn,
    sfxOn,
    musicLoading,
    availableTracks,
    currentTrack,
    detectBuiltInTracks,
    selectTrack,
    selectMusicFile,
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
  }
}
