type EventHandler<T> = (payload: T) => Promise<void> | void

export class SimpleEventBus {
  private readonly handlers: Map<string, EventHandler<unknown>[]> = new Map()

  // Register handler for event name
  on<T>(eventName: string, handler: EventHandler<T>): void {
    const list = this.handlers.get(eventName) ?? []
    list.push(handler as EventHandler<unknown>)
    this.handlers.set(eventName, list)
  }

  // Emit event with payload
  async emit<T>(eventName: string, payload: T): Promise<void> {
    const list = this.handlers.get(eventName) ?? []
    for (const handler of list) {
      await handler(payload)
    }
  }
}


