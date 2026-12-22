import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const expected = Deno.env.get("PHOTO_WEBHOOK_SECRET") ?? "";
  const supplied = req.headers.get("x-photo-webhook-secret") ?? "";
  if (!expected || supplied !== expected) return new Response("Unauthorized", { status: 401 });

  try {
    const payload = await req.json();
    const row = payload.record ?? payload;
    if (!row?.id || !row?.photo_title || !row?.email) {
      return new Response("Missing submission fields", { status: 400 });
    }
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const from = Deno.env.get("RESEND_FROM");
    const to = Deno.env.get("NOTIFICATION_EMAIL") ?? "amritmishra202@gmail.com";
    if (!resendKey || !from) return new Response("Email provider is not configured", { status: 500 });

    const safe = (v: unknown) => String(v ?? "").replace(/[<>]/g, "");
    const html = `<h2>New photograph submission</h2>
      <p><b>Title:</b> ${safe(row.photo_title)}</p>
      <p><b>Photographer:</b> ${safe(row.photographer_name)}</p>
      <p><b>Email:</b> ${safe(row.email)}</p>
      <p><b>Category:</b> ${safe(row.category)}</p>
      <p><b>Country:</b> ${safe(row.country)}</p>
      <p><b>Instagram:</b> ${safe(row.instagram)}</p>
      <p><b>Story:</b><br>${safe(row.story)}</p>
      <p>Open Supabase → Authentication and The Pixel Guild admin dashboard to review submission ID ${safe(row.id)}.</p>`;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: `New Pixel Guild photo submission: ${safe(row.photo_title)}`, html })
    });
    if (!response.ok) {
      const body = await response.text();
      return new Response(body, { status: 502 });
    }
    return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(String(error), { status: 500 });
  }
});
