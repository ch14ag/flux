// PostgREST failures can be plain objects. Never print their raw contents:
// a proxy response can contain request headers or other private data.
function describe(error) {
  const status = error?.status;
  const code = error?.code;
  const message = String(error?.message || "");
  if (
    status === 401 ||
    /invalid api key|invalid jwt|expired jwt/i.test(message)
  )
    return "Supabase rejected the credentials. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY belong to the same project in Render Environment.";
  if (code === "42501" || status === 403)
    return "Supabase denied access. Check the server secret key and service_role grants in supabase.sql.";
  if (["PGRST205", "PGRST204", "42P01", "42703"].includes(code))
    return "Missing table or column. Run all of supabase.sql in the matching project and check the Data API schema.";
  if (status === 404)
    return "Supabase endpoint missing. Check the project URL and Data API settings.";
  if (status === 429)
    return "Supabase rate limit reached. Check usage and retry later.";
  if (status >= 500 || /fetch failed|network|timeout|aborted/i.test(message))
    return "Cannot reach Supabase. Check the project URL, project status and network.";
  return "Check the Supabase project, Data API logs and schema.";
}
async function query(stage, make) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await make();
    } catch (error) {
      response = { error };
    }
    const { data, error, status } = response;
    if (!error) return data;
    const reason = describe({
      status,
      code: error.code,
      message: error.message,
    });
    const retry =
      status >= 500 ||
      status === 0 ||
      /fetch failed|timeout/i.test(error.message);
    const label =
      "Flux startup: " +
      stage +
      (status ? " (HTTP " + status + ")" : "") +
      " — " +
      reason;
    if (!retry || attempt >= 3) throw new Error(label);
    console.warn(label + " Retrying...");
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}
module.exports = { describe, query };
