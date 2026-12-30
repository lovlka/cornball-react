const en = {
  'main.title': 'The Cornball',

  'nav.newgame': 'Start new game',
  'nav.undomove': 'Undo last move',
  'nav.highscore': 'High score',
  'nav.statistics': 'Statistics',
  'nav.about': 'About',

  'game.highscore': 'Best in {month}: {name}, {score, number}',
  'game.round': 'Round',
  'game.roundof': '{round, number}/{rounds, number}',
  'game.score': 'Score',
  'game.moves': 'Moves',
  'summary.placed': 'Cards in place',
  'summary.count': '{placed, number} of {total, number}',
  'game.nextround': 'Next round',
  'game.playagain': 'Play again',
  'game.loading': 'Shuffling the cards…',
  'game.rotate': 'Turn your phone sideways for bigger cards.',

  'card.label': '{value, select, 11 {Jack} 12 {Queen} 13 {King} other {{value}}} of {suit, select, h {hearts} s {spades} d {diamonds} other {clubs}}',
  'gap.label': 'Gap, row {row, number}, position {column, number}',

  'modal.close': 'Close',

  'newgame.title': 'Start a new game?',
  'newgame.description': 'The game you are playing ends here.',
  'newgame.confirm': 'New game',
  'newgame.cancel': 'Keep playing',

  'about.title': 'About The Cornball',
  'about.goal': 'Put every suit in order from 2 to king, one suit to a row. Which suit ends up on which row does not matter.',
  'about.rules': 'A two goes in a gap in the first column. Any other card goes in the gap to the right of the card one lower in the same suit: the 8 of hearts after the 7 of hearts. Nothing fits after a king or after another gap.',
  'about.rounds': 'When no card can move, the cards that are not in place are shuffled and dealt again. You get five rounds.',
  'about.help': 'Drag a card to its gap, or double-click it and it finds the gap itself. Click a gap to see which card fits there.',
  'about.contact': 'Thank you for playing The Cornball!',

  'highscore.title': 'High scores',
  'highscore.empty': 'No scores yet this month.',
  'highscore.none': 'No scores yet.',
  'highscore.unavailable': 'The high scores can\'t be loaded. Check your connection and try again.',
  'highscore.alltime': 'All time',
  'highscore.month': '{month}',
  'highscore.previous': 'Previous month',
  'highscore.next': 'Next month',

  'statistics.title': 'Statistics',
  'statistics.empty': 'No finished games yet.',
  'statistics.unavailable': 'The statistics can\'t be loaded. Check your connection and try again.',
  'statistics.gamesPlayed': 'Games played',
  'statistics.gamesLost': 'Games lost',
  'statistics.gamesWonRound': 'Win in round {round, number}',

  'roundover.title': 'End of round {round}',
  'roundover.description': 'No card can move. The cards that are not in place are shuffled and dealt again.',

  'gameover.title': 'Game over',
  'gameover.description': 'No card can move, and that was the last round.',

  'gamewin.title': 'Congratulations!',
  'gamewin.description': 'You put all cards in the right place and finished The Cornball!',
  'gamewin.highscore': 'You made it to the high score list! Enter your name to send your score.',
  'gamewin.unavailable': 'The high score list can\'t be reached right now. Enter your name, and your score is sent when you are back online.',
  'gamewin.nohighscore': 'Unfortunately you did not get a high score this time.',
  'gamewin.placeholder': 'Enter your name',
  'gamewin.submit': 'Save score'
};

export type MessageId = keyof typeof en;
export type Messages = Record<MessageId, string>;

export default en;
