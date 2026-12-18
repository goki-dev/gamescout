import { appIdsOf, countryOf, handler } from './_lib/http.js'
import { getStoreDetails } from './_lib/steam.js'

const MAX_GAMES = 10

/** GET /api/details?appids=1145350,570 → wide artwork, genres and a short description, for the hero banner. */
export const GET = handler(async (query, request) => getStoreDetails(appIdsOf(query, MAX_GAMES), countryOf(request)))
