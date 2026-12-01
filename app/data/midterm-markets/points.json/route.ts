import { pagePoints } from '@/lib/midterm/page'

/** Fig. 1's points for /midterm-markets (lib/midterm/derive.ts, Points), built from the bundle at build time. */
export const dynamic = 'force-static'

export function GET() {
  return new Response(JSON.stringify(pagePoints()), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600, must-revalidate' },
  })
}
