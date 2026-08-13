import type { AIProvider } from './provider'
import { MockAIProvider } from './mockProvider'

/**
 * Provider selection. Demo mode always works: the mock provider needs no
 * credentials. A real adapter (server-side, never exposing secrets to the
 * client) can be registered here later — screens don't change.
 */

let instance: AIProvider | null = null

export function getAIProvider(): AIProvider {
  if (!instance) instance = new MockAIProvider()
  return instance
}

export * from './provider'
export { buildCareContext, countLowAppetiteDays, countHairMentions } from './context'
