const test = require("node:test");
const assert = require("node:assert/strict");
const network = require("../api/network");
const oauth = require("../api/auth");

const site = "https://caio.test";
const project = "https://caio-example.supabase.co";
const id = "97bed868-a63c-489e-877d-0090c2c81bbf";
const uid = "8098d29e-56a2-4003-84e4-af91522a01dc";
const application = {
  name:"Alex",email:" Alex@EXAMPLE.org ",role:"AI Lead",company:"Example",kind:"membership",
  circle:"Executive Council",note:"Who owns approvals?",consent:"yes"
};
const user = {id:uid,email:"alex@example.org",email_confirmed_at:"2026-10-01",identities:[{provider:"google"}]};
const token = method => "test."+ Buffer.from(JSON.stringify({sub:uid,amr:[{method}]})).toString("base64url") + ".test";
const session = "caio_session=" + token("oauth");
const settings = {
  SUPABASE_URL:project, SUPABASE_SECRET_KEY:"sb_secret_test", SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test",
  CAIO_SITE_URL:site, CAIO_ADMIN_IDS:uid, CAIO_ADMIN_EMAIL:"alerts@example.org", CAIO_FROM_EMAIL:"hub@example.org",
  RESEND_API_KEY:"re_test", CAIO_AUTH_PROVIDERS:"google,azure", VERCEL_ENV:"production"
};

async function request(body,cookie="",headers={},url="/api/network") {
  const req = {url,body,method:body ? "POST" : "GET",headers:{
    "content-type":"application/json","sec-fetch-site":"same-origin",cookie,origin:site,...headers
  }};
  const res = {
    code:200,headers:{},
    setHeader(key,value){this.headers[key]=value;},
    status(code){this.code=code; return this;},
    json(value){this.data=value;},end(){}
  };
  await (url.startsWith("/api/auth") ? oauth : network)(req,res);
  assert.match(res.headers["Cache-Control"],/no-store/);
  return res;
}

// Run the actual Auth SDK and handlers with local fixtures at the HTTP boundary.
function mockProviders(t) {
  const old = process.env;
  process.env = {...old,...settings};
  t.after(()=>{process.env=old;});
  const state = {mails:[],calls:[],user,db:[],failAlert:false};
  t.mock.method(global,"fetch",async (input, options={})=>{
    const url = new URL(input);
    const path = url.pathname;
    const method = options.method;
    const body = options.body ? JSON.parse(options.body) : null;
    state.calls.push({path,method,body});
    if (url.href === "https://api.resend.com/emails") {
      assert.equal(options.headers.Authorization,"Bearer re_test");
      state.mails.push({...body,key:options.headers["Idempotency-Key"]});
      if (state.failAlert && body.to[0] === settings.CAIO_ADMIN_EMAIL) return Response.json({}, {status:503});
      return Response.json({id:"sent"});
    }
    assert.equal(url.origin,project);
    if (path.startsWith("/auth/v1/")) {
      assert.equal(new Headers(options.headers).get("apikey"),settings.SUPABASE_PUBLISHABLE_KEY);
      if (path.endsWith("/otp")) return Response.json({});
      if (path.endsWith("/user")) return Response.json(state.user);
      if (path.endsWith("/verify") && body.token !== "123456") return Response.json({msg:"expired"},{status:400});
      if (path.endsWith("/token")) {
        assert.equal(body.auth_code,"example");
        assert.ok(body.code_verifier.length >= 43);
      }
      return Response.json({user:state.user,access_token:token("oauth"),token_type:"bearer",refresh_token:"unused",expires_in:3600});
    }
    assert.equal(options.headers.apikey,settings.SUPABASE_SECRET_KEY);
    if (path.endsWith("/rpc/caio_dashboard")) return Response.json({total:state.db.length});
    assert.equal(path,"/rest/v1/caio_requests");
    const query = Object.fromEntries(url.searchParams);
    let rows = state.db.filter(row=>["id","status","kind","revision"].every(k=>{
      if (!query[k]) return true;
      if (query[k].startsWith("gt.")) return row[k]>query[k].slice(3);
      if (query[k].startsWith("neq.")) return "neq."+row[k]!==query[k];
      return "eq."+row[k]===query[k];
    }));
    if (method === "POST") {
      if (state.db.some(row=>row.email===body.email && row.kind===body.kind)) return Response.json({},{status:409});
      const row={id,created_at:"2026-12-27",status:"pending",revision:0,...body};
      state.db.push(row);
      rows=[row];
    }
    if (method==="PATCH") rows.forEach(row=>Object.assign(row,body));
    if (query.select) rows=rows.map(row=>Object.fromEntries(query.select.split(",").map(k=>[k,row[k]])));
    return Response.json(rows);
  });
  return state;
}

const list={action:"list",offset:0};
const approve={action:"decide",id,before:"pending",revision:0,status:"approved"};
const submit={action:"submit",code:"123456",data:application};

test("previews never call providers and incomplete mail settings block submission",async t=>{
  const state=mockProviders(t);
  assert.equal((await request()).data.mode,"live");
  process.env.VERCEL_ENV="preview";
  assert.equal((await request()).data.mode,"preview");
  assert.equal((await request(submit)).code,503);
  assert.equal((await request(null,"",{},"/api/auth?provider=google")).code,404);
  process.env.VERCEL_ENV="production";
  process.env.RESEND_API_KEY="";
  assert.equal((await request()).data.mode,"setup");
  assert.equal((await request(submit)).code,503);
  process.env.SUPABASE_SECRET_KEY="";
  assert.equal((await request()).data.mode,"closed");
  assert.equal(state.calls.length,0);
});

test("row creation requires OTP for the same address. Client decisions are ignored",async t=>{
  const state=mockProviders(t);
  for (const fields of [{name:" "},{email:"bad"},{kind:"nope"},{consent:""},{circle:""},{website:"spam"}]) {
    assert.equal((await request({...submit,data:{...application,...fields}})).code,400);
  }
  assert.equal(state.calls.length,0);
  assert.equal((await request({action:"code",data:application})).code,200);
  assert.equal(state.calls[0].body.email,"alex@example.org");
  assert.equal((await request({...submit,code:"246810"})).code,400);
  state.user={...user,email:"other@example.org"};
  assert.equal((await request(submit)).code,400);
  assert.equal(state.db.length,0);
  state.user=user;
  const result=await request({...submit,data:{...application,status:"approved",id:"fake"}});
  assert.equal(result.code,201);
  assert.equal(result.data.id,id);
  assert.equal(state.db[0].status,"pending");
  assert.ok(state.db[0].verified_at);
  assert.equal(state.mails.length,2);
  assert.deepEqual(state.mails.map(m=>m.to[0]).sort(),[user.email,settings.CAIO_ADMIN_EMAIL].sort());
  assert.match(state.mails.find(m=>m.to[0]===user.email).text,new RegExp(id));
  assert.ok(!state.mails.find(m=>m.to[0]===settings.CAIO_ADMIN_EMAIL).text.includes(id));
  const status=await request({action:"status",id});
  assert.deepEqual(Object.keys(status.data).sort(),["created_at","kind","status"]);
  assert.equal((await request(submit)).code,409);
  assert.equal(state.mails.length,2);
});

test("only allowed social identities can read analytics, export or decide",async t=>{
  const state=mockProviders(t);
  for (const body of [list,approve,{action:"retry",id},{action:"export"}]) {
    assert.equal((await request(body)).code,401);
    assert.equal((await request(body,"caio_session="+token("otp"))).code,401);
    assert.equal((await request(body,session,{origin:"https://another.test"})).code,403);
  }
  process.env.CAIO_ADMIN_IDS=id;
  assert.equal((await request(list,session)).code,401);
  process.env.CAIO_ADMIN_IDS=uid;
  state.user={...user,identities:[{provider:"github"}]};
  assert.equal((await request(list,session)).code,401);
  state.user=user;
  await request(submit);
  const queue=await request(list,session);
  assert.equal(queue.data.stats.total,1);
  assert.equal((await request({action:"export",kind:"events"},session)).data.rows.length,0);
  assert.equal((await request({action:"export"},session)).data.rows.length,1);
  assert.equal((await request({action:"export",after:id},session)).data.rows.length,0);
  assert.equal((await request(approve,session)).code,200);
  assert.equal((await request(approve,session)).code,409);
  assert.equal(state.mails.length,3);
  assert.match(state.mails.at(-1).subject,/approved/);
  assert.ok(state.db[0].approval_sent_at);
  assert.match((await request({action:"logout"},session)).headers["Set-Cookie"],/Max-Age=0/);
});

test("roundtable confirmation, status, and idempotent retry after an alert failure",async t=>{
  const state=mockProviders(t);
  state.failAlert=true;
  const result=await request({...submit,data:{...application,kind:"coe",zone:"UTC",note:""}});
  assert.equal(result.code,201);
  assert.ok(state.db[0].welcome_sent_at);
  assert.ok(!state.db[0].alert_sent_at);
  assert.match(state.mails[0].subject,/Roundtable/);
  state.failAlert=false;
  assert.deepEqual((await request({action:"retry",id},session)).data.missing,[]);
  assert.equal(state.mails.length,3);
  assert.equal(state.mails[1].key,state.mails[2].key);
  await request(approve,session);
  assert.match(state.mails.at(-1).subject,/Seat approved/);
});

test("Microsoft and Google callbacks require PKCE and set only an HttpOnly session cookie",async t=>{
  mockProviders(t);
  for(const provider of ["azure","google"]) {
    const start=await request(null,"",{},"/api/auth?provider="+provider);
    assert.equal(start.code,303);
    const url=new URL(start.headers.Location);
    assert.equal(url.origin,project);
    assert.equal(url.searchParams.get("provider"),provider);
    assert.equal(url.searchParams.get("redirect_to"),site+"/api/auth");
    assert.equal(url.searchParams.get("code_challenge_method"),"s256");
    const cookie=start.headers["Set-Cookie"][0];
    assert.match(cookie,/HttpOnly; SameSite=Lax; Secure/);
    const cb=await request(null,cookie.split(";")[0],{},"/api/auth?code=example");
    assert.equal(cb.headers.Location,site+"/#network/review");
    const auth=cb.headers["Set-Cookie"].find(c=>c.startsWith("caio_session="));
    assert.match(auth,/HttpOnly; SameSite=Lax; Secure/);
    assert.ok(!auth.includes("unused"));
  }
  assert.match((await request(null,"",{},"/api/auth?code=example")).headers.Location,/failed/);
});
