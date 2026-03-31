import PropTypes from 'prop-types';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';

// ==============================|| ATTENDANCE STATUS SECTION ||============================== //

const ATTENDANCE_STATUSES = [
  { key: 'supportPending', label: 'Aguardando Retorno', color: '#ff9800', icon: '⏳' },
  { key: 'supportFinished', label: 'Concluído', color: '#4caf50', icon: '✅' },
  { key: 'supportHappening', label: 'Em atendimento', color: '#2196f3', icon: '💬' },
  { key: 'supportWaitingSchedule', label: 'Aguardando Agenda', color: '#9c27b0', icon: '📅' },
  { key: 'supportClosed', label: 'Finalizado', color: '#607d8b', icon: '🔒' }
];

export default function AttendanceStatusSection({ counters, loading }) {
  const theme = useTheme();

  if (loading) {
    return (
      <MainCard title="Status dos Atendimentos">
        <Grid container spacing={gridSpacing}>
          {ATTENDANCE_STATUSES.map((status) => (
            <Grid key={status.key} size={{ xs: 6, sm: 4 }} sx={{ flex: { md: '0 0 20%' }, maxWidth: { md: '20%' } }}>
              <Stack alignItems="center" spacing={1}>
                <Skeleton variant="circular" width={100} height={100} />
                <Skeleton variant="text" width={80} />
              </Stack>
            </Grid>
          ))}
        </Grid>
      </MainCard>
    );
  }

  const totalTickets = ATTENDANCE_STATUSES.reduce((sum, s) => sum + (counters?.[s.key] || 0), 0);

  if (totalTickets === 0) {
    return (
      <MainCard title="Status dos Atendimentos">
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Sem atendimentos
          </Typography>
        </Box>
      </MainCard>
    );
  }

  return (
    <MainCard title="Status dos Atendimentos">
      <Grid container spacing={2}>
        {ATTENDANCE_STATUSES.map((status) => {
          const count = counters?.[status.key] || 0;
          const percentage = totalTickets > 0 ? (count / totalTickets) * 100 : 0;

          const chartOptions = {
            chart: { 
              type: 'radialBar', 
              sparkline: { enabled: true },
              animations: {
                enabled: true,
                easing: 'easeinout',
                speed: 800
              }
            },
            plotOptions: {
              radialBar: {
                hollow: { 
                  size: '65%',
                  background: 'transparent'
                },
                track: { 
                  background: alpha(status.color, 0.1),
                  strokeWidth: '100%',
                  margin: 0
                },
                dataLabels: {
                  name: { 
                    show: false
                  },
                  value: {
                    show: true,
                    fontSize: '20px',
                    fontWeight: 700,
                    color: status.color,
                    offsetY: 5,
                    formatter: (val) => `${Math.round(val)}%`
                  }
                }
              }
            },
            stroke: {
              lineCap: 'round'
            },
            colors: [status.color]
          };

          return (
            <Grid key={status.key} size={{ xs: 12, sm: 6, md: 2.4 }}>
              <Card 
                sx={{ 
                  height: '100%',
                  border: `1px solid ${alpha(status.color, 0.2)}`,
                  borderRadius: 2,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: `0 8px 24px ${alpha(status.color, 0.25)}`,
                    borderColor: alpha(status.color, 0.4)
                  }
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Stack alignItems="center" spacing={1.5}>
                    {/* Ícone + Label */}
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ width: '100%', justifyContent: 'center' }}>
                      <Box 
                        sx={{ 
                          fontSize: '20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: alpha(status.color, 0.1)
                        }}
                      >
                        {status.icon}
                      </Box>
                    </Stack>

                    {/* Gráfico Radial */}
                    <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                      <Chart options={chartOptions} series={[percentage]} type="radialBar" height={120} width={120} />
                    </Box>

                    {/* Label do Status */}
                    <Typography 
                      variant="subtitle2" 
                      color="text.primary"
                      align="center"
                      sx={{ 
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        lineHeight: 1.3,
                        minHeight: 36,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {status.label}
                    </Typography>

                    {/* Contador */}
                    <Box 
                      sx={{ 
                        bgcolor: alpha(status.color, 0.08),
                        borderRadius: 1.5,
                        px: 2,
                        py: 0.75,
                        width: '100%',
                        textAlign: 'center'
                      }}
                    >
                      <Typography 
                        variant="h4" 
                        sx={{ 
                          color: status.color,
                          fontWeight: 700,
                          fontSize: '1.25rem'
                        }}
                      >
                        {count}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        color="text.secondary"
                        sx={{ fontSize: '0.7rem' }}
                      >
                        atendimento{count !== 1 ? 's' : ''}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </MainCard>
  );
}

AttendanceStatusSection.propTypes = {
  counters: PropTypes.shape({
    supportPending: PropTypes.number,
    supportFinished: PropTypes.number,
    supportHappening: PropTypes.number,
    supportWaitingSchedule: PropTypes.number,
    supportClosed: PropTypes.number
  }),
  loading: PropTypes.bool
};

AttendanceStatusSection.defaultProps = {
  counters: {},
  loading: false
};
