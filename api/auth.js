const {settings} = require("../lib/config");
const {auth, getCookie, setCookie, isOrganizer} = require("../lib/supabase");

// Supabase handles the provider redirect and PKCE exchange. The temporary
// verifier and short-lived access token travel in separate HttpOnly cookies.
module.exports = async function callback(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  const config = settings();
  if (req.method !== "GET" || !["live","setup"].includes(config.mode)) {
    return res.status(404).end();
  }
  const params = new URL(req.url, config.origin).searchParams;
  const provider = params.get("provider");
  const cookies = [];
  const cookie = (name,value,age) => cookies.push(setCookie(config,name,value,age));
  const finish = url => {
    res.setHeader("Set-Cookie",cookies);
    res.setHeader("Location",url);
    res.status(303).end();
  };
  const review = config.origin + "/#network/review";
  const verifier = "caio-code-verifier";
  const storage = new Map();
  const client = auth(config, {
    getItem:k=>storage.get(k) ?? null,
    setItem:(k,v)=>{storage.set(k,v);},
    removeItem:k=>{storage.delete(k);}
  });
  try {
    if (provider && config.providers.includes(provider)) {
      const {data,error} = await client.signInWithOAuth({provider, options:{
        redirectTo:config.origin + "/api/auth", scopes:provider === "azure" ? "email" : "openid email profile"
      }});
      if (error || !storage.get(verifier) || new URL(data.url).origin !== config.url) throw new Error();
      cookie("caio_pkce",encodeURIComponent(storage.get(verifier)),600);
      return finish(data.url);
    }
    const code = params.get("code");
    const saved = getCookie(req,"caio_pkce");
    if (!code || code.length > 1024 || !saved) throw new Error();
    storage.set(verifier,decodeURIComponent(saved));
    const {data,error} = await client.exchangeCodeForSession(code);
    if (error || !data.session) throw new Error();
    cookie("caio_pkce","",0);
    if (!await isOrganizer(config,data.session.access_token)) {
      cookie("caio_session","",0);
      return finish(review + "?auth=denied");
    }
    cookie("caio_session",data.session.access_token,Math.min(data.session.expires_in || 3600,3600));
    return finish(review);
  } catch {
    cookie("caio_pkce","",0);
    cookie("caio_session","",0);
    return finish(review + "?auth=failed");
  }
};
