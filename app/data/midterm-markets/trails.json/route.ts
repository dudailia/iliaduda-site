import { trails } from '@/lib/midterm/trails'

/** Act 4's paths for /midterm-markets: each race's winner, every 12 hours from T-30 to T-0 (lib/midterm/trails.ts). */
export const dynamic = 'force-static'

export function GET() {
  return new Response(JSON.stringify(trails()), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600, must-revalidate' },
  })
}
