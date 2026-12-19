// Exercise only the disposable LocalDemo. This records one fictional result and conversation.
import assert from "node:assert/strict";
if (process.argv[2] !== "--local-demo") throw Error("Use --local-demo against a seeded LocalDemo instance.");
const api = "http://127.0.0.1:8080/api";
const web = "http://localhost:5173";
const home = await fetch(web + "/me");
assert.equal(home.status,200);
assert.match(await home.text(), /id="root"/);
for (const origin of [web, "https://denied.invalid"]) {
  const preflight = await fetch(api + "/me/patient", {method:"OPTIONS",
    headers:{origin, "Access-Control-Request-Method":"GET", "Access-Control-Request-Headers":"Authorization"}});
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin === web ? web : null);
}
async function call(path, token, body, method = body ? "POST" : "GET", expected) {
  const response = await fetch(api + path, {method,
    headers: {"Content-Type":"application/json", ...(token && {Authorization:"Bearer " + token})},
    body: JSON.stringify(body)});
  if (expected) { assert.equal(response.status,expected,path); return; }
  assert.ok(response.ok,path+" returned "+response.status);
  return response.status === 204 ? null : response.json();
}

const {accessToken: editor} = await call("/auth/login",null,{email:"editor@demo.invalid",password:"Local-Demo-42"});
const patient = (await call("/patients",editor)).find(p => p.fullName === "Mira Demo");
const path = "/patients/" + patient.uuid;
const pairing = await call(path + "/devices/pairing-code",editor,{label:"End-to-end check"});
try {
  const {deviceUuid,deviceSecret} = await call("/auth/device/pair",null,{code:pairing.pairingCode});
  const {accessToken: token} = await call("/auth/device/token",null,{deviceUuid,deviceSecret});
  assert.equal((await call("/me/patient",token)).uuid,patient.uuid);
  const reminders=await call(path+"/reminders",editor);
  assert.ok(reminders.some(r=>r.title==="Water break"));
  const today=await call("/me/daily-care",token);
  assert.ok(today.every(row=>reminders.some(r=>r.uuid===row.reminderUuid)));
  const clips=await call("/me/songs",token);
  assert.ok(clips.length>0);
  assert.ok((await call("/me/songs/"+clips[0].id,token)).samples.length>0);
  for(const code of ["MEMORY_MATCH","MEMORY_TIMELINE","REVEAL_REMEMBER","FAMILY_RECOGNITION","SPEAK_RECALL"]){
    let state=await call("/me/games/sessions",token,{code,difficulty:1});
    const url="/me/games/sessions/"+state.id;
    const first=await call(url,token,{type:"skip",revision:state.revision});
    assert.equal(first.index,1);
    assert.equal((await call(url,token,{type:"skip",revision:state.revision})).index,1);
    state=first;
    while(state.status==="PLAYING") state=await call(url,token,{type:"skip",revision:state.revision});
    assert.equal(state.status,"ABANDONED");
  }
  const catalog = await call("/me/games",token);
  assert.equal(catalog.length,14);
  assert.deepEqual(catalog.filter(g=>!g.ready).map(g=>g.code),[]);
  const pick = await call("/me/games/recommendations",token,{});
  const round = await call("/me/games",token,{code:pick.code,difficulty:pick.difficulty});
  const answers = [];
  for (let index=0;index<round.questions.length;index++) {
    const hint = await call("/me/games/"+round.id+"/hint?index="+index+"&level=3",token,{});
    assert.ok(round.questions[index].choices.includes(hint.hint));
    answers.push(hint.hint);
  }
  const result = await call("/me/games/"+round.id+"/submit",token,{code:pick.code,status:"COMPLETED",answers});
  assert.equal(result.score,round.questions.length);
  assert.ok((await call(path+"/progress",editor)).recentActivities.some(r=>r.uuid===round.id));
  const session = await call("/assistant/conversations",token,{});
  const {reply} = await call("/assistant/conversations/"+session.uuid+"/messages",token,{content:"Show my reminders"});
  assert.ok(reply.content.trim());
  if(today.length) assert.ok(today.some(row=>reply.content.includes(row.reminderTitle)));
  await call("/assistant/conversations/"+session.uuid,editor,undefined,"GET",404);
  console.log("Passed frontend routing, CORS, pairing, daily care, 14 available games, scoring, progress and private assistant.");
} finally {
  await call(path+"/devices/"+pairing.deviceUuid,editor,undefined,"DELETE");
}
