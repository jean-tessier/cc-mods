type Ask = { agent: string; tool: string; call: string; isDeciding: boolean }

const callOf = (tool: string, input: unknown) => JSON.stringify([tool, input])

// R33: the agents' open permission asks, and whether the session has a permission prompt up.
// The session never says whose prompt it is, so `suspects` infers it.
export class Asks {
  #asks: Ask[] = []
  #isPrompting = false

  // `settle` says whether a hook answered the ask, once every hook has had its say.
  open(agent: string, tool: string, input?: unknown): (isAnswered: boolean) => void {
    const ask: Ask = { agent, tool, call: callOf(tool, input), isDeciding: true }
    this.#asks.push(ask)
    return isAnswered => {
      if (!this.#asks.includes(ask)) return // already forgotten
      this.#drop(a => a === ask)
      ask.isDeciding = false
      if (!isAnswered) this.#asks.push(ask) // prompts queue in the order the hooks let them through
    }
  }

  // The input counts too: an agent's other call of the same tool can finish while this one still asks.
  finish(agent: string, tool: string, input: unknown) {
    const finished = this.#asks.find(a => a.agent === agent && a.call === callOf(tool, input))
    this.#drop(a => a === finished)
  }

  leave(agent: string) {
    this.#drop(a => a.agent === agent)
  }

  prompting(isPrompting: boolean) {
    const suspects = this.#suspects()
    if (this.#isPrompting && !isPrompting) this.#drop(a => suspects.includes(a))
    this.#isPrompting = isPrompting
  }

  toolOf(agent: string): string | undefined {
    return this.#isPrompting ? this.#suspects().find(a => a.agent === agent)?.tool : undefined
  }

  // A prompt usually waits for the hooks, so an ask they are still deciding explains it only if no other can.
  #suspects(): Ask[] {
    const settled = this.#asks.filter(a => !a.isDeciding)
    return settled.length ? settled : this.#asks
  }

  #drop(isGone: (ask: Ask) => boolean) {
    this.#asks = this.#asks.filter(a => !isGone(a))
  }
}
