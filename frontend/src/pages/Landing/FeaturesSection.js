import React from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { Container, Typography, Grid, Box } from '@material-ui/core';
import { getBackendUrl } from '../../config';

const useStyles = makeStyles((theme) => ({
  section: {
    padding: theme.spacing(12, 0),
    backgroundColor: '#0f172a', // slate-950
    position: 'relative',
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
  featureCard: {
    padding: theme.spacing(4),
    borderRadius: '24px',
    backgroundColor: 'rgba(15, 23, 42, 0.5)', // slate-900/50
    border: '1px solid rgba(30, 41, 59, 0.5)', // slate-800/50
    transition: 'all 0.3s ease',
    height: '100%',
    '&:hover': {
      borderColor: 'rgba(16, 185, 129, 0.5)', // emerald-500/50
      backgroundColor: 'rgba(15, 23, 42, 1)', // slate-900
    },
  },
  iconContainer: {
    width: '56px',
    height: '56px',
    backgroundColor: '#1e293b', // slate-800
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing(3),
    transition: 'transform 0.3s ease',
    '$featureCard:hover &': {
      transform: 'scale(1.1)',
    },
  },
  iconEmerald: {
    color: '#10b981', // emerald-500
  },
  iconBlue: {
    color: '#3b82f6', // blue-500
  },
  iconPurple: {
    color: '#a855f7', // purple-500
  },
  iconYellow: {
    color: '#eab308', // yellow-500
  },
  iconRose: {
    color: '#f43f5e', // rose-500
  },
  iconTeal: {
    color: '#14b8a6', // teal-500
  },
  featureTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#ffffff',
    marginBottom: theme.spacing(1.5),
  },
  featureDescription: {
    fontSize: '0.875rem',
    color: '#94a3b8', // slate-400
    lineHeight: 1.75,
  },
}));

const features = [
  {
    icon: '👥',
    title: 'Multiatendimento',
    description: 'Vários atendentes usando o mesmo número de WhatsApp de forma organizada por departamentos.',
    iconColor: 'iconEmerald',
  },
  {
    icon: '🤖',
    title: 'Inteligência Artificial',
    description: 'Chatbots avançados com tecnologia Gemini para entender e responder seus clientes como um humano.',
    iconColor: 'iconBlue',
  },
  {
    icon: '💬',
    title: 'Chat Interno',
    description: 'Comunicação fluida entre sua equipe sem sair da plataforma, agilizando o suporte.',
    iconColor: 'iconPurple',
  },
];

const FeaturesSection = ({ title, featureImage1, featureImage2, featureImage3, colors }) => {
  const classes = useStyles();
  const backendUrl = getBackendUrl();
  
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

  const getImageUrl = (imageKey) => {
    let image = null;
    if (imageKey === 'featureImage1') image = featureImage1;
    if (imageKey === 'featureImage2') image = featureImage2;
    if (imageKey === 'featureImage3') image = featureImage3;

    if (!image || image.trim() === '') return null;
    return image.includes('http') ? image : `${backendUrl}/public/${image}`;
  };

  return (
    <Box className={classes.section} style={{ backgroundColor: bgColor }}>
      <Container maxWidth="lg">
        <Box className={classes.headerContainer}>
          <Typography className={classes.badge} style={{ color: primaryColor }}>
            Recursos Poderosos
          </Typography>
          <Typography className={classes.sectionTitle} style={{ color: textPrimary }}>
            {title || 'Tudo o que você precisa para'} <br />
            <span style={{ color: textSecondary }}>atender melhor e vender mais</span>
          </Typography>
          <Typography className={classes.sectionSubtitle} style={{ color: textSecondary }}>
            Nossa plataforma foi construída pensando na experiência do cliente e na produtividade da sua equipe.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {features.map((feature, index) => {
            const imageUrl = getImageUrl(`featureImage${index + 1}`);
            return (
              <Grid item xs={12} md={4} key={index}>
                <Box 
                  className={classes.featureCard}
                  style={{
                    backgroundColor: hexToRgba(bgColor, 0.5),
                    borderColor: hexToRgba(borderColor, 0.5),
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = hexToRgba(primaryColor, 0.5);
                    e.currentTarget.style.backgroundColor = bgColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = hexToRgba(borderColor, 0.5);
                    e.currentTarget.style.backgroundColor = hexToRgba(bgColor, 0.5);
                  }}
                >
                  <Box className={classes.iconContainer} style={{ backgroundColor: borderColor }}>
                    <Typography
                      style={{
                        fontSize: '24px',
                      }}
                    >
                      {feature.icon}
                    </Typography>
                  </Box>
                  {imageUrl && (
                    <Box
                      style={{
                        width: '100%',
                        height: '200px',
                        marginBottom: '16px',
                        borderRadius: '12px',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={imageUrl}
                        alt={feature.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </Box>
                  )}
                  <Typography className={classes.featureTitle} style={{ color: textPrimary }}>
                    {feature.title}
                  </Typography>
                  <Typography className={classes.featureDescription} style={{ color: textSecondary }}>
                    {feature.description}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
};

export default FeaturesSection;
