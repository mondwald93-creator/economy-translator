import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { runDailyBriefing } from '@/lib/runBriefing'

// 수동 재생성 전용. 오늘 글을 덮어쓰고 OpenAI 비용이 나가므로 크론과 같은 열쇠(Bearer CRON_SECRET)를 요구한다
export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // 수동 실행은 항상 강제로 다시 만든다 (오늘치 고칠 때 쓰는 경로)
    const result = await runDailyBriefing({ regenerate: true })
    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    const message = (error as Error).message
    const status = message.includes('뉴스가 없습니다') ? 400 : 500
    return NextResponse.json({ success: false, error: message }, { status })
  }
}

export async function GET() {
  const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('briefings')
    .select('*')
    .eq('date', today)
    .single()

  if (error) {
    return NextResponse.json({ success: false, error: '오늘 브리핑이 아직 없습니다.' }, { status: 404 })
  }

  return NextResponse.json({ success: true, briefing: data })
}
