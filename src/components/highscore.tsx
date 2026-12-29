import { Suspense, use, useState } from 'react';
import { FormattedDate, FormattedMessage, FormattedNumber, useIntl } from 'react-intl';
import { backend, type HighScore as Score } from '../backend';
import { addMonths, currentPeriod, periodDate } from '../backend/period';
import { Loader } from './loader';
import { Modal } from './modal';

function load(scores: Promise<Score[]>): Promise<Score[]> {
  return scores.catch((): Score[] => []);
}

function Rows({ scores, empty }: { scores: Promise<Score[]>; empty: 'highscore.empty' | 'highscore.none' }) {
  const rows = use(scores);
  if (rows.length === 0) {
    return (
      <tr className="empty">
        <td colSpan={4}><FormattedMessage id={empty} /></td>
      </tr>
    );
  }
  return rows.map(({ name, date, score }, index) => (
    <tr key={index}>
      <td className="rank">{index + 1}</td>
      <td>{name}</td>
      <td className="date"><FormattedDate value={date} /></td>
      <td><FormattedNumber value={score} /></td>
    </tr>
  ));
}

export function HighScore({ onClose }: { onClose: () => void }) {
  const intl = useIntl();
  const [allTime] = useState(() => load(backend.allTimeHigh()));
  const [month, setMonth] = useState(() => ({ period: currentPeriod(), scores: load(backend.highScores(currentPeriod())) }));

  const show = (period: string) => setMonth({ period, scores: load(backend.highScores(period)) });
  const monthName = intl.formatDate(periodDate(month.period), { month: 'long', year: 'numeric' });

  return (
    <Modal title={intl.formatMessage({ id: 'highscore.title' })} onClose={onClose} size="large">
      <Suspense fallback={<Loader />}>
        <div className="row">
          <div className="column">
            <table className="scores">
              <thead>
                <tr>
                  <th colSpan={4}><FormattedMessage id="highscore.alltime" /></th>
                </tr>
              </thead>
              <tbody>
                <Rows scores={allTime} empty="highscore.none" />
              </tbody>
            </table>
          </div>
          <div className="column">
            <table className="scores">
              <thead>
                <tr>
                  <th colSpan={4}>
                    <nav>
                      <button type="button" onClick={() => show(addMonths(month.period, -1))} aria-label={intl.formatMessage({ id: 'highscore.previous' })}>
                        &laquo;
                      </button>
                      <button
                        type="button"
                        onClick={() => show(addMonths(month.period, 1))}
                        disabled={month.period >= currentPeriod()}
                        aria-label={intl.formatMessage({ id: 'highscore.next' })}
                      >
                        &raquo;
                      </button>
                    </nav>
                    <FormattedMessage id="highscore.month" values={{ month: monthName }} />
                  </th>
                </tr>
              </thead>
              <tbody>
                <Suspense>
                  <Rows scores={month.scores} empty="highscore.empty" />
                </Suspense>
              </tbody>
            </table>
          </div>
        </div>
      </Suspense>
    </Modal>
  );
}
