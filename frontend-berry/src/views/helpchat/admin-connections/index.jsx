import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import { useColorScheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import QrCodeModal from '../connections/QrCodeModal';
import ConfirmationModal from '../connections/ConfirmationModal';

// assets
import {
  IconServer, IconRefresh, IconSearch, IconChevronDown, IconChevronRight,
  IconPlugConnected, IconPlugConnectedX, IconQrcode, IconPlayerPlay,
  IconWifi, IconWifiOff, IconBuildingSkyscraper
} from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

// ==============================|| ADMIN - ALL CONNECTIONS ||============================== //

export default function AdminConnectionsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { colorScheme } = useColorScheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = colorScheme === ThemeMode.DARK;

  const [whatsapps, setWhatsapps] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState({ action: '', title: '', message: '', whatsAppId: '' });

  useEffect(() => { if (!user?.super) navigate('/helpchat/tickets'); }, [user, navigate]);

  const fetchWhatsapps = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/whatsapp/all/?session=0'); setWhatsapps(data || []); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  const fetchCompanies = useCallback(async () => {
    try { const { data } = await api.get('/companies/list'); setCompanies(data || []); }
    catch (err) { console.error(err); }
  }, []);

  useEffect(() => { fetchWhatsapps(); fetchCompanies(); }, [fetchWhatsapps, fetchCompanies]);

  const totals = useMemo(() => {
    const connected = whatsapps.filter(w => w.status === 'CONNECTED').length;
    const disconnected = whatsapps.filter(w => w.status !== 'CONNECTED').length;
    return { connected, disconnected, total: whatsapps.length, companies: companies.length };
  }, [whatsapps, companies]);

  const companyStats = useMemo(() => {
    const list = companies.map(company => {
      const cw = whatsapps.filter(w => w.companyId === company.id);
      return { ...company, connected: cw.filter(w => w.status === 'CONNECTED').length, disconnected: cw.filter(w => w.status !== 'CONNECTED').length, total: cw.length, whatsapps: cw };
    });
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(c => c.name?.toLowerCase().includes(q));
  }, [companies, whatsapps, search]);

  const handleDisconnect = (whatsAppId) => {
    setConfirmAction({ action: 'disconnect', title: 'Desconectar', message: 'Tem certeza que deseja desconectar esta conexão?', whatsAppId });
    setConfirmModalOpen(true);
  };

  const handleConfirmAction = async () => {
    try {
      if (confirmAction.action === 'disconnect') await api.delete(`/whatsappsession/${confirmAction.whatsAppId}`);
      if (confirmAction.action === 'delete') await api.delete(`/whatsapp/${confirmAction.whatsAppId}`);
      fetchWhatsapps();
    } catch (err) { console.error(err); }
    setConfirmModalOpen(false);
    setConfirmAction({ action: '', title: '', message: '', whatsAppId: '' });
  };

  const handleOpenQr = (connection) => { setSelectedConnection(connection); setQrModalOpen(true); };
  const handleStartSession = async (id) => { try { await api.post(`/whatsappsession/${id}`); } catch (err) { console.error(err); } };

  if (!user?.super) return null;

  const statItems = [
    { label: 'Empresas', value: totals.companies, icon: IconBuildingSkyscraper, color: 'primary' },
    { label: 'Total Conexões', value: totals.total, icon: IconServer, color: 'info' },
    { label: 'Conectadas', value: totals.connected, icon: IconWifi, color: 'success' },
    { label: 'Desconectadas', value: totals.disconnected, icon: IconWifiOff, color: 'error' }
  ];

  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <IconServer size={24} stroke={1.5} />
          <Typography variant="h3">Todas as Conexões</Typography>
          <Chip label={totals.total} size="small" color="primary" />
        </Stack>
      }
      secondary={
        <Tooltip title="Atualizar dados">
          <Avatar
            variant="rounded"
            sx={{
              width: 34, height: 34, cursor: 'pointer',
              bgcolor: isDark ? 'dark.main' : 'secondary.light', color: 'secondary.dark',
              borderRadius: `${borderRadius}px`,
              '&:hover': { bgcolor: 'secondary.dark', color: 'secondary.light' }
            }}
            onClick={() => { fetchWhatsapps(); fetchCompanies(); }}
          >
            <IconRefresh size={20} stroke={1.5} />
          </Avatar>
        </Tooltip>
      }
    >
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
      ) : (
        <Stack spacing={2.5}>
          {/* Stats row - 4 cards horizontais */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
            {statItems.map(s => (
              <SubCard key={s.label} contentSX={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 44, height: 44,
                      bgcolor: isDark ? 'dark.main' : `${s.color}.light`,
                      color: `${s.color}.dark`,
                      borderRadius: `${borderRadius}px`
                    }}
                  >
                    <s.icon size={22} stroke={1.5} />
                  </Avatar>
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700 }}>{s.value}</Typography>
                    <Typography variant="caption" color="textSecondary">{s.label}</Typography>
                  </Box>
                </Stack>
              </SubCard>
            ))}
          </Box>

          {/* Search bar full width */}
          <TextField
            fullWidth
            size="small"
            placeholder="Buscar empresa pelo nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>
              }
            }}
          />

          {/* Table */}
          <SubCard contentSX={{ p: 0, '&:last-child': { pb: 0 } }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 48, pl: 2.5, pr: 0 }} />
                    <TableCell sx={{ fontWeight: 600 }}>Empresa</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600, width: 140 }}>Conectadas</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600, width: 140 }}>Desconectadas</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600, width: 100 }}>Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {companyStats.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography color="textSecondary">Nenhuma empresa encontrada</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {companyStats.map(company => (
                        <CompanyRow
                          key={company.id}
                          company={company}
                          isDark={isDark}
                          borderRadius={borderRadius}
                          onOpenQr={handleOpenQr}
                          onDisconnect={handleDisconnect}
                          onStartSession={handleStartSession}
                        />
                      ))}
                      <TableRow sx={{ bgcolor: isDark ? 'dark.800' : 'grey.50' }}>
                        <TableCell sx={{ pl: 2.5, pr: 0 }} />
                        <TableCell><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Total Geral</Typography></TableCell>
                        <TableCell align="center"><Chip label={totals.connected} size="small" color="success" sx={{ fontWeight: 700, minWidth: 40 }} /></TableCell>
                        <TableCell align="center"><Chip label={totals.disconnected} size="small" color="error" sx={{ fontWeight: 700, minWidth: 40 }} /></TableCell>
                        <TableCell align="center"><Chip label={totals.total} size="small" color="primary" sx={{ fontWeight: 700, minWidth: 40 }} /></TableCell>
                      </TableRow>
                    </>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SubCard>
        </Stack>
      )}

      <QrCodeModal open={qrModalOpen} connection={selectedConnection} onClose={() => { setQrModalOpen(false); setSelectedConnection(null); }} />
      <ConfirmationModal open={confirmModalOpen} title={confirmAction.title} message={confirmAction.message} onClose={() => setConfirmModalOpen(false)} onConfirm={handleConfirmAction} />
    </MainCard>
  );
}

// ==============================|| COMPANY ROW ||============================== //

const statusConfig = {
  CONNECTED: { label: 'Conectado', color: 'success', Icon: IconWifi },
  DISCONNECTED: { label: 'Desconectado', color: 'error', Icon: IconWifiOff },
  OPENING: { label: 'Conectando...', color: 'warning', Icon: IconPlugConnected },
  qrcode: { label: 'Aguardando QR', color: 'info', Icon: IconQrcode },
  TIMEOUT: { label: 'Timeout', color: 'warning', Icon: IconPlugConnectedX },
  PAIRING: { label: 'Pareando', color: 'warning', Icon: IconPlugConnected }
};

function CompanyRow({ company, isDark, borderRadius, onOpenQr, onDisconnect, onStartSession }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TableRow hover sx={{ cursor: 'pointer', '& > *': { borderBottom: expanded ? 'none !important' : undefined } }} onClick={() => setExpanded(!expanded)}>
        <TableCell sx={{ pl: 2.5, pr: 0, width: 48 }}>
          {expanded ? <IconChevronDown size={18} stroke={1.5} /> : <IconChevronRight size={18} stroke={1.5} />}
        </TableCell>
        <TableCell>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Avatar
              variant="rounded"
              sx={{
                width: 36, height: 36,
                bgcolor: isDark ? 'dark.main' : 'primary.light',
                color: 'primary.dark',
                borderRadius: `${borderRadius}px`,
                fontSize: '0.85rem', fontWeight: 700
              }}
            >
              {company.name?.charAt(0)?.toUpperCase() || 'E'}
            </Avatar>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{company.name}</Typography>
          </Stack>
        </TableCell>
        <TableCell align="center">
          <Chip label={company.connected} size="small" color="success" variant={company.connected > 0 ? 'filled' : 'outlined'} sx={{ fontWeight: 600, minWidth: 40 }} />
        </TableCell>
        <TableCell align="center">
          <Chip label={company.disconnected} size="small" color="error" variant={company.disconnected > 0 ? 'filled' : 'outlined'} sx={{ fontWeight: 600, minWidth: 40 }} />
        </TableCell>
        <TableCell align="center">
          <Chip label={company.total} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600, minWidth: 40 }} />
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={5} sx={{ py: 0, px: 0, border: 'none' }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <Box sx={{ px: 3, py: 2, bgcolor: isDark ? 'dark.800' : 'grey.50' }}>
              {company.whatsapps.length === 0 ? (
                <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 2 }}>Nenhuma conexão cadastrada</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Conexão</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Número</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600, width: 160 }}>Status</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600, width: 120 }}>Ações</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {company.whatsapps.map(w => {
                      const st = statusConfig[w.status] || statusConfig.DISCONNECTED;
                      return (
                        <TableRow key={w.id}>
                          <TableCell>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Avatar sx={{ width: 28, height: 28, bgcolor: isDark ? 'dark.light' : 'rgba(37, 211, 102, 0.12)' }}>
                                <WhatsAppIcon sx={{ fontSize: 16, color: '#25D366' }} />
                              </Avatar>
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>{w.name}</Typography>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="textSecondary">{w.number || '—'}</Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              icon={<st.Icon size={12} stroke={1.5} />}
                              label={st.label}
                              size="small"
                              color={st.color}
                              variant="outlined"
                              sx={{ fontWeight: 500, fontSize: '0.7rem', height: 24 }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Stack direction="row" spacing={0.5} justifyContent="center">
                              {w.status !== 'CONNECTED' && (
                                <>
                                  <Tooltip title="QR Code">
                                    <IconButton size="small" color="info" onClick={(e) => { e.stopPropagation(); onOpenQr(w); }}>
                                      <IconQrcode size={16} stroke={1.5} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Conectar">
                                    <IconButton size="small" color="success" onClick={(e) => { e.stopPropagation(); onStartSession(w.id); }}>
                                      <IconPlayerPlay size={16} stroke={1.5} />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              )}
                              {w.status === 'CONNECTED' && (
                                <Tooltip title="Desconectar">
                                  <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); onDisconnect(w.id); }}>
                                    <IconPlugConnectedX size={16} stroke={1.5} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}
