import { boardRoutes } from '@/lib/games/board-server'
import { fragmentSecret, fragmentWin } from '@/lib/fragment/server'

// FPS weapons and armour, with a table of their own like the places (lib/games/board-server.ts)
const routes = boardRoutes({
  table: 'fragment_gear_scores',
  secret: fragmentSecret,
  // fewer players than the ships, and a few more tries: many rifles and cores look alike up close
  win: fragmentWin('gear'),
})
export const GET = routes.GET
export const POST = routes.POST
