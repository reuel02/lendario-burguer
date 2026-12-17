import { EventEmitter } from "node:events";
import type { OrderRealtimeEvent } from "@/lib/domain/types";

const ORDER_EVENT_CHANNEL = "lendario:order-event";

declare global {
  var __lendarioOrderBus: EventEmitter | undefined;
}

function getBus(): EventEmitter {
  if (!globalThis.__lendarioOrderBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    globalThis.__lendarioOrderBus = emitter;
  }
  return globalThis.__lendarioOrderBus;
}

export function publishOrderEvent(event: OrderRealtimeEvent): void {
  getBus().emit(ORDER_EVENT_CHANNEL, event);
}

export function subscribeOrderEvents(
  listener: (event: OrderRealtimeEvent) => void,
): () => void {
  const bus = getBus();
  bus.on(ORDER_EVENT_CHANNEL, listener);
  return () => {
    bus.off(ORDER_EVENT_CHANNEL, listener);
  };
}
