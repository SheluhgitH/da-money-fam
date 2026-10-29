import { NextResponse } from 'next/server'
import { getSystemPrompt } from '@/lib/chat-prompts'
import { streamChatWithTools } from '@/lib/chat-completion'
import { getDefaultChatModel, getPickerModels } from '@/lib/chat-models'

const MAX_INPUT_CHARS = 8000
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 20
const hits = new Map<string, number[]>()

function clientKey(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

function limited(req: Request) {
  const key = clientKey(req)
  const now = Date.now()
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent)
    return true
  }
  recent.push(now)
  hits.set(key, recent)
  return false
}

export async function GET() {
  return NextResponse.json({ ok: true })
}

export async function POST(req: Request) {
  // Best-effort in-memory limiter (per server instance). Follow-up: durable Upstash/KV.
  if (limited(req)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const body = await req.json().catch(() => null)
  const messages = Array.isArray(body?.messages) ? body.messages : null
  if (!messages) {
    return NextResponse.json({ error: 'messages required' }, { status: 400 })
  }
  const serialized = JSON.stringify(messages)
  if (serialized.length > MAX_INPUT_CHARS) {
    return NextResponse.json({ error: 'Message too long' }, { status: 400 })
  }

  const allowed = new Set(getPickerModels().map((m) => m.id))
  const model = typeof body.model === 'string' && allowed.has(body.model) ? body.model : getDefaultChatModel()
  const pageContext = typeof body.pageContext === 'string' ? body.pageContext.slice(0, 2000) : undefined
  const systemPrompt = getSystemPrompt(pageContext)
  const conversationHistory = [{ role: 'system' as const, content: systemPrompt }, ...messages]

  return streamChatWithTools(conversationHistory, model)
}
