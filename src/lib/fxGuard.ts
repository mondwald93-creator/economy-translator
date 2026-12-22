// 요약 글의 환율 문장을 지표 박스와 맞춘다(2026-12-22).
//
// 왜: 요약은 마지막에 「핵심 기사 3건 본문으로 다시 검토」(groundBriefingText)를 거친다. 기사 본문에
//     서울 외환시장 종가(전 거래일 대비)가 실려 있으면 그 단계가 요약의 환율을 기사 숫자로 바꿔 쓴다.
//     지표 박스는 발행 시각 값을 24시간 전과 비교하므로, 같은 화면에서 박스는 ▼인데 글은 「올랐어요」가 된다.
//     10/13 · 11/18 · 11/25 · 12/12 네 번(71일 중 4일) 채점 「사실」 감점.
// 프롬프트 규칙만으로는 6번 중 2번이 여전히 틀렸다(12/12 · 11/25 자료 재실행) → 글이 나온 뒤 코드가 대조한다.
//
// 하는 일: 「환율」이 들어 있고 환율 수준 숫자(900 ~ 2000원)가 있는 문장만 본다.
//   숫자가 지표 값과 다르거나, 방향 말(올랐다 · 내렸다)이 지표와 반대면 그 문장(환율 절)을 지표 값으로 만든 문장으로 바꾼다.
//   숫자가 없는 환율 문장, 「241원 올랐다」 같은 변동 폭 문장은 건드리지 않는다.
// 검사 = scripts/fx_guard_check.mts
import type { KeyIndicator } from '@/types'

type Ind = Pick<KeyIndicator, 'name' | 'value' | 'change' | 'direction'>

const UP = /올랐|올라|오르|상승|뛰었|급등/
const DOWN = /내렸|내려|내리|하락|떨어|급락/
const LEVEL = /(\d{1,2},\d{3}(?:\.\d+)?|\d{3,4}(?:\.\d+)?)\s*원(?!대|선)/g // 「1,300원대」 · 「1,400원선」은 수준 숫자로 안 본다

function fxSentence(fx: Ind): string | null {
  const pct = fx.change.match(/(\d+(?:\.\d+)?)\s*%/)?.[1]
  if (fx.direction === 'flat' || !pct || Number(pct) === 0) return `원·달러 환율은 ${fx.value}으로 거의 그대로였어요.`
  return `원·달러 환율은 ${fx.value}으로 ${pct}% ${fx.direction === 'up' ? '올랐어요' : '내렸어요'}.`
}

/** 문장 하나가 지표와 어긋나는지. 환율 수준 숫자가 없으면 false(안 건드림). */
function mismatch(sentence: string, level: number, dir: Ind['direction']): boolean {
  const at = sentence.search(/환율/)
  if (at < 0) return false
  const clause = sentence.slice(at) // 같은 문장의 코스피 숫자 · 방향 말은 보지 않는다
  const levels = [...clause.matchAll(LEVEL)].map(m => Number(m[1].replace(/,/g, ''))).filter(v => v >= 900 && v <= 2000)
  if (levels.length === 0) return false
  if (levels.some(v => Math.abs(v - level) > 0.06)) return true
  if (dir === 'down' && UP.test(clause) && !DOWN.test(clause)) return true
  if (dir === 'up' && DOWN.test(clause) && !UP.test(clause)) return true
  return false
}

export function alignFxInSummary(summary: string, indicators: Ind[]): { summary: string; replaced: string[] } {
  const fx = indicators.find(i => i.name.startsWith('환율'))
  const level = fx ? Number(fx.value.replace(/[^\d.]/g, '')) : NaN
  if (!fx || !Number.isFinite(level)) return { summary, replaced: [] }
  const fixed = fxSentence(fx)
  if (!fixed) return { summary, replaced: [] }

  const replaced: string[] = []
  let used = false
  const out = summary.split('\n').map(par => {
    if (!par.includes('환율')) return par
    // 문장 나누기: 한글 뒤 마침표 + 공백(「1325.0원」의 점에서는 안 끊는다)
    const sentences = par.split(/(?<=[가-힣]\.)\s+/)
    return sentences.map(s => {
      if (!mismatch(s, level, fx.direction)) return s
      replaced.push(s)
      if (used) return '' // 어긋난 환율 문장이 또 나오면 뺀다(같은 말을 두 번 쓰지 않는다)
      used = true
      const at = s.search(/(원\s*[·\/]\s*달러\s*)?환율/)
      const head = s.slice(0, at).replace(/[,\s]+$/, '')
      return head ? `${head} ${fixed}` : fixed
    }).filter(Boolean).join(' ')
  }).join('\n')
  return { summary: out, replaced }
}
