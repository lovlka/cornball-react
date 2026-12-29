import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backend } from '../backend';
import { GameProvider } from '../game/context';
import { boards, gameFrom } from '../game/fixtures';
import { createGameStore } from '../game/store';
import en from '../i18n/en';
import { App } from './app';

vi.mock('./deck-images', () => ({ images: {}, preloadImages: () => Promise.resolve() }));

async function setup(board: string, round = 1) {
  const store = createGameStore({}, 1);
  store.load(gameFrom(board, { round }));
  // Components that read a promise with `use` only resume inside an awaited act,
  // which is why every interaction below is wrapped in one as well.
  // eslint-disable-next-line @typescript-eslint/require-await
  await act(async () => {
    render(
      <IntlProvider locale="en" messages={en}>
        <GameProvider store={store}>
          <App />
        </GameProvider>
      </IntlProvider>
    );
  });
  await screen.findByRole('button', { name: 'King of clubs' });
  return { store, user: userEvent.setup() };
}

describe('playing', () => {
  it('moves a card to its gap on double-click', async () => {
    const { store, user } = await setup(boards.oneMoveFromStuck);
    expect(screen.getByRole('button', { name: 'Undo last move' })).toBeDisabled();
    await act(() => user.dblClick(screen.getByRole('button', { name: '3 of hearts' })));
    expect(store.getState().deck[1]!.id).toBe('h3');
    expect(store.getState().moves).toBe(1);
  });

  it('does nothing on a single click, and moves on Enter', async () => {
    const { store, user } = await setup(boards.oneMoveFromStuck);
    const card = screen.getByRole('button', { name: '3 of hearts' });
    await act(() => user.click(card));
    expect(store.getState().moves).toBe(0);

    card.focus();
    await act(() => user.keyboard('{Enter}'));
    expect(store.getState().moves).toBe(1);
  });

  it('flags a card that has nowhere to go', async () => {
    const { store, user } = await setup(boards.oneMoveFromStuck);
    const card = screen.getByRole('button', { name: '4 of hearts' });
    await act(() => user.dblClick(card));
    expect(card).toHaveClass('error');
    expect(store.getState().moves).toBe(0);
  });

  it('points out the card that fits a clicked gap', async () => {
    const { user } = await setup(boards.oneMoveFromStuck);
    await act(() => user.click(screen.getByRole('button', { name: 'Gap, row 1, position 2' })));
    expect(screen.getByRole('button', { name: '3 of hearts' })).toHaveClass('hint');
    expect(screen.getByRole('button', { name: 'Gap, row 1, position 2' })).toHaveClass('hint');

    const locked = screen.getByRole('button', { name: 'Gap, row 2, position 13' });
    expect(locked).toHaveClass('locked');
    expect(screen.getByRole('button', { name: 'Gap, row 1, position 2' })).not.toHaveClass('locked');
    await act(() => user.click(locked));
    expect(locked).toHaveClass('error');
  });

  it('asks before a game that is under way is thrown away', async () => {
    const { store, user } = await setup(boards.open);
    await act(() => user.dblClick(screen.getByRole('button', { name: '3 of spades' })));
    await act(() => user.click(screen.getByRole('button', { name: 'Start new game' })));
    const dialog = screen.getByRole('dialog', { name: 'Start a new game?' });
    await act(() => user.click(within(dialog).getByRole('button', { name: 'Keep playing' })));
    expect(store.getState().moves).toBe(1);

    await act(() => user.click(screen.getByRole('button', { name: 'Start new game' })));
    await act(() => user.click(screen.getByRole('button', { name: 'New game' })));
    expect(store.getState().moves).toBe(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Nothing to lose before the first move: no question.
    await act(() => user.click(screen.getByRole('button', { name: 'Start new game' })));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('undoes the last move', async () => {
    const { store, user } = await setup(boards.open);
    await act(() => user.dblClick(screen.getByRole('button', { name: '3 of spades' })));
    expect(store.getState().deck[14]!.id).toBe('s3');
    await act(() => user.click(screen.getByRole('button', { name: 'Undo last move' })));
    expect(store.getState().deck[25]!.id).toBe('s3');
    expect(within(screen.getByRole('navigation')).getByText('2')).toBeInTheDocument();
  });
});

describe('end of a round', () => {
  it('reshuffles into the next round', async () => {
    const { store, user } = await setup(boards.oneMoveFromStuck);
    await act(() => user.dblClick(screen.getByRole('button', { name: '3 of hearts' })));

    const dialog = await screen.findByRole('dialog', { name: 'End of round 1' });
    expect(within(dialog).getByRole('button', { name: 'Next round' })).toHaveFocus();
    expect(within(dialog).getByText('46 of 48')).toBeInTheDocument();
    await act(() => user.click(within(dialog).getByRole('button', { name: 'Next round' })));
    expect(store.getState().round).toBe(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ends the game after the last round', async () => {
    const { store, user } = await setup(boards.oneMoveFromStuck, 5);
    await act(() => user.dblClick(screen.getByRole('button', { name: '3 of hearts' })));

    const dialog = await screen.findByRole('dialog', { name: 'Game over' });
    await act(() => user.click(within(dialog).getByRole('button', { name: 'Play again' })));
    expect(store.getState().round).toBe(1);
    expect(store.getState().moves).toBe(0);
  });
});

describe('winning', () => {
  it('saves the score under the name given and shows it as the best of the month', async () => {
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.dblClick(screen.getByRole('button', { name: 'King of clubs' })));

    const dialog = await screen.findByRole('dialog', { name: 'Congratulations!' });
    expect(within(dialog).getByText('6,795')).toBeInTheDocument();
    const name = await within(dialog).findByRole('textbox', { name: 'Enter your name' });
    await act(() => user.type(name, 'Hat{Enter}'));

    expect(await screen.findByText(/Best in \w+: Hat, 6,795/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks for no name when the score does not make the list', async () => {
    for (let i = 0; i < 10; i += 1) {
      await backend.saveHighScore('Better', 9999);
    }
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.dblClick(screen.getByRole('button', { name: 'King of clubs' })));

    const dialog = await screen.findByRole('dialog', { name: 'Congratulations!' });
    expect(await within(dialog).findByText(/did not get a high score/)).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('without a connection', () => {
  const offline = () => Promise.reject(new Error('offline'));
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('takes the name for the score although the list cannot be reached', async () => {
    vi.spyOn(backend, 'highScores').mockImplementation(offline);
    const save = vi.spyOn(backend, 'saveHighScore').mockResolvedValue(false);
    const { store, user } = await setup(boards.oneMoveFromWin);
    await act(() => user.dblClick(screen.getByRole('button', { name: 'King of clubs' })));

    const dialog = await screen.findByRole('dialog', { name: 'Congratulations!' });
    expect(await within(dialog).findByText(/sent when you are back online/)).toBeInTheDocument();
    await act(() => user.type(within(dialog).getByRole('textbox', { name: 'Enter your name' }), 'Hat{Enter}'));
    expect(save).toHaveBeenCalledWith('Hat', 6795);
    expect(store.getState().moves).toBe(0);
  });

  it('says that the high scores and the statistics cannot be loaded', async () => {
    vi.spyOn(backend, 'highScores').mockImplementation(offline);
    vi.spyOn(backend, 'allTimeHigh').mockImplementation(offline);
    vi.spyOn(backend, 'statistics').mockImplementation(offline);
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.click(screen.getByRole('button', { name: 'High score' })));
    const scores = await screen.findByRole('dialog', { name: 'High scores' });
    expect(await within(scores).findByText(/can't be loaded/)).toBeInTheDocument();
    expect(within(scores).queryByText(/No scores yet/)).not.toBeInTheDocument();
    await act(() => user.click(within(scores).getByRole('button', { name: 'Close' })));

    await act(() => user.click(screen.getByRole('button', { name: 'Statistics' })));
    const statistics = await screen.findByRole('dialog', { name: 'Statistics' });
    expect(await within(statistics).findByText(/can't be loaded/)).toBeInTheDocument();
  });

  it('sends what is waiting when the connection is back', async () => {
    await setup(boards.oneMoveFromWin);
    const send = vi.spyOn(backend, 'sendWaiting');
    // eslint-disable-next-line @typescript-eslint/require-await
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe('dialogs', () => {
  it('lists the high scores and steps back a month', async () => {
    await backend.saveHighScore('Hat', 1234);
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.click(screen.getByRole('button', { name: 'High score' })));

    const dialog = await screen.findByRole('dialog', { name: 'High scores' });
    expect(await within(dialog).findAllByText('Hat')).toHaveLength(2);
    expect(within(dialog).getByRole('button', { name: 'Next month' })).toBeDisabled();

    await act(() => user.click(within(dialog).getByRole('button', { name: 'Previous month' })));
    await waitFor(() => expect(within(dialog).getAllByText('Hat')).toHaveLength(1));
    expect(within(dialog).getByRole('button', { name: 'Next month' })).toBeEnabled();
  });

  it('shows the share of games lost and won', async () => {
    await backend.increment('gamesStarted');
    await backend.increment('gamesLost');
    await backend.increment('gamesLost');
    await backend.increment('gamesLost');
    await backend.increment('gamesWonRound2');
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.click(screen.getByRole('button', { name: 'Statistics' })));

    const dialog = await screen.findByRole('dialog', { name: 'Statistics' });
    const rows = (await within(dialog).findAllByRole('row')).map((row) => row.textContent);
    expect(rows).toEqual(['Games played4', 'Games lost375.00%', 'Win in round 2125.00%']);
  });

  it('closes the rules again', async () => {
    const { user } = await setup(boards.oneMoveFromWin);
    await act(() => user.click(screen.getByRole('button', { name: 'About' })));
    const dialog = await screen.findByRole('dialog', { name: 'About The Cornball' });
    await act(() => user.click(within(dialog).getByRole('button', { name: 'Close' })));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
