// One same-origin endpoint. Only this server has access to the Supabase secret.
const {timingSafeEqual} = require("node:crypto");
const {validateRequest} = require("../public/network-data.js");

const states = ["pending", "approved", "declined"];
const isId = value => typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);

function authorized(header, secret) {
  const expected = Buffer.from("Bearer " + secret);
  const supplied = Buffer.from(header || "");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

async function database(method, query, record) {
  const url = new URL("/rest/v1/caio_requests", process.env.SUPABASE_URL);
  url.search = new URLSearchParams(query);
  const response = await fetch(url, {
    method, signal: AbortSignal.timeout(8000), redirect: "error",
    headers: {apikey: process.env.SUPABASE_SECRET_KEY, "Content-Type": "application/json", Prefer: "return=representation"},
    body: record && JSON.stringify(record)
  });
  if (method === "POST" && response.status === 409) return null;
  if (!response.ok) throw new Error("Database unavailable");
  return response.json();
}

module.exports = async function network(req, res) {
  const {SUPABASE_URL, SUPABASE_SECRET_KEY, CAIO_REVIEW_KEY, VERCEL_ENV} = process.env;
  const preview = VERCEL_ENV === "preview";
  const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL || "") &&
    SUPABASE_SECRET_KEY?.startsWith("sb_secret_") && CAIO_REVIEW_KEY?.length >= 32;
  res.setHeader("Cache-Control", "private, no-store");
  const error = (code, message) => res.status(code).json({error: message});
  if (req.method === "GET") return res.json({mode: preview ? "preview" : ready ? "live" : "closed"});
  if (req.method !== "POST") return error(405, "Use POST.");
  if (preview || !ready) return error(503, "Live requests are disabled.");
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) return error(415, "Expected JSON.");
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") return error(403, "Open CAIO Hub to continue.");
  let body;
  try {
    body = req.body;
    if (!body || typeof body !== "object" || JSON.stringify(body).length > 4096) return error(400, "Check your form.");
  } catch {
    return error(400, "Invalid request.");
  }
  const {action, id, status, before, offset, filter, kind} = body;
  try {
    if (action === "submit") {
      let data;
      try { data = validateRequest(body.data || {}); }
      catch (e) { return error(400, e.message); }
      const result = await database("POST", {select:"id"}, data);
      if (!result) return error(409, "A request already exists for that email. Check My requests or contact the organizer.");
      return res.status(201).json({id: result[0].id});
    }
    if (action === "status" && isId(id)) {
      const [receipt] = await database("GET", {select:"kind,status,created_at", id:"eq." + id});
      return receipt ? res.json(receipt) : error(404, "No request found. Check your code.");
    }
    if (!authorized(req.headers.authorization, CAIO_REVIEW_KEY)) return error(401, "Check your organizer key.");
    if (action === "list" && Number.isSafeInteger(offset) && offset >= 0) {
      const query = {order:"created_at.desc,id", limit:21, offset};
      if (states.includes(filter)) query.status = "eq." + filter;
      if (kind === "membership") query.kind = "eq.membership";
      if (kind === "events") query.kind = "neq.membership";
      const records = await database("GET", query);
      return res.json({rows: records.slice(0,20), more: records.length > 20});
    }
    if (action === "decide" && isId(id) && states.includes(before) && states.includes(status)) {
      const changed = await database("PATCH", {select:"id", id:"eq." + id, status:"eq." + before}, {status});
      return changed.length ? res.json({status}) : error(409, "The request changed. Refresh the queue.");
    }
    return error(400, "Invalid request.");
  } catch {
    return error(503, "The request service is unavailable. Please try again later.");
  }
};
