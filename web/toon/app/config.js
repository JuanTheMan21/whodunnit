// Where accounts live. The key here is Supabase's *publishable* key, made to be seen by everybody: the security rules in
// supabase/migrations decide what it can touch. Never put a secret or service_role key in this file.
// With no key the app still works in full; it just keeps everything on the player's own device.
export const SUPABASE = {
  url: "https://cymaaxxdsftxtvplbaef.supabase.co",
  key: "sb_publishable_y70QjlsmjzHfKEHLCN9CHg_BwdIb8GV",
  google: false, // true once Google is switched on in Supabase under Authentication, Sign In / Providers
};
/** The address players share. Empty means wherever the game is being played from. */
export const SITE = "";
