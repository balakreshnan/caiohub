const {AuthClient} = require("@supabase/auth-js");

function auth(config, storage) {
  return new AuthClient({
    url: config.url + "/auth/v1",
    headers: {apikey:config.publishable},
    storageKey:"caio", storage,
    flowType:storage ? "pkce" : "implicit",
    persistSession:Boolean(storage), detectSessionInUrl:false,
    autoRefreshToken:false, skipAutoInitialize:true,
    fetch:(url, options) => fetch(url, {...options, redirect:"error", signal:AbortSignal.timeout(8500)})
  });
}

function database(config) {
  return async function query(method, params, record, table = "caio_requests") {
    const url = new URL("/rest/v1/" + table, config.url);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, {
      method, signal:AbortSignal.timeout(8000), redirect:"error",
      headers: {apikey:config.secret, "Content-Type":"application/json", Prefer:"return=representation"},
      body:record && JSON.stringify(record)
    });
    if (method === "POST" && response.status === 409) return null;
    if (!response.ok) throw new Error("Database unavailable");
    return response.json();
  };
}

function getCookie(req, name) {
  const value = (req.headers.cookie || "").split(/;\s*/).find(part => part.startsWith(name + "="));
  return value?.slice(name.length + 1) || "";
}

function setCookie(config, name, value, seconds) {
  return name + "=" + value + "; Path=/api; Max-Age=" + seconds + "; HttpOnly; SameSite=Lax" +
    (config.local ? "" : "; Secure");
}

// Validate the supplied session with Supabase before reading its authentication
// method. An applicant who signs in with an email OTP never gains review access.
async function isOrganizer(config, token) {
  if (!token || !config.admins.length) return false;
  try {
    const {data:{user}, error} = await auth(config).getUser(token);
    if (error || !user?.email_confirmed_at || !config.admins.includes(user.id)) return false;
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return claims.sub === user.id && claims.amr?.some(entry => entry.method === "oauth") &&
      user.identities?.some(identity => config.providers.includes(identity.provider));
  } catch { return false; }
}

module.exports = {auth, database, getCookie, setCookie, isOrganizer};
