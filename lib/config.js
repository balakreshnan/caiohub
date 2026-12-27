const isId = value => typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
const email = value => /^[^\s@<>,;]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value || "");
const split = value => [...new Set((value || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean))];

function settings(env = process.env) {
  const url = (env.SUPABASE_URL || "").replace(/\/$/, "");
  const publishable = env.SUPABASE_PUBLISHABLE_KEY || "";
  const secret = env.SUPABASE_SECRET_KEY || "";
  const origin = (env.CAIO_SITE_URL || "").replace(/\/$/, "");
  const providers = split(env.CAIO_AUTH_PROVIDERS).filter(p => ["azure","google"].includes(p));
  const admins = split(env.CAIO_ADMIN_IDS).filter(isId);
  const inbox = env.CAIO_ADMIN_EMAIL;
  const sender = env.CAIO_FROM_EMAIL;
  const mailKey = env.RESEND_API_KEY || "";
  const local = !env.VERCEL && origin === "http://localhost:4190";
  const preview = env.VERCEL_ENV === "preview" || (local && !url && !publishable && !secret);
  const configured = !preview && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) &&
    publishable.startsWith("sb_publishable_") && secret.startsWith("sb_secret_") &&
    (local || /^https:\/\/[a-z0-9.-]+$/i.test(origin)) && providers.length > 0;
  const ready = configured && admins.length > 0 && email(inbox) && email(sender) && mailKey.startsWith("re_");
  const mode = preview ? "preview" : ready ? "live" : configured ? "setup" : "closed";
  return {mode, url, publishable, secret, origin, providers, admins, inbox, sender, mailKey, local};
}

function sameSite(req, config) {
  if (req.headers.origin && req.headers.origin !== config.origin) return false;
  return !req.headers["sec-fetch-site"] || req.headers["sec-fetch-site"] === "same-origin";
}

module.exports = {settings, sameSite, isId};
