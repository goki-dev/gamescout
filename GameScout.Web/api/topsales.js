import { countryOf, handler } from './_lib/http.js'
import { getTopSales } from './_lib/steamStore.js'

/** GET /api/topsales → app ids of Steam's best-selling games on sale, best seller first. */
export const GET = handler(async (_query, request) => getTopSales(countryOf(request)))
