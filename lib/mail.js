const {networkMessages,pendingMail} = require("../public/network-data");

// Save the request before calling Resend. The organizer can retry missing
// notifications. Repeating the same attempt uses the same provider key.
async function notifyRequest(config, query, row) {
  const messages = networkMessages(row, config.origin);
  await Promise.allSettled(pendingMail(row).map(async type => {
    const version = type === "approval" ? row.revision : 0;
    const response = await fetch("https://api.resend.com/emails", {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(7000),
      headers:{
        Authorization:"Bearer " + config.mailKey,
        "Content-Type":"application/json",
        "Idempotency-Key":"caio/" + row.id + "/" + type + "/" + version
      },
      body:JSON.stringify({
        from:"CAIO Hub <" + config.sender + ">",
        to:[type === "alert" ? config.inbox : row.email],
        ...messages[type]
      })
    });
    if (!response.ok || !(await response.json()).id) return;
    const field = type + "_sent_at";
    const where = {id:"eq." + row.id, select:"id"};
    if (type === "approval") where.revision = "eq." + row.revision;
    const time = new Date().toISOString();
    const changed = await query("PATCH",where,{[field]:time});
    if (changed.length) row[field] = time;
  }));
  return pendingMail(row);
}
module.exports = {notifyRequest};
