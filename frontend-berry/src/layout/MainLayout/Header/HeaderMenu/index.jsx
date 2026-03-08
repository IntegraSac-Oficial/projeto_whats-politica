import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Grow from '@mui/material/Grow';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Typography from '@mui/material/Typography';

// project imports
import useAuth from 'hooks/useAuth';

// assets
import { IconChevronDown } from '@tabler/icons-react';

// menu items
import helpchatManagement, { helpchatTickets, helpchatSales, helpchatCampaigns, helpchatAdmin } from 'menu-items/helpchat';

// ==============================|| HEADER MENU - DROPDOWN ||============================== //

function MenuDropdown({ menu, isSuper }) {
  const theme = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  // The collapse child inside the group
  const collapse = menu.children?.[0];
  if (!collapse) return null;

  const Icon = collapse.icon;
  const items = (collapse.children || []).filter((item) => !item.superOnly || isSuper);

  // Check if any child is active
  const isActive = items.some((item) => pathname === item.url);

  const handleOpen = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleNavigate = (url) => {
    navigate(url);
    handleClose();
  };

  return (
    <Box onMouseLeave={handleClose}>
      <Button
        onMouseEnter={handleOpen}
        onClick={handleOpen}
        sx={{
          px: 1.25,
          py: 0.5,
          borderRadius: 1.5,
          textTransform: 'none',
          color: isActive ? 'primary.main' : 'text.primary',
          bgcolor: isActive ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
          '&:hover': {
            bgcolor: alpha(theme.palette.primary.main, 0.08)
          },
          minWidth: 'auto',
          gap: 0.25
        }}
        endIcon={
          <IconChevronDown
            size="14px"
            stroke={2}
            style={{
              transition: 'transform 0.2s',
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)'
            }}
          />
        }
      >
        {Icon && <Icon stroke={1.5} size="18px" />}
        <Typography variant="body2" sx={{ fontWeight: isActive ? 600 : 500, ml: 0.5 }}>
          {collapse.title}
        </Typography>
      </Button>

      <Popper
        open={open}
        anchorEl={anchorEl}
        placement="bottom-start"
        transition
        disablePortal={false}
        sx={{ zIndex: 2001 }}
      >
        {({ TransitionProps }) => (
          <Grow {...TransitionProps} style={{ transformOrigin: 'top left' }}>
            <Paper
              elevation={8}
              sx={{
                mt: 0.5,
                py: 0.75,
                borderRadius: 2,
                minWidth: 200,
                maxHeight: 'calc(100vh - 100px)',
                overflowY: 'auto',
                bgcolor: 'background.paper'
              }}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <Box>
                  {items.map((item) => {
                    const ItemIcon = item.icon;
                    const isItemActive = pathname === item.url;
                    return (
                      <ListItemButton
                        key={item.id}
                        selected={isItemActive}
                        onClick={() => handleNavigate(item.url)}
                        sx={{
                          py: 0.75,
                          px: 2,
                          borderRadius: 1,
                          mx: 0.5,
                          '&.Mui-selected': {
                            bgcolor: alpha(theme.palette.primary.main, 0.1),
                            '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.15) }
                          }
                        }}
                      >
                        {ItemIcon && (
                          <ListItemIcon sx={{ minWidth: 32, color: isItemActive ? 'primary.main' : 'text.secondary' }}>
                            <ItemIcon stroke={1.5} size="18px" />
                          </ListItemIcon>
                        )}
                        <ListItemText
                          primary={
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: isItemActive ? 600 : 400, color: isItemActive ? 'primary.main' : 'text.primary' }}
                            >
                              {item.title}
                            </Typography>
                          }
                        />
                      </ListItemButton>
                    );
                  })}
                </Box>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </Box>
  );
}

// ==============================|| HEADER MENU ||============================== //

const menuGroups = [helpchatManagement, helpchatTickets, helpchatSales, helpchatCampaigns, helpchatAdmin];

export default function HeaderMenu() {
  const { user } = useAuth();
  const isSuper = user?.super === true;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
      {menuGroups.map((group) => (
        <MenuDropdown key={group.id} menu={group} isSuper={isSuper} />
      ))}
    </Box>
  );
}
