import { SongEditor } from "../components/SongClip";
import { PhotoEditor } from "../components/GamePhoto";
import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../api/client";

const kinds = ["people", "places", "objects", "memories"] as const;
type Kind = typeof kinds[number];
const labels = ["People", "Places", "Objects", "Events"];
const category = {
  people: ["relationship", "SPOUSE SON DAUGHTER SON_IN_LAW DAUGHTER_IN_LAW GRANDCHILD SIBLING RELATIVE FRIEND NEIGHBOUR CAREGIVER DOCTOR OTHER"],
  places: ["placeType", "HOME RELATIVE_HOME MARKET PLACE_OF_WORSHIP HOSPITAL_CLINIC PARK OTHER"],
  objects: ["category", "MOBILITY_AID VISION_HEARING_AID MEDICINE PERSONAL_ITEM HOUSEHOLD OTHER"],
  memories: ["memoryType", "VISIT OUTING DAILY_ACTIVITY MEAL CELEBRATION HEALTH_EVENT CONVERSATION OTHER"],
};
type Row = { uuid: string; includeInGames: boolean; people?: Row[]; objects?: Row[]; place?: Row } &
  Partial<Record<"fullName"|"name"|"title"|"description"|"calledAs"|"relationshipLabel"|"usualLocation"|"occurredOn"|"timeOfDay"|"languageCode"|"relationship"|"placeType"|"category"|"memoryType", string>>;
type Book = Record<Kind, Row[]>;
const name = (r: Row) => r.fullName || r.name || r.title;

export function MemoryBook({ patient, editable }: { patient: string; editable: boolean }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [book, setBook] = useState<Book>();
  const [kind, setKind] = useState<Kind>("people");
  const [entry, setEntry] = useState<Row>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = "/api/patients/" + patient + "/";
  const event = kind === "memories";
  const title = event ? "title" : kind === "people" ? "fullName" : "name";
  const [field, options] = category[kind] as [keyof Pick<Row,"relationship"|"placeType"|"category"|"memoryType">,string];

  useEffect(() => {
    let live = true;
    api.get<string[]>(base + "photos").then(ids => { if (live) setPhotos(ids); })
      .catch(() => { if (live) setError("Could not load photo information."); });
    Promise.all(kinds.map(k => api.get<Row[]>(base + k))).then(([people, places, objects, memories]) => {
      if (live) setBook({people, places, objects, memories});
    }).catch(() => { if (live) setError("Unable to load memories. Reload to try again."); });
    return () => { live = false; };
  }, [base]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!book) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const body = {
      ...Object.fromEntries([...data].map(([key,value]) => [key,value || null])),
      includeInGames: data.has("includeInGames"),
      ...(event && { peopleUuids: data.getAll("peopleUuids"), objectUuids: data.getAll("objectUuids"),
        ...(!entry && {source:"CAREGIVER"}) }),
    };
    setBusy(true);
    setError("");
    try {
      const saved = entry ? await api.put<Row>("/api/" + kind + "/" + entry.uuid, body) :
        await api.post<Row>(base + kind, body);
      setBook({...book, [kind]: [saved, ...book[kind].filter(r => r.uuid !== saved.uuid)]});
      setEntry(undefined);
      form.reset();
    } catch (err) { setError(errorMessage(err,"Check the fields and try saving again.")); }
    finally { setBusy(false); }
  }

  return <details className="card">
    <summary>Memory book</summary>
    {error && <p role="alert">{error}</p>}
    {book && <>
      <p>Save an entry, then choose Edit to add its photo. Memory Match needs two named photos. For Memory Timeline, add event photos on different dates. For Match It, link objects and places in events.</p>
      <div className="btn-row">{kinds.map((k,i) => <button className="btn" key={k} disabled={busy || kind === k}
        onClick={() => { setKind(k); setEntry(undefined); }}>{labels[i]}</button>)}</div>
      <h3>{labels[kinds.indexOf(kind)]}</h3>
      {book[kind].map(r => <p key={r.uuid}>{name(r)} · {r[field]} {r.occurredOn} {r.description}
        {editable && <button className="btn" disabled={busy} onClick={() => setEntry(r)}>Edit</button>}</p>)}
      {editable && <form key={kind + entry?.uuid} onSubmit={save} style={{display:"grid",gap:"1rem"}}>
        <label>{event ? "Event title" : "Name"} <input required name={title} defaultValue={entry?.[title]} /></label>
        <label>Type <select name={field} defaultValue={entry?.[field] || "OTHER"}>
          {options.split(" ").map(x => <option value={x} key={x}>{x.replaceAll("_"," ")}</option>)}
        </select></label>
        {entry ? <PhotoEditor path={base + "photos/" + entry.uuid} exists={photos.includes(entry.uuid)}
          onChange={exists => setPhotos(ids => [...ids.filter(id => id !== entry.uuid), ...(exists ? [entry.uuid] : [])])} />
          : <p>Save the entry, then choose Edit to add a game photo.</p>}
        {event && entry && <SongEditor path={base + "songs/" + entry.uuid} />}
        {kind === "people" && <>
          <label>Called <input name="calledAs" defaultValue={entry?.calledAs} /></label>
          <label>Relationship label <input name="relationshipLabel" defaultValue={entry?.relationshipLabel} /></label>
        </>}
        {kind === "objects" && <label>Usual location <input name="usualLocation" defaultValue={entry?.usualLocation} /></label>}
        <label>Description <textarea required={event} name="description" defaultValue={entry?.description} /></label>
        {event && <>
          <label>Date <input name="occurredOn" type="date" required defaultValue={entry?.occurredOn} /></label>
          <label>Time <select name="timeOfDay" defaultValue={entry?.timeOfDay || ""}>
            <option value="">Unknown</option><option>MORNING</option><option>AFTERNOON</option><option>EVENING</option><option>NIGHT</option>
          </select></label>
          <label>Language code <input name="languageCode" defaultValue={entry?.languageCode || "en"} required /></label>
          <label>Place <select name="placeUuid" defaultValue={entry?.place?.uuid || ""}>
            <option value="">None</option>{book.places.map(r => <option key={r.uuid} value={r.uuid}>{name(r)}</option>)}
          </select></label>
          {(["people","objects"] as const).map(k => <fieldset key={k}><legend>{k}</legend>
            {book[k].map(r => <label key={r.uuid}><input type="checkbox" name={k === "people" ? "peopleUuids" : "objectUuids"}
              value={r.uuid} defaultChecked={entry?.[k]?.some(x => x.uuid === r.uuid)} /> {name(r)}</label>)}
          </fieldset>)}
        </>}
        <label><input type="checkbox" name="includeInGames" defaultChecked={entry?.includeInGames ?? true} /> Include in games</label>
        <button className="btn btn-primary" disabled={busy}>{entry ? "Save changes" : "Add entry"}</button>
        {entry && <button type="button" className="btn" onClick={() => setEntry(undefined)}>Cancel</button>}
      </form>}
    </>}
  </details>;
}
