import { spawn } from 'node:child_process'
const DEBUG_PORT = 9257
const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=' + DEBUG_PORT,
  '--window-size=1440,900', '--no-first-run', 'about:blank'
])
await new Promise((r) => setTimeout(r, 2500))
const targets = await (await fetch(`http://localhost:${DEBUG_PORT}/json`)).json()
const page = targets.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
let msgId = 0
const pending = new Map()
const consoleErrors = []
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
  else if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push(msg.params.exceptionDetails?.text)
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(JSON.stringify(msg.params.args?.map((a) => a.value ?? a.description)))
  }
}
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++msgId
  pending.set(id, resolve)
  ws.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expression, awaitPromise = true) => {
  const res = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
  if (res.result?.exceptionDetails) return { error: res.result.exceptionDetails.text }
  return res.result?.result?.value
}
const clickAt = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
}
const rectOf = async (sel) => JSON.parse(await evaluate(`JSON.stringify(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect())`))
await new Promise((r) => { ws.onopen = r })
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
await send('Page.navigate', { url: 'http://localhost:4189/' })
await new Promise((r) => setTimeout(r, 3200))

const report = {}
report.title = await evaluate('document.title')
report.tracks = await evaluate('[...document.querySelectorAll(".menu-item")].map(b => b.textContent.trim())')

// 打开曲目菜单，点第三首 Super Star（trusted gesture 触发播放）
await evaluate('document.querySelector(".track").click()')
await new Promise((r) => setTimeout(r, 250))
const item = await rectOf('.music-menu .menu-item:nth-of-type(3)')
await clickAt(item.x + item.width / 2, item.y + item.height / 2)
await new Promise((r) => setTimeout(r, 2500))
report.selectedTrack = await evaluate('document.querySelector(".track")?.textContent.trim()')
report.musicState = await evaluate('document.querySelector(".music-control .tool-btn")?.textContent.trim()')
report.superStarSrc = await evaluate('document.querySelector("audio")?.currentSrc || "audio element hidden in composable"')

// 切换音效 + 夜空发射
await evaluate('document.querySelector(".topbar-tools > button:nth-of-type(2)")?.click()')
await evaluate('document.querySelector("#night").scrollIntoView({block:"center"})')
await new Promise((r) => setTimeout(r, 400))
await evaluate('document.querySelector(".night-action").click()')
await new Promise((r) => setTimeout(r, 1200))
const canvas = await rectOf('.night-canvas')
for (let i = 0; i < 3; i++) {
  await clickAt(canvas.x + canvas.width * (0.3 + 0.2 * i), canvas.y + canvas.height * 0.35)
  await new Promise((r) => setTimeout(r, 350))
}
report.fireworks = true

// 岁序准确性
report.countdown = await evaluate(`(async () => {
  const read = () => +document.querySelector('#countdown').textContent.match(/(\\d+)秒/)?.[1]
  const a = read()
  await new Promise(r => setTimeout(r, 2100))
  const b = read()
  const t = new Date(2027, 1, 6, 0, 0, 0) - Date.now()
  return JSON.stringify({ a, b, trueSec: Math.floor(t/1000)%60, days: Math.floor(t/86400000), ok: a !== b && Math.min(Math.abs(b - Math.floor(t/1000)%60), 60 - Math.abs(b - Math.floor(t/1000)%60)) <= 2 })
})()`)

// 灯谜 + 致信
report.riddleNote = await evaluate('document.querySelector("#riddles .section-note")?.textContent')
await evaluate('document.querySelector("#studio").scrollIntoView({block:"center"})')
await new Promise((r) => setTimeout(r, 300))
await evaluate('document.querySelector("#studio .btn-primary").click()')
await new Promise((r) => setTimeout(r, 300))
report.toast = await evaluate('document.querySelector(".toast")?.textContent.trim()')

// 移动端零溢出复核（含 Super Star 曲目名）
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.navigate', { url: 'http://localhost:4189/' })
await new Promise((r) => setTimeout(r, 3200))
report.mobileHoriz = await evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1')
report.consoleErrors = consoleErrors
console.log(JSON.stringify(report, null, 2))
ws.close()
edge.kill()
process.exit(0)
