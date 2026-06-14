import Anthropic from "@anthropic-ai/sdk";
import type { ParsedQuickAdd } from "@/lib/types";

const DEFAULT_MODEL = "claude-haiku-4-5-20251001";

function extractJson(text: string): ParsedQuickAdd | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;

  try {
    return JSON.parse(candidate) as ParsedQuickAdd;
  } catch {
    return null;
  }
}

export async function parseQuickAdd(
  input: string,
  today: string,
): Promise<ParsedQuickAdd | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }

  const anthropic = new Anthropic({ apiKey });

  const system = `あなたはタスク抽出器。入力からタスクを抽出し、JSONのみを返す。
前置きやコードフェンスは禁止。スキーマ:
{ "title": string, "client_name": string|null, "due_date": string|null (ISO),
  "priority": 1|2|3|null, "is_outsourced": boolean }
今日の日付は ${today}。「金曜」等の相対表現は実際の日付に変換する。`;

  const message = await anthropic.messages.create({
    model: DEFAULT_MODEL,
    max_tokens: 256,
    system,
    messages: [{ role: "user", content: input }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") return null;

  return extractJson(textBlock.text);
}
