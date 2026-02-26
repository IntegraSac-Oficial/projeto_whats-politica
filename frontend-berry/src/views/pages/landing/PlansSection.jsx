import PropTypes from 'prop-types';
import { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';

// project imports
import FadeInWhenVisible from './Animation';

// =============================|| LANDING - PLANS SECTION ||============================= //

export default function PlansSection({ settings = {}, loadPlans }) {
  const theme = useTheme();
  const { plansTitle, plansSubtitle } = settings;
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!loadPlans) return;
    let mounted = true;
    const fetch = async () => {
      const data = await loadPlans();
      if (mounted) {
        setPlans(Array.isArray(data) ? data : []);
        setLoading(false);
      }
    };
    fetch();
    return () => { mounted = false; };
  }, [loadPlans]);

  const formatPrice = (value) => {
    if (value === undefined || value === null) return 'Grátis';
    const num = Number(value);
    if (isNaN(num) || num === 0) return 'Grátis';
    return `R$ ${num.toFixed(2).replace('.', ',')}`;
  };

  return (
    <Container>
      <Grid container spacing={7.5} sx={{ justifyContent: 'center' }}>
        <Grid sx={{ textAlign: 'center' }} size={{ xs: 12, md: 8 }}>
          <Stack spacing={1.5}>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
              {plansTitle}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '1rem' }}>
              {plansSubtitle}
            </Typography>
          </Stack>
        </Grid>
        <Grid size={12}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : plans.length === 0 ? (
            <Typography variant="body1" sx={{ textAlign: 'center', color: 'text.secondary', py: 4 }}>
              Nenhum plano disponível no momento.
            </Typography>
          ) : (
            <Grid container spacing={4} sx={{ justifyContent: 'center' }}>
              {plans.map((plan) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={plan.id}>
                  <FadeInWhenVisible>
                    <Card
                      sx={{
                        height: '100%',
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'grey.100',
                        ...theme.applyStyles('dark', { bgcolor: 'dark.800' }),
                        '&:hover': { boxShadow: theme.shadows[4] }
                      }}
                    >
                      <CardContent>
                        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center' }}>
                          <Typography variant="h3" sx={{ fontWeight: 600 }}>
                            {plan.name}
                          </Typography>
                          <Typography variant="h2" sx={{ color: 'primary.main', fontWeight: 700 }}>
                            {formatPrice(plan.value)}
                            {plan.value > 0 && (
                              <Typography component="span" variant="body2" sx={{ color: 'text.secondary' }}>
                                /mês
                              </Typography>
                            )}
                          </Typography>
                          <Divider sx={{ width: '100%' }} />
                          {plan.connections !== undefined && (
                            <Typography variant="body2">
                              {plan.connections} conexão(ões)
                            </Typography>
                          )}
                          {plan.users !== undefined && (
                            <Typography variant="body2">
                              {plan.users} usuário(s)
                            </Typography>
                          )}
                          {plan.queues !== undefined && (
                            <Typography variant="body2">
                              {plan.queues} fila(s)
                            </Typography>
                          )}
                          <Button
                            component={RouterLink}
                            to="/register"
                            variant="contained"
                            color="secondary"
                            fullWidth
                          >
                            Começar Agora
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  </FadeInWhenVisible>
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}

PlansSection.propTypes = {
  settings: PropTypes.object,
  loadPlans: PropTypes.func
};
