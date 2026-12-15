const db = require('../../shared/db')
const { extractUserId } = require('../../shared/auth')
const { ok, err } = require('../../shared/response')

// Called right after the traveler actually creates the trip from this
// draft's pre-filled form (via the normal POST /trips) — marks the draft
// done so it stops being the one Compass auto-resumes or offers to
// continue, without deleting the conversation itself. Doesn't touch the
// trip in any way; that already exists by the time this is called.
exports.handler = async (event) => {
  let userId
  try {
    userId = await extractUserId(event)
  } catch (e) {
    return err(e.statusCode || 401, e.message || 'Unauthorized')
  }

  const draftId = event.pathParameters?.draftId
  if (!draftId) return err(400, 'draftId is required')

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return err(400, 'Invalid JSON body')
  }

  const { tripId } = body
  if (!tripId) return err(400, 'tripId is required')

  const draft = await db.get(`USER#${userId}`, `DRAFT#${draftId}`)
  if (!draft) return err(404, 'Draft not found')

  const updated = { ...draft, status: 'converted', convertedTripId: tripId, updatedAt: new Date().toISOString() }
  await db.put(updated)

  return ok(200, { draft: updated })
}
