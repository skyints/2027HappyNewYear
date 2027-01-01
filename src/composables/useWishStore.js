import { ref } from 'vue'
import { WISH_STORE, GITHUB_WISH_SYNC as GH } from '../config'

const STORAGE_KEY = 'ny2027_wishes'

const ghMode = GH.mode === 'gist' && GH.gistId && GH.token
const ghRepoMode = GH.mode === 'repo' && GH.repo && GH.token
const githubMode = ghMode || ghRepoMode
const cloudMode = githubMode || Boolean(WISH_STORE.endpoint)

const wishes = ref([])
const storeState = ref(cloudMode ? 'loading' : 'local') // loading | ready | error | local
let uid = 0

function readLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (Array.isArray(parsed)) return parsed.filter((s) => typeof s === 'string')
  } catch (_) {
    // 忽略损坏数据
  }
  return []
}

function saveLocal(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.map((w) => w.text)))
  } catch (_) {
    // 忽略隐私模式写入失败
  }
}

// ── GitHub 驱动 ──────────────────────────────────────────────
// 心愿文件格式：{ "wishes": [{ "text": "...", "at": 1700000000000 }] }（兼容纯字符串数组）

function toDoc(texts) {
  const at = Date.now()
  return { wishes: texts.map((text) => (typeof text === 'object' && text ? { text: text.text, at: text.at } : { text, at })) }
}

function docToTexts(doc) {
  const list = Array.isArray(doc) ? doc : doc?.wishes
  if (!Array.isArray(list)) return []
  return list
    .filter((w) => (typeof w === 'string' && w.trim()) || (w && typeof w.text === 'string' && w.text.trim()))
    .map((w) => (typeof w === 'string' ? { text: w, at: 0 } : { text: w.text, at: Number(w.at) || 0 }))
    .slice(0, 300)
}

async function ghFetchDoc() {
  if (ghMode) {
    // 公开 gist 免 token 可读
    const res = await fetch(`https://api.github.com/gists/${GH.gistId}`, {
      headers: GH.token ? { Authorization: `Bearer ${GH.token}` } : {}
    })
    if (!res.ok) throw new Error(`gist read ${res.status}`)
    const data = await res.json()
    const file = data.files?.[GH.path] || Object.values(data.files || {})[0]
    return docToTexts(file ? JSON.parse(file.content) : [])
  }
  const res = await fetch(
    `https://api.github.com/repos/${GH.repo}/contents/${GH.path}?ref=${encodeURIComponent(GH.branch)}`,
    { headers: { Authorization: `Bearer ${GH.token}` } }
  )
  if (res.status === 404) return [] // 文件尚不存在
  if (!res.ok) throw new Error(`repo read ${res.status}`)
  const data = await res.json()
  if (!data.content) return []
  // base64 → UTF-8 文本
  const bin = atob(String(data.content).replace(/\s/g, ''))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return docToTexts(JSON.parse(new TextDecoder().decode(bytes)))
}

async function ghWriteDoc(texts, message) {
  const content = JSON.stringify(toDoc(texts), null, 2)
  if (ghMode) {
    const res = await fetch(`https://api.github.com/gists/${GH.gistId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${GH.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ files: { [GH.path]: { content } } })
    })
    if (!res.ok) throw new Error(`gist write ${res.status}`)
    return
  }
  let sha
  try {
    const meta = await fetch(
      `https://api.github.com/repos/${GH.repo}/contents/${GH.path}?ref=${encodeURIComponent(GH.branch)}`,
      { headers: { Authorization: `Bearer ${GH.token}` } }
    )
    if (meta.ok) sha = (await meta.json()).sha
  } catch (_) {
    // 404 → 新文件
  }
  // btoa 不支持非 Latin1，先转 UTF-8 字节串
  const bytes = new TextEncoder().encode(content)
  let binStr = ''
  for (const b of bytes) binStr += String.fromCharCode(b)
  const res = await fetch(`https://api.github.com/repos/${GH.repo}/contents/${GH.path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${GH.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message,
      content: btoa(binStr),
      branch: GH.branch,
      ...(sha ? { sha } : {})
    })
  })
  if (!res.ok) throw new Error(`repo write ${res.status}`)
}

/** 读最新 → 合并新心愿 → 写回，避免覆盖他人刚写入的留言 */
async function ghFetchAndRender() {
  const texts = await ghFetchDoc()
  const merged = mergeTexts(texts.map((t) => t.text), [])
  wishes.value = merged.slice(0, GH.limit || 60).map((text) => ({ id: ++uid, text, mine: false }))
  storeState.value = 'ready'
  saveLocal(wishes.value) // 本机留一份镜像，方便离线兜底
}

function mergeTexts(remoteTexts, extraTexts) {
  const seen = new Set()
  const out = []
  for (const text of [...extraTexts, ...remoteTexts]) {
    if (typeof text === 'string' && !seen.has(text)) {
      seen.add(text)
      out.push(text)
    }
  }
  return out
}

/** 读最新 → 合并（含本机离线兜底的未同步留言）→ 写回 */
async function ghAddWish(text) {
  const pending = readLocal().filter((t) => !wishes.value.some((w) => w.text === t))
  const latest = await ghFetchDoc()
  const remoteTexts = latest.map((t) => t.text)
  const merged = mergeTexts(remoteTexts, [text, ...pending])
  await ghWriteDoc(merged, `wish: ${text.slice(0, 24)}`)
  wishes.value = merged.slice(0, GH.limit || 60).map((t) => ({
    id: ++uid,
    text: t,
    mine: t === text || pending.includes(t)
  }))
  saveLocal(wishes.value)
  storeState.value = 'ready'
}

// ── Supabase / REST 驱动（WISH_STORE）────────────────────────
async function fetchCloud() {
  storeState.value = 'loading'
  try {
    const res = await fetch(`${WISH_STORE.endpoint}${WISH_STORE.listQuery}`, {
      headers: { ...WISH_STORE.headers }
    })
    if (!res.ok) throw new Error(String(res.status))
    const rows = await res.json()
    const textField = WISH_STORE.textField
    wishes.value = rows
      .filter((row) => row && typeof row[textField] === 'string')
      .map((row) => ({ id: ++uid, text: row[textField], mine: false }))
    storeState.value = 'ready'
  } catch (_) {
    // 云端不可用时退回本机缓存
    wishes.value = readLocal().map((text) => ({ id: ++uid, text, mine: false }))
    storeState.value = 'error'
  }
}

async function pushCloud(text) {
  const res = await fetch(WISH_STORE.endpoint, {
    method: 'POST',
    headers: { ...WISH_STORE.headers },
    body: JSON.stringify({ [WISH_STORE.textField]: text })
  })
  if (!res.ok) throw new Error(String(res.status))
}

// ── 对外接口 ─────────────────────────────────────────────────
async function init() {
  if (githubMode) {
    storeState.value = 'loading'
    try {
      await ghFetchAndRender()
    } catch (_) {
      wishes.value = readLocal().map((text) => ({ id: ++uid, text, mine: false }))
      storeState.value = 'error'
    }
  } else if (WISH_STORE.endpoint) {
    await fetchCloud()
  } else {
    wishes.value = readLocal().map((text) => ({ id: ++uid, text, mine: true }))
    storeState.value = 'local'
  }
}

async function addWish(text) {
  const entry = { id: ++uid, text, mine: true }
  if (githubMode) {
    wishes.value = [entry, ...wishes.value]
    saveLocal(wishes.value) // 先落本机，同步失败也不丢
    try {
      await ghAddWish(text)
      return true
    } catch (_) {
      storeState.value = 'error'
      return false
    }
  }
  if (WISH_STORE.endpoint && storeState.value === 'ready') {
    try {
      await pushCloud(text)
      wishes.value = [entry, ...wishes.value]
      return true
    } catch (_) {
      // 写入失败时保存在本机，避免丢失
      wishes.value = [entry, ...wishes.value]
      saveLocal(wishes.value)
      storeState.value = 'error'
      return false
    }
  }
  wishes.value = [entry, ...wishes.value]
  saveLocal(wishes.value)
  return true
}

function exportWishes() {
  const blob = new Blob([JSON.stringify({ wishes: wishes.value.map((w) => w.text) }, null, 2)], {
    type: 'application/json'
  })
  const link = document.createElement('a')
  link.download = '2027-寄愿备份.json'
  link.href = URL.createObjectURL(blob)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}

function importWishes(file) {
  return new Promise((resolve) => {
    if (!file) return resolve(false)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const list = Array.isArray(parsed) ? parsed : parsed?.wishes
        if (!Array.isArray(list)) return resolve(false)
        const texts = list.filter((s) => typeof s === 'string' && s.trim()).slice(0, 200)
        const existing = new Set(wishes.value.map((w) => w.text))
        const merged = texts
          .filter((text) => !existing.has(text))
          .map((text) => ({ id: ++uid, text, mine: true }))
        wishes.value = [...merged, ...wishes.value]
        saveLocal(wishes.value)
        // GitHub 模式下顺带把导入的备份同步上去
        if (githubMode && merged.length && storeState.value !== 'error') {
          ghAddWish(merged[merged.length - 1].text).catch(() => {})
        }
        resolve(true)
      } catch (_) {
        resolve(false)
      }
    }
    reader.readAsText(file)
  })
}

export function useWishStore() {
  return { wishes, storeState, cloudMode, githubMode, init, addWish, exportWishes, importWishes }
}
