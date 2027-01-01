// 留言审核：拦截不文明用语、推广引流、链接与联系方式
// 内置规则 + 敏感词库（public/lexicon/，来源 konsheng/Sensitive-lexicon，MIT）。
// 仅做首道客户端过滤；若接入云端存储，建议同时在数据库层限制长度与频率。
import { matchLexicon } from './lexicon'

const PROFANITY = [
  '傻逼', '煞笔', '沙比', '你妈', '妈的', '他妈', '卧槽', '我操', '操你', '草你',
  '草泥马', '滚蛋', '滚开', '废物', '垃圾人', '去死', '找死', '脑残', '白痴',
  '智障', '弱智', '婊', '贱人', '狗屁', '放屁', '畜生', '牲口', '杂种', '王八蛋',
  '混蛋', '变态', '死全家', '断子绝孙',
  'fuck', 'shit', 'bitch', 'asshole', 'dick', 'cunt', 'bastard', 'wanker'
]

const SPAM = [
  '微信', 'weixin', 'vx', 'wx号', 'qq', '加群', '进群', '刷单', '兼职', '代购',
  '带货', '赚钱', '挣钱', '副业', '贷款', '借贷', '网赚', '博彩', '赌博', '赌场',
  '色情', '约炮', '一夜情', '加我', '私聊我', '免费领', '免费送', '点击领取',
  '限时优惠', '优惠券', '返利', '抽奖链接', '代理加盟', '招商', '推广', '接单',
  '出售', '收购', '代练', '外挂', '翻墙', '引流', '推广位', '广告位'
]

const URL_RE = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|cn|net|org|top|xyz|vip|site|club|shop|icu|cc|io))/i
const PHONE_RE = /1[3-9]\d{9}/
const QQ_RE = /[qＱ群].{0,4}[1-9]\d{4,}/i

function normalize(text) {
  return text
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
    .toLowerCase()
}

// 把字符间的标点、符号、空格去掉，防止「微.信」「赌-博」式变形
function squeeze(text) {
  return normalize(text).replace(/[^a-z0-9\u4e00-\u9fff]/g, '')
}

export function checkWish(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return { ok: false, reason: '先写下一句话吧' }
  if (text.length < 2) return { ok: false, reason: '至少写两个字' }
  if (text.length > 40) return { ok: false, reason: '心愿请控制在 40 字以内' }

  const flat = squeeze(text)
  const loose = normalize(text)

  if (URL_RE.test(text) || URL_RE.test(flat)) {
    return { ok: false, reason: '留言不能包含链接，请去掉网址' }
  }
  if (PHONE_RE.test(flat)) {
    return { ok: false, reason: '留言不能包含手机号等联系方式' }
  }
  if (QQ_RE.test(flat)) {
    return { ok: false, reason: '留言不能包含群号等联系方式' }
  }
  for (const word of SPAM) {
    if (flat.includes(word) || loose.includes(word)) {
      return { ok: false, reason: '留言包含推广或引流内容，请文明许愿' }
    }
  }
  for (const word of PROFANITY) {
    if (flat.includes(word) || loose.includes(word)) {
      return { ok: false, reason: '留言包含不文明用语，请文明许愿' }
    }
  }
  if (matchLexicon(loose, flat)) {
    return { ok: false, reason: '留言包含违禁内容，请文明许愿' }
  }
  return { ok: true, text }
}
