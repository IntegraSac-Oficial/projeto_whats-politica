import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import AvatarGroup from '@mui/material/AvatarGroup';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Collapse from '@mui/material/Collapse';
import Fade from '@mui/material/Fade';
import Grid from '@mui/material/Grid';
import { useTheme, alpha } from '@mui/material/styles';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { getBackendUrl } from 'config';

// assets
import {
  IconEye, IconClock, IconUsers, IconUser, IconMessageCircle,
  IconAlertTriangle, IconWifi, IconGitBranch, IconMessage,
  IconPhoto, IconVideo, IconFileText, IconFile, IconAddressBook,
  IconMapPin, IconMusic, IconSearch, IconRefresh, IconPoint,
  IconMessages, IconUserCheck, IconClockHour4, IconBellRinging,
  IconChevronDown, IconChevronUp, IconArrowRight
} from '@tabler/icons-react';

const backendUrl = getBackendUrl();

// ==============================|| HELPERS ||============================== //

const getMediaTypeInfo = (type) => {
  const typeMap = {
    image: { icon: IconPhoto, label: 'Imagem' },
    video: { icon: IconVideo, label: 'Vídeo' },
    audio: { icon: IconMusic, label: 'Áudio' },
    voice: { icon: IconMusic, label: 'Gravação de Voz' },
    document: { icon: IconFileText, label: 'Documento' },
    pdf: { icon: IconFileText, label: 'PDF' },
    contact: { icon: IconAddressBook, label: 'Contato' },
    location: { icon: IconMapPin, label: 'Localização' },
    sticker: { icon: IconPhoto, label: 'Figurinha' },
    gif: { icon: IconPhoto, label: 'GIF' }
  };
  return typeMap[type] || { icon: IconFile, label: 'Arquivo' };
};

const parseLastMessage = (msg) => {
  if (!msg) return '';
  if (msg === 'Contato' || msg.startsWith('Contato:')) return msg;
  if (msg.startsWith('media:')) {
    const parts = msg.slice(6).split('|');
    const type = parts[0];
    const rawCaption = parts.length > 2 ? parts.slice(2).join('|') : '';
    const caption = rawCaption.replace(/^\|+|\|+$/g, '').trim();
    const { label } = getMediaTypeInfo(type);
    if (caption && !caption.match(/^\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx)$/i)) {
      return `${label}: ${caption}`;
    }
    return label;
  }
  const clean = msg.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > 50 ? clean.substring(0, 50) + '...' : clean;
};

const formatTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

const getTimeSince = (date) => {
  if (!date) return '';
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
};

// ==============================|| STAT CARD ||============================== //

function StatCard({ icon: Icon, label, value, color, bgcolor }) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        display: 'flex', alignItems: 'center', gap: 1.5,
        p: 2, borderRadius: 2,
        bgcolor: bgcolor || alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.08),
        border: '1px solid',
        borderColor: alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.15),
        minWidth: 160, flex: 1
      }}
    >
      <Avatar
        sx={{
          width: 40, height: 40,
          bgcolor: alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.15),
          color: theme.palette[color]?.main || theme.palette.primary.main
        }}
      >
        <Icon size={20} stroke={1.5} />
      </Avatar>
      <Box>
        <Typography sx={{ fontSize: '1.4rem', fontWeight: 700, lineHeight: 1.2 }}>
          {value}
        </Typography>
        <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontWeight: 500 }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

// ==============================|| TICKET CARD (ENHANCED) ||============================== //

function TicketCard({ ticket, onView }) {
  const theme = useTheme();
  const hasUnread = Number(ticket.unreadMessages) > 0;
  const timeSince = getTimeSince(ticket.updatedAt);
  const contactPic = ticket.contact?.urlPicture || ticket.contact?.profilePicUrl;

  return (
    <Box
      onClick={() => onView(ticket.uuid)}
      sx={{
        p: 1.25, mb: 0.75, borderRadius: 2,
        border: '1px solid',
        borderColor: hasUnread ? alpha(theme.palette.success.main, 0.4) : 'divider',
        bgcolor: hasUnread ? alpha(theme.palette.success.main, 0.03) : 'background.paper',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        '&:hover': {
          bgcolor: hasUnread ? alpha(theme.palette.success.main, 0.06) : alpha(theme.palette.primary.main, 0.04),
          borderColor: theme.palette.primary.main,
          transform: 'translateX(2px)',
          boxShadow: `0 2px 8px ${alpha(theme.palette.primary.main, 0.1)}`
        }
      }}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start">
        {/* Contact avatar */}
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          badgeContent={
            hasUnread ? (
              <Box sx={{
                width: 16, height: 16, borderRadius: '50%',
                bgcolor: 'success.main', color: '#fff',
                fontSize: '0.6rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid', borderColor: 'background.paper'
              }}>
                {ticket.unreadMessages > 9 ? '9+' : ticket.unreadMessages}
              </Box>
            ) : null
          }
        >
          <Avatar
            src={contactPic}
            sx={{ width: 36, height: 36, fontSize: '0.8rem' }}
          >
            {(ticket.contact?.name || '?')[0]?.toUpperCase()}
          </Avatar>
        </Badge>

        {/* Content */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography noWrap sx={{ fontWeight: 600, fontSize: '0.82rem', maxWidth: 160 }}>
              {ticket.contact?.name || 'Sem nome'}
            </Typography>
            <Typography sx={{
              fontSize: '0.68rem',
              color: hasUnread ? 'success.main' : 'text.secondary',
              fontWeight: hasUnread ? 600 : 400
            }}>
              {timeSince}
            </Typography>
          </Stack>

          {ticket.lastMessage && (
            <Typography noWrap sx={{
              fontSize: '0.73rem', color: 'text.secondary', mt: 0.25,
              display: 'flex', alignItems: 'center', gap: 0.5
            }}>
              {parseLastMessage(ticket.lastMessage)}
            </Typography>
          )}

          <Stack direction="row" spacing={0.5} mt={0.5} alignItems="center">
            {ticket.queue && (
              <Chip
                size="small"
                label={ticket.queue.name}
                sx={{
                  height: 18, fontSize: '0.6rem', fontWeight: 500, borderRadius: 1,
                  bgcolor: ticket.queue.color || '#9e9e9e', color: '#fff',
                  maxWidth: 90, '& .MuiChip-label': { px: 0.75 }
                }}
              />
            )}
            {ticket.whatsapp?.name && (
              <Chip
                size="small"
                icon={<IconWifi size={10} stroke={1.5} />}
                label={ticket.whatsapp.name}
                variant="outlined"
                sx={{
                  height: 18, fontSize: '0.6rem', borderRadius: 1,
                  maxWidth: 80, '& .MuiChip-label': { px: 0.5 },
                  '& .MuiChip-icon': { ml: 0.25, fontSize: 10 }
                }}
              />
            )}
            {ticket.status === 'pending' && (
              <Chip
                size="small" label="Pendente"
                sx={{
                  height: 18, fontSize: '0.6rem', fontWeight: 600, borderRadius: 1,
                  bgcolor: alpha(theme.palette.warning.main, 0.12),
                  color: 'warning.dark',
                  '& .MuiChip-label': { px: 0.75 }
                }}
              />
            )}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}


// ==============================|| USER COLUMN (ENHANCED) ||============================== //

function UserColumn({ group, companyId, onViewTicket, maxTickets }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(true);
  const onlineUsers = group.user?.online;
  const unreadCount = group.userTickets.reduce((sum, t) => sum + (Number(t.unreadMessages) || 0), 0);
  const pendingCount = group.userTickets.filter(t => t.status === 'pending').length;
  const workload = maxTickets > 0 ? (group.userTickets.length / maxTickets) * 100 : 0;

  // Queue distribution for this user
  const queueDist = useMemo(() => {
    const map = {};
    group.userTickets.forEach(t => {
      const qName = t.queue?.name || 'Sem fila';
      const qColor = t.queue?.color || '#9e9e9e';
      if (!map[qName]) map[qName] = { count: 0, color: qColor };
      map[qName].count++;
    });
    return Object.entries(map).sort((a, b) => b[1].count - a[1].count);
  }, [group.userTickets]);

  return (
    <Box
      sx={{
        width: 320, minWidth: 320, borderRadius: 3,
        border: '1px solid', borderColor: 'divider',
        display: 'flex', flexDirection: 'column',
        bgcolor: 'background.paper',
        overflow: 'hidden',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: theme.shadows[4] }
      }}
    >
      {/* Header */}
      <Box
        sx={{
          background: group.isPending
            ? `linear-gradient(135deg, ${theme.palette.warning.dark} 0%, ${theme.palette.warning.main} 100%)`
            : `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
          color: '#fff', p: 1.5,
          position: 'relative', overflow: 'hidden'
        }}
      >
        {/* Decorative circle */}
        <Box sx={{
          position: 'absolute', top: -20, right: -20,
          width: 80, height: 80, borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.08)'
        }} />

        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              badgeContent={
                !group.isPending && (
                  <Box sx={{
                    width: 12, height: 12, borderRadius: '50%',
                    bgcolor: onlineUsers ? '#4caf50' : '#bdbdbd',
                    border: '2px solid #fff'
                  }} />
                )
              }
            >
              {group.isPending ? (
                <Avatar sx={{ width: 36, height: 36, bgcolor: 'rgba(255,255,255,0.2)' }}>
                  <IconUsers size={18} stroke={1.5} />
                </Avatar>
              ) : (
                <Avatar
                  sx={{ width: 36, height: 36, border: '2px solid rgba(255,255,255,0.3)' }}
                  alt={group.user.name}
                  src={group.user.profileImage ? `${backendUrl}/public/company${companyId}/user/${group.user.profileImage}` : undefined}
                >
                  {group.user.name?.[0]?.toUpperCase()}
                </Avatar>
              )}
            </Badge>
            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.2 }} noWrap>
                {group.user.name.length > 20 ? group.user.name.substring(0, 20) + '...' : group.user.name}
              </Typography>
              {!group.isPending && (
                <Typography sx={{ fontSize: '0.68rem', opacity: 0.8 }}>
                  {onlineUsers ? 'Online' : 'Offline'} · {{ admin: 'Admin', lider: 'Líder', apoiador: 'Apoiador' }[group.user.profile] || 'Atendente'}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack direction="row" alignItems="center" spacing={0.5}>
            {unreadCount > 0 && (
              <Tooltip title={`${unreadCount} não lidas`} arrow>
                <Box sx={{
                  bgcolor: 'rgba(76,175,80,0.3)', px: 0.75, py: 0.25,
                  borderRadius: 2, fontSize: '0.7rem', fontWeight: 700
                }}>
                  {unreadCount}
                </Box>
              </Tooltip>
            )}
            <Box sx={{
              bgcolor: 'rgba(255,255,255,0.2)', px: 1, py: 0.25,
              borderRadius: 3, fontSize: '0.8rem', fontWeight: 700,
              minWidth: 24, textAlign: 'center'
            }}>
              {group.userTickets.length}
            </Box>
            <IconButton
              size="small" onClick={() => setExpanded(!expanded)}
              sx={{ color: '#fff', p: 0.25 }}
            >
              {expanded ? <IconChevronUp size={16} stroke={2} /> : <IconChevronDown size={16} stroke={2} />}
            </IconButton>
          </Stack>
        </Stack>

        {/* Workload bar */}
        <Box sx={{ mt: 1 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(workload, 100)}
            sx={{
              height: 4, borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.15)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 2,
                bgcolor: workload > 80 ? '#ff5252' : workload > 50 ? '#ffab40' : '#69f0ae'
              }
            }}
          />
        </Box>

        {/* Queue distribution mini-bar */}
        {queueDist.length > 0 && (
          <Stack direction="row" spacing={0.5} mt={0.75} flexWrap="wrap" sx={{ gap: 0.25 }}>
            {queueDist.slice(0, 4).map(([name, { count, color }]) => (
              <Tooltip key={name} title={`${name}: ${count}`} arrow>
                <Chip
                  size="small"
                  label={`${count}`}
                  sx={{
                    height: 16, fontSize: '0.6rem', fontWeight: 600,
                    bgcolor: color, color: '#fff', borderRadius: 1,
                    '& .MuiChip-label': { px: 0.5 }
                  }}
                />
              </Tooltip>
            ))}
            {queueDist.length > 4 && (
              <Chip
                size="small" label={`+${queueDist.length - 4}`}
                sx={{
                  height: 16, fontSize: '0.6rem',
                  bgcolor: 'rgba(255,255,255,0.2)', color: '#fff',
                  borderRadius: 1, '& .MuiChip-label': { px: 0.5 }
                }}
              />
            )}
          </Stack>
        )}
      </Box>

      {/* Tickets */}
      <Collapse in={expanded}>
        <Box sx={{ maxHeight: 380, overflowY: 'auto', p: 0.75 }}>
          {group.userTickets.length === 0 ? (
            <Stack alignItems="center" justifyContent="center" sx={{ py: 4, color: 'text.secondary' }} spacing={1}>
              <IconMessageCircle size={36} stroke={1} />
              <Typography variant="caption">Nenhum ticket</Typography>
            </Stack>
          ) : (
            group.userTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} onView={onViewTicket} />
            ))
          )}
        </Box>
      </Collapse>
    </Box>
  );
}


// ==============================|| MOMENTS PAGE (ENHANCED) ||============================== //

export default function MomentsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, socket } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const fetchDebounceRef = useRef(null);
  const companyId = user?.companyId;

  const fetchMoments = useCallback(async () => {
    try {
      const { data } = await api.get('/usersMoments');
      setTickets(data);
    } catch (err) {
      if (err.response?.status !== 500) console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMoments(); }, [fetchMoments]);

  useEffect(() => {
    if (!socket || !companyId) return;
    const scheduleFetch = () => {
      if (fetchDebounceRef.current) clearTimeout(fetchDebounceRef.current);
      fetchDebounceRef.current = setTimeout(() => { fetchDebounceRef.current = null; fetchMoments(); }, 500);
    };
    const onAppMessage = (data) => {
      if (['create', 'update', 'delete'].includes(data.action)) scheduleFetch();
    };
    const onTicketUpdate = (data) => {
      if (data.action === 'update') {
        setTickets((prev) => prev.map((t) => (t.id === data.ticket.id ? { ...t, ...data.ticket } : t)));
      }
    };
    socket.on(`company-${companyId}-appMessage`, onAppMessage);
    socket.on(`company-${companyId}-ticket`, onTicketUpdate);
    return () => {
      socket.off(`company-${companyId}-appMessage`, onAppMessage);
      socket.off(`company-${companyId}-ticket`, onTicketUpdate);
      if (fetchDebounceRef.current) clearTimeout(fetchDebounceRef.current);
    };
  }, [socket, companyId, fetchMoments]);

  const handleViewTicket = useCallback((uuid) => { navigate(`/helpchat/tickets/${uuid}`); }, [navigate]);

  // Stats
  const stats = useMemo(() => {
    const totalTickets = tickets.length;
    const uniqueUsers = new Set(tickets.filter(t => t.user).map(t => t.user.id));
    const onlineAgents = new Set(tickets.filter(t => t.user?.online).map(t => t.user.id)).size;
    const pendingTickets = tickets.filter(t => !t.user || t.status === 'pending').length;
    const totalUnread = tickets.reduce((sum, t) => sum + (Number(t.unreadMessages) || 0), 0);
    return { totalTickets, totalAgents: uniqueUsers.size, onlineAgents, pendingTickets, totalUnread };
  }, [tickets]);

  // Groups with search filter
  const groups = useMemo(() => {
    if (!tickets || tickets.length === 0) return [];

    let filtered = tickets;
    if (search.trim()) {
      const s = search.toLowerCase();
      filtered = tickets.filter(t =>
        t.contact?.name?.toLowerCase().includes(s) ||
        t.contact?.number?.includes(s) ||
        t.user?.name?.toLowerCase().includes(s) ||
        t.queue?.name?.toLowerCase().includes(s) ||
        t.lastMessage?.toLowerCase().includes(s)
      );
    }

    const byUser = filtered.reduce((acc, ticket) => {
      const usr = ticket.user;
      if (usr) {
        const idx = acc.findIndex((g) => g.user.id === usr.id);
        if (idx === -1) acc.push({ user: usr, userTickets: [ticket] });
        else acc[idx].userTickets.push(ticket);
      }
      return acc;
    }, []);

    // Sort: online first, then by ticket count desc
    byUser.sort((a, b) => {
      if (a.user.online && !b.user.online) return -1;
      if (!a.user.online && b.user.online) return 1;
      return b.userTickets.length - a.userTickets.length;
    });

    const pending = filtered.filter((t) => !t.user);
    if (pending.length > 0) {
      byUser.unshift({ user: { name: 'Pendentes', id: 'pending' }, userTickets: pending, isPending: true });
    }
    return byUser;
  }, [tickets, search]);

  const maxTickets = useMemo(() => {
    return Math.max(...groups.map(g => g.userTickets.length), 1);
  }, [groups]);

  // Queue summary
  const queueSummary = useMemo(() => {
    const map = {};
    tickets.forEach(t => {
      const q = t.queue;
      const key = q?.id || 'none';
      if (!map[key]) map[key] = { name: q?.name || 'Sem fila', color: q?.color || '#9e9e9e', count: 0 };
      map[key].count++;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [tickets]);

  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconMessages size={22} stroke={1.5} />
          <Typography variant="h4">Painel em Tempo Real</Typography>
          {loading && <LinearProgress sx={{ width: 60, ml: 1 }} />}
        </Stack>
      }
      secondary={
        <Stack direction="row" alignItems="center" spacing={1}>
          <TextField
            size="small"
            placeholder="Buscar contato, atendente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={16} stroke={1.5} />
                  </InputAdornment>
                )
              }
            }}
            sx={{ width: 220, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
          <Tooltip title="Atualizar" arrow>
            <IconButton onClick={() => { setLoading(true); fetchMoments(); }} size="small">
              <IconRefresh size={18} stroke={1.5} />
            </IconButton>
          </Tooltip>
        </Stack>
      }
    >
      {/* Stats Bar */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap' }}>
        <StatCard icon={IconMessages} label="Total de Tickets" value={stats.totalTickets} color="primary" />
        <StatCard icon={IconUserCheck} label="Atendentes Online" value={`${stats.onlineAgents}/${stats.totalAgents}`} color="success" />
        <StatCard icon={IconClockHour4} label="Pendentes" value={stats.pendingTickets} color="warning" />
        <StatCard icon={IconBellRinging} label="Não Lidas" value={stats.totalUnread} color="error" />
      </Box>

      {/* Queue distribution bar */}
      {queueSummary.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 0.75, fontWeight: 500 }}>
            Distribuição por Fila
          </Typography>
          <Box sx={{ display: 'flex', borderRadius: 2, overflow: 'hidden', height: 8 }}>
            {queueSummary.map((q, i) => (
              <Tooltip key={i} title={`${q.name}: ${q.count} tickets`} arrow>
                <Box sx={{
                  width: `${(q.count / stats.totalTickets) * 100}%`,
                  bgcolor: q.color, minWidth: 4,
                  transition: 'width 0.3s ease'
                }} />
              </Tooltip>
            ))}
          </Box>
          <Stack direction="row" spacing={1.5} mt={0.75} flexWrap="wrap">
            {queueSummary.slice(0, 6).map((q, i) => (
              <Stack key={i} direction="row" alignItems="center" spacing={0.5}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: q.color }} />
                <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
                  {q.name} ({q.count})
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      )}

      {/* User columns */}
      {groups.length === 0 ? (
        <Stack alignItems="center" justifyContent="center" sx={{ py: 8, color: 'text.secondary' }} spacing={1.5}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: alpha(theme.palette.primary.main, 0.08) }}>
            <IconUsers size={32} stroke={1} color={theme.palette.primary.main} />
          </Avatar>
          <Typography variant="h6" color="textSecondary">
            {search ? 'Nenhum resultado encontrado' : 'Nenhum ticket encontrado'}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {search ? 'Tente buscar por outro termo' : 'Os tickets aparecerão aqui em tempo real'}
          </Typography>
        </Stack>
      ) : (
        <Box sx={{
          display: 'flex', gap: 1.5, pb: 1,
          overflowX: 'auto',
          '&::-webkit-scrollbar': { height: 6 },
          '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 3 }
        }}>
          {groups.map((group, idx) => (
            <UserColumn
              key={group.user.id || idx}
              group={group}
              companyId={companyId}
              onViewTicket={handleViewTicket}
              maxTickets={maxTickets}
            />
          ))}
        </Box>
      )}
    </MainCard>
  );
}
