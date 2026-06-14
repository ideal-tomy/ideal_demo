import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(async (_req: Request) => {
  const cronSecret = Deno.env.get("CRON_SECRET");
  const appUrl = Deno.env.get("APP_URL");

  if (!cronSecret || !appUrl) {
    return new Response(JSON.stringify({ error: "Missing env" }), { status: 500 });
  }

  const response = await fetch(`${appUrl}/api/briefing`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cronSecret}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });

  const body = await response.text();
  return new Response(body, { status: response.status });
});
