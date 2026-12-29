import { Suspense, use, useState } from 'react';
import { FormattedMessage, FormattedNumber, useIntl } from 'react-intl';
import { backend, type Statistic } from '../backend';
import { Loader } from './loader';
import { Modal } from './modal';

interface Row {
  name: string;
  value: number;
  percent?: number;
}

/** Games played is the sum of the finished games, lost and won; games merely started are left out. */
// eslint-disable-next-line react-refresh/only-export-components
export function summarize(statistics: Statistic[]): Row[] {
  const finished = statistics.filter((item) => item.name !== 'gamesStarted').sort((a, b) => a.name.localeCompare(b.name));
  const gamesPlayed = finished.reduce((sum, item) => sum + item.value, 0);
  return [
    { name: 'gamesPlayed', value: gamesPlayed },
    ...finished.map((item) => ({ ...item, percent: gamesPlayed ? item.value / gamesPlayed : 0 }))
  ];
}

function Label({ name }: { name: string }) {
  const round = /^gamesWonRound(\d+)$/.exec(name)?.[1];
  if (round) {
    return <FormattedMessage id="statistics.gamesWonRound" values={{ round: Number(round) }} />;
  }
  return <FormattedMessage id={name === 'gamesLost' ? 'statistics.gamesLost' : 'statistics.gamesPlayed'} />;
}

function Rows({ statistics }: { statistics: Promise<Statistic[]> }) {
  const rows = summarize(use(statistics));
  if (rows[0]!.value === 0) {
    return <tr className="empty"><td colSpan={3}><FormattedMessage id="statistics.empty" /></td></tr>;
  }
  return rows.map(({ name, value, percent }) => (
    <tr key={name}>
      <td><Label name={name} /></td>
      <td><FormattedNumber value={value} /></td>
      <td>{!!percent && <FormattedNumber value={percent} style="percent" minimumFractionDigits={2} />}</td>
    </tr>
  ));
}

export function Statistics({ onClose }: { onClose: () => void }) {
  const intl = useIntl();
  const [statistics] = useState(() => backend.statistics().catch((): Statistic[] => []));

  return (
    <Modal title={intl.formatMessage({ id: 'statistics.title' })} onClose={onClose} size="small">
      <Suspense fallback={<Loader />}>
        <table className="statistics">
          <tbody>
            <Rows statistics={statistics} />
          </tbody>
        </table>
      </Suspense>
    </Modal>
  );
}
