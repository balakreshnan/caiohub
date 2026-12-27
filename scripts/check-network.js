// Read-only connection check. No email, applicant data or key values logged.
const fs = require("node:fs");
const {settings} = require("../lib/config");
const {database} = require("../lib/supabase");
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
const config = settings();
async function check() {
  if (!["live","setup"].includes(config.mode)) {
    console.error("Enter the Supabase URL, publishable and secret keys, site origin and providers in .env.local.");
    process.exitCode = 1;
    return;
  }
  const response = await fetch(config.url + "/auth/v1/settings",{
    headers:{apikey:config.publishable},signal:AbortSignal.timeout(9000),redirect:"error"
  });
  if (!response.ok) throw new Error();
  const data = await response.json();
  console.log("Supabase Auth is reachable.");
  const query = database(config);
  try {
    await query("GET",{select:"id,verified_at,revision,approval_sent_at",limit:0});
    console.log("OK Database table and verification fields are reachable.");
    const stats = await query("GET",{},null,"rpc/caio_dashboard");
    if (typeof stats?.total !== "number") throw new Error();
    console.log("OK Dashboard function is reachable.");
  } catch {
    console.error("Check database setup. Run the complete docs/network.sql in this project's SQL Editor. Verify Data API access and the server secret.");
    process.exitCode = 1;
  }
  const checks = {
    "Email sign-in and signups enabled":data.external?.email && !data.disable_signup,
    "Confirm email enabled":data.mailer_autoconfirm === false,
    "Organizer IDs configured":config.admins.length > 0,
    "Organizer email configured":Boolean(config.inbox),
    "Resend sender and key set":Boolean(config.sender) && config.mailKey.startsWith("re_"),
    "Required application settings present":config.mode === "live"
  };
  for (const provider of config.providers) checks[provider + " provider enabled"] = data.external?.[provider];
  for (const [name,enabled] of Object.entries(checks)) {
    console.log(enabled ? "OK" : "Check",name);
    if (!enabled) process.exitCode = 1;
  }
  console.log("Verify email templates, SMTP, social sign-in and message delivery separately in the walkthrough.");
}
check().catch(error=>{
  console.error("Connection check failed. Check network access, project URL, keys, Data API and docs/network.sql.",error.cause?.code || "");
  process.exitCode = 1;
});
