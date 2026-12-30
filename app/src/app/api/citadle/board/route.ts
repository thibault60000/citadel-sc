import { boardRoutes } from '@/lib/games/board-server'
import { citadleSecret, citadleWin } from '@/lib/citadle/server'

// GET a day's board, POST a found ship onto it (lib/games/board-server.ts)
const routes = boardRoutes({ table: 'citadle_scores', secret: citadleSecret, win: citadleWin })
export const GET = routes.GET
export const POST = routes.POST
