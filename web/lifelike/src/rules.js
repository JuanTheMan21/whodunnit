// Pure game rules for the test piece. No 3D, no DOM: test/rules.test.mjs runs this in Node.

export function createGame(slice) {
  const game = {
    heard: [], // statement ids, in the order they were asked
    found: [], // exhibit ids whose clue has been seen
    tried: [], // "statement|exhibit" pairs already used
    strikes: 0,
    status: "open", // open | solved | closed

    ask(id) {
      if (slice.statements[id] && !game.heard.includes(id)) game.heard.push(id);
      return slice.statements[id];
    },

    find(id) {
      if (!slice.exhibits[id] || game.found.includes(id)) return false;
      game.found.push(id);
      return true;
    },

    canConfront: () => game.status === "open" && game.heard.length > 0 && game.found.length > 0,

    /** Returns "break", "miss", "closed", "repeat" (no strike) or "invalid". */
    confront(statement, exhibit) {
      if (!game.canConfront() || !game.heard.includes(statement) || !game.found.includes(exhibit)) return "invalid";
      const pair = `${statement}|${exhibit}`;
      if (game.tried.includes(pair)) return "repeat";
      game.tried.push(pair);
      if (statement === slice.break.statement && exhibit === slice.break.exhibit) {
        game.status = "solved";
        return "break";
      }
      game.strikes += 1;
      if (game.strikes >= slice.strikes) {
        game.status = "closed";
        return "closed";
      }
      return "miss";
    },
  };
  return game;
}
