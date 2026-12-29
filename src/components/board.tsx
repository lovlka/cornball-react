import { DndContext, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from '@dnd-kit/core';
import clsx from 'clsx';
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useGame, useGameStore } from '../game/context';
import { COLUMNS, findCards, getStatus, isCorrectGap, isGap, isLockedGap } from '../game/rules';
import type { Card, GameState } from '../game/types';
import { confetti, sparks, still, useFinishedRow } from './celebrate';
import { images, preloadImages } from './deck-images';
import { FINALE_CARD_MS, FINALE_ROW_MS, FINALE_WAVE_MS, ROW_DONE_MS } from './finale';
import { Loader } from './loader';
import { useFlip, type Release } from './use-flip';

type Flash = 'hint' | 'error';

const FLASH_MS = 1000;
const DOUBLE_CLICK_MS = 400;

interface SlotData {
  index: number;
  /** For a gap: whether the card being dragged may be dropped here. */
  target?: boolean;
}

/**
 * The card counts as over a gap as soon as they overlap; failing that, the gap
 * under the pointer. Gaps the card fits win over the others, so a drop between
 * two neighbouring gaps lands in the right one.
 */
const detectCollision: CollisionDetection = (args) => {
  const fitting = args.droppableContainers.filter((container) => (container.data.current as SlotData | undefined)?.target);
  for (const droppableContainers of [fitting, args.droppableContainers]) {
    for (const detect of [rectIntersection, pointerWithin]) {
      const collisions = detect({ ...args, droppableContainers });
      if (collisions.length > 0) {
        return collisions;
      }
    }
  }
  return [];
};

const GLINT = [
  { boxShadow: '0 0 0 0 rgb(246 201 127 / 0%)' },
  { boxShadow: '0 0 0 0.22rem rgb(246 201 127 / 90%), 0 0 1.2rem 0.3rem rgb(246 201 127 / 45%)', offset: 0.3 },
  { boxShadow: '0 0 0 0.5rem rgb(246 201 127 / 0%)' }
];

/**
 * Marks the moment a card comes home: a glint of straw, running along the row when several
 * land at once, and then the tint of a placed card. Started from here and not from the style
 * sheet, because a CSS animation starts over whenever React moves the element to reorder the
 * board, and placed cards would glint at moves that have nothing to do with them.
 */
function useHomecoming(node: RefObject<HTMLElement | null>, placed: boolean, column: number) {
  const was = useRef(placed);
  useEffect(() => {
    const element = node.current;
    if (element && placed && !was.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const delay = column * 40 + 250;
      element.animate(GLINT, { pseudoElement: '::before', duration: 600, delay, easing: 'ease-out', fill: 'backwards' });
      element.animate([{ opacity: 0 }, { opacity: 1 }], { pseudoElement: '::after', duration: 500, delay: delay + 200, easing: 'ease-out', fill: 'backwards' });
    }
    was.current = placed;
  }, [node, placed, column]);
}

/** The end of a won game: each finished row lights up from the two to the king. */
function useFinale(board: RefObject<HTMLElement | null>, won: boolean) {
  useEffect(() => {
    const container = board.current;
    if (!won || !container || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    Array.from(container.children).forEach((element, index) => {
      const delay = Math.floor(index / COLUMNS) * FINALE_ROW_MS + (index % COLUMNS) * FINALE_CARD_MS;
      element.animate(GLINT, { pseudoElement: '::before', duration: 600, delay, easing: 'ease-out', fill: 'backwards' });
    });
    confetti(FINALE_WAVE_MS);
  }, [board, won]);
}

/**
 * A finished row, the two to the king: the glint runs along the row up to the king, which
 * glints for coming home (see useHomecoming) and throws sparks. The last row of a won game
 * is left to the finale.
 */
function useRowDone(board: RefObject<HTMLElement | null>, game: GameState, won: boolean) {
  useFinishedRow(game, (row) => {
    const container = board.current;
    if (won || !container || still()) {
      return;
    }
    const cards = Array.from(container.children).slice(row * COLUMNS, row * COLUMNS + COLUMNS - 1);
    cards.slice(0, -1).forEach((element, column) => {
      element.animate(GLINT, { pseudoElement: '::before', duration: 600, delay: 250 + column * 40, easing: 'ease-out', fill: 'backwards' });
    });
    // The king is still on its way, so its place is worked out from the two cards before it.
    const queen = cards.at(-2)!.getBoundingClientRect();
    const jack = cards.at(-3)!.getBoundingClientRect();
    sparks(queen.left * 2 - jack.left + queen.width / 2, queen.top + queen.height / 2, ROW_DONE_MS);
  });
}

interface CardProps {
  card: Card;
  index: number;
  flash?: Flash;
  onClick: (index: number, keyboard: boolean) => void;
}

function CardSlot({ card, index, flash, onClick }: CardProps) {
  const intl = useIntl();
  const { setNodeRef, listeners, transform, isDragging, node } = useDraggable({ id: card.id, data: { index } satisfies SlotData });
  const placed = card.roundPlaced !== null;
  useHomecoming(node, placed, index % COLUMNS);
  // Only this offset may transform the button while it is held; the lift is on the image (see deck.css).

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={clsx('card', { dragging: isDragging, placed }, flash)}
      style={{ '--column': index % COLUMNS, 'transform': transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined } as CSSProperties}
      data-card={card.id}
      aria-label={intl.formatMessage({ id: 'card.label' }, { value: card.value, suit: card.suit })}
      onClick={(event) => onClick(index, event.detail === 0)}
      {...listeners}
    >
      <img src={images[card.id]} alt="" draggable={false} />
      <span className="back" />
    </button>
  );
}

interface GapProps {
  card: Card;
  index: number;
  target: boolean;
  /** Nothing can ever be put here as the board stands: it is behind a king or another gap. */
  locked: boolean;
  flash?: Flash;
  onClick: (index: number) => void;
}

function GapSlot({ card, index, target, locked, flash, onClick }: GapProps) {
  const intl = useIntl();
  const { setNodeRef, isOver } = useDroppable({ id: card.id, data: { index, target } satisfies SlotData });

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={clsx('gap', { highlight: isOver, target, locked }, flash)}
      data-gap={index}
      aria-label={intl.formatMessage({ id: 'gap.label' }, { row: Math.floor(index / COLUMNS) + 1, column: (index % COLUMNS) + 1 })}
      onClick={() => onClick(index)}
    />
  );
}

export function Board() {
  const intl = useIntl();
  const store = useGameStore();
  const game = useGame();
  const { deck } = game;
  const won = getStatus(game) === 'won';
  const board = useRef<HTMLElement>(null);

  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void preloadImages().then(() => setLoading(false));
  }, []);

  // Short-lived feedback, by card id: a card that fits the clicked gap, or a move that is not allowed.
  const [flashes, setFlashes] = useState<Record<string, Flash>>({});
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const flash = (indexes: number[], kind: Flash) => {
    const ids = indexes.map((index) => deck[index]!.id);
    setFlashes((current) => ({ ...current, ...Object.fromEntries(ids.map((id) => [id, kind])) }));
    ids.forEach((id) => {
      clearTimeout(timers.current.get(id));
      timers.current.set(id, window.setTimeout(() => {
        setFlashes((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)));
      }, FLASH_MS));
    });
  };

  const autoMove = (index: number) => {
    if (!store.autoMove(index)) {
      flash([index], 'error');
    }
  };

  // A drag only starts after a few pixels of movement, so clicks arrive here untouched.
  const lastClick = useRef({ id: '', time: 0 });
  const onCardClick = (index: number, keyboard: boolean) => {
    const { id } = deck[index]!;
    const now = performance.now();
    const double = lastClick.current.id === id && now - lastClick.current.time < DOUBLE_CLICK_MS;
    lastClick.current = double ? { id: '', time: 0 } : { id, time: now };
    if (keyboard || double) {
      autoMove(index);
    }
  };

  const onGapClick = (index: number) => {
    const cards = findCards(deck, index);
    if (cards.length > 0) {
      // The gap answers too, so the eye connects the card with the place it was asked about.
      flash([...cards, index], 'hint');
    } else {
      flash([index], 'error');
    }
  };

  const [dragging, setDragging] = useState<string | null>(null);
  const release = useRef<Release | null>(null);
  const dragged = deck.find((card) => card.id === dragging);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const rect = active.rect.current.translated;
    if (rect) {
      release.current = { id: String(active.id), left: rect.left, top: rect.top };
    }
    setDragging(null);
    if (over) {
      const from = (active.data.current as SlotData).index;
      const to = (over.data.current as SlotData).index;
      if (!store.move(from, to)) {
        flash([to], 'error');
      }
    }
  };

  useFlip(board, deck, release, !loading, dragging);
  useFinale(board, won);
  useRowDone(board, game, won);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  return (
    <div id="game">
      {loading && <Loader label={intl.formatMessage({ id: 'game.loading' })} />}
      <DndContext
        sensors={sensors}
        collisionDetection={detectCollision}
        autoScroll={false}
        onDragStart={({ active }) => setDragging(String(active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={onDragEnd}
      >
        <section id="deck" ref={board} className={clsx({ loading, won })} style={{ '--wave': `${FINALE_WAVE_MS}ms` } as CSSProperties}>
          {deck.map((card, index) => (
            isGap(card)
              ? <GapSlot key={card.id} card={card} index={index} target={!!dragged && isCorrectGap(deck, index, dragged)} locked={isLockedGap(deck, index)} flash={flashes[card.id]} onClick={onGapClick} />
              : <CardSlot key={card.id} card={card} index={index} flash={flashes[card.id]} onClick={onCardClick} />
          ))}
        </section>
      </DndContext>
      <p className="rotate"><FormattedMessage id="game.rotate" /></p>
    </div>
  );
}
