import { useEffect, useRef, useState, useCallback, useContext, memo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { format } from 'date-fns';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Transitions from 'ui-component/extended/Transitions';
import NotificationList from './NotificationList';
import HelpChatAuthContext from 'contexts/HelpChatAuthContext';
import api from 'services/api';
import toastError from 'utils/toastError';
import { resolveContactAvatar } from 'utils/avatar';

// assets
import { IconBell } from '@tabler/icons-react';
import alertSoundFile from 'assets/sound.mp3';

// ==============================|| NOTIFICATION - HELPCHAT ||============================== //

function NotificationSection() {
  const theme = useTheme();
  const downMD = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();

  const { user, socket } = useContext(HelpChatAuthContext);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [, setDesktopNotifications] = useState([]);

  const [showTicketWithoutQueue, setShowTicketWithoutQueue] = useState(false);
  const [showNotificationPending, setShowNotificationPending] = useState(true);
  const [showGroupNotification, setShowGroupNotification] = useState(false);
  const showGroupNotificationRef = useRef(false);

  const anchorRef = useRef(null);
  const ticketIdRef = useRef(null);
  const soundRef = useRef(null);
  const handleNotificationsRef = useRef(null);

  // Parse current ticket ID from URL
  useEffect(() => {
    const parts = location.pathname.split('/');
    const idx = parts.indexOf('tickets');
    ticketIdRef.current = idx !== -1 ? parts[idx + 1] : null;
  }, [location.pathname]);

  // Request desktop notification permission
  useEffect(() => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }, []);

  // Initialize audio
  useEffect(() => {
    try {
      soundRef.current = new Audio(alertSoundFile);
      soundRef.current.volume = 0.8;
    } catch (_) {
      // Audio not supported
    }
  }, []);

  const playSound = useCallback(() => {
    try {
      if (soundRef.current) {
        soundRef.current.currentTime = 0;
        soundRef.current.play().catch(() => {});
      }
    } catch (_) {
      // noop
    }
  }, []);

  // Fetch initial pending tickets
  useEffect(() => {
    if (!user?.id) return;

    const fetchPending = async () => {
      try {
        const { data } = await api.get('/tickets', {
          params: { status: 'pending', showAll: 'false', pageNumber: 1 }
        });
        if (data?.tickets && Array.isArray(data.tickets)) {
          const filtered = data.tickets.filter((t) => {
            if (t.isGroup) {
              return showGroupNotification && t.whatsapp?.groupAsTicket === 'enabled' && t.status === 'pending';
            }
            return t.status === 'pending';
          });
          setNotifications(filtered);
        }
      } catch (err) {
        toastError(err);
      }
    };

    fetchPending();
  }, [user?.id, showGroupNotification]);

  // Fetch user settings
  useEffect(() => {
    if (!user?.id) return;

    const fetchSettings = async () => {
      try {
        const { data } = await api.get(`/companySettings/${user.companyId}`);
        const arr = Array.isArray(data) ? data : [];
        const pendingSetting = arr.find((s) => s.key === 'showNotificationPending');
        if (pendingSetting?.value === 'true' || pendingSetting?.value === true) {
          setShowNotificationPending(true);
        }
      } catch (_) {
        // noop
      }

      if (user.allTicket === 'enabled') {
        setShowTicketWithoutQueue(true);
      }

      if (user.showGroupNotifications !== undefined) {
        const val = user.showGroupNotifications === true;
        setShowGroupNotification(val);
        showGroupNotificationRef.current = val;
      } else {
        const val = user.allowGroup === true;
        setShowGroupNotification(val);
        showGroupNotificationRef.current = val;
      }
    };

    fetchSettings();
  }, [user]);

  // Desktop notification handler
  const handleDesktopNotification = useCallback(
    (data) => {
      const { message, contact, ticket } = data;

      if (ticket?.isGroup) {
        const userShowGroup =
          user?.showGroupNotifications !== undefined ? user.showGroupNotifications === true : user?.allowGroup === true;
        if (!userShowGroup || showGroupNotification === false) return;
      }

      const options = {
        body: `${message.body} - ${format(new Date(), 'HH:mm')}`,
        icon: resolveContactAvatar(contact),
        tag: ticket.id,
        renotify: true
      };

      const notif = new Notification(`Mensagem de ${contact.name}`, options);

      notif.onclick = (e) => {
        e.preventDefault();
        window.focus();
        navigate(`/helpchat/tickets/${ticket.uuid}`);
      };

      setDesktopNotifications((prev) => {
        const idx = prev.findIndex((n) => n.tag === notif.tag);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = notif;
          return updated;
        }
        return [notif, ...prev];
      });

      playSound();
    },
    [user, showGroupNotification, navigate, playSound]
  );

  useEffect(() => {
    handleNotificationsRef.current = handleDesktopNotification;
  }, [handleDesktopNotification]);

  // Socket listeners
  useEffect(() => {
    if (!user?.id || !socket?.on) return;

    const companyId = user.companyId;

    const onConnect = () => {
      socket.emit('joinNotification');
    };

    const onTicketUpdate = (data) => {
      if (data.action === 'update' && data.ticket) {
        if (data.ticket.status !== 'pending') {
          setNotifications((prev) => prev.filter((t) => t.id !== data.ticket.id));
          setDesktopNotifications((prev) => {
            const idx = prev.findIndex((n) => n.tag === String(data.ticket.id));
            if (idx !== -1) {
              prev[idx].close();
              const updated = [...prev];
              updated.splice(idx, 1);
              return updated;
            }
            return prev;
          });
        } else {
          setNotifications((prev) => {
            const idx = prev.findIndex((t) => t.id === data.ticket.id);
            if (idx !== -1) {
              const updated = [...prev];
              updated[idx] = data.ticket;
              return updated;
            }
            return [...prev, data.ticket];
          });
        }
      }

      if (data.action === 'delete') {
        setNotifications((prev) => prev.filter((t) => t.id !== data.ticketId));
        setDesktopNotifications((prev) => {
          const idx = prev.findIndex((n) => n.tag === String(data.ticketId));
          if (idx !== -1) {
            prev[idx].close();
            const updated = [...prev];
            updated.splice(idx, 1);
            return updated;
          }
          return prev;
        });
      }
    };

    const onAppMessage = (data) => {
      // Block group notifications if disabled
      if (data.ticket?.isGroup) {
        const userShowGroup =
          user?.showGroupNotifications !== undefined ? user.showGroupNotifications === true : user?.allowGroup === true;
        if (showGroupNotificationRef.current === false || !userShowGroup) return;
      }

      let pendingBeepPlayed = false;
      const isGroup = data.ticket?.isGroup === true;
      const validStatus = isGroup
        ? data.ticket?.status === 'pending' || data.ticket?.status === 'group'
        : data.ticket?.status === 'pending';

      if (
        data.action === 'create' &&
        validStatus &&
        !data.message.fromMe &&
        (data.ticket?.userId === user?.id || !data.ticket?.userId) &&
        (user?.queues?.some((q) => q.id === data.ticket.queueId) || (!data.ticket.queueId && showTicketWithoutQueue)) &&
        !['lgpd', 'nps'].includes(data.ticket?.status) &&
        (isGroup ? showGroupNotificationRef.current : showNotificationPending)
      ) {
        setNotifications((prev) => {
          const idx = prev.findIndex((t) => t.id === data.ticket.id);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = data.ticket;
            return updated;
          }
          return [data.ticket, ...prev];
        });

        const isSameVisible =
          data.message.ticketId === ticketIdRef.current && document.visibilityState === 'visible';
        const isOtherUser = data.ticket.userId && data.ticket.userId !== user?.id;

        if (!isSameVisible && !isOtherUser && handleNotificationsRef.current) {
          handleNotificationsRef.current(data);
          pendingBeepPlayed = true;
        }
      }

      // Sound for non-group non-pending messages
      if (
        data.action === 'create' &&
        !data.message.fromMe &&
        !data.ticket?.isGroup &&
        !['lgpd', 'nps'].includes(data.ticket?.status) &&
        (data.ticket?.userId === user?.id || !data.ticket?.userId) &&
        (user?.queues?.some((q) => q.id === data.ticket.queueId) || (!data.ticket.queueId && showTicketWithoutQueue))
      ) {
        const isSameVisible =
          data.message.ticketId === ticketIdRef.current && document.visibilityState === 'visible';
        if (!isSameVisible && !pendingBeepPlayed) {
          playSound();
        }
      }
    };

    socket.on('connect', onConnect);
    socket.on(`company-${companyId}-ticket`, onTicketUpdate);
    socket.on(`company-${companyId}-appMessage`, onAppMessage);

    // Emit join on mount if already connected
    if (socket.connected) {
      socket.emit('joinNotification');
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off(`company-${companyId}-ticket`, onTicketUpdate);
      socket.off(`company-${companyId}-appMessage`, onAppMessage);
    };
  }, [user, socket, showTicketWithoutQueue, showNotificationPending, showGroupNotification, playSound]);

  // Update document title with notification count
  useEffect(() => {
    const numbers = '⓿➊➋➌➍➎➏➐➑➒➓⓫⓬⓭⓮⓯⓰⓱⓲⓳⓴';
    const appName = localStorage.getItem('appName') || 'HelpChats';
    if (notifications.length > 0) {
      if (notifications.length < 21) {
        document.title = numbers.substring(notifications.length, notifications.length + 1) + ' - ' + appName;
      } else {
        document.title = '(' + notifications.length + ') ' + appName;
      }
    } else {
      document.title = appName;
    }
  }, [notifications.length]);

  // Popover handlers
  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const handleClose = useCallback(
    (event) => {
      if (anchorRef.current && anchorRef.current.contains(event.target)) return;
      setOpen(false);
    },
    []
  );

  const handleNotificationClick = useCallback(
    (ticket) => {
      setOpen(false);
      navigate(`/helpchat/tickets/${ticket.uuid}`);
    },
    [navigate]
  );

  const prevOpen = useRef(open);
  useEffect(() => {
    if (prevOpen.current === true && open === false) {
      anchorRef.current?.focus();
    }
    prevOpen.current = open;
  }, [open]);

  const notificationCount = notifications.length;

  return (
    <>
      <Box sx={{ ml: 2 }}>
        <Badge
          badgeContent={notificationCount}
          color="error"
          max={99}
          invisible={notificationCount === 0}
          overlap="circular"
          sx={{
            '& .MuiBadge-badge': {
              fontSize: '0.65rem',
              height: 18,
              minWidth: 18
            }
          }}
        >
          <Avatar
            variant="rounded"
            sx={{
              ...theme.typography.commonAvatar,
              ...theme.typography.mediumAvatar,
              transition: 'all .2s ease-in-out',
              color: theme.vars.palette.primary.dark,
              background: theme.vars.palette.primary.light,
              '&:hover, &[aria-controls="menu-list-grow"]': {
                color: theme.vars.palette.primary.light,
                background: theme.vars.palette.primary.dark
              },
              ...theme.applyStyles('dark', {
                color: theme.vars.palette.primary.dark,
                background: theme.vars.palette.dark.main,
                '&:hover, &[aria-controls="menu-list-grow"]': {
                  color: theme.vars.palette.primary.light,
                  background: theme.vars.palette.primary.dark
                }
              })
            }}
            ref={anchorRef}
            aria-controls={open ? 'menu-list-grow' : undefined}
            aria-haspopup="true"
            onClick={handleToggle}
          >
            <IconBell stroke={1.5} size="20px" />
          </Avatar>
        </Badge>
      </Box>
      <Popper
        placement={downMD ? 'bottom' : 'bottom-end'}
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        modifiers={[{ name: 'offset', options: { offset: [downMD ? 5 : 0, 20] } }]}
      >
        {({ TransitionProps }) => (
          <ClickAwayListener onClickAway={handleClose}>
            <Transitions position={downMD ? 'top' : 'top-right'} in={open} {...TransitionProps}>
              <Paper>
                {open && (
                  <MainCard border={false} elevation={16} content={false} boxShadow shadow={theme.shadows[16]} sx={{ maxWidth: 370 }}>
                    <Stack sx={{ gap: 0 }}>
                      <Stack
                        direction="row"
                        sx={{ alignItems: 'center', justifyContent: 'space-between', pt: 2, px: 2, pb: 1 }}
                      >
                        <Typography variant="subtitle1">Notificações</Typography>
                        {notificationCount > 0 && (
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {notificationCount} pendente{notificationCount !== 1 ? 's' : ''}
                          </Typography>
                        )}
                      </Stack>
                      <Divider />
                      <Box
                        sx={{
                          maxHeight: 'calc(100vh - 205px)',
                          overflowY: 'auto',
                          overflowX: 'hidden',
                          '&::-webkit-scrollbar': { width: 5 }
                        }}
                      >
                        {notifications.length === 0 ? (
                          <ListItem>
                            <ListItemText>
                              <Typography
                                variant="body2"
                                sx={{ textAlign: 'center', py: 2, color: 'text.secondary' }}
                              >
                                Nenhuma notificação.
                              </Typography>
                            </ListItemText>
                          </ListItem>
                        ) : (
                          <NotificationList
                            notifications={notifications}
                            onNotificationClick={handleNotificationClick}
                          />
                        )}
                      </Box>
                    </Stack>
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

export default memo(NotificationSection);
