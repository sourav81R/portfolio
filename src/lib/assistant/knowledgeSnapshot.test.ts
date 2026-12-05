import { describe, expect, it } from 'vitest'
import { PORTFOLIO_FACTS } from '../../../api/_portfolio-knowledge'
import { getKnowledgeContext } from './brain/brain'
import { getKnowledgeFacts } from './brain/knowledge'

describe('assistant knowledge snapshot', () => {
  it('matches the current portfolio content (run `npm run assistant:knowledge` if this fails)', () => {
    expect([...PORTFOLIO_FACTS]).toEqual(getKnowledgeFacts())
  })

  it('only produces context the server allowlist accepts', () => {
    const allowed = new Set(PORTFOLIO_FACTS)
    for (const question of ['tell me about tejviral', 'what databases does he use', 'how do I contact him', 'education']) {
      for (const fact of getKnowledgeContext(question)) expect(allowed.has(fact)).toBe(true)
    }
  })
})
