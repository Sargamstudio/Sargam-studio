import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://sargamstudio.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !serviceKey) return reply({ error: "Server configuration is incomplete." }, 500);
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return reply({ error: "Please sign in again." }, 401);
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return reply({ error: "Your session is invalid or expired. Sign in again." }, 401);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid request." }, 400); }
  const action = String(body.action ?? "");
  if (action === "delete_account") {
    if (body.confirmation !== "DELETE MY ACCOUNT") return reply({ error: "Deletion confirmation did not match." }, 400);
    let offset = 0; const pageSize = 500;
    while (true) {
      const { data: objects, error: objectsError } = await admin.schema("storage").from("objects")
        .select("bucket_id,name").eq("owner_id", user.id).range(offset, offset + pageSize - 1);
      if (objectsError) return reply({ error: "Could not safely inspect your stored files. Account was not deleted." }, 500);
      if (!objects?.length) break;
      const byBucket = new Map<string, string[]>();
      for (const item of objects) { const paths = byBucket.get(item.bucket_id) ?? []; paths.push(item.name); byBucket.set(item.bucket_id, paths); }
      for (const [bucket, paths] of byBucket) {
        for (let i = 0; i < paths.length; i += 100) {
          const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
          if (error) return reply({ error: "Could not remove all cloud files. Account was not deleted; please contact support." }, 500);
        }
      }
      if (objects.length < pageSize) break; offset += pageSize;
    }
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) return reply({ error: "Account deletion failed: " + deleteError.message }, 500);
    return reply({ success: true, message: "Account and owned cloud files deleted." });
  }
  const { data: roleRow, error: roleError } = await admin.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (roleError || !roleRow || !["admin", "moderator"].includes(roleRow.role)) return reply({ error: "Admin access has not been assigned to this account." }, 403);
  if (action === "list_reports") {
    const { data: reports, error } = await admin.from("content_reports").select("id,reporter_id,reported_user_id,moment_post_id,reason,details,status,created_at").order("created_at", { ascending: false }).limit(100);
    if (error) return reply({ error: "Could not load reports." }, 500);
    const postIds = [...new Set((reports ?? []).map((r) => r.moment_post_id).filter(Boolean))];
    let posts: Record<string, unknown>[] = [];
    if (postIds.length) { const result = await admin.from("moment_posts").select("id,user_id,author_name,caption,created_at").in("id", postIds); if (result.error) return reply({ error: "Could not load reported posts." }, 500); posts = result.data ?? []; }
    const postMap = new Map(posts.map((p) => [p.id, p]));
    return reply({ success: true, role: roleRow.role, reports: (reports ?? []).map((r) => ({ ...r, post: postMap.get(r.moment_post_id) ?? null })) });
  }
  if (action === "moderate_report") {
    const reportId = String(body.report_id ?? ""), decision = String(body.decision ?? "");
    if (!reportId || !["reviewed", "dismissed", "actioned", "delete_moment"].includes(decision)) return reply({ error: "Invalid moderation action." }, 400);
    const { data: report, error: reportError } = await admin.from("content_reports").select("id,reported_user_id,moment_post_id,status").eq("id", reportId).maybeSingle();
    if (reportError || !report) return reply({ error: "Report not found." }, 404);
    let status = decision;
    if (decision === "delete_moment") {
      if (!report.moment_post_id) return reply({ error: "This report is not linked to a Moment post." }, 400);
      const { error: postError } = await admin.from("moment_posts").delete().eq("id", report.moment_post_id);
      if (postError) return reply({ error: "Could not remove the reported Moment." }, 500);
      status = "actioned";
    }
    const { error: updateError } = await admin.from("content_reports").update({ status }).eq("id", reportId);
    if (updateError) return reply({ error: "Could not update report status." }, 500);
    const { error: auditError } = await admin.from("moderation_actions").insert({ actor_id: user.id, report_id: reportId, target_user_id: report.reported_user_id, action: decision === "delete_moment" ? "moment_deleted" : decision, details: { previous_status: report.status, resulting_status: status } });
    return reply({ success: true, status, audit_warning: auditError ? "The report action completed, but the audit entry could not be saved." : null });
  }
  return reply({ error: "Unknown action." }, 400);
});