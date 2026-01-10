import React from 'react';
import { Link } from 'react-router-dom';
import { makeStyles } from '@material-ui/core/styles';
import { Container, Typography, Grid, Box } from '@material-ui/core';
import { Twitter, LinkedIn, Instagram, Facebook } from '@material-ui/icons';
import ColorModeContext from '../../layout/themeContext';
import useLandingSettings from '../../hooks/useLandingSettings';
import { getBackendUrl } from '../../config';

const useStyles = makeStyles((theme) => ({
  footer: {
    backgroundColor: '#0f172a', // slate-950
    borderTop: '1px solid #1e293b', // slate-900
    paddingTop: theme.spacing(10),
    paddingBottom: theme.spacing(5),
  },
  footerContent: {
    marginBottom: theme.spacing(8),
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(3),
  },
  logoIcon: {
    width: '40px',
    height: '40px',
    backgroundColor: '#10b981', // emerald-500
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#0f172a', // slate-950
    fontSize: '24px',
  },
  logoText: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#ffffff',
    '& span': {
      color: '#10b981', // emerald-500
    },
  },
  footerDescription: {
    fontSize: '0.875rem',
    color: '#64748b', // slate-500
    lineHeight: 1.75,
    marginBottom: theme.spacing(3),
  },
  socialLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
  },
  socialLink: {
    color: '#64748b', // slate-500
    transition: 'color 0.2s ease',
    '&:hover': {
      color: '#ffffff',
    },
  },
  footerColumn: {
    [theme.breakpoints.down('sm')]: {
      marginBottom: theme.spacing(4),
    },
  },
  columnTitle: {
    fontSize: '1rem',
    fontWeight: 700,
    color: '#ffffff',
    marginBottom: theme.spacing(3),
  },
  columnList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  columnItem: {
    marginBottom: theme.spacing(2),
  },
  columnLink: {
    fontSize: '0.875rem',
    color: '#64748b', // slate-500
    textDecoration: 'none',
    transition: 'color 0.2s ease',
    '&:hover': {
      color: '#34d399', // emerald-400
    },
  },
  footerBottom: {
    borderTop: '1px solid #1e293b', // slate-900
    paddingTop: theme.spacing(4),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    [theme.breakpoints.up('md')]: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
  },
  copyright: {
    fontSize: '0.75rem',
    color: '#475569', // slate-600
  },
  madeWith: {
    fontSize: '0.75rem',
    color: '#475569', // slate-600
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
  },
  heart: {
      color: '#10b981', // emerald-500
    },
}));

const Footer = ({ colors }) => {
  const classes = useStyles();
  const colorMode = React.useContext(ColorModeContext);
  const { footerDescription, footerCopyright, footerIcon } = useLandingSettings();
  const backendUrl = getBackendUrl();
  
  const bgColor = colors?.colorBackground || '#0f172a';
  const primaryColor = colors?.colorPrimary || '#10b981';
  const textPrimary = colors?.colorTextPrimary || '#ffffff';
  const textSecondary = colors?.colorTextSecondary || '#94a3b8';
  const borderColor = colors?.colorBorder || '#1e293b';
  
  const appName = colorMode.appName || 'HelpchatsV2';
  const appNameParts = appName.split(/(AI|V2|2)/i);
  const appNameMain = appNameParts[0];
  const appNameSuffix = appNameParts.slice(1).join('');

  return (
    <Box 
      component="footer" 
      className={classes.footer}
      style={{
        backgroundColor: bgColor,
        borderTop: `1px solid ${borderColor}`,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={6} className={classes.footerContent}>
          <Grid item xs={12} md={4} className={classes.footerColumn}>
            <Box className={classes.logoContainer}>
              <Box className={classes.logoIcon} style={{ backgroundColor: primaryColor, color: bgColor }}>
                {footerIcon || '💬'}
              </Box>
              <Typography className={classes.logoText} style={{ color: textPrimary }}>
                {appNameMain}
                {appNameSuffix && <span style={{ color: primaryColor }}>{appNameSuffix}</span>}
              </Typography>
            </Box>
            <Typography className={classes.footerDescription} style={{ color: textSecondary }}>
              {footerDescription || 'A solução definitiva para empresas que buscam excelência no atendimento via WhatsApp utilizando o poder da Inteligência Artificial.'}
            </Typography>
            <Box className={classes.socialLinks}>
              <a 
                href="#" 
                className={classes.socialLink} 
                aria-label="Twitter"
                style={{ color: textSecondary }}
                onMouseEnter={(e) => e.currentTarget.style.color = textPrimary}
                onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
              >
                <Twitter />
              </a>
              <a 
                href="#" 
                className={classes.socialLink} 
                aria-label="LinkedIn"
                style={{ color: textSecondary }}
                onMouseEnter={(e) => e.currentTarget.style.color = textPrimary}
                onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
              >
                <LinkedIn />
              </a>
              <a 
                href="#" 
                className={classes.socialLink} 
                aria-label="Instagram"
                style={{ color: textSecondary }}
                onMouseEnter={(e) => e.currentTarget.style.color = textPrimary}
                onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
              >
                <Instagram />
              </a>
              <a 
                href="#" 
                className={classes.socialLink} 
                aria-label="Facebook"
                style={{ color: textSecondary }}
                onMouseEnter={(e) => e.currentTarget.style.color = textPrimary}
                onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
              >
                <Facebook />
              </a>
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={2} className={classes.footerColumn}>
            <Typography className={classes.columnTitle} style={{ color: textPrimary }}>Produto</Typography>
            <ul className={classes.columnList}>
              <li className={classes.columnItem}>
                <a 
                  href="#features" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Funcionalidades
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#pricing" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Preços
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Integrações
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  API Docs
                </a>
              </li>
            </ul>
          </Grid>

          <Grid item xs={12} sm={6} md={2} className={classes.footerColumn}>
            <Typography className={classes.columnTitle} style={{ color: textPrimary }}>Empresa</Typography>
            <ul className={classes.columnList}>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Sobre Nós
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Carreiras
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Blog
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Contato
                </a>
              </li>
            </ul>
          </Grid>

          <Grid item xs={12} sm={6} md={2} className={classes.footerColumn}>
            <Typography className={classes.columnTitle} style={{ color: textPrimary }}>Legal</Typography>
            <ul className={classes.columnList}>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Termos de Uso
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Privacidade
                </a>
              </li>
              <li className={classes.columnItem}>
                <a 
                  href="#" 
                  className={classes.columnLink}
                  style={{ color: textSecondary }}
                  onMouseEnter={(e) => e.currentTarget.style.color = primaryColor}
                  onMouseLeave={(e) => e.currentTarget.style.color = textSecondary}
                >
                  Cookies
                </a>
              </li>
            </ul>
          </Grid>
        </Grid>

        <Box className={classes.footerBottom} style={{ borderTop: `1px solid ${borderColor}` }}>
          <Typography className={classes.copyright} style={{ color: textSecondary }}>
            {footerCopyright || `© ${new Date().getFullYear()} ${appName}. Todos os direitos reservados.`}
          </Typography>
          <Typography className={classes.madeWith} style={{ color: textSecondary }}>
            Feito com <span style={{ color: primaryColor }}>♥</span> para empresas que buscam o próximo nível.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;

