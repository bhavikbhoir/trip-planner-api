const db = require('../../shared/db')
const { extractUserId } = require('../../shared/auth')
const { ok, err } = require('../../shared/response')
const { invokeClaude } = require('../../shared/bedrock')
const { buildExtractPrompt } = require('../../shared/compassHandoff')

const EXTRACT_TRIP_TOOL = {
  name: 'extract_trip',
  description:
    'Extract trip-creation fields from a trip-planning conversation, for the traveler to review on the create-trip form before the real trip is created — never saved directly.',
  input_schema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'A short trip name, e.g. "Portugal with the crew"' },
      destination: { type: 'string', description: 'The destination actually settled on, not just floated as an option' },
      startDate: {
        type: 'string',
        description: 'Start date as YYYY-MM-DD, only if an actual date (not just "sometime in December") was discussed',
      },
      endDate: { type: 'string', description: 'End date as YYYY-MM-DD, same caveat as startDate' },
      tripType: {
        type: 'string',
        enum: ['business', 'leisure', 'friends', 'family', 'date'],
        description: 'Best fit, only if reasonably clear from the conversation',
      },
    },
    required: ['name', 'destination'],
  },
}

// Reads a Compass draft back and pulls out whatever's needed to pre-fill
// the existing "create trip" form — the same "extract, then let the human
// review" posture as functions/bookings/extract.js. Nothing is created
// here; the actual trip only exists once the traveler submits that form
// through the normal POST /trips the app already has.
exports.handler = async (event) => {
  let userId
  try {
    userId = await extractUserId(event)
  } catch (e) {
    return err(e.statusCode || 401, e.message || 'Unauthorized')
  }

  const draftId = event.pathParameters?.draftId
  if (!draftId) return err(400, 'draftId is required')

  const draft = await db.get(`USER#${userId}`, `DRAFT#${draftId}`)
  if (!draft) return err(404, 'Draft not found')
  if (!draft.messages.length) return err(400, 'Nothing to pull from yet — this conversation has no messages')

  let extracted
  try {
    extracted = await invokeClaude({
      prompt: buildExtractPrompt(draft.messages),
      model: 'haiku',
      maxTokens: 300,
      tools: [EXTRACT_TRIP_TOOL],
      toolChoice: { type: 'tool', name: 'extract_trip' },
    })
  } catch (e) {
    return err(502, `Could not pull trip details from this conversation: ${e.message}`)
  }

  return ok(200, { extracted })
}
