import { ApiError, apiPostStream } from './apiClient'

// Gives up if the server goes this long without sending anything - reset on
// every chunk, so a long reply that keeps streaming is never cut off.
const IDLE_TIMEOUT_MS = 25000

export class AssistantTimeoutError extends Error {
  constructor() {
    super('The assistant took too long to reply.')
    this.name = 'AssistantTimeoutError'
  }
}

/**
 * Sends a message to the site-wide NextStepGuide AI Assistant and streams the reply.
 * Uses the normal authenticated client (unlike Auntie NextStepGuide's anonymous one)
 * so the backend can tailor answers to the signed-in user's role; visitors
 * work too.
 *
 * `onDelta(text)` is called with each new piece of text as it arrives.
 * Resolves with the final, cleaned `{ reply, links }` once the reply ends.
 */
export async function streamAssistantMessage({ message, history, page, onDelta }) {
  const controller = new AbortController()
  let timedOut = false
  let timer
  const resetTimer = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, IDLE_TIMEOUT_MS)
  }

  resetTimer()
  try {
    const res = await apiPostStream('/assistant-chat/', { message, history, page, stream: true }, { signal: controller.signal })
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      resetTimer()
      buffer += decoder.decode(value, { stream: true })

      let newline
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline).trim()
        buffer = buffer.slice(newline + 1)
        if (!line) continue

        const event = JSON.parse(line)
        if (event.type === 'delta') onDelta?.(event.text)
        else if (event.type === 'done') return { reply: event.reply, links: event.links || [] }
        else if (event.type === 'error') throw new ApiError('Assistant unavailable', 503, null)
      }
    }
    throw new ApiError('Reply ended unexpectedly', 503, null)
  } catch (error) {
    if (timedOut) throw new AssistantTimeoutError()
    throw error
  } finally {
    clearTimeout(timer)
  }
}
