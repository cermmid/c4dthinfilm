import dresiarz from './dresiarz.js';
import metal from './metal.js';

// Roster slots; locked entries show on the select screen as "WKRÓTCE".
export const ROSTER = [
  { def: dresiarz, locked: false },
  { def: metal, locked: false },
  { def: null, locked: true, teaser: 'SKIN' },
  { def: null, locked: true, teaser: 'SKEJT' },
];

export const PLAYABLE = ROSTER.filter((r) => !r.locked).map((r) => r.def);
