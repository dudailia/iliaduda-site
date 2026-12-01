import { load } from '@/lib/midterm/load'
import { raceDetail } from '@/lib/midterm/trails'

/** One race for the explorer (Fig. 2): its winner's full price path, its contracts and its outcome. */
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return load().bundle.races.map((r) => ({ id: r.race_id }))
}

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const d = raceDetail(id)
  if (!d) return new Response('not found', { status: 404 })
  return new Response(JSON.stringify(d), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600, must-revalidate' },
  })
}
