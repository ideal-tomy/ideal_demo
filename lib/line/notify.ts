export async function sendLinePush(params: {
  lineUserId: string;
  message: string;
}) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return { ok: false, reason: "LINE not configured" };

  const response = await fetch("https://api.line.me/v2/bot/message/push", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      to: params.lineUserId,
      messages: [{ type: "text", text: params.message }],
    }),
  });

  return { ok: response.ok, reason: response.ok ? null : await response.text() };
}
