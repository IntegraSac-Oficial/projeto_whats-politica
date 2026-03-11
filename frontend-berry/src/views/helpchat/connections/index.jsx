import { useEffect, useState, useCallback, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import { useColorScheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConnectionCard from './ConnectionCard';
import ConnectionModal from './ConnectionModal';
import QrCodeModal from './QrCodeModal';
import ConfirmationModal from './ConfirmationModal';

// assets
import { IconPlus, IconRefresh } from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';

// ==============================|| CONNECTIONS PAGE ||============================== //

export default function ConnectionsPage() {
  const theme = useTheme();
  const { user, socket } = useAuth();
  const { colorScheme } = useColorScheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = colorScheme === ThemeMode.DARK;

  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState('all');
  const [connectionModalOpen, setConnectionModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [confirmAction, setConfirmAction] = useState({ action: '', title: '', message: '' });
  const [anchorEl, setAnchorEl] = useState(null);
  const [statusImport, setStatusImport] = useState({});

  const stats = useMemo(() => {
    const total = connections.length;
    const connected = connections.filter(c => c.status === 'CONNECTED' || c.channel === 'website').length;
    const disconnected = connections.filter(c => c.status === 'DISCONNECTED' && c.channel !== 'website').length;
    const pending = connections.filter(c => ['qrcode', 'OPENING', 'TIMEOUT', 'PAIRING'].includes(c.status) && c.channel !== 'website').length;
    return { total, connected, disconnected, pending };
  }, [connections]);

  // Channel distribution for bar chart
  const channelStats = useMemo(() => {
    const channels = { whatsapp: 0, facebook: 0, instagram: 0, website: 0 };
    connections.forEach(c => { if (channels[c.channel] !== undefined) channels[c.channel]++; });
    return channels;
  }, [connections]);

  const filteredConnections = useMemo(() => {
    if (channelFilter === 'all') return connections;
    return connections.filter(c => c.channel === channelFilter);
  }, [connections, channelFilter]);

  // Donut chart config
  const donutChart = useMemo(() => {
    const successColor = theme.palette.success.main;
    const errorColor = theme.palette.error.main;
    const warningColor = theme.palette.warning.main;
    return {
      type: 'donut',
      height: 180,
      series: [stats.connected, stats.disconnected, stats.pending],
      options: {
        chart: { background: 'transparent' },
        labels: ['Conectadas', 'Desconectadas', 'Pendentes'],
        colors: [successColor, errorColor, warningColor],
        legend: { show: false },
        dataLabels: { enabled: false },
        plotOptions: {
          pie: {
            donut: {
              size: '70%',
              labels: {
                show: true,
                total: {
                  show: true,
                  label: 'Total',
                  fontSize: '12px',
                  color: theme.palette.text.secondary,
                  formatter: () => stats.total
                },
                value: { fontSize: '22px', fontWeight: 600, color: theme.palette.text.primary }
              }
            }
          }
        },
        stroke: { width: 0 },
        tooltip: { theme: isDark ? 'dark' : 'light' }
      }
    };
  }, [stats, theme, isDark]);

  // Bar chart config for channels
  const barChart = useMemo(() => {
    const colors = ['#25D366', '#1877F2', '#E4405F', '#1976d2'];
    return {
      type: 'bar',
      height: 180,
      series: [{ data: [channelStats.whatsapp, channelStats.facebook, channelStats.instagram, channelStats.website] }],
      options: {
        chart: { background: 'transparent', toolbar: { show: false } },
        plotOptions: { bar: { borderRadius: 4, horizontal: true, distributed: true, barHeight: '60%' } },
        colors,
        dataLabels: { enabled: true, style: { fontSize: '12px', fontWeight: 600 } },
        xaxis: { categories: ['WhatsApp', 'Facebook', 'Instagram', 'Website'], labels: { show: false }, axisBorder: { show: false }, axisTicks: { show: false } },
        yaxis: { labels: { style: { fontSize: '12px', colors: theme.palette.text.secondary } } },
        grid: { show: false },
        legend: { show: false },
        tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: (v) => `${v} conexão(ões)` } }
      }
    };
  }, [channelStats, theme, isDark]);

  const fetchConnections = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/whatsapp'); setConnections(data || []); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchConnections(); }, [fetchConnections]);

  useEffect(() => {
    if (!socket || !user?.companyId) return;
    // company-${companyId}-whatsapp emits { action: "update", whatsapp: {...} }
    const handleWhatsAppUpdate = (data) => {
      if (data.action === 'update') {
        const wa = data.whatsapp;
        if (!wa) return;
        setConnections(prev => {
          const idx = prev.findIndex(c => c.id === wa.id);
          if (idx === -1) return [...prev, wa];
          return prev.map(c => c.id === wa.id ? { ...c, ...wa } : c);
        });
      }
      if (data.action === 'delete') setConnections(prev => prev.filter(c => c.id !== data.whatsappId));
    };
    // company-${companyId}-whatsappSession emits { action: "update", session: {...} }
    const handleSessionUpdate = (data) => {
      if (data.action === 'update') {
        const session = data.session;
        if (!session) return;
        setConnections(prev => {
          const idx = prev.findIndex(c => c.id === session.id);
          if (idx === -1) return prev;
          return prev.map(c => c.id === session.id ? { ...c, ...session } : c);
        });
      }
    };
    const handleImport = (data) => {
      if (data.action === 'update') setStatusImport({ ...data.status, whatsappId: data.whatsappId || data.status?.whatsappId });
      if (data.action === 'refresh') { setStatusImport({}); fetchConnections(); }
    };
    socket.on(`company-${user.companyId}-whatsapp`, handleWhatsAppUpdate);
    socket.on(`company-${user.companyId}-whatsappSession`, handleSessionUpdate);
    socket.on(`importMessages-${user.companyId}`, handleImport);
    return () => {
      socket.off(`company-${user.companyId}-whatsapp`, handleWhatsAppUpdate);
      socket.off(`company-${user.companyId}-whatsappSession`, handleSessionUpdate);
      socket.off(`importMessages-${user.companyId}`, handleImport);
    };
  }, [socket, user?.companyId, fetchConnections]);

  const handleAddConnection = (ch) => { setAnchorEl(null); setSelectedConnection({ channel: ch }); setConnectionModalOpen(true); };
  const handleEditConnection = (c) => { setSelectedConnection(c); setConnectionModalOpen(true); };
  const handleCloseConnectionModal = () => { setConnectionModalOpen(false); setSelectedConnection(null); };
  const handleSaveConnection = async (savedPayload) => {
    handleCloseConnectionModal();
    // Auto-open QR modal for new WhatsApp connections (non-website, non-meta)
    if (savedPayload?.id && savedPayload.channel === 'whatsapp' && savedPayload.provider !== 'meta') {
      // Small delay to let backend start the session
      setTimeout(() => {
        setSelectedConnection({ id: savedPayload.id, name: savedPayload.name, channel: savedPayload.channel });
        setQrModalOpen(true);
      }, 500);
    }
    setTimeout(fetchConnections, 1500);
  };
  const handleOpenQrModal = (c) => { setSelectedConnection(c); setQrModalOpen(true); };
  const handleDisconnect = async (id) => { try { await api.delete(`/whatsappsession/${id}`); fetchConnections(); } catch (err) { console.error(err); } };
  const handleDelete = (c) => {
    setSelectedConnection(c);
    setConfirmAction({ action: 'delete', title: 'Excluir Conexão', message: `Tem certeza que deseja excluir "${c.name}"? Esta ação não pode ser desfeita.` });
    setConfirmModalOpen(true);
  };
  const handleConfirmAction = async () => {
    if (confirmAction.action === 'delete' && selectedConnection) {
      try { await api.delete(`/whatsapp/${selectedConnection.id}`); setTimeout(fetchConnections, 1000); } catch (err) { console.error(err); fetchConnections(); }
    }
    setConfirmModalOpen(false); setSelectedConnection(null);
  };
  const handleStartSession = async (id) => { try { await api.post(`/whatsappsession/${id}`); } catch (err) { console.error(err); } };
  const handleRequestNewQr = async (id) => { try { await api.put(`/whatsappsession/${id}`); } catch (err) { console.error(err); } };
  const handleRestartAll = async () => { try { await api.post('/whatsapp-restart/'); } catch (err) { console.error(err); } };
  const handleRestart = async (id) => { try { await api.post('/whatsapp-restart/', { whatsappId: id }); } catch (err) { console.error(err); } };

  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h3">Conexões</Typography>
          <Chip label={stats.total} size="small" color="primary" />
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          {['all', 'whatsapp', 'facebook', 'instagram', 'website'].map(ch => (
            <Chip
              key={ch}
              label={ch === 'all' ? 'Todos' : ch === 'whatsapp' ? 'WhatsApp' : ch === 'facebook' ? 'Facebook' : ch === 'instagram' ? 'Instagram' : 'Website'}
              size="small"
              variant={channelFilter === ch ? 'filled' : 'outlined'}
              color={channelFilter === ch ? 'primary' : 'default'}
              onClick={() => setChannelFilter(ch)}
              icon={ch === 'whatsapp' ? <WhatsAppIcon sx={{ fontSize: 16 }} /> : ch === 'facebook' ? <FacebookIcon sx={{ fontSize: 16 }} /> : ch === 'instagram' ? <InstagramIcon sx={{ fontSize: 16 }} /> : ch === 'website' ? <LanguageIcon sx={{ fontSize: 16 }} /> : undefined}
            />
          ))}
          <Tooltip title="Reiniciar Todas">
            <Avatar variant="rounded" sx={{ width: 34, height: 34, bgcolor: isDark ? 'dark.main' : 'secondary.light', color: 'secondary.dark', cursor: 'pointer', borderRadius: `${borderRadius}px`, '&:hover': { bgcolor: 'secondary.dark', color: 'secondary.light' } }} onClick={handleRestartAll}>
              <IconRefresh size={20} stroke={1.5} />
            </Avatar>
          </Tooltip>
          <Tooltip title="Nova Conexão">
            <Avatar variant="rounded" sx={{ width: 34, height: 34, bgcolor: isDark ? 'dark.main' : 'primary.light', color: 'primary.dark', cursor: 'pointer', borderRadius: `${borderRadius}px`, '&:hover': { bgcolor: 'primary.dark', color: 'primary.light' } }} onClick={(e) => setAnchorEl(e.currentTarget)}>
              <IconPlus size={20} stroke={1.5} />
            </Avatar>
          </Tooltip>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem onClick={() => handleAddConnection('whatsapp')}><WhatsAppIcon sx={{ mr: 1, color: '#25D366', fontSize: 20 }} /> WhatsApp</MenuItem>
            <MenuItem onClick={() => handleAddConnection('facebook')}><FacebookIcon sx={{ mr: 1, color: '#1877F2', fontSize: 20 }} /> Facebook</MenuItem>
            <MenuItem onClick={() => handleAddConnection('instagram')}><InstagramIcon sx={{ mr: 1, color: '#E4405F', fontSize: 20 }} /> Instagram</MenuItem>
            <MenuItem onClick={() => handleAddConnection('website')}><LanguageIcon sx={{ mr: 1, color: '#1976d2', fontSize: 20 }} /> Website</MenuItem>
          </Menu>
        </Stack>
      }
    >
      {/* Charts row */}
      {stats.total > 0 && (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} sx={{ mb: 3 }}>
          {/* Status donut */}
          <SubCard title="Status das Conexões" sx={{ flex: 1 }} contentSX={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, pb: 2 }}>
            <Chart {...donutChart} />
            <Stack spacing={1.5}>
              {[
                { label: 'Conectadas', value: stats.connected, color: theme.palette.success.main },
                { label: 'Desconectadas', value: stats.disconnected, color: theme.palette.error.main },
                { label: 'Pendentes', value: stats.pending, color: theme.palette.warning.main }
              ].map(s => (
                <Stack key={s.label} direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: s.color, flexShrink: 0 }} />
                  <Typography variant="body2" color="textSecondary" sx={{ minWidth: 100 }}>{s.label}</Typography>
                  <Typography variant="h5">{s.value}</Typography>
                </Stack>
              ))}
            </Stack>
          </SubCard>

          {/* Channel distribution */}
          <SubCard title="Distribuição por Canal" sx={{ flex: 1 }} contentSX={{ pb: 2 }}>
            <Chart {...barChart} />
          </SubCard>
        </Stack>
      )}

      {/* Connection cards */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
      ) : filteredConnections.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="textSecondary">{connections.length === 0 ? 'Nenhuma conexão configurada' : 'Nenhuma conexão encontrada para este filtro'}</Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 2.5 }}>
          {filteredConnections.map((connection) => (
            <ConnectionCard
              key={connection.id}
              connection={connection}
              statusImport={statusImport.whatsappId === connection.id ? statusImport : null}
              onEdit={() => handleEditConnection(connection)}
              onDelete={() => handleDelete(connection)}
              onQrCode={() => handleOpenQrModal(connection)}
              onDisconnect={() => handleDisconnect(connection.id)}
              onStartSession={() => handleStartSession(connection.id)}
              onRequestNewQr={() => handleRequestNewQr(connection.id)}
              onRestart={() => handleRestart(connection.id)}
            />
          ))}
        </Box>
      )}

      <ConnectionModal open={connectionModalOpen} connection={selectedConnection} onClose={handleCloseConnectionModal} onSave={handleSaveConnection} />
      <QrCodeModal open={qrModalOpen} connection={selectedConnection} onClose={() => { setQrModalOpen(false); setSelectedConnection(null); }} />
      <ConfirmationModal open={confirmModalOpen} title={confirmAction.title} message={confirmAction.message} onClose={() => setConfirmModalOpen(false)} onConfirm={handleConfirmAction} />
    </MainCard>
  );
}
