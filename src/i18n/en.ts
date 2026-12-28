const en = {
  'main.title': 'The Cornball',

  'nav.newgame': 'Start new game',
  'nav.undomove': 'Undo last move',
  'nav.highscore': 'High score',
  'nav.statistics': 'Statistics',
  'nav.about': 'About',
  'nav.mute': 'Turn sound off',
  'nav.unmute': 'Turn sound on',

  'game.highscore': 'Best in {month}: {name}, {score, number}',
  'game.round': 'Round',
  'game.roundof': '{round, number}/{rounds, number}',
  'game.score': 'Score',
  'game.moves': 'Moves',
  'summary.score': 'Score: {score, number}',
  'summary.moves': 'Moves: {moves, number}',
  'game.nextround': 'Next round',
  'game.playagain': 'Play again',
  'game.loading': 'Shuffling the cards…',
  'game.rotate': 'Turn your phone sideways for bigger cards.',

  'card.label': '{value, select, 11 {Jack} 12 {Queen} 13 {King} other {{value}}} of {suit, select, h {hearts} s {spades} d {diamonds} other {clubs}}',
  'gap.label': 'Gap, row {row, number}, position {column, number}',

  'modal.close': 'Close',

  'about.title': 'About The Cornball',
  'about.info': 'The goal of The Cornball is to put all the cards in order from 2 to king with one color on each line. What color is put on each line does not matter. Twos can only be put in a gap on the far left on the board. Other cards can only be put in a gap to the right of the card in the same color that is right before in order. No card can be put in a gap after the king.',
  'about.help': 'Drag a card to the right gap or double-click the card to automatically find the right place. Click on a gap and the right card for that gap will flash.',
  'about.contact': 'Become a fan of The Cornball on Facebook! There you have the opportunity to make comments or get in touch with me. Thank you for playing The Cornball!',

  'highscore.title': 'High scores',
  'highscore.empty': 'No scores yet this month.',
  'highscore.none': 'No scores yet.',
  'highscore.alltime': 'All time',
  'highscore.month': '{month}',
  'highscore.previous': 'Previous month',
  'highscore.next': 'Next month',

  'statistics.title': 'Statistics',
  'statistics.gamesPlayed': 'Games played',
  'statistics.gamesLost': 'Games lost',
  'statistics.gamesWonRound': 'Win in round {round, number}',

  'roundover.title': 'End of round {round}',
  'roundover.description': 'No more moves can be done, the cards are being reshuffled...',

  'gameover.title': 'Game over',
  'gameover.description': 'You failed to complete The Cornball!',

  'gamewin.title': 'Congratulations!',
  'gamewin.description': 'You put all cards in the right place and finished The Cornball!',
  'gamewin.highscore': 'You made it to the high score list! Enter your name to send your score.',
  'gamewin.nohighscore': 'Unfortunately you did not get a high score this time.',
  'gamewin.placeholder': 'Enter your name',
  'gamewin.submit': 'Save score'
};

export type MessageId = keyof typeof en;
export type Messages = Record<MessageId, string>;

export default en;
