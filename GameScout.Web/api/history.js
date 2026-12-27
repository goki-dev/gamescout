import { handler } from './_lib/handler.js'
import { countryOf } from './_lib/params.js'
import { HttpError } from './_lib/httpError.js'
import { getHistory } from './_lib/itad.js'

/** GET /api/history?id=<ITAD game id> → every Steam price change for one game. Shared between visitors to save ITAD requests. */
export const GET = handler(async (query, request) => {
  const id = query.get('id') ?? ''
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new HttpError(400, 'id must be an ITAD game id.')
  return getHistory(id, countryOf(request))
}, { shared: true })
