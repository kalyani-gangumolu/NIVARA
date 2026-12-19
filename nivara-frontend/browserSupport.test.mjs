import { test } from "node:test";
import assert from "node:assert/strict";
import { allowNotifications, localVoice, microphoneProblem, watchConnection } from "./src/browserSupport.ts";

test("denied microphone still offers a manual answer", () => {
  assert.match(microphoneProblem(new DOMException("", "NotAllowedError")), /denied.*select/);
});
test("only explicit notification approval allows subscription", async () => {
  for (const state of ["denied", "default", "granted"])
    assert.equal(await allowNotifications(async () => state), state === "granted");
});
test("reconnecting refreshes once and unmount unsubscribes", () => {
  const target = new EventTarget();
  const log = [];
  const dispose = watchConnection(target, () => log.push("refresh"), () => log.push("offline"));
  target.dispatchEvent(new Event("offline"));
  target.dispatchEvent(new Event("online"));
  dispose();
  target.dispatchEvent(new Event("online"));
  assert.deepEqual(log, ["offline", "refresh"]);
});
test("fallback speech uses an installed matching language and never a remote voice", () => {
  const cloud = {lang:"te-IN", localService:false};
  const local = {lang:"te-IN", localService:true};
  assert.equal(localVoice([cloud,local], "te"), local);
  assert.equal(localVoice([cloud], "te"), undefined);
  assert.equal(localVoice([local], "hi"), undefined);
});
import { readFileSync } from "node:fs";

test("patient language resources have matching keys and translated controls",()=>{
  const dict=code=>JSON.parse(readFileSync(new URL("./src/locales/"+code+".json",import.meta.url),"utf8"));
  const en=dict("en");
  for(const code of ["te","hi","ta","kn","ml","mr","bn"]){
    const translated=dict(code);
    assert.deepEqual(Object.keys(translated).sort(),Object.keys(en).sort());
    for(const key of Object.keys(en)) {
      assert.ok(translated[key].trim(),code+" "+key);
      assert.notEqual(translated[key],en[key],code+" "+key);
    }
  }
});
