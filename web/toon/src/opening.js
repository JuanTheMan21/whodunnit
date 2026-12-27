// The opening film, made from the case file. A case writes its own place, victim and four introductions;
// the rest is the same every day, so players learn the rules once and those lines are recorded only once.
//   node web/toon/src/opening.js case.json      prints the shots, for the voice builder

/** Lines that never change with the case live in voice/every, named by their own words. */
export const every = (text) => "every/" + text.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60);
export const MONTY = {
  hello: "Good evening. Monty Tamarind. Everybody lies once. It's only polite.",
  end: "Case closed. Now, is anybody going to finish that pie?",
};

export function shotsFor(C) {
  const names = Object.keys(C.suspects), weapons = Object.entries(C.exhibits).filter(([, x]) => x.kind === "weapon"), F = C.film;
  const own = (key, shot) => ({ ...shot, clip: key }), same = (shot) => ({ ...shot, clip: every(shot.say) });
  return [
    ...(C.set === "church" ? [own("film_place", { shot: "outside", secs: 6, say: F.place }), own("film_inside", { shot: "hall", secs: 5, say: F.inside })] : [own("film_place", { shot: "hall", secs: 7, say: `${F.place} ${F.inside}` })]),
    own("film_victim", { shot: "victim", secs: 4, say: F.victim, name: C.victim.name, job: C.victim.role }),
    ...names.map((id) => own(`film_${id}`, { shot: id, secs: 2.8, say: C.suspects[id].intro, name: C.suspects[id].name, job: C.suspects[id].job })),
    same({ shot: "dark", secs: 5, say: "Then the lights go out." }),
    same({ shot: "body", secs: 4.5, say: `And when they come back on, ${C.victim.name} does not get up.` }),
    ...weapons.map(([e, x], i) => same({ shot: "look", at: e, secs: 2, say: i === 0 ? `It could have been the ${x.word}.` : `Or the ${x.word}.` })),
    same({ shot: "you", secs: 3.5, say: "One of these four did it. Luckily, there is a detective in the building." }),
    same({ shot: "monty", secs: 4.5, say: MONTY.hello, by: "monty", name: "Monty Tamarind", job: "Detective. That's you" }),
    same({ shot: "how1", secs: 4.5, say: "Tap where you want to go. Tap a person to question them, and a gold star to search.", how: "Tap to walk, talk and search" }),
    same({ shot: "how2", secs: 9.5, say: "Say a man swears he can't swim. Then you find his swimming trophy. Put the two together, and you've caught a lie.", how: "What they said + what you found" }),
    same({ shot: "how3", secs: 6, say: "Then find the one person with no alibi who could have reached the weapon. That's your killer.", how: "No alibi + the weapon = the killer" }),
  ];
}

if (typeof process !== "undefined" && process.argv?.[1]?.replace(/\\/g, "/").endsWith("src/opening.js")) {
  const { readFileSync } = await import("node:fs");
  console.log(JSON.stringify([...shotsFor(JSON.parse(readFileSync(process.argv[2], "utf8"))), { clip: every(MONTY.end), say: MONTY.end, by: "monty" }]));
}
