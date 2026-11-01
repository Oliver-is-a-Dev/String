/**
 * String AI callable Cloud Function.
 *
 * This function acts as a secure proxy between the mobile app and the
 * Gemini / Claude API. The API key is stored in Firebase environment
 * secrets and never exposed to the client.
 *
 * Set the secret before deploying:
 *   firebase functions:secrets:set AI_API_KEY
 *
 * Usage from the client:
 *   const result = await httpsCallable(getFunctions(), 'aiComplete')({
 *     system: '...',
 *     messages: [{ role: 'user', content: '...' }],
 *     max_tokens: 300,
 *   });
 *   const text = result.data.text;
 */
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();
const aiApiKey = defineSecret("AI_API_KEY");

/** Which model provider to use. Change to 'claude' to use Anthropic instead. */
const PROVIDER: "gemini" | "claude" = "gemini";

// ---------------------------------------------------------------------------
// Request / response types
// ---------------------------------------------------------------------------

export interface AIMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AIRequest {
  system?: string;
  messages: AIMessage[];
  max_tokens: number;
}

// ---------------------------------------------------------------------------
// Provider implementations
// ---------------------------------------------------------------------------

async function callGemini(
  req: AIRequest,
  apiKey: string,
): Promise<string> {
  const model = "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // Map our messages format to Gemini's format
  const contents = req.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      maxOutputTokens: req.max_tokens,
      temperature: 0.7,
    },
  };

  if (req.system) {
    body.systemInstruction = {
      parts: [{ text: req.system }],
    };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new HttpsError(
      res.status === 429 ? "resource-exhausted" : "unavailable",
      "The AI service is unavailable. Please try again later.",
    );
  }

  const data: any = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") {
    throw new HttpsError("internal", "No text in Gemini response.");
  }
  return text.trim();
}

async function callClaude(
  req: AIRequest,
  apiKey: string,
): Promise<string> {
  const url = "https://api.anthropic.com/v1/messages";
  const body: Record<string, unknown> = {
    model: "claude-sonnet-4-20250514",
    max_tokens: req.max_tokens,
    messages: req.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };

  if (req.system) {
    body.system = req.system;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new HttpsError("unavailable", "The AI service is unavailable. Please try again later.");
  }

  const data: any = await res.json();
  const text = data?.content?.[0]?.text;
  if (typeof text !== "string") {
    throw new HttpsError("internal", "No text in Claude response.");
  }
  return text.trim();
}

// ---------------------------------------------------------------------------
// Callable function
// ---------------------------------------------------------------------------

export function validateAIRequest(raw: unknown): AIRequest {
  const data = raw as AIRequest | undefined;
  if (
    !data ||
    !Array.isArray(data.messages) ||
    data.messages.length === 0 ||
    data.messages.length > 20 ||
    (data.system !== undefined && (typeof data.system !== "string" || data.system.length > 12000)) ||
    (data.max_tokens !== undefined && (typeof data.max_tokens !== "number" || !Number.isFinite(data.max_tokens)))
  ) {
    throw new HttpsError(
      "invalid-argument",
      "messages must be a non-empty array.",
    );
  }
  for (const m of data.messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim() || m.content.length > 12000) {
      throw new HttpsError(
        "invalid-argument",
        "Each message needs a role and content.",
      );
    }
  }
  if (data.messages.reduce((sum, message) => sum + message.content.length, 0) > 30000) {
    throw new HttpsError("invalid-argument", "Conversation is too long.");
  }
  const maxTokens = Math.min(
    Math.max(1, Math.floor(data.max_tokens ?? 300)),
    2000,
  );

  return { system: data.system, messages: data.messages, max_tokens: maxTokens };
}

export const aiComplete = onCall(
  {
    secrets: [aiApiKey],
    // Restrict to authenticated users; enforceAppCheck can be added later.
    cors: true,
    maxInstances: 20,
    timeoutSeconds: 60,
    memory: "256MiB",
  },
  async (request) => {
    // 1. Validate auth
    if (!request.auth?.uid) {
      throw new HttpsError(
        "unauthenticated",
        "You must be signed in to use String AI.",
      );
    }

    const req = validateAIRequest(request.data);

    // 3. Call the provider
    const apiKey = aiApiKey.value();
    if (!apiKey) {
      throw new HttpsError(
        "failed-precondition",
        "AI_API_KEY secret is not set. Run: firebase functions:secrets:set AI_API_KEY",
      );
    }

    // A Firestore transaction enforces a per-user limit across function instances.
    const usageRef = getFirestore().collection("_aiUsage").doc(request.auth.uid);
    await getFirestore().runTransaction(async (transaction) => {
      const snapshot = await transaction.get(usageRef);
      const now = Date.now();
      const usage = snapshot.data();
      const currentWindow = typeof usage?.windowStart === "number" && now - usage.windowStart < 60000;
      const count = currentWindow && typeof usage?.count === "number" ? usage.count : 0;
      if (count >= 10) {
        throw new HttpsError("resource-exhausted", "Please wait a minute before trying again.");
      }
      transaction.set(usageRef, { windowStart: currentWindow ? usage?.windowStart : now, count: count + 1 });
    });

    const text =
      PROVIDER === "gemini"
        ? await callGemini(req, apiKey)
        : await callClaude(req, apiKey);

    return { text };
  },
);
