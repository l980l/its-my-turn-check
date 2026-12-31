// Lets a browser test reach into the running game without changing any file: the returned script, added with
// Page.addScriptToEvaluateOnNewDocument, imports the page's own modules (an import map answers with the same
// instances) and puts the picked exports on window[name]; "rules/traits.js#*" is the whole module.
//   exposeModules("__hud", { S: "core/state.js#state", moves: "rules/movement.js#refreshMoves" })
export function exposeModules(name, picks, extra = "") {
  const entries = Object.entries(picks).map(([key, pick]) => [key, ...pick.split("#")]);
  const expose = async (globalName, wanted) => {
    const found = await Promise.all(
      wanted.map(async ([key, file, exported]) => {
        const module = await import(new URL(`src/${file}`, location.href));
        if (exported === "*") return [key, module];
        if (!(exported in module)) throw new Error(`${file} does not export ${exported}`);
        return [key, module[exported]];
      }),
    );
    window[globalName] = Object.fromEntries(found);
  };
  // The address is read when the page opens: a frame that was blank first can keep its window, and this script with it.
  return `addEventListener("DOMContentLoaded", async () => {
    if (!/\\/(index\\.html)?$/.test(location.pathname)) return;
    await (${expose})(${JSON.stringify(name)}, ${JSON.stringify(entries)});
    ${extra}
  });`;
}

// Counts how often the board is drawn: every drawing starts by clearing the canvas.
export const COUNT_DRAWS = (counter) => `{
  const { pen } = await import(new URL("src/render/canvas.js", location.href)), real = pen.clearRect;
  pen.clearRect = function (...area) { if (this === pen) ${counter}++; return real.apply(this, area); };
}`;
