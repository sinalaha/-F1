const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3";

interface OllamaMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OllamaResponse {
  message: {
    role: string;
    content: string;
  };
  done: boolean;
}

export async function generateWithOllama(
  systemPrompt: string,
  userPrompt: string,
  options: { temperature?: number; maxRetries?: number } = {}
): Promise<string> {
  const { temperature = 0.7, maxRetries = 2 } = options;

  const messages: OllamaMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          messages,
          stream: false,
          options: { temperature },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama HTTP ${response.status}: ${await response.text()}`);
      }

      const data: OllamaResponse = await response.json();
      return data.message.content;
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }

  throw lastError || new Error("Ollama generation failed");
}

export async function isOllamaAvailable(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    let data: { models?: { name?: string }[] };
    try {
      data = (await response.json()) as { models?: { name?: string }[] };
    } catch {
      return false;
    }
    const names = (data.models ?? [])
      .map((m) => m.name ?? "")
      .filter(Boolean);
    if (names.length === 0) return false;
    const want = OLLAMA_MODEL.trim();
    const base = want.split(":")[0] ?? want;
    return names.some((n) => n === want || n.startsWith(`${base}:`) || n.startsWith(`${want}:`));
  } catch {
    return false;
  }
}
