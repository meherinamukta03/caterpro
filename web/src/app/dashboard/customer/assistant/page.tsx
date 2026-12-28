'use client';

import axios from 'axios';
import { Bot, LoaderCircle, SendHorizontal, Sparkles, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import { sendAssistantMessage, type AssistantRecommendation } from '@/services/caterpro-assistant.service';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  kind: 'welcome' | 'request' | 'response' | 'error';
  recommendations?: AssistantRecommendation[];
};

const suggestions = [
  'What types of catering service are common for weddings?',
  'How should I plan food for an event with 100 guests?',
  'Suggest a vegetarian menu for a birthday party.',
  'What should I consider when planning a corporate lunch?',
];

const initialMessage: ChatMessage = {
  role: 'assistant',
  kind: 'welcome',
  content: 'Hi! I’m CaterPro Assistant. Tell me your event type, guest count, budget, or food preferences and I will recommend real available Feastify packages, explain their menus, and answer booking and payment questions.',
};

function assistantErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
    const serverMessage = error.response?.data?.error?.message;
    if (serverMessage) return serverMessage;
    if (error.code === 'ECONNABORTED') return 'The assistant request timed out. Please try again.';
    if (!error.response) return 'Could not reach the Feastify API. Check that the backend is running on port 5000.';
  }
  return 'CaterPro Assistant could not complete the request. Please try again.';
}

export default function CaterProAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [inputError, setInputError] = useState('');
  const [requestError, setRequestError] = useState('');
  const sendingRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, sending]);

  async function sendMessage(rawMessage: string) {
    const message = rawMessage.trim();
    if (!message) { setInputError('Write a message before sending.'); return; }
    if (sendingRef.current) return;

    setInputError('');
    setRequestError('');
    setInput('');
    setMessages((current) => [...current, { role: 'user', kind: 'request', content: message }]);
    sendingRef.current = true;
    setSending(true);
    try {
      const result = await sendAssistantMessage(message);
      setMessages((current) => [...current, {
        role: 'assistant',
        kind: 'response',
        content: result.reply,
        recommendations: result.recommendations ?? [],
      }]);
    } catch (error) {
      const errorMessage = assistantErrorMessage(error);
      setRequestError(errorMessage);
      setMessages((current) => [...current, {
        role: 'assistant', kind: 'error' as const, content: errorMessage,
      }]);
      setInput(message);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!sendingRef.current) void sendMessage(input);
    }
  }

  return <main className="mx-auto w-full max-w-5xl space-y-5">
    <header className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]"><Sparkles size={23}/></span><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A65D6A]">Feastify catering guide</p><h1 className="mt-1 text-2xl font-semibold text-[#493B38] sm:text-3xl">CaterPro Assistant</h1></div></div>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-[#766762]">Get real package recommendations from current Feastify listings, menu suggestions, and answers about booking and payment. Package details and prices always come from our live catalog.</p>
    </header>

    <section className="overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#FFFEFC] shadow-sm" aria-label="CaterPro Assistant conversation">
      <div className="flex items-center gap-3 border-b border-[#E8D8C6] bg-white px-4 py-3 sm:px-6"><span className="flex size-9 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]"><Bot size={19}/></span><div><p className="text-sm font-semibold text-[#493B38]">CaterPro Assistant</p><p className="text-xs text-[#766762]">Feastify package assistant</p></div></div>
      <div className="max-h-[min(62vh,680px)] min-h-[360px] space-y-5 overflow-y-auto p-4 sm:p-6" role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map((item, index) => <div key={`${item.kind}-${index}`} className={`flex gap-2.5 sm:gap-3 ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          {item.role === 'assistant' && <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]"><Bot size={17}/></span>}
          <div className={`max-w-[88%] sm:max-w-[78%] ${item.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`rounded-2xl px-4 py-3 text-sm leading-6 ${item.role === 'user' ? 'rounded-tr-md bg-[#854653] text-white' : item.kind === 'error' ? 'rounded-tl-md border border-red-200 bg-red-50 text-red-800' : 'rounded-tl-md border border-[#EFE5DA] bg-white text-[#493B38]'}`}><p className="whitespace-pre-wrap">{item.content}</p>{item.recommendations && item.recommendations.length > 0 && <div className="mt-3 grid gap-2 border-t border-[#EFE5DA] pt-3 sm:grid-cols-2">{item.recommendations.map((rec) => <Link key={rec.id} href={`/packages/${rec.id}`} className="rounded-xl bg-[#FAF7F3] p-3 transition-colors hover:bg-[#F3E9DC]"><p className="font-semibold text-[#854653]">{rec.name}</p><p className="mt-1 text-xs text-[#766762]">{rec.categoryName} · {rec.pricePerPerson} {rec.currency} per person · {rec.minGuests}–{rec.maxGuests} guests</p></Link>)}</div>}</div>
          </div>
          {item.role === 'user' && <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#854653] text-white"><UserRound size={16}/></span>}
        </div>)}
        {messages.length === 1 && <div className="flex flex-wrap gap-2 pl-10">{suggestions.map((question) => <button key={question} type="button" disabled={sending} onClick={() => void sendMessage(question)} className="rounded-full border border-[#D9B9B0] bg-white px-3.5 py-2 text-left text-xs font-medium text-[#854653] transition-colors hover:bg-[#F3E9DC] disabled:cursor-not-allowed disabled:opacity-50">{question}</button>)}</div>}
        {sending && <div className="flex items-center gap-2 pl-10 text-sm text-[#766762]" role="status"><LoaderCircle size={16} className="animate-spin text-[#854653]"/>CaterPro Assistant is preparing a reply…</div>}
        <div ref={bottomRef}/>
      </div>
      <form onSubmit={submit} className="border-t border-[#E8D8C6] bg-white p-3 sm:p-4">
        {requestError && <p className="mb-2 px-1 text-xs text-red-700" role="alert">{requestError}</p>}
        <div className="flex items-end gap-2 rounded-2xl border border-[#DCCABB] bg-[#FFFEFC] p-2 focus-within:border-[#A65D6A] focus-within:ring-2 focus-within:ring-[#A65D6A]/15">
          <textarea value={input} onChange={(event) => { setInput(event.target.value); if (inputError) setInputError(''); }} onKeyDown={handleKeyDown} rows={1} maxLength={4000} placeholder="Tell us about your event…" aria-label="Your message" aria-invalid={!!inputError} aria-describedby={inputError ? 'assistant-input-error' : undefined} disabled={sending} className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#493B38] outline-none placeholder:text-[#9A8980] disabled:opacity-60"/>
          <button type="submit" aria-label="Send message" disabled={sending} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#854653] text-white transition-colors hover:bg-[#6F3945] disabled:cursor-not-allowed disabled:opacity-60">{sending ? <LoaderCircle size={18} className="animate-spin"/> : <SendHorizontal size={18}/>}</button>
        </div>
        {inputError && <p id="assistant-input-error" className="mt-2 px-1 text-xs text-red-700" role="alert">{inputError}</p>}
        <p className="mt-2 px-1 text-[11px] text-[#8A7973]">Press Enter to send · Shift + Enter for a new line</p>
      </form>
    </section>
  </main>;
}
