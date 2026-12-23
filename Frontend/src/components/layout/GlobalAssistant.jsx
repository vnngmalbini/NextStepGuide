import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Icon from '../ui/Icon'
import { BrandMark } from '../ui/BrandLogo'
import {
  ASSISTANT_NAME,
  ERROR_MESSAGES,
  MAX_MESSAGE_LENGTH,
  SUGGESTIONS,
  WELCOME_MESSAGE,
  getFallbackLinks,
} from '../assistant/assistantContent'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../services/apiClient'
import { AssistantTimeoutError, streamAssistantMessage } from '../../services/assistantService'

const AssistantMessage = lazy(() => import('../assistant/AssistantMessage'))

// The conversation is kept for this browser tab only (sessionStorage) so it
// survives moving between pages - PageLayout and DashboardLayout each mount
// their own copy of this component. It's keyed by account, so logging out
// or switching accounts starts a fresh conversation.
const STORAGE_KEY = 'nextstepguide_assistant_conversation'
const MAX_STORED_MESSAGES = 60
let openAcrossPages = false
let nextId = Date.now()

function loadConversation(userKey) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')
    if (saved?.userKey === userKey && Array.isArray(saved.messages)) {
      return saved.messages.filter((message) => !message.streaming)
    }
  } catch {
    // Storage unavailable or corrupted - start fresh.
  }
  return []
}

function saveConversation(userKey, messages) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ userKey, messages: messages.slice(-MAX_STORED_MESSAGES) }))
  } catch {
    // Private mode / quota - the chat still works, it just won't persist.
  }
}

function toHistory(messages) {
  return messages.filter((message) => !message.isError).map(({ from, text }) => ({ from, text }))
}

function useIsMobile() {
  const query = '(max-width: 639px)'
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setIsMobile(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return isMobile
}

// On phones the round button would sit on top of cards and prices, so it slides
// away while the reader moves down the page and returns on any scroll up.
function useScrollingDown(enabled) {
  const [down, setDown] = useState(false)
  useEffect(() => {
    if (!enabled) return undefined
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      setDown(y > last && y > 80)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); setDown(false) }
  }, [enabled])
  return down
}

// On phones the on-screen keyboard shrinks the *visual* viewport without
// resizing the layout viewport (notably iOS Safari), which would leave the
// input hidden behind the keyboard. Pin the full-screen panel to it instead.
function useVisualViewport(enabled) {
  const [box, setBox] = useState(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!enabled || !viewport) {
      setBox(null)
      return undefined
    }
    const update = () => setBox({ height: viewport.height, top: viewport.offsetTop })
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [enabled])
  return box
}

function describeError(error, isOffline) {
  if (isOffline) return { text: ERROR_MESSAGES.offline, withLinks: true }
  if (error instanceof AssistantTimeoutError) return { text: ERROR_MESSAGES.timeout, withLinks: true }
  if (error instanceof ApiError) {
    if (error.status === 429) return { text: ERROR_MESSAGES.rateLimited, withLinks: false }
    if (error.status === 400 && error.data?.message) {
      return { text: [error.data.message].flat().join(' '), withLinks: false }
    }
    if (error.status === 401) {
      return {
        text: 'Your session has expired. Please log in again, then ask me once more.',
        links: [{ label: 'Log in', to: '/login' }],
      }
    }
  }
  return { text: ERROR_MESSAGES.unavailable, withLinks: true }
}

export default function GlobalAssistant() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const isMobile = useIsMobile()
  const userKey = user?.id ?? 'guest'

  const tuckedAway = useScrollingDown(isMobile)
  const [open, setOpen] = useState(openAcrossPages)
  const [messages, setMessages] = useState(() => (authLoading ? [] : loadConversation(userKey)))
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const hydratedKeyRef = useRef(authLoading ? null : userKey)

  const logRef = useRef(null)
  const inputRef = useRef(null)
  const launcherRef = useRef(null)
  const panelRef = useRef(null)
  const viewportBox = useVisualViewport(open && isMobile)

  // Load this account's conversation once auth has resolved (and whenever
  // the signed-in account changes); only then start writing it back, so a
  // still-loading "guest" state can't overwrite a real user's history.
  useEffect(() => {
    if (authLoading || hydratedKeyRef.current === userKey) return
    hydratedKeyRef.current = userKey
    setMessages(loadConversation(userKey))
  }, [authLoading, userKey])

  useEffect(() => {
    if (!isSending && hydratedKeyRef.current === userKey) saveConversation(userKey, messages)
  }, [messages, userKey, isSending])

  useEffect(() => {
    openAcrossPages = open
  }, [open])

  const stickToBottomRef = useRef(true)
  useEffect(() => {
    const log = logRef.current
    if (open && log && stickToBottomRef.current) log.scrollTop = log.scrollHeight
  }, [messages, isSending, open])

  function handleLogScroll() {
    const log = logRef.current
    if (log) stickToBottomRef.current = log.scrollHeight - log.scrollTop - log.clientHeight < 80
  }

  // Full-screen on phones: stop the page behind from scrolling.
  useEffect(() => {
    if (!open || !isMobile) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open, isMobile])

  useEffect(() => {
    if (!open) return
    // Don't pop the keyboard up on phones just for opening the chat.
    if (isMobile) panelRef.current?.focus()
    else inputRef.current?.focus()
  }, [open, isMobile])

  function openChat() {
    setOpen(true)
  }

  function closeChat() {
    setOpen(false)
    launcherRef.current?.focus()
  }

  function startNewConversation() {
    stickToBottomRef.current = true
    setMessages([])
    setInput('')
    inputRef.current?.focus()
  }

  function appendMessage(message) {
    setMessages((current) => [...current, { id: nextId++, ...message }])
  }

  async function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed || isSending || trimmed.length > MAX_MESSAGE_LENGTH) return

    const history = toHistory(messages)
    appendMessage({ from: 'user', text: trimmed })
    setInput('')
    if (inputRef.current) inputRef.current.style.height = ''

    if (!navigator.onLine) {
      appendMessage({ from: 'bot', isError: true, text: ERROR_MESSAGES.offline, links: getFallbackLinks(trimmed, user) })
      return
    }

    setIsSending(true)
    stickToBottomRef.current = true
    // The reply bubble appears with the first words and grows as the rest
    // streams in; the final cleaned text and page links replace it at the end.
    const replyId = nextId++
    let started = false
    const updateReply = (update) =>
      setMessages((current) => current.map((message) => (message.id === replyId ? update(message) : message)))

    try {
      const { reply, links } = await streamAssistantMessage({
        message: trimmed,
        history,
        page: location.pathname,
        onDelta: (delta) => {
          if (!started) {
            started = true
            setMessages((current) => [...current, { id: replyId, from: 'bot', text: delta, streaming: true }])
          } else {
            updateReply((message) => ({ ...message, text: message.text + delta }))
          }
        },
      })
      const finalReply = { id: replyId, from: 'bot', text: reply, links }
      if (started) updateReply(() => finalReply)
      else setMessages((current) => [...current, finalReply])
    } catch (error) {
      // A reply cut off half-way would read as a complete (wrong) answer.
      if (started) setMessages((current) => current.filter((message) => message.id !== replyId))
      const { text: errorText, withLinks, links } = describeError(error, !navigator.onLine)
      appendMessage({
        from: 'bot',
        isError: true,
        text: withLinks ? `${errorText}\n\nIn the meantime, these pages may help:` : errorText,
        links: links || (withLinks ? getFallbackLinks(trimmed, user) : []),
      })
    } finally {
      setIsSending(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(input)
  }

  function handleInputKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      sendMessage(input)
    }
  }

  function handleInputChange(event) {
    setInput(event.target.value)
    const element = event.target
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 128)}px`
  }

  function handlePanelKeyDown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      closeChat()
    }
  }

  function handleLinkNavigate() {
    // A full-screen panel would hide the page the user just asked for.
    if (isMobile) setOpen(false)
  }

  const overLimit = input.trim().length > MAX_MESSAGE_LENGTH
  const showCounter = input.length > MAX_MESSAGE_LENGTH - 200
  const panelStyle = isMobile && viewportBox ? { height: `${viewportBox.height}px`, top: `${viewportBox.top}px` } : undefined

  return (
    <>
      {open && (
        <section
          ref={panelRef}
          role="dialog"
          aria-modal={isMobile ? 'true' : undefined}
          aria-labelledby="nextstepguide-assistant-title"
          tabIndex={-1}
          onKeyDown={handlePanelKeyDown}
          style={panelStyle}
          className="fixed inset-x-0 top-0 z-[80] flex h-[100dvh] flex-col overflow-hidden bg-surface-container-lowest outline-none sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-[5.75rem] sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[25rem] sm:rounded-2xl sm:border sm:border-outline-variant/70 sm:shadow-[0_18px_50px_rgba(31,45,34,0.2)]"
        >
          <header className="flex shrink-0 items-center gap-3 bg-primary px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-on-primary sm:px-4 sm:pt-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
              <BrandMark className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="nextstepguide-assistant-title" className="font-label-md text-label-md font-bold">
                {ASSISTANT_NAME}
              </h2>
              <p className="truncate font-label-sm text-caption opacity-85">AI-powered guide</p>
            </div>
            <button
              type="button"
              onClick={startNewConversation}
              disabled={isSending || messages.length === 0}
              aria-label="Refresh conversation"
              title="Refresh and start a new conversation"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-primary disabled:opacity-40"
            >
              <Icon name="refresh" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close chat"
              title="Close"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-primary"
            >
              <Icon name="close" aria-hidden="true" />
            </button>
          </header>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-busy={isSending}
            onScroll={handleLogScroll}
            aria-relevant="additions"
            className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-background px-3 py-4"
          >
            <div className="space-y-3">
              <Suspense fallback={<p className="text-sm text-on-surface-variant" role="status">Loading assistant...</p>}><AssistantMessage message={{ from: 'bot', text: WELCOME_MESSAGE }} /></Suspense>

              {messages.length === 0 && (
                <div className="flex flex-col items-start gap-2 pl-1" role="group" aria-label="Suggested questions">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => sendMessage(suggestion)}
                      disabled={isSending}
                      className="min-h-[44px] rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-left font-label-md text-label-md text-on-surface hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((message) => (
                <Suspense key={message.id} fallback={<p role="status" className="text-sm text-on-surface-variant">Loading message...</p>}><AssistantMessage message={message} onNavigate={handleLinkNavigate} /></Suspense>
              ))}

              {isSending && messages.at(-1)?.from === 'user' && (
                <div className="flex items-center gap-2 px-1 text-on-surface-variant" role="status">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:300ms]" />
                  </span>
                  <span className="font-label-sm text-caption">{ASSISTANT_NAME} is typing…</span>
                </div>
              )}
            </div>
          </div>

          <div className="pb-safe shrink-0 border-t border-outline-variant/50 bg-surface px-3 pt-2 sm:pb-3">
            <form
              onSubmit={handleSubmit}
              className={`flex items-end gap-2 rounded-xl border bg-surface-container-lowest px-2 py-1.5 focus-within:border-primary ${
                overLimit ? 'border-error' : 'border-outline-variant'
              }`}
            >
              <label htmlFor="nextstepguide-assistant-input" className="sr-only">
                Message {ASSISTANT_NAME}
              </label>
              <textarea
                id="nextstepguide-assistant-input"
                ref={inputRef}
                rows={1}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleInputKeyDown}
                aria-describedby={showCounter ? 'nextstepguide-assistant-counter' : undefined}
                placeholder="Type your question"
                className="max-h-32 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base leading-6 text-on-surface outline-none focus-visible:outline-none placeholder:text-on-surface-variant/70 sm:font-body-sm sm:text-body-sm"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim() || overLimit}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="send" filled className="text-lg" aria-hidden="true" />
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between gap-2 px-1 font-label-sm text-caption text-on-surface-variant/80">
              <span>AI can make mistakes. Chats clear when you close this tab.</span>
              {showCounter && (
                <span id="nextstepguide-assistant-counter" className={overLimit ? 'font-semibold text-error' : undefined}>
                  {input.trim().length}/{MAX_MESSAGE_LENGTH}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {!(open && isMobile) && (
        <button
          ref={launcherRef}
          type="button"
          aria-label={open ? `Close ${ASSISTANT_NAME}` : `Ask a question (${ASSISTANT_NAME})`}
          aria-expanded={open}
          onClick={open ? closeChat : openChat}
          className={`fixed bottom-4 right-3 z-[70] flex h-14 items-center justify-center rounded-full border-4 border-surface bg-primary text-on-primary shadow-xl transition duration-200 hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 sm:right-6 md:bottom-6 ${
            open ? 'w-14' : 'w-14 sm:w-auto sm:gap-2 sm:pl-1.5 sm:pr-4'
          } ${tuckedAway && !open ? 'pointer-events-none translate-y-24 opacity-0 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100' : ''}`}
        >
          {open ? (
            <Icon name="close" className="text-2xl" aria-hidden="true" />
          ) : (
            <>
              {/* Same badge as the chat header: the logo mark on a white circle. */}
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface">
                <BrandMark className="h-7 w-7" />
              </span>
              <span className="hidden whitespace-nowrap font-label-md text-label-md font-bold sm:inline">Ask a question</span>
            </>
          )}
        </button>
      )}
    </>
  )
}
