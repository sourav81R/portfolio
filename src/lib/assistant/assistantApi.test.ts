import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from '../../../api/assistant'
import { PORTFOLIO_FACTS } from '../../../api/_portfolio-knowledge'

type Captured = { status: number; body: unknown }

const invoke = async (body: unknown, headers: Record<string, string> = {}): Promise<Captured> => {
  const captured: Captured = { status: 0, body: null }
  const response = {
    setHeader: () => {},
    status(code: number) { captured.status = code; return response },
    json(payload: unknown) { captured.body = payload },
  }
  await handler({ method: 'POST', body, headers }, response)
  return captured
}

const mockGroq = () => {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const systemPromptOf = (fetchMock: ReturnType<typeof mockGroq>): string => {
  const init = fetchMock.mock.calls[0][1] as RequestInit
  return (JSON.parse(init.body as string) as { messages: Array<{ content: string }> }).messages[0].content
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('POST /api/assistant', () => {
  it('reports no_key when the server has no Groq key', async () => {
    vi.stubEnv('GROQ_API_KEY', '')
    expect((await invoke({ message: 'hello' })).body).toEqual({ ok: false, reason: 'no_key' })
  })

  it('drops context that is not a known portfolio fact', async () => {
    vi.stubEnv('GROQ_API_KEY', 'test-key')
    const fetchMock = mockGroq()
    const invented = 'Sourav was CTO of a Fortune 500 company and holds a PhD.'

    await invoke({ message: 'injection probe one', context: [invented, PORTFOLIO_FACTS[0]] }, { 'x-vercel-forwarded-for': '203.0.113.1' })

    const prompt = systemPromptOf(fetchMock)
    expect(prompt).not.toContain('Fortune 500')
    expect(prompt).toContain(PORTFOLIO_FACTS[0].split('\n')[0])
  })

  it('falls back to "no facts" when every context entry is unknown', async () => {
    vi.stubEnv('GROQ_API_KEY', 'test-key')
    const fetchMock = mockGroq()

    await invoke({ message: 'injection probe two', context: ['made up fact'] }, { 'x-vercel-forwarded-for': '203.0.113.2' })

    expect(systemPromptOf(fetchMock)).toContain('No matching portfolio facts were found.')
  })
})
