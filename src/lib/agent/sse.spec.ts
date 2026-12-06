import { describe, expect, it } from "vitest";
import { streamSseEvents, type SseFrame } from "./sse";

function makeChunkedResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

describe("streamSseEvents", () => {
  it("parses chunked UTF-8 frames, multi-line data, and ignores keepalive comments", async () => {
    const frames: SseFrame[] = [];
    const controller = new AbortController();

    const fetchMock: typeof fetch = (input, init) => {
      const url =
        typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      expect(url).toBe("/api/v1/runs/r1/events?after_seq=3");
      const headers = init?.headers as Record<string, string>;
      expect(headers["Last-Event-ID"]).toBe("3");

      return Promise.resolve(
        makeChunkedResponse([
          ': keepalive\n\nid: 4\nevent: delta\ndata: {"hello":',
          '"世界"}\n\ndata: line1\r\ndata: line2\r\n\r\n',
        ]),
      );
    };

    await streamSseEvents("/api/v1/runs/r1/events", {
      afterSeq: 3,
      signal: controller.signal,
      fetchImpl: fetchMock,
      onFrame: (frame) => frames.push(frame),
    });

    expect(frames).toHaveLength(2);
    expect(frames[0]).toEqual({
      id: "4",
      event: "delta",
      data: '{"hello":"世界"}',
    });
    expect(frames[1]).toEqual({
      id: undefined,
      event: undefined,
      data: "line1\nline2",
    });
  });

  it("stops cleanly when aborted via AbortController", async () => {
    const controller = new AbortController();
    controller.abort();

    const fetchMock: typeof fetch = (_input, init) => {
      if (init?.signal?.aborted) {
        return Promise.reject(new DOMException("Aborted", "AbortError"));
      }
      return Promise.resolve(makeChunkedResponse([]));
    };

    await expect(
      streamSseEvents("/api/v1/runs/r1/events", {
        signal: controller.signal,
        fetchImpl: fetchMock,
        onFrame: () => {},
      }),
    ).resolves.toBeUndefined();
  });
});
