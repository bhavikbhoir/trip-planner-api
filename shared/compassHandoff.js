// Shared by both one-shot prompts below — a draft's messages read back as
// a plain transcript, not part of the ongoing chat itself.
function buildTranscript(messages) {
  return messages.map((m) => `${m.role === 'user' ? 'Traveler' : 'Compass'}: ${m.content}`).join('\n')
}

// Builds the one-shot prompt used to summarize a draft before carrying it
// into a new conversation (see functions/drafts/create.js's sourceDraftId
// handling). Kept separate from the conversational system prompt so this
// shape can be tested without mocking Bedrock, and so it's obviously a
// single throwaway call rather than part of the ongoing chat.
function buildHandoffPrompt(messages) {
  return `Here's a trip-planning conversation. Summarize it in 3-5 short bullet points covering what's actually been decided or ruled out so far — destinations discussed, dates, constraints, preferences. Not a recap of the back-and-forth, just what a new conversation would need to know to pick up where this left off.

${buildTranscript(messages)}`
}

// Builds the one-shot prompt used by functions/drafts/extract.js to pull
// structured trip-creation fields out of a draft — for the traveler to
// review on the create-trip form, never saved directly.
function buildExtractPrompt(messages) {
  return `Here's a trip-planning conversation. Pull out whatever trip details were actually settled on — call extract_trip with only the fields you're confident about, and leave a field out entirely rather than guessing. Don't invent a destination or dates that were only floated as options and never actually chosen.

${buildTranscript(messages)}`
}

module.exports = { buildHandoffPrompt, buildExtractPrompt, buildTranscript }
