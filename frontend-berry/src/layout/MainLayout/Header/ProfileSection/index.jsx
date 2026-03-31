import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Transitions from 'ui-component/extended/Transitions';
import Customization from 'layout/Customization';
import useAuth from 'hooks/useAuth';
import useConfig from 'hooks/useConfig';
import { getBackendUrl } from 'config';

// assets
import { IconLogout, IconSettings, IconUser } from '@tabler/icons-react';

// ==============================|| PROFILE MENU ||============================== //

export default function ProfileSection() {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  const [open, setOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const anchorRef = useRef(null);

  const avatarUrl = user?.profileImage
    ? `${getBackendUrl()}/public/company${user.companyId}/user/${user.profileImage}`
    : null;

  const profileLabel = {
    admin: 'Administrador', user: 'Atendente', lider: 'Líder', apoiador: 'Apoiador',
    assessor: 'Assessor(a)', secretario: 'Secretário(a)', coordenador: 'Coordenador(a)',
    diretor: 'Diretor(a)', chefe_gabinete: 'Chefe de Gabinete', motorista: 'Motorista',
    seguranca: 'Segurança', outro: 'Outro'
  }[user?.profile] || 'Atendente';

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error(err);
    }
  };

  const handleListItemClick = (event, index, route = '') => {
    setSelectedIndex(index);
    handleClose(event);
    if (route) navigate(route);
  };

  const handleToggle = () => setOpen((prev) => !prev);
  const handleCustomToggle = () => setCustomOpen((prev) => !prev);

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) return;
    setOpen(false);
  };

  const prevOpen = useRef(open);
  useEffect(() => {
    if (prevOpen.current === true && open === false) anchorRef.current.focus();
    prevOpen.current = open;
  }, [open]);

  const isDark = theme.palette.mode === 'dark';

  return (
    <>
      <Chip
        slotProps={{ label: { sx: { lineHeight: 0 } } }}
        sx={{
          ml: 2, height: '48px', alignItems: 'center', borderRadius: '27px', pr: 0.5,
          transition: 'all .2s ease-in-out',
          bgcolor: isDark ? 'dark.main' : 'primary.light',
          color: isDark ? 'secondary.main' : 'primary.main',
          '&.MuiChip-root:hover, &.MuiChip-clickable:hover': {
            bgcolor: isDark ? `${theme.palette.secondary.dark} !important` : `${theme.palette.primary.main} !important`,
            color: isDark ? `${theme.palette.secondary.light} !important` : `${theme.palette.primary.light} !important`,
            '& svg': {
              stroke: isDark ? `${theme.palette.secondary.light} !important` : `${theme.palette.primary.light} !important`
            }
          }
        }}
        icon={
          <Avatar
            src={avatarUrl}
            alt={user?.name}
            sx={{ typography: 'mediumAvatar', margin: '8px 0 8px 8px !important', cursor: 'pointer' }}
            color="inherit"
          >
            {user?.name?.[0]?.toUpperCase()}
          </Avatar>
        }
        label={
          <Tooltip title="Personalizar tema" arrow>
            <Box
              onClick={(e) => { e.stopPropagation(); handleCustomToggle(); }}
              sx={{
                width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', borderRadius: '50%', color: 'inherit',
                '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } },
                animation: 'spin 2s linear infinite'
              }}
              role="button"
              aria-label="Personalizar tema"
            >
              <IconSettings stroke={1.5} size="28px" />
            </Box>
          </Tooltip>
        }
        ref={anchorRef}
        aria-controls={open ? 'menu-list-grow' : undefined}
        aria-haspopup="true"
        onClick={handleToggle}
        aria-label="user-account"
      />
      <Customization open={customOpen} onToggle={handleCustomToggle} />
      <Popper
        placement="bottom"
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        modifiers={[{ name: 'offset', options: { offset: [0, 14] } }]}
      >
        {({ TransitionProps }) => (
          <ClickAwayListener onClickAway={handleClose}>
            <Transitions in={open} {...TransitionProps}>
              <Paper>
                {open && (
                  <MainCard border={false} elevation={16} content={false} boxShadow shadow={theme.shadows[16]}>
                    <Box sx={{ p: 2, pb: 2 }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Avatar
                          src={avatarUrl}
                          alt={user?.name}
                          sx={{ width: 44, height: 44 }}
                        >
                          {user?.name?.[0]?.toUpperCase()}
                        </Avatar>
                        <Stack>
                          <Typography variant="h4">{user?.name}</Typography>
                          <Typography variant="subtitle2" color="text.secondary">{profileLabel}</Typography>
                          {user?.email && (
                            <Typography variant="caption" color="text.secondary">{user.email}</Typography>
                          )}
                        </Stack>
                      </Stack>
                    </Box>
                    <Divider />
                    <Box sx={{ p: 2, pt: 0 }}>
                      <List
                        component="nav"
                        sx={{
                          width: '100%', maxWidth: 350, minWidth: 280,
                          borderRadius: `${borderRadius}px`,
                          '& .MuiListItemButton-root': { mt: 0.5 }
                        }}
                      >
                        <ListItemButton
                          sx={{ borderRadius: `${borderRadius}px` }}
                          selected={selectedIndex === 0}
                          onClick={(event) => handleListItemClick(event, 0, '/helpchat/settings')}
                        >
                          <ListItemIcon><IconSettings stroke={1.5} size="20px" /></ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">Configurações</Typography>} />
                        </ListItemButton>
                        <ListItemButton
                          sx={{ borderRadius: `${borderRadius}px` }}
                          selected={selectedIndex === 1}
                          onClick={(event) => handleListItemClick(event, 1, '/helpchat/users')}
                        >
                          <ListItemIcon><IconUser stroke={1.5} size="20px" /></ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">Meu Perfil</Typography>} />
                        </ListItemButton>
                        <ListItemButton
                          sx={{ borderRadius: `${borderRadius}px` }}
                          selected={selectedIndex === 2}
                          onClick={handleLogout}
                        >
                          <ListItemIcon><IconLogout stroke={1.5} size="20px" /></ListItemIcon>
                          <ListItemText primary={<Typography variant="body2">Sair</Typography>} />
                        </ListItemButton>
                      </List>
                    </Box>
                  </MainCard>
                )}
              </Paper>
            </Transitions>
          </ClickAwayListener>
        )}
      </Popper>
    </>
  );
}
