import PropTypes from 'prop-types';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';

// material-ui
import { useTheme, styled } from '@mui/material/styles';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Link from '@mui/material/Link';
import Box from '@mui/material/Box';

// project imports
import Logo from 'ui-component/Logo';
import { buildImageUrl } from 'hooks/useLandingSettings';

// assets
import XIcon from '@mui/icons-material/X';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';

// Link - custom style
const FooterLink = styled(Link)(({ theme }) => ({
  color: theme.vars.palette.text.hint,
  ...theme.applyStyles('dark', { color: theme.vars.palette.text.secondary }),
  '&:hover, &:active': { color: theme.vars.palette.secondary[200] }
}));

/**
 * Detecta se uma string é um emoji (não é um filename de imagem).
 */
const isEmoji = (str) => {
  if (!str) return false;
  if (str.includes('.') || str.includes('/')) return false;
  return true;
};

// =============================|| LANDING - FOOTER SECTION ||============================= //

export default function FooterSection({ settings = {} }) {
  const theme = useTheme();
  const {
    footerDescription,
    footerCopyright,
    footerIcon,
    socialTwitter,
    socialLinkedin,
    socialInstagram,
    socialFacebook,
    footerColumns
  } = settings;

  const [iconImgError, setIconImgError] = useState(false);
  const textColor = { color: 'text.hint', ...theme.applyStyles('dark', { color: 'text.secondary' }) };

  const columns = Array.isArray(footerColumns) ? footerColumns : [
    { title: 'Produto', links: [{ label: 'Recursos', url: '#' }, { label: 'Preços', url: '#' }, { label: 'Integrações', url: '#' }] },
    { title: 'Suporte', links: [{ label: 'Central de Ajuda', url: '#' }, { label: 'Documentação', url: '#' }, { label: 'Contato', url: '#' }] },
    { title: 'Legal', links: [{ label: 'Termos de Uso', url: '#' }, { label: 'Privacidade', url: '#' }, { label: 'LGPD', url: '#' }] }
  ];

  const renderFooterIcon = () => {
    if (!footerIcon) return null;
    if (isEmoji(footerIcon)) {
      return <Typography variant="h2" component="span">{footerIcon}</Typography>;
    }
    const iconUrl = buildImageUrl(footerIcon);
    if (!iconUrl || iconImgError) return null;
    return (
      <Box
        component="img"
        src={iconUrl}
        alt="Footer icon"
        onError={() => setIconImgError(true)}
        sx={{ maxHeight: 48, maxWidth: 48, objectFit: 'contain' }}
      />
    );
  };

  const socialLinks = [
    { url: socialTwitter, icon: <XIcon />, label: 'Twitter', hoverColor: 'primary.main' },
    { url: socialLinkedin, icon: <LinkedInIcon />, label: 'LinkedIn', hoverColor: 'info.main' },
    { url: socialInstagram, icon: <InstagramIcon />, label: 'Instagram', hoverColor: 'error.main' },
    { url: socialFacebook, icon: <FacebookIcon />, label: 'Facebook', hoverColor: 'info.main' }
  ].filter((s) => s.url);

  return (
    <>
      <Container sx={{ mb: 15 }}>
        <Grid container spacing={6}>
          <Grid size={12}>
            <Grid container spacing={8}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Stack sx={{ gap: { xs: 2, md: 5 } }}>
                  <Typography component={RouterLink} to="/" aria-label="theme-logo">
                    <Logo dark />
                  </Typography>
                  {renderFooterIcon()}
                  <Typography variant="body2" sx={{ ...textColor }}>
                    {footerDescription}
                  </Typography>
                  {socialLinks.length > 0 && (
                    <Stack direction="row" spacing={1}>
                      {socialLinks.map((social) => (
                        <IconButton
                          key={social.label}
                          size="small"
                          aria-label={social.label}
                          component={Link}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Box sx={{ color: 'text.secondary', '&:hover': { color: social.hoverColor } }}>
                            {social.icon}
                          </Box>
                        </IconButton>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 8 }}>
                <Grid container spacing={{ xs: 5, md: 2 }}>
                  {columns.map((col, index) => (
                    <Grid key={index} size={{ xs: 6, sm: 3 }}>
                      <Stack sx={{ gap: { xs: 3, md: 5 } }}>
                        <Typography variant="h4" sx={{ fontWeight: 500, ...textColor }}>
                          {col.title}
                        </Typography>
                        <Stack sx={{ gap: { xs: 1.5, md: 2.5 } }}>
                          {Array.isArray(col.links) && col.links.map((link, linkIdx) => (
                            <FooterLink key={linkIdx} href={link.url || '#'} target="_blank" underline="none">
                              {link.label}
                            </FooterLink>
                          ))}
                        </Stack>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>
      <Box sx={{ bgcolor: 'dark.dark', py: { xs: 3, sm: 1.5 } }}>
        <Container>
          <Typography sx={{ color: 'text.secondary', textAlign: 'center' }}>
            {footerCopyright}
          </Typography>
        </Container>
      </Box>
    </>
  );
}

FooterSection.propTypes = { settings: PropTypes.object };
