// game events an org event can be tied to, running or upcoming
import { datedEvents } from '../data'

export const gameEventNames = () =>
  [
    ...new Set(
      datedEvents()
        .filter((e) => e.endsAt.getTime() >= Date.now())
        .map((e) => e.name),
    ),
  ].slice(0, 20)
