export interface SseFrame {
  id?: string;
  event?: string;
  data: string;
}

export interface StreamSseOptions {
  afterSeq?: number;
  signal: AbortSignal;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  onOpen?: () => void;
  onFrame: (frame: SseFrame) => void;
  onError?: (error: Error) => void;
}

function appendAfterSeq(rawUrl: string, afterSeq?: number): string {
  if (afterSeq === undefined) return rawUrl;
  const separator = rawUrl.includes("?") ? "&" : "?";
  return `${rawUrl}${separator}after_seq=${encodeURIComponent(String(afterSeq))}`;
}

export async function streamSseEvents(url: string, options: StreamSseOptions): Promise<void> {
  const fetchFn = options.fetchImpl ?? fetch;
  const targetUrl = appendAfterSeq(url, options.afterSeq);

  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    ...options.headers,
  };
  if (options.afterSeq !== undefined && options.afterSeq > 0) {
    headers["Last-Event-ID"] = String(options.afterSeq);
  }

  let response: Response;
  try {
    response = await fetchFn(targetUrl, {
      method: "GET",
      headers,
      signal: options.signal,
    });
  } catch (err) {
    if (options.signal.aborted) return;
    const error = err instanceof Error ? err : new Error("SSE 连接失败");
    options.onError?.(error);
    throw error;
  }

  if (!response.ok || !response.body) {
    const error = new Error(`SSE 响应异常 (${response.status})`);
    options.onError?.(error);
    throw error;
  }

  options.onOpen?.();

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");

  let buffer = "";
  let currentId: string | undefined;
  let currentEvent: string | undefined;
  let dataLines: string[] = [];

  const flushFrame = () => {
    if (dataLines.length === 0) {
      currentId = undefined;
      currentEvent = undefined;
      return;
    }
    options.onFrame({
      id: currentId,
      event: currentEvent,
      data: dataLines.join("\n"),
    });
    currentId = undefined;
    currentEvent = undefined;
    dataLines = [];
  };

  const processLine = (rawLine: string) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") {
      flushFrame();
      return;
    }
    if (line.startsWith(":")) {
      return;
    }
    const colonIdx = line.indexOf(":");
    const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
    let value = colonIdx === -1 ? "" : line.slice(colonIdx + 1);
    if (value.startsWith(" ")) {
      value = value.slice(1);
    }

    if (field === "data") {
      dataLines.push(value);
    } else if (field === "event") {
      currentEvent = value;
    } else if (field === "id") {
      currentId = value;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let newlineIdx = buffer.indexOf("\n");
      while (newlineIdx !== -1) {
        const line = buffer.slice(0, newlineIdx);
        buffer = buffer.slice(newlineIdx + 1);
        processLine(line);
        newlineIdx = buffer.indexOf("\n");
      }
    }

    buffer += decoder.decode();
    if (buffer.length > 0) {
      processLine(buffer);
    }
    flushFrame();
  } catch (err) {
    if (options.signal.aborted) return;
    const error = err instanceof Error ? err : new Error("SSE 读取中断");
    options.onError?.(error);
    throw error;
  }
}
