import { Suspense, use, useState } from 'react';
import { FormattedDate, FormattedMessage, FormattedNumber, useIntl } from 'react-intl';
import { backend, type HighScore as Score } from '../backend';
import { addMonths, currentPeriod, periodDate } from '../backend/period';
import { Loader } from './loader';
import { Modal } from './modal';

function load(scores: Promise<Score[]>): Promise<Score[]> {
  return scores.catch((): Score[] => []);
}

function Rows({ scores }: { scores: Promise<Score[]> }) {
  return use(scores).map(({ name, date, score }, index) => (
    <tr key={index}>
      <td>{name}</td>
      <td><FormattedDate value={date} /></td>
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
    <Modal title={intl.formatMessage({ id: 'highscore.title' })} onClose={onClose}>
      <Suspense fallback={<Loader />}>
        <div className="row">
          <div className="column">
            <table>
              <thead>
                <tr>
                  <th colSpan={3}><FormattedMessage id="highscore.alltime" /></th>
                </tr>
              </thead>
              <tbody>
                <Rows scores={allTime} />
              </tbody>
            </table>
          </div>
          <div className="column">
            <table>
              <thead>
                <tr>
                  <th colSpan={3}>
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
                  <Rows scores={month.scores} />
                </Suspense>
              </tbody>
            </table>
          </div>
        </div>
      </Suspense>
    </Modal>
  );
}
