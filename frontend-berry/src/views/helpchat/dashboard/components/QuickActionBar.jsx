import { useNavigate } from 'react-router-dom';

// material-ui
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import { gridSpacing } from 'store/constant';

// assets
import { IconHeadset, IconBrandWhatsapp, IconUserPlus } from '@tabler/icons-react';

// ==============================|| QUICK ACTION BAR ||============================== //

const QUICK_ACTIONS = [
  { label: 'Novo Atendimento', icon: IconHeadset, route: '/helpchat/tickets/new' },
  { label: 'WhatsApp', icon: IconBrandWhatsapp, route: '/helpchat/tickets', state: { filter: 'whatsapp' } },
  { label: 'Novo Contato', icon: IconUserPlus, route: '/helpchat/contacts/new' }
];

export default function QuickActionBar() {
  const navigate = useNavigate();

  return (
    <MainCard>
      <Grid container spacing={gridSpacing}>
        {QUICK_ACTIONS.map(({ label, icon: Icon, route, state }) => (
          <Grid key={label} size={{ xs: 12, sm: 4 }}>
            <AnimateButton>
              <Button
                variant="outlined"
                fullWidth
                startIcon={<Icon stroke={1.5} size="1.3rem" />}
                onClick={() => navigate(route, state ? { state } : undefined)}
              >
                {label}
              </Button>
            </AnimateButton>
          </Grid>
        ))}
      </Grid>
    </MainCard>
  );
}
