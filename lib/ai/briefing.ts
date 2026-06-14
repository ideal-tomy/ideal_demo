import Anthropic from "@anthropic-ai/sdk";
import { getFocusTasks } from "@/lib/scoring";
import type {
  CalendarEventSummary,
  MoneyAlertData,
  Task,
} from "@/lib/types";
import { todayIsoDate } from "@/lib/dashboard/data";

const BRIEFING_MODEL = "claude-haiku-4-5-20251001";

export type BriefingInput = {
  calendarEvents: CalendarEventSummary[];
  tasks: Task[];
  moneyAlert: MoneyAlertData;
  unrepliedCount: number;
};

export type BriefingResult = {
  summary: string;
  payload: Record<string, unknown>;
};

function buildFallbackSummary(input: BriefingInput): BriefingResult {
  const focus = getFocusTasks(input.tasks, new Date(), input.calendarEvents);
  const summary = `今日やること${focus.length}件・入金待ち${input.moneyAlert.sentCount}件・返信遅れ${input.unrepliedCount}件`;
  return {
    summary,
    payload: {
      focusTaskIds: focus.map((task) => task.id),
      moneyAlert: input.moneyAlert,
      unrepliedCount: input.unrepliedCount,
      calendarEventCount: input.calendarEvents.length,
    },
  };
}

export async function generateBriefing(
  input: BriefingInput,
): Promise<BriefingResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return buildFallbackSummary(input);

  const focus = getFocusTasks(input.tasks, new Date(), input.calendarEvents);
  const anthropic = new Anthropic({ apiKey });

  const prompt = `以下のデータから、今日の業務サマリーを日本語1文で作成してください。
- フォーカスタスク: ${focus.map((t) => t.title).join("、") || "なし"}
- カレンダー予定: ${input.calendarEvents.length}件
- 入金待ち: ${input.moneyAlert.sentCount}件
- 未請求: ${input.moneyAlert.draftCount}件
- 返信遅れ: ${input.unrepliedCount}件

出力は1文のみ。`;

  try {
    const message = await anthropic.messages.create({
      model: BRIEFING_MODEL,
      max_tokens: 120,
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = message.content.find((block) => block.type === "text");
    const summary =
      textBlock && textBlock.type === "text"
        ? textBlock.text.trim()
        : buildFallbackSummary(input).summary;

    return {
      summary,
      payload: {
        focusTaskIds: focus.map((task) => task.id),
        moneyAlert: input.moneyAlert,
        unrepliedCount: input.unrepliedCount,
        calendarEventCount: input.calendarEvents.length,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch {
    return buildFallbackSummary(input);
  }
}

export { todayIsoDate };
