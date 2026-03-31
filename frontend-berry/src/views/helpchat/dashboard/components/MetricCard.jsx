import PropTypes from 'prop-types';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// ==============================|| METRIC CARD ||============================== //

export default function MetricCard({ title, value, icon: Icon, action, loading, children, gradient }) {
  const theme = useTheme();

  if (loading) {
    return (
      <MainCard>
        <Stack spacing={1.5}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Skeleton variant="rectangular" width={44} height={44} sx={{ borderRadius: 2 }} />
            <Skeleton variant="rectangular" width={80} height={28} sx={{ borderRadius: 1 }} />
          </Stack>
          <Skeleton variant="text" width="60%" height={24} />
          <Skeleton variant="rectangular" height={36} sx={{ borderRadius: 1 }} />
        </Stack>
      </MainCard>
    );
  }

  if (gradient) {
    return (
      <MainCard border={false} content={false} sx={{
        background: `linear-gradient(135deg, ${gradient} 0%, ${alpha(gradient, 0.7)} 100%)`,
        color: '#fff', overflow: 'hidden', position: 'relative',
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        '&:hover': { transform: 'translateY(-4px)', boxShadow: `0 8px 24px ${alpha(gradient, 0.35)}` },
        '&:after': { content: '""', position: 'absolute', width: 180, height: 180, background: 'rgba(255,255,255,0.08)', borderRadius: '50%', top: -70, right: -70, animation: 'pulse 4s ease-in-out infinite' },
        '&:before': { content: '""', position: 'absolute', width: 180, height: 180, background: 'rgba(255,255,255,0.05)', borderRadius: '50%', bottom: -90, left: -50, opacity: 0.5, animation: 'pulse 4s ease-in-out infinite 1s' },
        '@keyframes pulse': { '0%, 100%': { transform: 'scale(1)', opacity: 0.5 }, '50%': { transform: 'scale(1.05)', opacity: 0.8 } }
      }}>
        <Box sx={{ p: 2.25 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              {Icon && (
                <Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.15)' }}>
                  <Icon size={24} color="#fff" />
                </Avatar>
              )}
              {action && (
                <Button size="small" onClick={action.onClick} sx={{ color: 'rgba(255,255,255,0.85)', '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}>
                  {action.label}
                </Button>
              )}
            </Stack>
            {title && (
              <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                {title}
              </Typography>
            )}
            {value !== undefined && value !== null && (
              <Typography variant="h3" fontWeight={700} sx={{ color: '#fff' }}>
                {value}
              </Typography>
            )}
            {children}
          </Stack>
        </Box>
      </MainCard>
    );
  }

  return (
    <MainCard>
      <Stack spacing={1.5}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          {Icon && (
            <Avatar
              variant="rounded"
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: theme.palette.primary.main
              }}
            >
              <Icon size={24} />
            </Avatar>
          )}
          {action && (
            <Button size="small" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </Stack>
        {title && (
          <Typography variant="subtitle2" color="text.secondary">
            {title}
          </Typography>
        )}
        {value !== undefined && value !== null && (
          <Typography variant="h3" fontWeight={700}>
            {value}
          </Typography>
        )}
        {children}
      </Stack>
    </MainCard>
  );
}

MetricCard.propTypes = {
  title: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  icon: PropTypes.elementType,
  action: PropTypes.shape({
    label: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired
  }),
  loading: PropTypes.bool,
  children: PropTypes.node,
  gradient: PropTypes.string
};

MetricCard.defaultProps = {
  loading: false
};
