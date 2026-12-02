import { load } from '@/lib/midterm/load'
import { STATIC, derived, type StaticName } from '@/lib/midterm/static'

/**
 * Fig. 1's two files for a fixture build only (MM_FIXTURE=1, local). Every real build serves them from public/ (D69)
 * and prerenders nothing here, so this path is a 404 on every deployment.
 */
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return load().fixture ? Object.keys(STATIC).map((file) => ({ file })) : []
}

export async function GET(_: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params
  if (!load().fixture || !(file in STATIC)) return new Response('not found', { status: 404 })
  return new Response(derived(file as StaticName), { headers: { 'content-type': 'application/json; charset=utf-8' } })
}
