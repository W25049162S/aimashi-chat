// Adapted from Wojtekb30/JS-LLM-UI cd632b8 (Apache-2.0). Extracted stream reader for Chat Completions.
export async function readSSE(response, onEvent, signal) {
    if (!response.body) throw new Error("This browser did not expose a streaming response body.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let data = [];
    let event = "";
    function dispatch() {
      if (data.length) {
        const value = data.join("\n");
        if (value !== "[DONE]") onEvent(JSON.parse(value), event);
      }
      data = []; event = "";
    }
    function line(value) {
      if (!value) return dispatch();
      if (value.startsWith("data:")) data.push(value.slice(5).replace(/^ /, ""));
      if (value.startsWith("event:")) event = value.slice(6).trim();
    }
    try {
      while (true) {
        signal?.throwIfAborted();
        const chunk = await reader.read();
        buffer += decoder.decode(chunk.value, { stream: !chunk.done });
        if (buffer.length + data.join("\n").length > 2000000) throw new Error("Provider stream event exceeds the 2 MB client limit.");
        let end;
        while ((end = buffer.indexOf("\n")) !== -1) {
          line(buffer.slice(0, end).replace(/\r$/, ""));
          buffer = buffer.slice(end + 1);
        }
        if (chunk.done) break;
      }
      if (buffer) line(buffer.replace(/\r$/, ""));
      dispatch();
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }

  
