import { describe, expect, it } from 'vitest'
import { SessionEvent } from '@deepseek-ai/dsh-session'
import { renderEvent } from '../src/index.ts'

describe('renderEvent', () => {
  it('streams assistant text deltas', () => {
    const event = {
      type: 'assistant/chunk',
      data: { chunk: { type: 'text-delta', index: 0, text: 'hello' } },
    } as unknown as SessionEvent
    expect(renderEvent(event)).toBe('hello')
  })

  it('renders nothing for other events', () => {
    const event = { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } } as unknown as SessionEvent
    expect(renderEvent(event)).toBe('')
  })
})
