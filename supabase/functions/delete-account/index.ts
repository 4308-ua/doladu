// Видалення акаунта: людина з планера стирає все своє на сервері й сам акаунт.
// Лише для того, хто ввійшов, і лише своє (id береться з токена, не з запиту). Потрібне підтвердження «ВИДАЛИТИ».
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
const admin = { apikey: SR, Authorization: "Bearer " + SR };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const who = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SR, Authorization: req.headers.get("authorization") || "" } });
  if (!who.ok) return json({ error: "auth" }, 401);
  const user = await who.json();
  const id = String(user.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "auth" }, 401);
  let confirm = "";
  try { confirm = String((await req.json()).confirm || ""); } catch { /* порожньо */ }
  if (confirm !== "ВИДАЛИТИ") return json({ error: "confirm" }, 400);

  const failed: string[] = [];
  const del = async (path: string) => {
    const r = await fetch(`${SB}/rest/v1/${path}`, { method: "DELETE", headers: { ...admin, Prefer: "return=minimal" } });
    if (!r.ok) failed.push(path.split("?")[0] + ":" + r.status);
  };
  // дані планера (зашифровані), Telegram, нагадування, погода, відгуки, лічильники помічника
  await del(`planner?user_id=eq.${id}`);
  await del(`tg_link?user_id=eq.${id}`);
  await del(`reminders_sent?user_id=eq.${id}`);
  await del(`weather_req?user_id=eq.${id}`);
  await del(`feedback?user_id=eq.${id}`);
  await del(`ai_usage?k=in.(${encodeURIComponent(`"${id}","stt:${id}"`)})`);

  // картинки з відгуків: feedback/<id>/…
  try {
    const list = await fetch(`${SB}/storage/v1/object/list/feedback`, { method: "POST", headers: { ...admin, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: id, limit: 1000 }) });
    if (list.ok) {
      const files = (await list.json()) as { name: string }[];
      if (files.length) {
        const rm = await fetch(`${SB}/storage/v1/object/feedback`, { method: "DELETE", headers: { ...admin, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: files.map((f) => `${id}/${f.name}`) }) });
        if (!rm.ok) failed.push("storage:" + rm.status);
      }
    } else failed.push("storage-list:" + list.status);
  } catch (e) { failed.push("storage:" + String(e).slice(0, 60)); }

  // сам акаунт — наостанок, коли решту вже стерто
  const gone = await fetch(`${SB}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: admin });
  if (!gone.ok) {
    console.log("delete-account: auth", gone.status, failed.join(" "));
    return json({ error: "partial", failed }, 500);
  }
  if (failed.length) console.log("delete-account: done with leftovers", failed.join(" "));
  return json({ ok: true, leftovers: failed.length });
});
