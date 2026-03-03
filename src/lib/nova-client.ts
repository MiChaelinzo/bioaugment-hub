const API_BASE_URL = import.meta.env.VITE_NOVA_API_URL || "http://localhost:3001";

/**
 * Invoke Amazon Nova AI through the backend API server.
 * Falls back to window.spark.llm when the backend is unavailable.
 *
 * @param prompt  - The prompt text to send to Nova.
 * @param jsonMode - When true, instructs Nova to return valid JSON.
 * @returns The model's response text.
 */
export async function invokeNova(
  prompt: string,
  jsonMode = false,
): Promise<string> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/nova/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, jsonMode }),
    });

    if (!res.ok) {
      throw new Error(`API responded with status ${res.status}`);
    }

    const data = (await res.json()) as { response: string };
    return data.response;
  } catch {
    // Fallback to Spark LLM when backend is unreachable
    if (typeof window !== "undefined" && window.spark?.llm) {
      return window.spark.llm(prompt, "gpt-4o", jsonMode);
    }
    throw new Error(
      "Amazon Nova API is unavailable and no fallback LLM is configured.",
    );
  }
}
