import { boardRoutes } from '@/lib/games/board-server'
import { echoSecret, echoWin } from '@/lib/echo/server'

// GET the day's board, POST a found ship onto it (lib/games/board-server.ts)
const routes = boardRoutes({
  table: 'echo_scores',
  secret: echoSecret,
  // a sound is harder than a picture, found in 3 to 7 tries most days
  win: echoWin,
})
export const GET = routes.GET
export const POST = routes.POST
