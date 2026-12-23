type Ask = { tool: string; call: string; isDeciding: boolean }

const callOf = (tool: string, input: unknown) => JSON.stringify([tool, input])

// R33: each agent's latest permission ask, and whether the session has a permission prompt up.
// The session never says whose prompt it is, so `suspects` infers it.
export class Asks {
  #byAgent = new Map<string, Ask>()
  #isPrompting = false

  // `settle` says whether a hook answered the ask, once every hook has had its say.
  open(agent: string, tool: string, input?: unknown): (isAnswered: boolean) => void {
    const ask: Ask = { tool, call: callOf(tool, input), isDeciding: true }
    this.#byAgent.set(agent, ask)
    return isAnswered => {
      ask.isDeciding = false
      if (isAnswered && this.#byAgent.get(agent) === ask) this.#byAgent.delete(agent)
    }
  }

  // The input counts too: an agent's other call of the same tool can finish while this one still asks.
  finish(agent: string, tool: string, input: unknown) {
    if (this.#byAgent.get(agent)?.call === callOf(tool, input)) this.#byAgent.delete(agent)
  }

  leave(agent: string) {
    this.#byAgent.delete(agent)
  }

  prompting(isPrompting: boolean) {
    if (this.#isPrompting && !isPrompting) for (const agent of this.#suspects()) this.#byAgent.delete(agent)
    this.#isPrompting = isPrompting
  }

  toolOf(agent: string): string | undefined {
    return this.#isPrompting && this.#suspects().includes(agent) ? this.#byAgent.get(agent)?.tool : undefined
  }

  // A prompt usually waits for the hooks, so an ask they are still deciding explains it only if no other can.
  #suspects(): string[] {
    const asks = [...this.#byAgent]
    const settled = asks.filter(([, ask]) => !ask.isDeciding)
    return (settled.length ? settled : asks).map(([agent]) => agent)
  }
}
