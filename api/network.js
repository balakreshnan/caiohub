const {settings, sameSite, isId} = require("../lib/config");
const {auth, database, getCookie, isOrganizer, setCookie} = require("../lib/supabase");
const {validateRequest} = require("../public/network-data");
const {notifyRequest} = require("../lib/mail");

const states = ["pending","approved","declined"];
const filterBy = ({filter, kind}) => ({
  ...(states.includes(filter) && {status:"eq." + filter}),
  ...(kind === "membership" && {kind:"eq.membership"}),
  ...(kind === "events" && {kind:"neq.membership"})
});

module.exports = async function network(req, res) {
  res.setHeader("Cache-Control","private, no-store");
  const config = settings();
  const {mode, providers} = config;
  const error = (code,message) => res.status(code).json({error:message});
  if (req.method === "GET") return res.json({mode,providers});
  if (req.method !== "POST") return error(405,"Use POST.");
  if (!["live","setup"].includes(mode)) return error(503,"Live requests are disabled.");
  if (!sameSite(req,config)) return error(403,"Open CAIO Hub to continue.");
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) return error(415,"Expected JSON.");
  let body;
  try {
    body = req.body;
    if (!body || typeof body !== "object" || JSON.stringify(body).length > 4096) throw new Error();
  } catch {return error(400,"Invalid request.");}

  const query = database(config);
  const {action, id, status, before, revision, offset, after} = body;
  try {
    if (action === "logout") {
      res.setHeader("Set-Cookie",setCookie(config,"caio_session","",0));
      return res.json({ok:true});
    }
    if (action === "code" || action === "submit") {
      if (mode !== "live") return error(503,"Registration is awaiting configuration.");
      let data;
      try {data = validateRequest(body.data || {});}
      catch (e) {return error(400,e.message);}
      const client = auth(config);
      if (action === "code") {
        const {error:failure} = await client.signInWithOtp({email:data.email});
        if (failure) return error(failure.status === 429 ? 429 : 503,
          failure.status === 429 ? "Please wait before requesting another code." : "Couldn’t send a code. Check your address or try again later.");
        return res.json({sent:true});
      }
      if (typeof body.code !== "string" || !/^\d{6,10}$/.test(body.code)) return error(400,"Enter the emailed code.");
      const {data:{user},error:invalid} = await client.verifyOtp({email:data.email,token:body.code,type:"email"});
      if (invalid || !user?.email_confirmed_at || user.email?.toLowerCase() !== data.email) {
        return error(400,"That code is invalid or expired. Check your email or request a new code.");
      }
      const result = await query("POST",{}, {...data,verified_at:new Date().toISOString()});
      if (!result) return error(409,"A request already exists. Check My requests or your original confirmation email.");
      const row = result[0];
      const missing = await notifyRequest(config,query,row);
      return res.status(201).json({id:row.id, confirmationPending:missing.includes("welcome")});
    }

    if (action === "status" && isId(id)) {
      const [receipt] = await query("GET",{select:"kind,status,created_at",id:"eq." + id});
      return receipt ? res.json(receipt) : error(404,"No request found. Check your code.");
    }
    if (!await isOrganizer(config,getCookie(req,"caio_session"))) return error(401,"Sign in with an authorized organizer account.");
    if (action === "list" && Number.isSafeInteger(offset) && offset >= 0) {
      const [rows,stats] = await Promise.all([
        query("GET",{order:"created_at.desc,id",limit:21,offset,...filterBy(body)}),
        query("GET",{},null,"rpc/caio_dashboard")
      ]);
      return res.json({rows:rows.slice(0,20),more:rows.length>20,stats});
    }
    if (action === "export" && (!after || isId(after))) {
      const params = {order:"id",limit:250,...filterBy(body)};
      if (after) params.id = "gt." + after;
      const rows = await query("GET",params);
      return res.json({rows,after:rows.at(-1)?.id || null});
    }
    if (mode !== "live") return error(503,"Finish email setup before reviewing requests.");
    if (action === "retry" && isId(id)) {
      const [row] = await query("GET",{id:"eq." + id});
      if (!row?.verified_at) return error(400,"A verified request is required.");
      const missing = await notifyRequest(config,query,row);
      return res.json({missing});
    }
    const validDecision = before === "pending" ? ["approved","declined"].includes(status) :
      states.includes(before) && status === "pending";
    if (action === "decide" && validDecision && isId(id) && Number.isSafeInteger(revision) && revision >= 0) {
      const [row] = await query("PATCH",{
        id:"eq." + id,status:"eq." + before,revision:"eq." + revision,verified_at:"not.is.null"
      },{status, revision:revision+1, approval_sent_at:null});
      if (!row) return error(409,"The request changed or lacks verification. Refresh the queue.");
      const missing = status === "approved" ? await notifyRequest(config,query,row) : [];
      return res.json({status,missing});
    }
    return error(400,"Invalid request.");
  } catch {
    return error(503,"The request service is unavailable. Please try again later.");
  }
};
