import type { Messages } from './en';

const sv: Messages = {
  'main.title': 'Lantisen',

  'nav.newgame': 'Starta nytt spel',
  'nav.undomove': 'Ångra senaste drag',
  'nav.highscore': 'Visa topplista',
  'nav.statistics': 'Visa statistik',
  'nav.about': 'Om Lantisen',

  'game.highscore': 'Bäst i {month}: {name}, {score, number}',
  'game.round': 'Omgång',
  'game.roundof': '{round, number}/{rounds, number}',
  'game.score': 'Poäng',
  'game.moves': 'Drag',
  'summary.placed': 'Kort på plats',
  'summary.count': '{placed, number} av {total, number}',
  'game.nextround': 'Nästa omgång',
  'game.playagain': 'Spela igen',
  'game.loading': 'Blandar korten…',
  'game.rotate': 'Vrid telefonen så blir korten större.',

  'card.label': '{value, select, 11 {knekt} 12 {dam} 13 {kung} other {{value}}} i {suit, select, h {hjärter} s {spader} d {ruter} other {klöver}}',
  'gap.label': 'Lucka, rad {row, number}, plats {column, number}',

  'modal.close': 'Stäng',

  'newgame.title': 'Starta ett nytt spel?',
  'newgame.description': 'Spelet du håller på med avslutas.',
  'newgame.confirm': 'Nytt spel',
  'newgame.cancel': 'Spela vidare',

  'about.title': 'Om Lantisen',
  'about.goal': 'Lägg varje färg i ordning från 2 till kung, en färg per rad. Vilken färg som hamnar på vilken rad spelar ingen roll.',
  'about.rules': 'En tvåa läggs i en lucka i första kolumnen. Alla andra kort läggs i luckan till höger om kortet närmast under i samma färg: hjärter 8 efter hjärter 7. Efter en kung eller en annan lucka passar inget.',
  'about.rounds': 'När inget kort går att flytta blandas de kort som inte ligger rätt och delas ut igen. Du har fem omgångar.',
  'about.help': 'Dra ett kort till sin lucka, eller dubbelklicka på det så hittar det dit själv. Klicka på en lucka för att se vilket kort som passar där.',
  'about.contact': 'Tack för att du spelar Lantisen!',

  'highscore.title': 'Topplista',
  'highscore.empty': 'Inga poäng den här månaden än.',
  'highscore.none': 'Inga poäng än.',
  'highscore.unavailable': 'Topplistan går inte att hämta. Kontrollera din uppkoppling och försök igen.',
  'highscore.alltime': 'Genom tiderna',
  'highscore.month': '{month}',
  'highscore.previous': 'Föregående månad',
  'highscore.next': 'Nästa månad',

  'statistics.title': 'Statistik',
  'statistics.empty': 'Inga avslutade spel än.',
  'statistics.unavailable': 'Statistiken går inte att hämta. Kontrollera din uppkoppling och försök igen.',
  'statistics.gamesPlayed': 'Spelade spel',
  'statistics.gamesLost': 'Förlorade spel',
  'statistics.gamesWonRound': 'Vinst i omgång {round, number}',

  'roundover.title': 'Slut på omgång {round}',
  'roundover.description': 'Inget kort går att flytta. De kort som inte ligger rätt blandas och delas ut igen.',

  'gameover.title': 'Spelet är slut!',
  'gameover.description': 'Inget kort går att flytta, och det var sista omgången.',

  'gamewin.title': 'Grattis!',
  'gamewin.description': 'Du har lagt samtliga kort på rätt plats och slutfört Lantisen!',
  'gamewin.highscore': 'Du kom in på topplistan! Skriv in ditt namn för att spara din poäng.',
  'gamewin.unavailable': 'Topplistan går inte att nå just nu. Skriv in ditt namn, så skickas din poäng när du är uppkopplad igen.',
  'gamewin.nohighscore': 'Tyvärr kom du inte in på topplistan den här gången.',
  'gamewin.placeholder': 'Ange ditt namn',
  'gamewin.submit': 'Spara poäng'
};

export default sv;
