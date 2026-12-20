/* The three difficulty levels and their names (games/README.md 4.8), one list for the engine and the app (js/games.js).
   Imported by the app's bridge, so it is precached (tools/bump.py): keep it tiny and free of imports. */
export const LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard']];
export const levelName=d=>(LEVELS.find(x=>x[0]===d)||LEVELS[1])[1];
