import { DndContext, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from '@dnd-kit/core';
import clsx from 'clsx';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useGame, useGameStore } from '../game/context';
import { COLUMNS, findCards, getStatus, isCorrectGap, isGap } from '../game/rules';
import type { Card } from '../game/types';
import { images, preloadImages } from './deck-images';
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

interface CardProps {
  card: Card;
  index: number;
  flash?: Flash;
  onClick: (index: number, keyboard: boolean) => void;
}

function CardSlot({ card, index, flash, onClick }: CardProps) {
  const intl = useIntl();
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id: card.id, data: { index } satisfies SlotData });
  // The offset goes in `translate`, not `transform`: a held card is also scaled and turned, and
  // those would scale and turn a transform's offset with it, so the card drifts off the pointer.

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={clsx('card', { dragging: isDragging, placed: card.roundPlaced !== null }, flash)}
      style={{ '--column': index % COLUMNS, 'translate': transform ? `${transform.x}px ${transform.y}px` : undefined } as CSSProperties}
      data-card={card.id}
      aria-label={intl.formatMessage({ id: 'card.label' }, { value: card.value, suit: card.suit })}
      onClick={(event) => onClick(index, event.detail === 0)}
      {...listeners}
    >
      <img src={images[card.id]} alt="" draggable={false} />
    </button>
  );
}

interface GapProps {
  card: Card;
  index: number;
  target: boolean;
  flash?: Flash;
  onClick: (index: number) => void;
}

function GapSlot({ card, index, target, flash, onClick }: GapProps) {
  const intl = useIntl();
  const { setNodeRef, isOver } = useDroppable({ id: card.id, data: { index, target } satisfies SlotData });

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={clsx('gap', { highlight: isOver, target }, flash)}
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
      flash(cards, 'hint');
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
        <section id="deck" ref={board} className={clsx({ loading, won })}>
          {deck.map((card, index) => (
            isGap(card)
              ? <GapSlot key={card.id} card={card} index={index} target={!!dragged && isCorrectGap(deck, index, dragged)} flash={flashes[card.id]} onClick={onGapClick} />
              : <CardSlot key={card.id} card={card} index={index} flash={flashes[card.id]} onClick={onCardClick} />
          ))}
        </section>
      </DndContext>
      <p className="rotate"><FormattedMessage id="game.rotate" /></p>
    </div>
  );
}
