/**
 * Test harness for plugins that inject text into a session.
 *
 * Injected text is an instruction to the agent, so "what reaches a session" is
 * a contract worth pinning. A plugin that injects unconditionally reads as a
 * standing task to every project that merely loads it — no user request needed.
 *
 * The harness drives a plugin's v2 `setup(ctx)` and v1 `server(input)` against
 * fakes and records every injection, so a test asserts an injection count per
 * project state and per event, with no OpenCode server running.
 *
 * v2 injection arrives through `ctx.session.synthetic({ sessionID, text })`;
 * v1 through `client.session.prompt({ body: { noReply: true, parts } })`.
 */

export interface QueuedEvent {
  type: string
  properties?: Record<string, unknown>
}

/**
 * Minimal async event stream matching `ctx.event.subscribe({ signal })`.
 *
 * A push resolves a waiting reader; a push before the plugin's `for await` loop
 * starts parks in the queue, so tests never race the subscription.
 */
export class EventQueue {
  private items: QueuedEvent[] = []
  private waiters: ((r: IteratorResult<QueuedEvent>) => void)[] = []

  push(event: QueuedEvent): void {
    const waiter = this.waiters.shift()
    if (waiter) waiter({ value: event, done: false })
    else this.items.push(event)
  }

  [Symbol.asyncIterator](): AsyncIterator<QueuedEvent> {
    return {
      next: () => {
        const item = this.items.shift()
        if (item) return Promise.resolve({ value: item, done: false })
        return new Promise<IteratorResult<QueuedEvent>>((resolve) => this.waiters.push(resolve))
      },
    }
  }
}

export interface FakeV2 {
  /** Pass to `plugin.setup(ctx)`. */
  ctx: any
  /** The event stream; push `session.created` and friends. */
  events: EventQueue
  /** Text of every `ctx.session.synthetic` call, in arrival order. */
  injections: string[]
  /** Skill records passed to `ctx.skill.transform`. */
  skills: { name: string; content: string }[]
  /** Tool names passed to `ctx.tool.transform`. */
  tools: string[]
  /** Tool hooks passed to `ctx.tool.hook(name, fn)`, keyed by name. */
  hooks: Record<string, (event: any) => Promise<void>>
}

export function makeFakeV2Ctx(root: string): FakeV2 {
  const events = new EventQueue()
  const injections: string[] = []
  const skills: { name: string; content: string }[] = []
  const tools: string[] = []
  const hooks: Record<string, (event: any) => Promise<void>> = {}
  const ctx = {
    location: { project: { canonical: root }, directory: root },
    skill: {
      transform: async (fn: any) =>
        fn({ add: (rec: any) => skills.push({ name: rec.name, content: rec.content }) }),
    },
    tool: {
      hook: async (name: string, fn: (event: any) => Promise<void>) => {
        hooks[name] = fn
      },
      transform: async (fn: any) => fn({ add: (t: any) => tools.push(t.name) }),
    },
    event: { subscribe: () => events },
    session: {
      synthetic: async ({ text }: { text: string }) => {
        injections.push(text)
      },
    },
  }
  return { ctx, events, injections, skills, tools, hooks }
}

export interface FakeV1 {
  /** Pass to `plugin.server(input)` as the whole input, spread with a directory. */
  client: any
  /** Text of every `noReply` prompt body, in arrival order. */
  injections: string[]
}

export function makeFakeV1Client(): FakeV1 {
  const injections: string[] = []
  const client = {
    session: {
      prompt: async ({ body }: { body: { noReply?: boolean; parts?: { text?: string }[] } }) => {
        if (body?.noReply !== true) return
        injections.push((body.parts ?? []).map((p) => p.text ?? "").join("\n"))
      },
    },
  }
  return { client, injections }
}

/** Poll `pred` until true or the deadline passes. Event hooks are async. */
export async function waitFor(pred: () => boolean, timeoutMs = 3000, stepMs = 25): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (pred()) return true
    await new Promise((r) => setTimeout(r, stepMs))
  }
  return pred()
}
