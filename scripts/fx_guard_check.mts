// alignFxInSummary 단위 검사. 실행: npx tsx scripts/fx_guard_check.mts (API · DB 안 씀)
import { alignFxInSummary } from '../src/lib/fxGuard'
const down = [{ name: '환율(원/달러)', value: '1,325.0원', change: '▼ -0.29%', direction: 'down' as const }]
const up = [{ name: '환율(원/달러)', value: '1,344.0원', change: '▲ +0.19%', direction: 'up' as const }]
let fail = 0
function t(name: string, got: string, want: string) { const ok = got === want; if (!ok) fail++; console.log(ok ? '✅' : '❌', name, ok ? '' : `\n   받음: ${got}\n   기대: ${want}`) }
const F = '원·달러 환율은 1,325.0원으로 0.29% 내렸어요.'
t('12/12 실제 문장(기사 숫자)', alignFxInSummary('코스닥도 하락했어요. 원·달러 환율은 1327.7원으로 올랐어요.\n\n다음 문단이에요.', down).summary, `코스닥도 하락했어요. ${F}\n\n다음 문단이에요.`)
t('숫자는 맞고 방향만 반대', alignFxInSummary('원·달러 환율은 1325.0원으로 올랐어요.', down).summary, F)
t('11/25 실제 문장', alignFxInSummary('원/달러 환율은 지난 거래일 1342.4원에 마감해 전 거래일보다 3.5원 내렸어요. 시장이 한숨 돌렸어요.', up).summary, '원·달러 환율은 1,344.0원으로 0.19% 올랐어요. 시장이 한숨 돌렸어요.')
t('코스피와 한 문장', alignFxInSummary('코스피는 5,064.32로 5.36% 떨어졌고, 원·달러 환율은 1327.7원으로 올랐어요.', down).summary, `코스피는 5,064.32로 5.36% 떨어졌고 ${F}`)
t('코스피 「떨어졌고」가 환율 방향 판정에 섞이지 않음', alignFxInSummary('코스피는 5.36% 올랐고, 원·달러 환율은 1,325.0원으로 내렸어요.', down).summary, '코스피는 5.36% 올랐고, 원·달러 환율은 1,325.0원으로 내렸어요.')
for (const keep of ['원·달러 환율은 1,325.0원으로 내렸어요.', '원·달러 환율은 1325.0원이었어요.', '환율이 다섯 달 새 241원 올랐어요.', '환율이 오르면 수입 물가가 올라요.', '지난 거래일 코스피는 5,064.32로 마감했어요.', '환율이 1,300원대에서 움직이고 있어요.'])
  t('안 건드림: ' + keep, alignFxInSummary(keep, down).summary, keep)
t('어긋난 문장이 둘이면 둘째는 뺌', alignFxInSummary('환율은 1327.7원으로 올랐어요. 서울 외환시장에서 환율은 6.5원 오른 1327.7원에 마감했어요. 끝이에요.', down).summary, `${F} 끝이에요.`)
t('환율 지표가 없으면 그대로', alignFxInSummary('환율은 1327.7원으로 올랐어요.', []).summary, '환율은 1327.7원으로 올랐어요.')
console.log(fail ? `\n실패 ${fail}` : '\n전부 통과'); process.exit(fail ? 1 : 0)
