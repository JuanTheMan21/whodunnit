// Accounts, and the anonymous counts. Nothing here may ever stop somebody playing: every call can fail quietly, and
// the sign-in library is only fetched when a player signs in or already has.
import { SUPABASE } from "./config.js";

export const online = Boolean(SUPABASE.key);
const LIBRARY = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm";
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const home = () => location.origin + location.pathname;

let client = null, user = null;
const lib = () => (client ??= import(LIBRARY).then(({ createClient }) => createClient(SUPABASE.url, SUPABASE.key, { auth: { flowType: "pkce" } })).catch((e) => { client = null; throw e; }));
const known = () => { try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch { return false; } };
const returning = () => new URLSearchParams(location.search).has("code");
const shape = (u) => (u ? { email: u.email ?? "" } : null);

/** Who is signed in, if anybody. `changed` is called again whenever that changes. */
export async function start(changed) {
  if (!online || !(known() || returning())) return null;
  const c = await lib(), { data } = await c.auth.getSession(); // this also finishes a sign-in that is coming back
  if (returning()) history.replaceState(null, "", home());
  user = data.session?.user ?? null;
  c.auth.onAuthStateChange((_, s) => { const was = user?.id; user = s?.user ?? null; if (user?.id !== was) setTimeout(() => changed(shape(user)), 0); });
  return shape(user);
}
/** Whether Supabase has Google switched on, so the button never leads to an error page. */
export async function hasGoogle() {
  try { const r = await fetch(`${SUPABASE.url}/auth/v1/settings`, { headers: { apikey: SUPABASE.key } }); return r.ok && Boolean((await r.json()).external?.google); } catch { return false; }
}
export async function signInGoogle() {
  const { error } = await (await lib()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: home() } });
  if (error) throw error;
}
export async function signInEmail(email) {
  const { error } = await (await lib()).auth.signInWithOtp({ email, options: { emailRedirectTo: home() } });
  if (error) throw error;
}
export async function signOut() { await (await lib()).auth.signOut(); user = null; }
export async function forget() {
  const c = await lib(), { error } = await c.rpc("forget_me");
  if (error) throw error;
  await c.auth.signOut({ scope: "local" }); user = null;
}

/** Send what this device has, get back everything the account has. */
export async function sync(mine) {
  const c = await lib(), rows = mine.map((r) => ({ case_id: r.id, day: r.day ?? null, secs: Math.max(1, Math.round(r.secs)), lost: r.lost, solved_at: new Date(r.at).toISOString() }));
  if (rows.length) { const { error } = await c.from("results").upsert(rows, { onConflict: "user_id,case_id", ignoreDuplicates: true }); if (error) throw error; }
  const { data, error } = await c.from("results").select("case_id, day, secs, lost, solved_at");
  if (error) throw error;
  return data.map((r) => ({ id: r.case_id, day: r.day, secs: r.secs, lost: r.lost, at: Date.parse(r.solved_at) }));
}

/** A random number that stands for this device. It is tied to no name. */
function device() { let d = keep.get("whodunit-device"); if (!d) { d = crypto.randomUUID(); keep.set("whodunit-device", d); } return d; }
/** Only real players are counted: not a developer's own computer, nor the robots that test the game there. */
const counted = online && !["localhost", "127.0.0.1"].includes(location.hostname);
async function call(name, body) {
  if (!counted) return null;
  try {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${name}`, { method: "POST", keepalive: true, headers: { apikey: SUPABASE.key, "content-type": "application/json" }, body: JSON.stringify({ device: device(), ...body }) });
    return r.ok ? await r.json().catch(() => null) : null;
  } catch { return null; }
}
export const note = (step) => call("note", { step });
export const finish = (r) => call("finish", { case_id: r.id, secs: Math.max(1, Math.round(r.secs)), lost: r.lost });
