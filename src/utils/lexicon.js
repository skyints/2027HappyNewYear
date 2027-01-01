// 中文敏感词库（运行时加载）
// 来源：https://github.com/konsheng/Sensitive-lexicon （MIT License）
// 由 广告类型 / 色情类型 / 色情词库 / 暴恐词库 / 涉枪涉爆 / 贪腐词库 / 补充词库 /
// 网易前端过滤敏感词库 合并去重，保留 2 字及以上词条，见 public/lexicon/README.txt

const baseSet = new Set()
const squeezeSet = new Set()
let ready = false

// 常见祝福语白名单：匹配前先从文本中剔除，避免词库误伤拜年话
const BENIGN = [
  '阖家幸福', '阖家团圆', '阖家安康', '阖家欢乐', '吉羊纳福', '福星高照',
  '幸福美满', '五福临门', '福如东海', '福满人间', '幸福安康', '吉祥如意',
  '恭喜发财', '新年快乐', '新春快乐', '万事胜意', '平安喜乐', '心想事成',
  '身体健康', '财运亨通', '大吉大利', '三阳开泰', '岁岁平安', '招财进宝'
]

function squeeze(text) {
  return text.replace(/[^a-z0-9\u4e00-\u9fff]/g, '')
}

export async function loadLexicon() {
  if (ready) return true
  try {
    const url = new URL('./lexicon/sensitive-lexicon.txt', document.baseURI).href
    const res = await fetch(url)
    if (!res.ok) return false
    const text = await res.text()
    for (const raw of text.split('\n')) {
      const word = raw.trim()
      if ([...word].length < 2) continue
      baseSet.add(word.toLowerCase())
      const flat = squeeze(word.toLowerCase())
      if (flat.length >= 2) squeezeSet.add(flat)
    }
    ready = baseSet.size > 0
    return ready
  } catch (_) {
    return false
  }
}

export function lexiconReady() {
  return ready
}

// 返回命中的违禁词（不直接展示给用户），未命中返回 null
export function matchLexicon(rawText, squeezedText) {
  if (!ready) return null
  let lower = rawText.toLowerCase()
  for (const phrase of BENIGN) lower = lower.split(phrase).join('□')
  for (const word of baseSet) {
    if (lower.includes(word)) return word
  }
  if (squeezedText) {
    let flat = squeezedText
    for (const phrase of BENIGN) flat = flat.split(phrase).join('□')
    for (const word of squeezeSet) {
      if (flat.includes(word)) return word
    }
  }
  return null
}

export function lexiconSize() {
  return baseSet.size
}
