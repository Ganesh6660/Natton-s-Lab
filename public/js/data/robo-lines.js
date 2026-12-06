/* Natton's Lab — everything Robo says. Pre-written, no internet needed.
   {name} = molecule name, {player} = player name. A list = Robo picks one at random. */
window.NL = window.NL || {};

NL.LINES = {
  greet: "Hi! I'm <b>Robo</b>, your lab buddy. Let's build molecules <b>together!</b>",
  ready: ['Ready, scientist? Here we go!', "Let's do science!"],
  cheer: ['WOW! We made <b>{name}!</b> High five!', 'Yes! <b>{name}</b> done! You\'re a natural!', 'Beep boop! Perfect <b>{name}!</b>',
          'Amazing teamwork! <b>{name}!</b>', 'We did it! <b>{name}</b> is ready!'],
  streak: { 3: '3 in a row! We\'re on fire!', 5: '5 in a row! Super scientist!', 7: '7 in a row! Is this a record?!', 10: '10 in a row! You\'re a legend!' },
  wrongStart: ['Ooh, so close!', 'Almost!', 'Hmm, not quite!', 'Bzzt! My sensors say: nearly!'],
  wrongEnd: ["Let's fix it!", 'Try again!', 'We can do it!'],
  hint1: 'Hmm… to make <b>{name}</b> we need {list} atoms.',
  hint1Pro: 'Psst… it\'s <b>{name}</b>, {formula}! That\'s {list} atoms.',
  wrongPro: ['Not quite! It has <b>{n} atoms</b>. Think again!', 'Hmm, not that one. Our molecule has <b>{n} atoms</b>!'],
  wrongProCount: ['Right number of atoms, wrong mix! Think again!', 'So close! The count is right, but swap something!'],
  hint2: 'Psst… add {a} <b>{atom}</b>!',
  hint2Extra: 'Psst… take out the extra <b>{atom}</b>. Tap it in the flask!',
  hint2Mix: 'That looks right! Press <b>MIX!</b>',
  empty: ["Let's add some atoms first!", 'The flask is empty! Tap an atom.'],
  full: 'The flask is full! Press <b>MIX</b> or take one out.',
  skip: ['No problem! Let\'s try this one.', 'New mission! You can do it!'],
  last10: '10 seconds! Quick quick!',
  turbo: '<b>TURBO TIME!</b> Double points, go go go!',
  record: '<b>NEW RECORD!</b> We beat the champ!',
  missionPro: 'Can you work out what this is?',
  end: { 1: 'Great try, scientist! Let\'s play again!', 2: 'We make a <b>great team!</b>', 3: "You're a <b>super scientist!</b> Best team ever!" },
  praise: { 1: 'Great start, scientist!', 2: 'We make a great team!', 3: 'Super scientist duo!' },
  board: 'Great job, <b>{player}</b>! Play again? I\'m ready!',
  boardIdle: 'Who wants to build molecules with me?',
  boardEmpty: 'Be the first scientist on the board!',
  boardLoading: 'Fetching the leaderboard…',
  net: 'Hmm, the lab Wi-Fi is wobbly… trying again!',
  tooFast: 'Whoa, super speedy! Let\'s try that once more.',
  lost: "Oops! I lost the connection to the lab. Let's try again!",
  busy: 'Lots of scientists are playing right now! Try again in a minute.',
  saveFail: "Hmm, I couldn't save that. Tap <b>Save</b> to try again!"
};

NL.pick = list => Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list;
NL.fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m));
