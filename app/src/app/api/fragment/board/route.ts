import { boardRoutes } from '@/lib/games/board-server'
import { fragmentSecret, fragmentWin } from '@/lib/fragment/server'

// GET the day's board, POST a found ship onto it (lib/games/board-server.ts)
// gear and places have their own boards; free games have none
const routes = boardRoutes({
  table: 'fragment_scores',
  secret: fragmentSecret,
  // found in 3 to 6 tries most days, now and then at once or late
  win: fragmentWin('ships'),
})
export const GET = routes.GET
export const POST = routes.POST
