/* Natton's Lab — the atoms on the tray, and points per level.
   The molecules themselves (recipes, clues, answers) live on the server in lib/molecules.js,
   so nobody can read the answers here. NL.MOLECULES fills up as molecules are built or hinted,
   for the pictures on the shelf, the celebration and the end screen. */
window.NL = window.NL || {};

NL.ATOMS = [
  { e: 'H',  name: 'Hydrogen', key: '1' },
  { e: 'O',  name: 'Oxygen',   key: '2' },
  { e: 'C',  name: 'Carbon',   key: '3' },
  { e: 'N',  name: 'Nitrogen', key: '4' },
  { e: 'Na', name: 'Sodium',   key: '5' },
  { e: 'Cl', name: 'Chlorine', key: '6' }
];

NL.LEVEL_POINTS = { 1: 100, 2: 200, 3: 300, 4: 500 };

NL.MOLECULES = [];
