const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/network");

const key = "a".repeat(36);
const id = "f947ed6f-f70f-40f0-8f0a-009e94139f89";
const data = {
  name:"Alex", email:" Alex@EXAMPLE.org ", role:"AI Lead", company:"Example",
  kind:"membership", circle:"Executive Council", note:"How should teams allocate funding?", consent:"yes"
};
function request(body, token, meta = {}) {
  const req = {method:body ? "POST" : "GET", body, headers:{
    "content-type":"application/json", "sec-fetch-site":"same-origin",
    ...(token && {authorization:"Bearer " + token}), ...meta
  }};
  const res = {
    code:200,
    setHeader(name, value) {assert.equal(name, "Cache-Control"); assert.match(value, /no-store/);},
    status(code) {this.code = code; return this;},
    json(value) {this.data = value;}
  };
  return handler(req, res).then(()=>res);
}

test("live mode requires configuration, previews cannot write even if configured", async t => {
  const prior = process.env;
  process.env = {...prior, VERCEL_ENV:"production", SUPABASE_URL:"", SUPABASE_SECRET_KEY:"", CAIO_REVIEW_KEY:""};
  t.after(()=>{process.env = prior;});
  assert.equal((await request()).data.mode, "closed");
  assert.equal((await request({action:"submit", data})).code, 503);
  Object.assign(process.env, {
    SUPABASE_URL:"https://example.supabase.co", SUPABASE_SECRET_KEY:"sb_secret_fake",
    CAIO_REVIEW_KEY:key, VERCEL_ENV:"preview"
  });
  assert.equal((await request()).data.mode, "preview");
  assert.equal((await request({action:"submit", data})).code, 503);
});

test("request lifecycle with a simulated Supabase REST endpoint", async t => {
  const prior = process.env;
  process.env = {...prior, SUPABASE_URL:"https://example.supabase.co", SUPABASE_SECRET_KEY:"sb_secret_fake",
    CAIO_REVIEW_KEY:key, VERCEL_ENV:"production"};
  t.after(()=>{process.env = prior;});
  const calls = [];
  let reply = [], code = 200;
  t.mock.method(global, "fetch", async (url, options) => {
    calls.push({query:Object.fromEntries(url.searchParams), ...options});
    assert.equal(url.href.split("?")[0], "https://example.supabase.co/rest/v1/caio_requests");
    assert.equal(options.headers.apikey, "sb_secret_fake");
    return Response.json(reply, {status:code});
  });
  assert.equal((await request()).data.mode, "live");
  const list = {action:"list", offset:0};
  const approve = {action:"decide", id, before:"pending", status:"approved"};
  assert.equal((await request(list)).code, 401);
  assert.equal((await request(approve, "b".repeat(key.length))).code, 401);
  assert.equal((await request(list, key, {"sec-fetch-site":"cross-site"})).code, 403);
  assert.equal((await request({...approve,status:"invalid"}, key)).code, 400);
  for (const changes of [{name:" "},{email:"invalid"},{kind:"invalid"},{note:""},{circle:""},{consent:""},{website:"spam"}]) {
    assert.equal((await request({action:"submit",data:{...data,...changes}})).code, 400);
  }
  assert.equal(calls.length, 0);
  reply = [{id}];
  const result = await request({action:"submit",data:{...data,status:"approved",id}});
  assert.equal(result.code, 201);
  assert.deepEqual(result.data, {id});
  assert.deepEqual(JSON.parse(calls.at(-1).body), {
    name:"Alex", email:"alex@example.org", role:"AI Lead", company:"Example",
    kind:"membership", circle:"Executive Council", note:data.note, zone:""
  });
  assert.equal((await request({action:"submit",data:{...data,kind:"coe",zone:"UTC",note:""}})).code, 201);
  code = 409;
  assert.equal((await request({action:"submit",data})).code, 409);
  code = 200;
  reply = [{kind:"membership",status:"pending",created_at:"2026-12-27"}];
  const status = await request({action:"status", id});
  assert.equal(status.data.status, "pending");
  assert.deepEqual(calls.at(-1).query, {id:"eq."+id,select:"kind,status,created_at"});
  reply = Array(21).fill({id, ...data, status:"pending"});
  const queue = await request({...list, kind:"events", filter:"pending"}, key);
  assert.equal(queue.data.more, true);
  assert.equal(queue.data.rows.length, 20);
  assert.equal(calls.at(-1).query.kind,"neq.membership");
  assert.equal(calls.at(-1).query.status,"eq.pending");
  reply = [{id}];
  assert.equal((await request(approve, key)).data.status,"approved");
  assert.equal(calls.at(-1).method,"PATCH");
  assert.equal(calls.at(-1).query.status,"eq.pending");
  assert.deepEqual(JSON.parse(calls.at(-1).body),{status:"approved"});
  reply = [];
  assert.equal((await request(approve, key)).code,409);
  assert.equal((await request({action:"status", id})).code,404);
  code = 500;
  reply = {error:"private failure detail"};
  const failed = await request(list, key);
  assert.equal(failed.code,503);
  assert.ok(!failed.data.error.includes("private failure detail"));
});
