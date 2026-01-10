import React from 'react';
import { Link } from 'react-router-dom';
import { makeStyles } from '@material-ui/core/styles';
import { Container, Typography, Button, Box } from '@material-ui/core';
import { ChevronRight } from '@material-ui/icons';
import { getBackendUrl } from '../../config';

const useStyles = makeStyles((theme) => ({
  heroSection: {
    position: 'relative',
    paddingTop: theme.spacing(20),
    paddingBottom: theme.spacing(10),
    overflow: 'hidden',
    backgroundColor: '#0f172a', // slate-950
    [theme.breakpoints.down('sm')]: {
      paddingTop: theme.spacing(12),
      paddingBottom: theme.spacing(6),
    },
  },
  backgroundDecoration: {
    position: 'absolute',
    top: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: '1280px',
    height: '500px',
    backgroundColor: 'rgba(16, 185, 129, 0.1)', // emerald-500/10
    filter: 'blur(120px)',
    borderRadius: '50%',
    zIndex: 0,
  },
  heroContent: {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    [theme.breakpoints.up('lg')]: {
      flexDirection: 'row',
      alignItems: 'center',
      textAlign: 'left',
      gap: theme.spacing(8),
    },
  },
  textContainer: {
    flex: 1,
    [theme.breakpoints.up('lg')]: {
      textAlign: 'left',
    },
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(0.5, 1.5),
    borderRadius: '9999px',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    color: '#34d399', // emerald-400
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: theme.spacing(3),
    animation: '$pulse 2s ease-in-out infinite',
  },
  '@keyframes pulse': {
    '0%, 100%': {
      opacity: 1,
    },
    '50%': {
      opacity: 0.7,
    },
  },
  badgeDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#34d399',
  },
  heroTitle: {
    fontSize: '2.5rem',
    fontWeight: 800,
    color: '#ffffff',
    lineHeight: 1.1,
    marginBottom: theme.spacing(3),
    [theme.breakpoints.up('md')]: {
      fontSize: '3.75rem',
    },
    [theme.breakpoints.up('xl')]: {
      fontSize: '4.5rem',
    },
  },
  gradientText: {
    background: 'linear-gradient(135deg, #34d399 0%, #10b981 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  heroSubtitle: {
    fontSize: '1.125rem',
    color: '#94a3b8', // slate-400
    marginBottom: theme.spacing(5),
    maxWidth: '42rem',
    lineHeight: 1.75,
    [theme.breakpoints.up('md')]: {
      fontSize: '1.25rem',
    },
    [theme.breakpoints.up('lg')]: {
      marginLeft: 0,
      marginRight: 0,
    },
  },
  ctaContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(6),
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      justifyContent: 'center',
    },
    [theme.breakpoints.up('lg')]: {
      justifyContent: 'flex-start',
    },
  },
  primaryButton: {
    backgroundColor: '#10b981', // emerald-500
    color: '#0f172a', // slate-950
    fontWeight: 700,
    padding: theme.spacing(1.5, 4),
    borderRadius: '12px',
    textTransform: 'none',
    fontSize: '1rem',
    boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.2)',
    '&:hover': {
      backgroundColor: '#34d399', // emerald-400
    },
    '& .MuiButton-endIcon': {
      transition: 'transform 0.2s',
    },
    '&:hover .MuiButton-endIcon': {
      transform: 'translateX(4px)',
    },
  },
  secondaryButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)', // slate-900/50
    color: '#ffffff',
    fontWeight: 600,
    padding: theme.spacing(1.5, 4),
    borderRadius: '12px',
    textTransform: 'none',
    fontSize: '1rem',
    border: '1px solid rgba(30, 41, 59, 0.5)', // slate-800
    '&:hover': {
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
    },
  },
  playIconContainer: {
    width: '32px',
    height: '32px',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing(1),
  },
  playIcon: {
    width: '16px',
    height: '16px',
    color: '#10b981',
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
    marginTop: theme.spacing(4),
    [theme.breakpoints.up('lg')]: {
      marginTop: 0,
    },
  },
  imageWrapper: {
    position: 'relative',
    zIndex: 10,
    padding: theme.spacing(1),
    background: 'linear-gradient(135deg, rgba(30, 41, 59, 1) 0%, rgba(15, 23, 42, 1) 100%)',
    borderRadius: '40px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
    border: '1px solid rgba(51, 65, 85, 0.5)',
  },
  imageInner: {
    backgroundColor: '#0f172a',
    borderRadius: '34px',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: 'auto',
    opacity: 0.9,
    display: 'block',
  },
  floatingWidget: {
    position: 'absolute',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(51, 65, 85, 0.5)',
    padding: theme.spacing(2),
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
    animation: '$bounce 4s ease-in-out infinite',
    zIndex: 20, // Garantir que fique acima da imagem (imageWrapper tem zIndex: 10)
  },
  '@keyframes bounce': {
    '0%, 100%': {
      transform: 'translateY(0)',
    },
    '50%': {
      transform: 'translateY(-10px)',
    },
  },
  widgetTop: {
    top: theme.spacing(-3),
    right: theme.spacing(-3),
    [theme.breakpoints.up('md')]: {
      right: theme.spacing(-6),
    },
  },
  widgetBottom: {
    bottom: theme.spacing(-3),
    left: theme.spacing(-3),
    [theme.breakpoints.up('md')]: {
      left: theme.spacing(-6),
    },
  },
  widgetIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing(1.5),
  },
  widgetIconEmerald: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  widgetIconBlue: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  widgetText: {
    color: '#ffffff',
    fontSize: '0.875rem',
    fontWeight: 700,
  },
  widgetSubtext: {
    color: '#94a3b8',
    fontSize: '0.625rem',
  },
  backgroundGlow: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '80%',
    height: '80%',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    filter: 'blur(100px)',
    borderRadius: '50%',
    zIndex: 0,
  },
}));

const HeroSection = ({ title, subtitle, description, ctaText, heroImage, colors }) => {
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

  const heroImageUrl = heroImage && heroImage.trim() !== ''
    ? heroImage.includes('http')
      ? heroImage
      : `${backendUrl}/public/${heroImage}`
    : null;

  return (
    <Box className={classes.heroSection} style={{ backgroundColor: bgColor }}>
      <Box className={classes.backgroundDecoration} style={{ backgroundColor: hexToRgba(primaryColor, 0.1) }} />
      <Container maxWidth="lg">
        <Box className={classes.heroContent}>
          <Box className={classes.textContainer}>
            <Box 
              className={classes.badge}
              style={{
                backgroundColor: hexToRgba(primaryColor, 0.1),
                borderColor: hexToRgba(primaryColor, 0.2),
                color: primaryColor,
              }}
            >
              <Box className={classes.badgeDot} style={{ backgroundColor: primaryColor }} />
              Lançamento Oficial 2024
            </Box>
            
            <Typography variant="h1" className={classes.heroTitle} style={{ color: textPrimary }}>
              {title || 'Escala seu atendimento com'} <span style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, ${primaryColor} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>{subtitle || 'IA Inteligente'}</span>
            </Typography>
            
            <Typography className={classes.heroSubtitle} style={{ color: textSecondary }}>
              {description || 'Plataforma de multiatendimento para WhatsApp que unifica seus canais, automatiza processos com IA e transforma conversas em faturamento real.'}
            </Typography>
            
            <Box className={classes.ctaContainer}>
              <Button
                component={Link}
                to="/login"
                variant="contained"
                className={classes.primaryButton}
                style={{
                  backgroundColor: primaryColor,
                  color: bgColor,
                  boxShadow: `0 10px 15px -3px ${hexToRgba(primaryColor, 0.2)}`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = primaryColor;
                  e.currentTarget.style.opacity = '0.9';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = primaryColor;
                  e.currentTarget.style.opacity = '1';
                }}
                endIcon={<ChevronRight />}
              >
                {ctaText || 'Começar Grátis agora'}
              </Button>
              <Button
                component={Link}
                to="/login"
                className={classes.secondaryButton}
                style={{
                  backgroundColor: hexToRgba(bgColor, 0.5),
                  color: textPrimary,
                  borderColor: hexToRgba(borderColor, 0.5),
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = hexToRgba(bgColor, 0.8);
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = hexToRgba(bgColor, 0.5);
                }}
                startIcon={
                  <Box className={classes.playIconContainer} style={{ backgroundColor: hexToRgba(primaryColor, 0.2) }}>
                    <Box
                      className={classes.playIcon}
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: `6px solid ${primaryColor}`,
                        borderTop: '4px solid transparent',
                        borderBottom: '4px solid transparent',
                        marginLeft: '2px',
                      }}
                    />
                  </Box>
                }
              >
                Ver Demonstração
              </Button>
            </Box>
          </Box>

          <Box className={classes.imageContainer}>
            <Box className={classes.imageWrapper} style={{ borderColor: hexToRgba(borderColor, 0.5) }}>
              <Box className={classes.imageInner} style={{ backgroundColor: bgColor }}>
                {heroImageUrl ? (
                  <img
                    src={heroImageUrl}
                    alt="Dashboard Preview"
                    className={classes.heroImage}
                  />
                ) : (
                  <Box
                    style={{
                      width: '100%',
                      height: '400px',
                      background: `linear-gradient(135deg, ${borderColor} 0%, ${bgColor} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: textSecondary,
                    }}
                  >
                    Preview do Dashboard
                  </Box>
                )}
              </Box>
            </Box>
            
            <Box 
              className={`${classes.floatingWidget} ${classes.widgetTop}`}
              style={{
                backgroundColor: hexToRgba(bgColor, 0.8),
                borderColor: hexToRgba(borderColor, 0.5),
              }}
            >
              <Box display="flex" alignItems="center">
                <Box className={classes.widgetIcon} style={{ backgroundColor: hexToRgba(primaryColor, 0.2) }}>
                  <Box
                    style={{
                      width: '20px',
                      height: '20px',
                      color: primaryColor,
                    }}
                  >
                    ⚡
                  </Box>
                </Box>
                <Box>
                  <Typography className={classes.widgetText} style={{ color: textPrimary }}>128 Respostas</Typography>
                  <Typography className={classes.widgetSubtext} style={{ color: textSecondary }}>Automatizadas hoje</Typography>
                </Box>
              </Box>
            </Box>

            <Box 
              className={`${classes.floatingWidget} ${classes.widgetBottom}`}
              style={{
                backgroundColor: hexToRgba(bgColor, 0.8),
                borderColor: hexToRgba(borderColor, 0.5),
              }}
            >
              <Box display="flex" alignItems="center">
                <Box className={classes.widgetIcon} style={{ backgroundColor: 'rgba(59, 130, 246, 0.2)' }}>
                  <Box
                    style={{
                      width: '20px',
                      height: '20px',
                      color: '#3b82f6',
                    }}
                  >
                    👥
                  </Box>
                </Box>
                <Box>
                  <Typography className={classes.widgetText} style={{ color: textPrimary }}>8 Atendentes</Typography>
                  <Typography className={classes.widgetSubtext} style={{ color: textSecondary }}>Ativos no momento</Typography>
                </Box>
              </Box>
            </Box>
            
            <Box className={classes.backgroundGlow} style={{ backgroundColor: hexToRgba(primaryColor, 0.2) }} />
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default HeroSection;
