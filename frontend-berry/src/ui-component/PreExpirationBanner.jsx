import { useNavigate } from 'react-router-dom';

// material-ui
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';

// project imports
import useAuth from 'hooks/useAuth';
import { getSubscriptionState } from 'utils/subscriptionUtils';

// ==============================|| PRE-EXPIRATION BANNER ||============================== //

export default function PreExpirationBanner() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { status, daysRemaining, dueDate } = getSubscriptionState(user);

  if (status !== 'pre_expiration') return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Alert
        severity="warning"
        action={
          <Button color="warning" size="small" variant="contained" onClick={() => navigate('/helpchat/subscription')}>
            Ver assinatura
          </Button>
        }
      >
        Sua assinatura vence em {daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'} ({dueDate}). Regularize para evitar a interrupção dos serviços.
      </Alert>
    </Box>
  );
}
