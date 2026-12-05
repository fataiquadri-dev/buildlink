// Optional: emails a professional when an enquiry arrives, and the sender when a reply is posted.
// Needs secrets RESEND_API_KEY and FROM_EMAIL. Trigger it with Database Webhooks on table "enquiries" (Insert and Update).
import { createClient } from "npm:@supabase/supabase-js@2";
Deno.serve(async (req) => {
  const { type, record, old_record } = await req.json();
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let to = "", subject = "", text = "";
  if (type === "INSERT") {
    const u = await admin.auth.admin.getUserById(record.to_profile);
    to = u.data.user?.email ?? ""; subject = "New enquiry on Cytadel";
    text = `You have a new ${record.kind}.\n\nFrom: ${record.name}\nProject location: ${record.project_location ?? ""}\n\n${record.message}\n\nLog in to reply: ${Deno.env.get("SITE_URL") ?? ""}`;
  } else if (type === "UPDATE" && record.reply && record.reply !== old_record?.reply) {
    const u = await admin.auth.admin.getUserById(record.from_user);
    to = u.data.user?.email ?? ""; subject = "You have a reply on Cytadel";
    text = `A professional replied to your enquiry:\n\n${record.reply}\n\nLog in to see it: ${Deno.env.get("SITE_URL") ?? ""}`;
  }
  if (!to) return new Response("skip");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}` },
    body: JSON.stringify({ from: Deno.env.get("FROM_EMAIL"), to, subject, text }),
  });
  return new Response(r.ok ? "sent" : "failed", { status: r.ok ? 200 : 500 });
});
