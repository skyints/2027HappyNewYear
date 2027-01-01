import { spawn } from 'node:child_process'
const DEBUG_PORT = 9255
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
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) return { error: res.result.exceptionDetails.text }
  return res.result?.result?.value
}
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  const { writeFileSync } = await import('node:fs')
  writeFileSync(`D:/XM/skyints-2027HappyNewYear/tmp-${name}.png`, Buffer.from(s.result.data, 'base64'))
}
const checkOverflow = `JSON.stringify((() => {
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.right > document.documentElement.clientWidth + 2) out.push((el.className || el.tagName) + ':' + Math.round(r.right))
  }
  return { horiz: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, overflowing: out.slice(0, 6) }
})())`
await new Promise((r) => { ws.onopen = r })
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
await send('Page.navigate', { url: 'http://localhost:4189/' })
await new Promise((r) => setTimeout(r, 3200))

const report = {}
report.desktopHeroOverflow = await evaluate(checkOverflow)
await shot('v2-desktop-hero')
await evaluate('document.querySelector("#countdown").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
await shot('v2-desktop-countdown')
await evaluate('document.querySelector("#customs").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
await shot('v2-desktop-customs')
await evaluate('document.querySelector("#riddles").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
await shot('v2-desktop-riddles')
await evaluate('document.querySelector("#studio").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
await shot('v2-desktop-studio')

// 曲目菜单
await evaluate('document.querySelector(".track").click()')
await new Promise((r) => setTimeout(r, 250))
report.tracks = await evaluate('[...document.querySelectorAll(".music-menu .menu-item")].map(b => b.textContent.trim())')
await shot('v2-desktop-menu')

// 移动端
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.navigate', { url: 'http://localhost:4189/' })
await new Promise((r) => setTimeout(r, 3200))
report.mobileHeroOverflow = await evaluate(checkOverflow)
await shot('v2-mobile-hero')
await evaluate('document.querySelector("#customs").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
report.mobileCustomsOverflow = await evaluate(checkOverflow)
await shot('v2-mobile-customs')
await evaluate('document.querySelector("#studio").scrollIntoView({block:"start"})')
await new Promise((r) => setTimeout(r, 300))
report.mobileStudioOverflow = await evaluate(checkOverflow)
await shot('v2-mobile-studio')
report.consoleErrors = consoleErrors
console.log(JSON.stringify(report, null, 2))
ws.close()
edge.kill()
process.exit(0)
