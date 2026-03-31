import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// project imports
import MetricCard from './MetricCard';

// assets
import { IconHeadset } from '@tabler/icons-react';

// ==============================|| ATTENDANCE CARD ||============================== //

export default function AttendanceCard({ counters, loading }) {
  const navigate = useNavigate();

  const total = (counters?.supportHappening || 0) + (counters?.supportPending || 0) + (counters?.supportFinished || 0);

  return (
    <MetricCard
      title="Total de atendimentos"
      value={total}
      icon={IconHeadset}
      loading={loading}
      gradient="#1e88e5"
      action={{
        label: 'Ver Todos',
        onClick: () => navigate('/helpchat/tickets')
      }}
    />
  );
}

AttendanceCard.propTypes = {
  counters: PropTypes.shape({
    supportHappening: PropTypes.number,
    supportPending: PropTypes.number,
    supportFinished: PropTypes.number
  }),
  loading: PropTypes.bool
};

AttendanceCard.defaultProps = {
  counters: {},
  loading: false
};
