import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { makeStyles } from '@material-ui/core/styles';
import { Container, Typography, Grid, Box, Button, Chip } from '@material-ui/core';
import { Check as CheckIcon } from '@material-ui/icons';
import useLandingSettings from '../../hooks/useLandingSettings';

const useStyles = makeStyles((theme) => ({
  section: {
    padding: theme.spacing(12, 0),
    backgroundColor: '#0f172a', // slate-950
    position: 'relative',
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '1px',
    background: 'linear-gradient(to right, transparent, rgba(30, 41, 59, 1), transparent)',
  },
  headerContainer: {
    textAlign: 'center',
    marginBottom: theme.spacing(10),
  },
  badge: {
    display: 'inline-block',
    color: '#10b981', // emerald-500
    fontWeight: 700,
    fontSize: '0.875rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    marginBottom: theme.spacing(1.5),
  },
  sectionTitle: {
    fontSize: '2rem',
    fontWeight: 700,
    color: '#ffffff',
    marginBottom: theme.spacing(3),
    [theme.breakpoints.up('md')]: {
      fontSize: '3rem',
    },
  },
  titleHighlight: {
    color: '#64748b', // slate-500
  },
  sectionSubtitle: {
    fontSize: '1.125rem',
    color: '#94a3b8', // slate-400
    maxWidth: '42rem',
    margin: '0 auto',
    lineHeight: 1.75,
  },
  planCard: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    padding: theme.spacing(4),
    borderRadius: '24px',
    border: '1px solid rgba(30, 41, 59, 0.5)', // slate-800
    backgroundColor: 'rgba(15, 23, 42, 0.4)', // slate-900/40
    transition: 'all 0.5s ease',
    height: '100%',
    '&:hover': {
      borderColor: 'rgba(51, 65, 85, 0.7)', // slate-700
    },
  },
  planCardPopular: {
    backgroundColor: 'rgba(15, 23, 42, 1)', // slate-900
    borderColor: 'rgba(16, 185, 129, 0.5)', // emerald-500/50
    boxShadow: '0 25px 50px -12px rgba(16, 185, 129, 0.1)',
    transform: 'scale(1.05)',
    zIndex: 10,
    [theme.breakpoints.down('md')]: {
      transform: 'scale(1)',
    },
  },
  popularBadge: {
    position: 'absolute',
    top: theme.spacing(-2),
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: '#10b981', // emerald-500
    color: '#0f172a', // slate-950
    fontSize: '0.75rem',
    fontWeight: 700,
    padding: theme.spacing(0.5, 2),
    borderRadius: '9999px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  planHeader: {
    marginBottom: theme.spacing(4),
  },
  planName: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#ffffff',
    marginBottom: theme.spacing(1),
  },
  planDescription: {
    fontSize: '0.875rem',
    color: '#94a3b8', // slate-400
    minHeight: '40px',
  },
  planPriceContainer: {
    display: 'flex',
    alignItems: 'baseline',
    gap: theme.spacing(0.5),
    marginBottom: theme.spacing(4),
  },
  planPrice: {
    fontSize: '2.25rem',
    fontWeight: 800,
    color: '#ffffff',
  },
  planPeriod: {
    fontSize: '1rem',
    fontWeight: 500,
    color: '#64748b', // slate-500
  },
  planFeatures: {
    flexGrow: 1,
    marginBottom: theme.spacing(5),
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2),
    color: '#cbd5e1', // slate-300
    fontSize: '0.875rem',
  },
  featureIcon: {
    width: '16px',
    height: '16px',
    color: '#10b981', // emerald-500
    flexShrink: 0,
  },
  featureIconPopular: {
    color: '#10b981', // emerald-500
  },
  featureIconNormal: {
    color: '#64748b', // slate-500
  },
  planButton: {
    width: '100%',
    padding: theme.spacing(1.5),
    borderRadius: '12px',
    fontWeight: 700,
    textTransform: 'none',
    fontSize: '1rem',
    transition: 'all 0.2s ease',
  },
  planButtonPopular: {
    backgroundColor: '#10b981', // emerald-500
    color: '#0f172a', // slate-950
    boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.2)',
    '&:hover': {
      backgroundColor: '#34d399', // emerald-400
    },
  },
  planButtonNormal: {
    backgroundColor: '#1e293b', // slate-800
    color: '#ffffff',
    '&:hover': {
      backgroundColor: '#334155', // slate-700
    },
  },
}));

const PlansSection = ({ title, subtitle, colors }) => {
  const classes = useStyles();
  const { loadPlans } = useLandingSettings();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const bgColor = colors?.colorBackground || '#0f172a';
  const primaryColor = colors?.colorPrimary || '#10b981';
  const textPrimary = colors?.colorTextPrimary || '#ffffff';
  const textSecondary = colors?.colorTextSecondary || '#94a3b8';
  const borderColor = colors?.colorBorder || '#1e293b';
  
  // Helper para converter hex para rgba
  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const plansData = await loadPlans();
        setPlans(plansData.filter(plan => plan.isPublic === true));
      } catch (error) {
        console.error('Erro ao carregar planos:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, [loadPlans]);

  const formatPrice = (amount) => {
    if (!amount || amount === '0') return 'Grátis';
    const numAmount = parseFloat(amount);
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(numAmount);
  };

  const getPlanFeatures = (plan) => {
    const features = [];
    if (plan.users) features.push(`${plan.users} usuários`);
    if (plan.connections) features.push(`${plan.connections} conexões`);
    if (plan.queues) features.push(`${plan.queues} departamentos`);
    if (plan.useWhatsapp) features.push('WhatsApp');
    if (plan.useFacebook) features.push('Facebook');
    if (plan.useInstagram) features.push('Instagram');
    if (plan.useCampaigns) features.push('Campanhas');
    if (plan.useOpenAi) features.push('IA Integrada');
    if (plan.usePipeline) features.push('Pipeline de Vendas');
    return features;
  };

  if (loading) {
    return (
      <Box className={classes.section}>
        <Container maxWidth="lg">
          <Typography className={classes.sectionTitle}>
            {title || 'Investimento que'} <span className={classes.titleHighlight}>gera lucro</span>
          </Typography>
        </Container>
      </Box>
    );
  }

  if (plans.length === 0) {
    return null;
  }

  // Marcar o plano do meio como popular se houver 3 ou mais planos
  const popularIndex = plans.length >= 3 ? Math.floor(plans.length / 2) : -1;

  return (
    <Box className={classes.section} style={{ backgroundColor: bgColor }}>
      <Box className={classes.topBorder} style={{ background: `linear-gradient(to right, transparent, ${borderColor}, transparent)` }} />
      <Container maxWidth="lg">
        <Box className={classes.headerContainer}>
          <Typography className={classes.badge} style={{ color: primaryColor }}>
            Planos e Preços
          </Typography>
          <Typography className={classes.sectionTitle} style={{ color: textPrimary }}>
            {title || 'Investimento que'} <span style={{ color: textSecondary }}>{subtitle || 'gera lucro'}</span>
          </Typography>
          <Typography className={classes.sectionSubtitle} style={{ color: textSecondary }}>
            Escolha o plano que melhor se adapta ao tamanho da sua operação e comece a escalar hoje mesmo.
          </Typography>
        </Box>
        <Grid container spacing={4} alignItems="stretch">
          {plans.map((plan, index) => {
            const features = getPlanFeatures(plan);
            const isPopular = index === popularIndex;
            return (
              <Grid item xs={12} md={4} key={plan.id}>
                <Box 
                  className={`${classes.planCard} ${isPopular ? classes.planCardPopular : ''}`}
                  style={{
                    backgroundColor: isPopular ? bgColor : hexToRgba(bgColor, 0.4),
                    borderColor: isPopular ? hexToRgba(primaryColor, 0.5) : hexToRgba(borderColor, 0.5),
                    boxShadow: isPopular ? `0 25px 50px -12px ${hexToRgba(primaryColor, 0.1)}` : 'none',
                  }}
                >
                  {isPopular && (
                    <Box className={classes.popularBadge} style={{ backgroundColor: primaryColor, color: bgColor }}>
                      Mais Escolhido
                    </Box>
                  )}
                  <Box className={classes.planHeader}>
                    <Typography className={classes.planName} style={{ color: textPrimary }}>
                      {plan.name}
                    </Typography>
                    <Typography className={classes.planDescription} style={{ color: textSecondary }}>
                      {plan.description || 'Plano completo para sua empresa'}
                    </Typography>
                  </Box>
                  <Box className={classes.planPriceContainer}>
                    <Typography className={classes.planPrice} style={{ color: textPrimary }}>
                      {formatPrice(plan.amount)}
                    </Typography>
                    {plan.recurrence && (
                      <Typography className={classes.planPeriod} style={{ color: textSecondary }}>
                        / {plan.recurrence}
                      </Typography>
                    )}
                  </Box>
                  <Box className={classes.planFeatures}>
                    {features.map((feature, idx) => (
                      <Box key={idx} className={classes.featureItem} style={{ color: textPrimary }}>
                        <CheckIcon
                          style={{ color: isPopular ? primaryColor : textSecondary }}
                        />
                        <Typography>{feature}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Button
                    component={Link}
                    to="/login"
                    className={classes.planButton}
                    style={isPopular ? {
                      backgroundColor: primaryColor,
                      color: bgColor,
                      boxShadow: `0 10px 15px -3px ${hexToRgba(primaryColor, 0.2)}`,
                    } : {
                      backgroundColor: borderColor,
                      color: textPrimary,
                    }}
                    onMouseEnter={(e) => {
                      if (isPopular) {
                        e.currentTarget.style.backgroundColor = primaryColor;
                        e.currentTarget.style.opacity = '0.9';
                      } else {
                        e.currentTarget.style.backgroundColor = hexToRgba(borderColor, 0.8);
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (isPopular) {
                        e.currentTarget.style.backgroundColor = primaryColor;
                        e.currentTarget.style.opacity = '1';
                      } else {
                        e.currentTarget.style.backgroundColor = borderColor;
                      }
                    }}
                  >
                    {plan.name.toLowerCase().includes('enterprise') || plan.name.toLowerCase().includes('empresarial')
                      ? 'Falar com Vendas'
                      : 'Começar Agora'}
                  </Button>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
};

export default PlansSection;
