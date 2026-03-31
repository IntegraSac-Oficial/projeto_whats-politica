import { useState } from 'react';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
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
import { gridSpacing } from 'store/constant';

// assets
import {
  IconShieldCheck, IconEdit, IconTrash, IconPlus,
  IconLock, IconLockOpen, IconBrandWhatsapp, IconSettings
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const COLORS = ['#1e88e5', '#9e9e9e', '#ff9800', '#4caf50', '#e91e63', '#7c4dff', '#00897b', '#f44336', '#3f51b5', '#795548', '#607d8b', '#009688'];

const INITIAL_FUNCTIONS = [
  { id: 'admin', name: 'Administrador', description: 'Acesso total ao sistema', color: '#1e88e5', isSystem: true },
  { id: 'user', name: 'Usuário', description: 'Acesso básico de atendimento', color: '#9e9e9e', isSystem: true },
  { id: 'lider', name: 'Líder', description: 'Gerencia equipes e acompanha métricas', color: '#ff9800', isSystem: true },
  { id: 'apoiador', name: 'Apoiador', description: 'Acesso limitado para apoio político', color: '#4caf50', isSystem: true },
  { id: 'assessor', name: 'Assessor(a)', description: 'Assessoria direta ao político', color: '#7c4dff', isSystem: false },
  { id: 'secretario', name: 'Secretário(a)', description: 'Gestão administrativa e agenda', color: '#e91e63', isSystem: false },
  { id: 'coordenador', name: 'Coordenador(a)', description: 'Coordenação de equipes e ações', color: '#00897b', isSystem: false },
  { id: 'diretor', name: 'Diretor(a)', description: 'Direção estratégica e decisões', color: '#3f51b5', isSystem: false },
  { id: 'chefe_gabinete', name: 'Chefe de Gabinete', description: 'Gestão do gabinete político', color: '#f44336', isSystem: false },
  { id: 'motorista', name: 'Motorista', description: 'Transporte e logística', color: '#795548', isSystem: false },
  { id: 'seguranca', name: 'Segurança', description: 'Segurança pessoal e patrimonial', color: '#607d8b', isSystem: false },
  { id: 'outro', name: 'Outro', description: 'Função personalizada', color: '#009688', isSystem: false },
];

// Permissões do Sistema — controla acesso aos módulos da plataforma
const SYSTEM_PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard', description: 'Visualizar painel principal' },
  { key: 'contacts', label: 'Contatos', description: 'Gerenciar contatos' },
  { key: 'tickets', label: 'Atendimentos', description: 'Gerenciar tickets e conversas' },
  { key: 'campaigns', label: 'Campanhas', description: 'Criar e gerenciar campanhas' },
  { key: 'reports', label: 'Relatórios', description: 'Visualizar relatórios e métricas' },
  { key: 'connections', label: 'Conexões', description: 'Gerenciar conexões WhatsApp' },
  { key: 'users', label: 'Usuários', description: 'Gerenciar usuários do sistema' },
  { key: 'settings', label: 'Configurações', description: 'Alterar configurações do sistema' },
  { key: 'pipeline', label: 'Pipeline', description: 'Gerenciar pipeline de conquista' },
  { key: 'flowbuilder', label: 'Flow Builder', description: 'Criar e editar fluxos de automação' },
];

// Permissões do WhatsApp — controla funcionalidades de atendimento (campos reais do backend)
const WHATSAPP_PERMISSIONS = [
  { key: 'allTicket', label: 'Visualizar chamados sem fila', description: 'Permite ver tickets que não estão atribuídos a nenhuma fila' },
  { key: 'allHistoric', label: 'Ver conversas de outras filas', description: 'Permite ver todo o histórico de tickets de todas as filas' },
  { key: 'allUserChat', label: 'Ver conversas de outros usuários', description: 'Permite ver e responder conversas de outros atendentes' },
  { key: 'allowGroup', label: 'Permitir Grupos', description: 'Permite acessar e responder conversas em grupo' },
  { key: 'showGroupNotifications', label: 'Notificações de Grupos', description: 'Receber notificações de mensagens em grupos' },
  { key: 'userClosePendingTicket', label: 'Fechar tickets pendentes', description: 'Permite encerrar tickets que estão pendentes' },
  { key: 'allowConnections', label: 'Ações nas conexões', description: 'Permite conectar, desconectar e gerenciar conexões WhatsApp' },
  { key: 'showDashboard', label: 'Ver Dashboard', description: 'Permite visualizar o dashboard de métricas' },
  { key: 'allowRealTime', label: 'Painel de Atendimentos', description: 'Permite ver o painel de atendimentos em tempo real' },
  { key: 'allowPipeline', label: 'Pipeline', description: 'Permite acessar e gerenciar o pipeline de conquista' },
];

const buildDefaultSystemPerms = (fnId) => {
  const all = { dashboard: true, contacts: true, tickets: true, campaigns: true, reports: true, connections: true, users: true, settings: true, pipeline: true, flowbuilder: true };
  const mid = { dashboard: true, contacts: true, tickets: true, campaigns: true, reports: true, connections: false, users: false, settings: false, pipeline: true, flowbuilder: false };
  const basic = { dashboard: true, contacts: true, tickets: true, campaigns: false, reports: false, connections: false, users: false, settings: false, pipeline: false, flowbuilder: false };
  if (fnId === 'admin') return all;
  if (['lider', 'coordenador', 'diretor', 'chefe_gabinete'].includes(fnId)) return mid;
  return basic;
};

const buildDefaultWhatsappPerms = (fnId) => {
  const all = { allTicket: true, allHistoric: true, allUserChat: true, allowGroup: true, showGroupNotifications: true, userClosePendingTicket: true, allowConnections: true, showDashboard: true, allowRealTime: true, allowPipeline: true };
  const mid = { allTicket: true, allHistoric: true, allUserChat: false, allowGroup: true, showGroupNotifications: true, userClosePendingTicket: true, allowConnections: false, showDashboard: true, allowRealTime: true, allowPipeline: true };
  const basic = { allTicket: false, allHistoric: false, allUserChat: false, allowGroup: true, showGroupNotifications: true, userClosePendingTicket: true, allowConnections: false, showDashboard: false, allowRealTime: false, allowPipeline: false };
  if (fnId === 'admin') return all;
  if (['lider', 'coordenador', 'diretor', 'chefe_gabinete'].includes(fnId)) return mid;
  return basic;
};

// ==============================|| FUNCTIONS PAGE ||============================== //

export default function FunctionsPage() {
  const theme = useTheme();
  const [functions, setFunctions] = useState(INITIAL_FUNCTIONS);
  const [selectedFunction, setSelectedFunction] = useState(null);
  const [permTab, setPermTab] = useState(0);

  const [systemPerms, setSystemPerms] = useState(() => {
    const p = {};
    INITIAL_FUNCTIONS.forEach(fn => { p[fn.id] = buildDefaultSystemPerms(fn.id); });
    return p;
  });
  const [whatsappPerms, setWhatsappPerms] = useState(() => {
    const p = {};
    INITIAL_FUNCTIONS.forEach(fn => { p[fn.id] = buildDefaultWhatsappPerms(fn.id); });
    return p;
  });

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFn, setEditingFn] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formColor, setFormColor] = useState(COLORS[0]);

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingFn, setDeletingFn] = useState(null);

  const handleToggleSystemPerm = (fnId, key) => {
    if (fnId === 'admin') return;
    setSystemPerms(prev => ({ ...prev, [fnId]: { ...prev[fnId], [key]: !prev[fnId]?.[key] } }));
  };

  const handleToggleWhatsappPerm = (fnId, key) => {
    if (fnId === 'admin') return;
    setWhatsappPerms(prev => ({ ...prev, [fnId]: { ...prev[fnId], [key]: !prev[fnId]?.[key] } }));
  };

  const handleOpenCreate = () => {
    setEditingFn(null);
    setFormName('');
    setFormDesc('');
    setFormColor(COLORS[Math.floor(Math.random() * COLORS.length)]);
    setDialogOpen(true);
  };

  const handleOpenEdit = (fn) => {
    setEditingFn(fn);
    setFormName(fn.name);
    setFormDesc(fn.description);
    setFormColor(fn.color);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!formName.trim()) return;
    if (editingFn) {
      setFunctions(prev => prev.map(fn => fn.id === editingFn.id ? { ...fn, name: formName.trim(), description: formDesc.trim(), color: formColor } : fn));
      if (selectedFunction?.id === editingFn.id) setSelectedFunction(prev => ({ ...prev, name: formName.trim(), description: formDesc.trim(), color: formColor }));
    } else {
      const newId = formName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
      const newFn = { id: newId, name: formName.trim(), description: formDesc.trim(), color: formColor, isSystem: false };
      setFunctions(prev => [...prev, newFn]);
      setSystemPerms(prev => ({ ...prev, [newId]: buildDefaultSystemPerms('user') }));
      setWhatsappPerms(prev => ({ ...prev, [newId]: buildDefaultWhatsappPerms('user') }));
    }
    setDialogOpen(false);
  };

  const handleOpenDelete = (fn) => { setDeletingFn(fn); setDeleteDialogOpen(true); };

  const handleDelete = () => {
    if (!deletingFn) return;
    setFunctions(prev => prev.filter(fn => fn.id !== deletingFn.id));
    if (selectedFunction?.id === deletingFn.id) setSelectedFunction(null);
    setSystemPerms(prev => { const { [deletingFn.id]: _, ...rest } = prev; return rest; });
    setWhatsappPerms(prev => { const { [deletingFn.id]: _, ...rest } = prev; return rest; });
    setDeleteDialogOpen(false);
    setDeletingFn(null);
  };

  const activeSys = selectedFunction ? (systemPerms[selectedFunction.id] || {}) : {};
  const activeWa = selectedFunction ? (whatsappPerms[selectedFunction.id] || {}) : {};

  return (
    <Grid container spacing={gridSpacing}>
      {/* Header */}
      <Grid size={12}>
        <Box sx={{
          background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
          borderRadius: 2, p: 2.5, color: '#fff', position: 'relative', overflow: 'hidden',
          '&:after': { content: '""', position: 'absolute', width: 210, height: 210, background: 'rgba(255,255,255,0.08)', borderRadius: '50%', top: -85, right: -95 },
          '&:before': { content: '""', position: 'absolute', width: 210, height: 210, background: 'rgba(255,255,255,0.05)', borderRadius: '50%', bottom: -125, left: -15, opacity: 0.5 }
        }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
            <Box>
              <Typography variant="h2" sx={{ color: '#fff', mb: 0.5 }}>Funções</Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                Gerencie as funções e permissões de acesso ao sistema
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Avatar sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.15)' }}>
                <IconShieldCheck size={24} color="#fff" />
              </Avatar>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" sx={{ color: '#fff' }}>{functions.length}</Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Total</Typography>
              </Box>
            </Stack>
          </Stack>
        </Box>
      </Grid>

      {/* Functions list */}
      <Grid size={{ xs: 12, md: 4 }}>
        <MainCard title="Funções disponíveis" secondary={
          <Button variant="contained" size="small" startIcon={<IconPlus size={16} />} onClick={handleOpenCreate}>Nova</Button>
        }>
          <TableContainer sx={{ maxHeight: 560, overflowY: 'auto' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Função</TableCell>
                  <TableCell sx={{ fontWeight: 600, width: 60 }}>Tipo</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 600, width: 70 }}>Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {functions.map(fn => (
                  <TableRow key={fn.id} hover selected={selectedFunction?.id === fn.id}
                    onClick={() => { setSelectedFunction(fn); setPermTab(0); }} sx={{ cursor: 'pointer' }}>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 30, height: 30, bgcolor: alpha(fn.color, 0.15), color: fn.color }}>
                          <IconShieldCheck size={14} />
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" fontWeight={600} noWrap>{fn.name}</Typography>
                          <Typography variant="caption" color="textSecondary" noWrap sx={{ maxWidth: 140, display: 'block' }}>{fn.description}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip label={fn.isSystem ? 'Sist.' : 'Custom'} size="small" color={fn.isSystem ? 'primary' : 'default'} variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />
                    </TableCell>
                    <TableCell align="center">
                      {fn.isSystem ? (
                        <IconLock size={14} color={theme.palette.text.disabled} />
                      ) : (
                        <Stack direction="row" spacing={0} justifyContent="center">
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleOpenEdit(fn); }}><IconEdit size={14} /></IconButton>
                          <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); handleOpenDelete(fn); }}><IconTrash size={14} /></IconButton>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </MainCard>
      </Grid>

      {/* Permissions panel */}
      <Grid size={{ xs: 12, md: 8 }}>
        <MainCard
          title={selectedFunction ? `Permissões: ${selectedFunction.name}` : 'Selecione uma função'}
          secondary={selectedFunction?.id === 'admin' && (
            <Chip label="Acesso total" size="small" color="primary" icon={<IconLockOpen size={14} />} />
          )}
        >
          {selectedFunction ? (
            <>
              <Tabs value={permTab} onChange={(_, v) => setPermTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Tab icon={<IconSettings size={18} />} iconPosition="start" label="Sistema" sx={{ minHeight: 48 }} />
                <Tab icon={<IconBrandWhatsapp size={18} />} iconPosition="start" label="WhatsApp" sx={{ minHeight: 48 }} />
              </Tabs>

              {permTab === 0 && (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Módulo</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Descrição</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 600, width: 70 }}>Acesso</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {SYSTEM_PERMISSIONS.map(p => (
                        <TableRow key={p.key}>
                          <TableCell><Typography variant="subtitle2" fontWeight={500}>{p.label}</Typography></TableCell>
                          <TableCell><Typography variant="caption" color="textSecondary">{p.description}</Typography></TableCell>
                          <TableCell align="center">
                            <Switch checked={activeSys[p.key] ?? false} onChange={() => handleToggleSystemPerm(selectedFunction.id, p.key)}
                              disabled={selectedFunction.id === 'admin'} color="primary" size="small" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {permTab === 1 && (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Permissão</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>Descrição</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 600, width: 70 }}>Acesso</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {WHATSAPP_PERMISSIONS.map(p => (
                        <TableRow key={p.key}>
                          <TableCell><Typography variant="subtitle2" fontWeight={500}>{p.label}</Typography></TableCell>
                          <TableCell><Typography variant="caption" color="textSecondary">{p.description}</Typography></TableCell>
                          <TableCell align="center">
                            <Switch checked={activeWa[p.key] ?? false} onChange={() => handleToggleWhatsappPerm(selectedFunction.id, p.key)}
                              disabled={selectedFunction.id === 'admin'} color="primary" size="small" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </>
          ) : (
            <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
              <IconShieldCheck size={48} stroke={1} color={theme.palette.text.disabled} style={{ opacity: 0.3 }} />
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>Clique em uma função para ver suas permissões</Typography>
            </Stack>
          )}
        </MainCard>
      </Grid>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editingFn ? 'Editar Função' : 'Nova Função'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField fullWidth label="Nome da função" value={formName} onChange={(e) => setFormName(e.target.value)} size="small" required autoFocus />
            <TextField fullWidth label="Descrição" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} size="small" multiline rows={2} />
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block' }}>Cor</Typography>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {COLORS.map(c => (
                  <Box key={c} onClick={() => setFormColor(c)}
                    sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                      border: formColor === c ? '3px solid' : '2px solid transparent', borderColor: formColor === c ? 'primary.main' : 'transparent',
                      transition: 'all 0.2s', '&:hover': { transform: 'scale(1.15)' } }} />
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setDialogOpen(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={!formName.trim()}>{editingFn ? 'Salvar' : 'Criar'}</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Excluir Função</DialogTitle>
        <DialogContent>
          <Typography>Tem certeza que deseja excluir a função <strong>{deletingFn?.name}</strong>?</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} color="inherit">Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
}
