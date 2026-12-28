// Deals a game in the terminal and shows what can be done with it.
//
//   npm run board -- [--seed n] [--play "from>to from>to ..."] [--auto n]
//
// --play applies moves by slot index (row * 13 + column); --auto plays n moves,
// always the first legal one, reshuffling when a round is stuck.
import { parseArgs } from 'node:util';
import { newGame, reducer } from '../src/game/reducer.ts';
import { getStatus, legalMoves } from '../src/game/rules.ts';
import { formatCard, formatState } from '../src/game/text.ts';

const { values } = parseArgs({
  options: {
    seed: { type: 'string', default: '1' },
    play: { type: 'string' },
    auto: { type: 'string' }
  }
});

let state = newGame(Number(values.seed) >>> 0);

for (const move of values.play?.split(/\s+/).filter(Boolean) ?? []) {
  const [from, to] = move.split('>').map(Number) as [number, number];
  const next = reducer(state, { type: 'move', from, to });
  if (next === state) {
    console.error(`Illegal move ${move}`);
    process.exit(1);
  }
  state = next;
}

for (let i = 0; i < Number(values.auto ?? 0); i += 1) {
  const [move] = legalMoves(state.deck);
  if (move) {
    state = reducer(state, { type: 'move', ...move });
  } else if (getStatus(state) === 'roundOver') {
    state = reducer(state, { type: 'newRound' });
  } else {
    break;
  }
}

console.log(formatState(state));
console.log(`status ${getStatus(state)}`);
for (const { from, to } of legalMoves(state.deck)) {
  console.log(`  ${from}>${to}  ${formatCard(state.deck[from]!)} to row ${Math.floor(to / 13) + 1}, column ${(to % 13) + 1}`);
}
