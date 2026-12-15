const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { buildHandoffPrompt, buildExtractPrompt } = require('./compassHandoff')

describe('buildHandoffPrompt', () => {
  test('labels each turn by who said it', () => {
    const result = buildHandoffPrompt([
      { role: 'user', content: 'Thinking about Portugal in December' },
      { role: 'assistant', content: 'How long have you got?' },
    ])
    assert.ok(result.includes('Traveler: Thinking about Portugal in December'))
    assert.ok(result.includes('Compass: How long have you got?'))
  })

  test('keeps turns in their original order', () => {
    const result = buildHandoffPrompt([
      { role: 'user', content: 'first' },
      { role: 'assistant', content: 'second' },
      { role: 'user', content: 'third' },
    ])
    const firstIdx = result.indexOf('first')
    const secondIdx = result.indexOf('second')
    const thirdIdx = result.indexOf('third')
    assert.ok(firstIdx < secondIdx && secondIdx < thirdIdx)
  })

  test('asks for a short bullet summary, not a full recap', () => {
    const result = buildHandoffPrompt([{ role: 'user', content: 'hi' }])
    assert.ok(result.includes('3-5 short bullet points'))
  })
})

describe('buildExtractPrompt', () => {
  test('labels each turn by who said it', () => {
    const result = buildExtractPrompt([
      { role: 'user', content: 'Portugal in December, 4 days' },
      { role: 'assistant', content: 'Sounds good — want me to suggest a region?' },
    ])
    assert.ok(result.includes('Traveler: Portugal in December, 4 days'))
    assert.ok(result.includes('Compass: Sounds good — want me to suggest a region?'))
  })

  test('tells the model to leave fields out rather than guess', () => {
    const result = buildExtractPrompt([{ role: 'user', content: 'hi' }])
    assert.ok(result.includes('leave a field out entirely rather than guessing'))
  })

  test("warns against destinations that were only floated, not chosen", () => {
    const result = buildExtractPrompt([{ role: 'user', content: 'hi' }])
    assert.ok(result.includes('only floated as options and never actually chosen'))
  })
})
