import { useEffect, useRef, useState } from 'react'
import Icon from '../components/ui/Icon'
import { Sprout } from '../components/auth/AuthUi'
import { sendAuntieMessage } from '../services/auntieService'

const PRIVACY_BADGES = [
  { icon: 'no_accounts', label: 'No identity required' },
  { icon: 'lock', label: 'End-to-end private' },
  { icon: 'verified_user', label: 'Expert-vetted advice' },
  { icon: 'favorite', label: 'Compassionate support' },
]

const QUICK_QUESTIONS = [
  {
    title: 'Returning to school',
    subtitle: 'How to re-enroll after a break',
    prompt: 'How do I re-enroll in school after taking a break?',
  },
  {
    title: 'Health & pregnancy',
    subtitle: 'SRHR info and care links',
    prompt: 'Where can I get information about health and pregnancy care?',
  },
  {
    title: 'Family pressure',
    subtitle: 'Managing conflict and stress',
    prompt: 'How do I manage family pressure and conflict at home?',
  },
  {
    title: 'Financial support',
    subtitle: 'Small business and study grants',
    prompt: 'What financial support or study grants are available for young people?',
  },
]

// A seeded example so first-time visitors see how the chat works. It is
// never sent to the server as history (see historyRef below).
const INITIAL_MESSAGES = [
  {
    from: 'user',
    text: "I'm worried about my school fees for next semester. My family says they can't afford it but I really want to finish my SHS.",
  },
  {
    from: 'bot',
    text: "I hear you, and it's brave to share this. There are several scholarships and vocational support programs in Ghana specifically for students in your position. Would you like me to show you how to apply for the NextStepGuide Scholarship Fund or other NGO grants?",
    suggestions: ['NextStepGuide Scholarship Fund', 'Other NGO grants'],
  },
]

function AuntieAvatar({ size = 'sm' }) {
  const box = size === 'lg' ? 'h-10 w-10 bg-[#2d5a0e] text-white' : 'h-7 w-7 bg-[#e3f0d6] text-[#2d5a0e]'
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${box}`}>
      <Sprout className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} />
    </span>
  )
}

export default function HelpCentre() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  // Real conversation turns only (not the seeded example above), sent as
  // context on each request. Anonymous and stateless: nothing is persisted
  // server-side, so this is the only place the history lives.
  const historyRef = useRef([])
  const chatBodyRef = useRef(null)

  useEffect(() => {
    const chatBody = chatBodyRef.current
    if (!chatBody) return
    chatBody.scrollTo({ top: chatBody.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  async function send(text) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setMessages((prev) => [...prev, { from: 'user', text: trimmed }])
    setInput('')
    setSending(true)
    const priorHistory = historyRef.current
    try {
      // Deliberately anonymous: sendAuntieMessage never attaches an
      // Authorization header, even if the visitor happens to be logged in
      // elsewhere, so this chat carries no identity end to end.
      const { reply } = await sendAuntieMessage(trimmed, priorHistory)
      historyRef.current = [...priorHistory, { from: 'user', text: trimmed }, { from: 'bot', text: reply }]
      setMessages((prev) => [...prev, { from: 'bot', text: reply }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { from: 'bot', text: 'Eh, sorry my dear, something went wrong on my end. Try sending that again?' },
      ])
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    send(input)
  }

  const lastIndex = messages.length - 1

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-8 md:px-10 md:py-10">
      <header className="mb-7">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">Help centre</p>
        <h1 className="font-headline-lg text-[30px] font-bold leading-[1.1] tracking-[-0.02em] text-[#1a2614] md:text-[38px]">
          You are not alone. Ask anything privately.
        </h1>
        <ul className="mt-5 flex flex-wrap gap-2">
          {PRIVACY_BADGES.map((badge) => (
            <li
              key={badge.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dfe2d8] bg-white px-3.5 py-2 text-sm text-[#1a2614]"
            >
              <Icon name={badge.icon} className="text-[16px] text-primary" />
              {badge.label}
            </li>
          ))}
        </ul>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Chat */}
        <section className="flex h-[600px] flex-col overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-[#ecede7] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <AuntieAvatar size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#2fa84f]" />
              </div>
              <div>
                <h2 className="text-[17px] font-semibold leading-tight text-[#1a2614]">Auntie DERA</h2>
                <p className="text-xs font-medium text-[#2f8a3f]">Online · ready to help</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#f1f2ec] px-2 py-1 text-xs text-on-surface-variant">
              <Icon name="lock" className="text-[13px]" />
              Anonymous chat
            </span>
          </div>

          <div ref={chatBodyRef} className="flex-1 space-y-4 overflow-y-auto bg-[#fafaf7] px-5 py-5" aria-live="polite">
            <div className="flex justify-center">
              <span className="rounded-md bg-[#eeefe8] px-2 py-0.5 text-[11px] text-on-surface-variant">Today</span>
            </div>
            {messages.map((msg, i) =>
              msg.from === 'user' ? (
                <div key={i} className="flex flex-col items-end gap-1">
                  <p className="max-w-[80%] rounded-2xl rounded-br-md bg-[#2d5a0e] px-4 py-3 text-[15px] leading-relaxed text-white">
                    {msg.text}
                  </p>
                  <span className="px-1 text-[11px] text-on-surface-variant">You</span>
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2.5">
                  <AuntieAvatar />
                  <div className="max-w-[80%] space-y-2.5">
                    <p className="whitespace-pre-line rounded-2xl rounded-bl-md border border-[#e3e5dc] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#1a2614]">
                      {msg.text}
                    </p>
                    {msg.suggestions && i === lastIndex && !sending && (
                      <div className="flex flex-wrap gap-2">
                        {msg.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => send(s)}
                            className="rounded-full border border-[#2d5a0e] bg-white px-3.5 py-1.5 text-sm font-medium text-[#2d5a0e] transition-colors hover:bg-[#e8f2de]"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )}
            {sending && (
              <div className="flex items-end gap-2.5">
                <AuntieAvatar />
                <span className="flex gap-1 rounded-2xl rounded-bl-md border border-[#e3e5dc] bg-white px-4 py-3.5" aria-label="Auntie DERA is typing">
                  {[0, 150, 300].map((delay) => (
                    <span key={delay} className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8a907f]" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </span>
              </div>
            )}
          </div>

          <form className="flex items-center gap-2.5 border-t border-[#ecede7] px-4 py-3.5" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question anonymously…"
              aria-label="Your question"
              className="min-w-0 flex-1 rounded-xl border border-[#e3e5dc] bg-[#f4f5f0] px-4 py-3 text-[15px] text-[#1a2614] placeholder:text-[#8a907f] focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2d5a0e] text-white transition-colors hover:bg-[#244a0b] disabled:opacity-50"
            >
              <Icon name="send" className="text-[20px]" />
            </button>
          </form>
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div>
            <h2 className="font-headline-md text-[20px] font-semibold text-[#1a2614]">Common questions</h2>
            <p className="mt-0.5 text-sm text-on-surface-variant">Tap a topic to start a conversation.</p>
          </div>
          <div className="space-y-2.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q.title}
                type="button"
                onClick={() => send(q.prompt)}
                disabled={sending}
                className="group flex w-full items-center gap-3 rounded-xl border border-[#e3e5dc] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#2d5a0e]/40 disabled:opacity-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f2de] text-[#2d5a0e]">
                  <Icon name="help" className="text-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-[#1a2614]">{q.title}</span>
                  <span className="block text-[13px] text-on-surface-variant">{q.subtitle}</span>
                </span>
                <Icon name="chevron_right" className="text-[20px] text-on-surface-variant transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#f3dcb4] bg-[#fdf3e1] p-4">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-[#5a2a0c]">
              <Icon name="warning" className="text-[19px] text-[#9c3412]" />
              Need urgent help?
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#6b3a14]">
              If you are in danger or need help right now, call{' '}
              <a href="tel:112" className="font-semibold underline underline-offset-2">
                112
              </a>
              , Ghana&apos;s free emergency line for police, fire and ambulance, on every network.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
