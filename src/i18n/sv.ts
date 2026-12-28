import type { Messages } from './en';

const sv: Messages = {
  'main.title': 'Lantisen',

  'nav.newgame': 'Starta nytt spel',
  'nav.undomove': 'Ångra senaste drag',
  'nav.highscore': 'Visa topplista',
  'nav.statistics': 'Visa statistik',
  'nav.about': 'Om Lantisen',
  'nav.mute': 'Stäng av ljudet',
  'nav.unmute': 'Slå på ljudet',

  'game.highscore': 'Bäst i {month}: {name}, {score, number}',
  'game.round': 'Omgång',
  'game.roundof': '{round, number}/{rounds, number}',
  'game.score': 'Poäng',
  'game.moves': 'Drag',
  'summary.score': 'Poäng: {score, number}',
  'summary.moves': 'Drag: {moves, number}',
  'game.nextround': 'Nästa omgång',
  'game.playagain': 'Spela igen',
  'game.loading': 'Blandar korten…',
  'game.rotate': 'Vrid telefonen så blir korten större.',

  'card.label': '{value, select, 11 {knekt} 12 {dam} 13 {kung} other {{value}}} i {suit, select, h {hjärter} s {spader} d {ruter} other {klöver}}',
  'gap.label': 'Lucka, rad {row, number}, plats {column, number}',

  'modal.close': 'Stäng',

  'about.title': 'Om Lantisen',
  'about.info': 'Lantisen går ut på att lägga samtliga kort i ordning från 2 till kung med en färg på varje rad. Vilken färg som läggs på respektive rad spelar ingen roll. Tvåor kan endast läggas i en lucka längst till vänster på spelplanen. Övriga kort kan endast läggas i en lucka till höger om det kort i samma färg som kommer före i ordningen. I en lucka efter kung kan inget kort läggas.',
  'about.help': 'Dra ett kort till rätt lucka eller dubbelklicka på kortet för att automatiskt hitta rätt plats. Klicka på en lucka så blinkar det kort som kan läggas i luckan.',
  'about.contact': 'Bli fan av Lantisen på Facebook! Där har du möjlighet att framföra synpunkter eller komma i kontakt med mig. Tack för att du spelar Lantisen!',

  'highscore.title': 'Topplista',
  'highscore.empty': 'Inga poäng den här månaden än.',
  'highscore.none': 'Inga poäng än.',
  'highscore.alltime': 'Genom tiderna',
  'highscore.month': '{month}',
  'highscore.previous': 'Föregående månad',
  'highscore.next': 'Nästa månad',

  'statistics.title': 'Statistik',
  'statistics.gamesPlayed': 'Spelade spel',
  'statistics.gamesLost': 'Förlorade spel',
  'statistics.gamesWonRound': 'Vinst i omgång {round, number}',

  'roundover.title': 'Slut på omgång {round}',
  'roundover.description': 'Inga fler drag kan göras, korten blandas om...',

  'gameover.title': 'Spelet är slut!',
  'gameover.description': 'Du misslyckades att slutföra Lantisen!',

  'gamewin.title': 'Grattis!',
  'gamewin.description': 'Du har lagt samtliga kort på rätt plats och slutfört Lantisen!',
  'gamewin.highscore': 'Du kom in på topplistan! Skriv in ditt namn för att spara din poäng.',
  'gamewin.nohighscore': 'Tyvärr kom du inte in på topplistan den här gången.',
  'gamewin.placeholder': 'Ange ditt namn',
  'gamewin.submit': 'Spara poäng'
};

export default sv;
