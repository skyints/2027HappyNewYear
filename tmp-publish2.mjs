// 临时发布脚本：Git Data API 单次提交更新（用后即删）
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const TOKEN = process.env.GH_TOKEN
if (!TOKEN) { console.error('missing GH_TOKEN'); process.exit(1) }
const OWNER = 'skyints'
const REPO = '2027HappyNewYear'
const BASE = `/repos/${OWNER}/${REPO}`
const H = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'Content-Type': 'application/json',
  'User-Agent': 'release-script'
}

async function api(path, options = {}) {
  const res = await fetch('https://api.github.com' + path, { headers: H, ...options })
  const text = await res.text()
  let body = null
  try { body = text ? JSON.parse(text) : null } catch (_) { body = text }
  return { status: res.status, ok: res.ok, body }
}

// 当前 main 树与 HEAD
const head = await api(`${BASE}/branches/main`)
if (!head.ok) { console.error('head failed', head.status, JSON.stringify(head.body).slice(0, 200)); process.exit(1) }
const headSha = head.body.commit.sha
const tree0 = await api(`${BASE}/git/trees/${headSha}?recursive=1`)
if (!tree0.ok) { console.error('tree failed', tree0.status); process.exit(1) }
const entries = tree0.body.tree.filter((e) => e.type === 'blob').map((e) => ({ path: e.path, mode: e.mode, type: 'blob', sha: e.sha }))
console.log('HEAD:', headSha.slice(0, 8), '| existing blobs:', entries.length)

// 本地全部文件（与 git 跟踪一致，含新 MP3）
const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean)
const local = new Set(files)
const changed = files.filter((p) => {
  const e = entries.find((x) => x.path === p)
  if (!e) return true
  return false
})
// 上传所有本地文件 SHA 无法对比，改为上传所有文本文件 + 新增 MP3（其余二进制保留原 blob，未改）
const forcePaths = new Set([
  'src/style.css', 'src/App.vue', 'src/data/festival.js', 'README.md', 'public/audio/README.txt',
  'src/components/HeroStage.vue', 'src/components/CountdownPanel.vue', 'src/components/NightSky.vue',
  'src/components/RedPacket.vue', 'src/components/FortuneSticks.vue',
  'src/components/LanternRiddles.vue', 'src/components/CardStudio.vue',
  'public/audio/S.H.E-super star (Live).mp3'
])
const toUpload = [...new Set([...changed, ...forcePaths])].filter((p) => local.has(p))
console.log('to upload:', toUpload.length, toUpload.join(', '))

let done = 0
const queue = [...toUpload]
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const p = queue.shift()
      if (!p) continue
      const content = readFileSync(p).toString('base64')
      let ok = false
      for (let i = 1; i <= 3 && !ok; i++) {
        const r = await api(`${BASE}/git/blobs`, { method: 'POST', body: JSON.stringify({ content, encoding: 'base64' }) })
        if (r.ok) {
          const idx = entries.findIndex((e) => e.path === p)
          const entry = { path: p, mode: '100644', type: 'blob', sha: r.body.sha }
          if (idx >= 0) entries[idx] = entry
          else entries.push(entry)
          ok = true
          done++
          console.log(`  blob ${done}/${toUpload.length} ${p}`)
        } else {
          console.error(`  retry ${i} ${p}:`, r.status, JSON.stringify(r.body).slice(0, 150))
          await new Promise((s) => setTimeout(s, 1500))
        }
      }
      if (!ok) throw new Error('blob failed: ' + p)
    }
  })
)

// 删除远端多余文件（本地已无的）
const removed = entries.filter((e) => !local.has(e.path))
const finalEntries = entries.filter((e) => local.has(e.path)).map(({ path, mode, type, sha }) => ({ path, mode, type, sha }))
console.log('removed:', removed.map((e) => e.path).join(', ') || 'none')

const tree = await api(`${BASE}/git/trees`, { method: 'POST', body: JSON.stringify({ tree: finalEntries }) })
if (!tree.ok) { console.error('tree failed', tree.status, JSON.stringify(tree.body).slice(0, 200)); process.exit(1) }
const commit = await api(`${BASE}/git/commits`, {
  method: 'POST',
  body: JSON.stringify({
    message: '优化全站字号层级与版面比例，接入《Super Star》曲目\n\n- 正文/标签/按钮/标题按统一比例放大，修正首屏竖排折列与移动端顶栏溢出\n- 曲目库新增 S.H.E《Super Star》（Live），与现有曲目一致检测与播放\n- 修正曲目菜单大小写显示',
    tree: tree.body.sha,
    parents: [headSha],
    author: { name: 'skyints', email: 'flyints@tech.asoe.cn', date: new Date().toISOString() },
    committer: { name: 'skyints', email: 'flyints@tech.asoe.cn', date: new Date().toISOString() }
  })
})
if (!commit.ok) { console.error('commit failed', commit.status, JSON.stringify(commit.body).slice(0, 200)); process.exit(1) }
const ref = await api(`${BASE}/git/refs/heads/main`, { method: 'PATCH', body: JSON.stringify({ sha: commit.body.sha, force: true }) })
if (!ref.ok) { console.error('ref failed', ref.status, JSON.stringify(ref.body).slice(0, 200)); process.exit(1) }
console.log('PUBLISHED:', commit.body.sha, 'files:', finalEntries.length)
