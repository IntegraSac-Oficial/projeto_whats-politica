import { useNavigate } from 'react-router-dom';

// material-ui
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';

// project imports
import useAuth from 'hooks/useAuth';
import { getSubscriptionState } from 'utils/subscriptionUtils';

// ==============================|| GRACE PERIOD BANNER ||============================== //

export default function GracePeriodBanner() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { status, daysRemaining, dueDate } = getSubscriptionState(user);

  if (status !== 'grace') return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Alert
        severity="warning"
        action={
          <Button color="warning" size="small" variant="contained" onClick={() => navigate('/helpchat/subscription')}>
            Regularizar agora
          </Button>
        }
      >
        Sua assinatura venceu em {dueDate}. Você ainda tem {daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'} para regularizar antes do
        bloqueio total.
      </Alert>
    </Box>
  );
}
