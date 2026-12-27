import { handler } from './_lib/handler.js'
import { getGamePassChanges } from './_lib/xbox.js'

/** Microsoft changes the lists a few times a month, so a few hours' delay is fine. */
const SHARED_SECONDS = 6 * 60 * 60

/** GET /api/gamepass → games coming to Xbox Game Pass and leaving it soon. Shared between visitors. */
export const GET = handler(() => getGamePassChanges(), { shared: SHARED_SECONDS })
