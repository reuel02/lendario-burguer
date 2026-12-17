import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth/session";
import { subscribeOrderEvents } from "@/lib/realtime/event-bus";

export async function GET(request: Request) {
  const session = await requireStaffSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const sendChunk = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
          cleanup?.();
        }
      };

      sendChunk(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

      const unsubscribe = subscribeOrderEvents((event) => {
        sendChunk(
          `event: ${event.type}\ndata: ${JSON.stringify(event.order)}\n\n`,
        );
      });

      const heartbeat = setInterval(() => {
        sendChunk(`: heartbeat ${Date.now()}\n\n`);
      }, 15000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Stream já encerrada
        }
      };

      request.signal.addEventListener("abort", () => {
        cleanup?.();
      });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
