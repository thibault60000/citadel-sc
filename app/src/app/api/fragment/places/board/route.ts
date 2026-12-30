import { boardRoutes } from '@/lib/games/board-server'
import { fragmentSecret, fragmentWin } from '@/lib/fragment/server'

// places, with a table of their own: one player can be on both boards of a day (lib/games/board-server.ts)
const routes = boardRoutes({
  table: 'fragment_places_scores',
  secret: fragmentSecret,
  // a place takes a few more tries than a ship: look-alike stations and outposts are told apart by the clues
  win: fragmentWin('places'),
})
export const GET = routes.GET
export const POST = routes.POST
