// Run only against LocalDemo. No production credentials or real patient records.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
if (process.argv[2] !== "--local-demo") throw Error("Use node demo.mjs --local-demo with LocalDemo running");
const port = process.argv[3] === "--live" ? 8081 : 8080;
async function request(path, token, body, allowed = [], method = body ? "POST" : "GET") {
  const response = await fetch(`http://127.0.0.1:${port}/api` + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: JSON.stringify(body),
  });
  if (response.status === 204 || allowed.includes(response.status)) return;
  if (!response.ok) throw Error(path + " returned " + response.status);
  return response.json();
}

// Opening phrase of Twinkle, Twinkle, Little Star. Mono 16 kHz PCM.
function sampleSong() {
  const beat = 8000;
  const pcm = Buffer.alloc(8 * beat * 2);
  [0,0,7,7,9,9,7].forEach((note,index) => {
    const frequency = 261.63 * 2 ** (note / 12);
    const length = index === 6 ? 2 * beat : beat;
    for (let i=0; i<length; i++) {
      const envelope = Math.min(1, i/300, (length-i)/1300) * Math.exp(-i/15000);
      const phase = 2*Math.PI*frequency*i/16000;
      pcm.writeInt16LE(Math.round(11500*envelope*(Math.sin(phase)+0.2*Math.sin(2*phase))),2*(index*beat+i));
    }
  });
  return { samples:pcm.toString("base64"), continuation:"How I wonder what you are" };
}

async function account(role) {
  const login = { email: role + "@demo.invalid", password: "Local-Demo-42" };
  await request("/auth/register", null, { fullName: "Demo " + role, ...login }, [409]);
  return request("/auth/login", null, login);
}

const { accessToken: token } = await account("owner");
const editor = await account("editor");
const viewer = await account("viewer");
const patients = await request("/patients", token);
const portraits = execFileSync(process.env.JAVA_HOME ? process.env.JAVA_HOME + "/bin/java" : "java",
  ["-Djava.awt.headless=true", "PortraitSheet.java","rao.png","home.png"],
  {cwd:fileURLToPath(new URL("./demo-assets/",import.meta.url)),encoding:"utf8",maxBuffer:4000000}).trim().split(/\r?\n/);
for (const fullName of ["Lakshmi Rao", "Mira Demo", "Arun Demo"]) {
  const rao = fullName === "Lakshmi Rao";
  const patient = patients.find(p => p.fullName === fullName) ??
    await request("/patients", token, { fullName, preferredName: fullName.split(" ")[0], timezone: "Asia/Kolkata",
      ...(rao && {birthYear:1958, preferredLanguage:"te", cognitiveStage:"MILD", relationship:"DAUGHTER"}) });
  const base = "/patients/" + patient.uuid;
  async function addIllustrated(kind, body, index) {
    const jpeg = (rao && (kind==="people" ? portraits[index+1] : kind==="memories" ? portraits[[1,2,3,4,0,5][index-18]] : portraits[index]))
      || await readFile(new URL("./demo-assets/"+index+".jpg",import.meta.url),"base64");
    const entry = await request(base+"/"+kind,token,body);
    await request(base+"/photos/"+entry.uuid,token,{jpeg},[],"PUT");
    return entry;
  }
  const team = await request(base + "/caregivers", token);
  for (const [user, accessLevel] of [[editor, "EDITOR"], [viewer, "VIEWER"]]) {
    const caregiverUserUuid = user.account.uuid;
    if (!team.some(c => c.caregiverUserUuid === caregiverUserUuid)) {
      await request(base + "/caregivers", token, { caregiverUserUuid, accessLevel, relationship: "CAREGIVER" });
    }
  }
  const people = await request(base + "/people", token);
  const family = rao ? [
    ["Ramesh","SPOUSE","Ramesh","Husband","72 · Lakshmi’s husband"],
    ["Anjali","DAUGHTER","Anjali","Daughter","42 · Primary caregiver. Enjoys making filter coffee with Amma."],
    ["Kiran","SON","Kiran","Son","38 · Lakshmi’s son"],
    ["Meera","GRANDCHILD","Meera","Granddaughter","19 · Lakshmi’s granddaughter"],
    ["Arjun","GRANDCHILD","Arjun","Grandson","12 · Lakshmi’s grandson"]
  ] : [
    ["Leela Demo","SIBLING","Leela"],["Dev Demo","SON","Dev"],["Anu Demo","FRIEND","Anu"],
    ["Uma Demo","DAUGHTER","Uma"],["Mohan Demo","RELATIVE","Mohan"],["Kiran Demo","GRANDCHILD","Kiran"]
  ];
  for (const [index,[name, relationship, calledAs, relationshipLabel, description]] of family.entries()) {
    if (!people.some(p => p.fullName === name)) await addIllustrated("people", {
      fullName:name, relationship, calledAs, relationshipLabel, description, includeInGames:true
    },index);
  }
  const linkedPeople = await request(base + "/people", token);
  const places = await request(base + "/places", token);
  const objects = await request(base + "/objects", token);
  const memories = await request(base + "/memories", token);
  const stories = rao ? [
    ["Hyderabad home","HOME","Where we make filter coffee","Coffee cup","Kitchen shelf","Ramesh","Our wedding","You and Ramesh started your life together.","1978-05-12"],
    ["Family room","HOME","Where we look through old photographs","Family album","Bookcase","Anjali","Anjali was born","You welcomed your daughter Anjali.","1984-04-10"],
    ["Courtyard","HOME","A place to listen to Carnatic music","Radio","Window ledge","Kiran","Kiran was born","You welcomed your son Kiran.","1988-02-08"],
    ["Jasmine garden","PARK","A favourite spot for gardening","Watering can","Garden shed","Meera","Becoming a grandmother","Meera joined your family.","2007-03-10"],
    ["School","OTHER","Where you taught in Hyderabad","Reading glasses","Desk drawer","Anjali","Retirement","You retired from teaching. You enjoy gardening, Carnatic music and making filter coffee.","2018-06-01"],
    ["Terrace","HOME","Where the family celebrates Sankranti","Kite","Terrace cupboard","Arjun","Sankranti","You celebrated Sankranti with Arjun and sang together.","2025-01-14"]
  ] : [
    ["Rose garden", "PARK", "Where the red roses grow", "Blue scarf", "Hall cupboard", "Leela Demo", "Garden walk", "We stopped to smell the roses."],
    ["Corner shop", "MARKET", "Where we buy fruit", "Shopping bag", "Kitchen hook", "Dev Demo", "Fruit shopping", "We chose a basket of mangoes."],
    ["Courtyard", "HOME", "Where we feed the birds", "Bird feeder", "Patio shelf", "Anu Demo", "Morning visitors", "We watched two sparrows."],
    ["Uma’s flat", "RELATIVE_HOME", "Where we have Sunday tea", "Tea cups", "Wooden cabinet", "Uma Demo", "Sunday tea", "We shared tea and biscuits."],
    ["Music room", "OTHER", "Where we play our favourite tunes", "Keyboard", "Music stand", "Mohan Demo", "Music evening", "Mohan played Twinkle, Twinkle, Little Star. We sang along."],
    ["Seaside", "OTHER", "A sandy beach by the sea", "Kite", "Balcony shelf", "Kiran Demo", "Kite flying", "Kiran flew a colourful kite above the waves."],
  ];
  for (const [index, [name,placeType,description,item,usualLocation,visitor,title,story,date]] of stories.entries()) {
    const place = places.find(p => p.name === name) ?? await addIllustrated("places",{name,placeType,description},6+index);
    const object = objects.find(o => o.name === item) ?? await addIllustrated("objects", {
      name:item, usualLocation, category:"PERSONAL_ITEM"
    },12+index);
    const person = linkedPeople.find(p => p.fullName === visitor);
    if (!memories.some(m => m.title === title)) {
      const event = await addIllustrated("memories", {
      title, description:story, occurredOn:date ?? "2025-01-0" + (index+2), languageCode:"en", memoryType:"VISIT",
        source:"CAREGIVER", peopleUuids:[person.uuid], placeUuid:place.uuid, objectUuids:[object.uuid],
      },18+index);
      if (title==="Music evening" || title==="Sankranti") await request(base+"/songs/"+event.uuid,token,sampleSong(),[],"PUT");
    }
  }
  const reminders = await request(base + "/reminders", token);
  for (const [scheduledTime, title, category] of [
    ["08:00:00", "Take prescribed pills (demo)", "MEDICINE"],
    ["09:00:00", "Water break", "HYDRATION"],
    ["15:00:00", "Afternoon stretch", "MOVEMENT"],
    ["17:00:00", "Photo book", "COGNITIVE_ACTIVITY"],
    ["18:00:00", "Call family", "APPOINTMENT"],
  ]) {
    if (reminders.some(r => r.title === title)) continue;
    await request(base + "/reminders", token, { title, scheduledTime, category, escalateAfterMissed: 10 });
  }
  const games = await request(base+"/games/library", token);
  const levels = games.flatMap(g=>g.levels);
  console.log(fullName + " · " + levels.filter(l=>!l.need).length + "/" + levels.length + " levels ready");
}
assert.ok((await request("/patients", token)).length>=2);
console.log("Local demo ready. Existing entries were kept.");
