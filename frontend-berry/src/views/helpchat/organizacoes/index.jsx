import { useEffect, useState, useCallback, useMemo } from 'react';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Avatar from '@mui/material/Avatar';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import {
  IconBuilding, IconPlus, IconTrash, IconPencil, IconRefresh,
  IconEye, IconUsers
} from '@tabler/icons-react';

// ==============================|| DEFAULT ORGANIZATIONS ||============================== //

const DEFAULT_ORGANIZATIONS = [
  { id: 'default-1', name: 'Contatos com Email', conditions: [{ field: 'email', op: 'notEmpty' }], createdAt: new Date().toISOString() },
  { id: 'default-2', name: 'Voluntários', conditions: [{ field: 'tags', op: 'contains', value: 'voluntário' }], createdAt: new Date().toISOString() },
  { id: 'default-3', name: 'Contatos em Relacionamento', conditions: [{ field: 'pipelineStage', op: 'equals', value: 'Relacionamento' }], createdAt: new Date().toISOString() },
  { id: 'default-4', name: 'Contatos Engajados', conditions: [{ field: 'ticketsCount', op: 'gte', value: '3' }], createdAt: new Date().toISOString() },
  { id: 'default-5', name: 'Apoiadores Ativos', conditions: [{ field: 'voto', op: 'equals', value: 'apoiador' }], createdAt: new Date().toISOString() },
  { id: 'default-6', name: 'Lideranças Comunitárias', conditions: [{ field: 'tags', op: 'contains', value: 'liderança' }], createdAt: new Date().toISOString() },
  { id: 'default-7', name: 'Contatos sem Telefone', conditions: [{ field: 'number', op: 'empty' }], createdAt: new Date().toISOString() },
  { id: 'default-8', name: 'Contatos com WhatsApp', conditions: [{ field: 'number', op: 'notEmpty' }], createdAt: new Date().toISOString() },
  { id: 'default-9', name: 'Novos Contatos do Mês', conditions: [{ field: 'createdAt', op: 'thisMonth' }], createdAt: new Date().toISOString() },
  { id: 'default-10', name: 'Eleitores Fidelizados', conditions: [{ field: 'pipelineStage', op: 'equals', value: 'Fidelizado' }], createdAt: new Date().toISOString() },
];

// ==============================|| ORGANIZATION MODAL ||============================== //

function OrgModal({ open, org, onClose, onSave }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setName(org?.name || '');
  }, [open, org]);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await onSave({ ...org, name: name.trim() });
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{org?.id ? 'Editar Organização' : 'Nova Organização'}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth label="Nome da organização" value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving || !name.trim()}>Salvar</Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| CONTACTS DIALOG ||============================== //

function ContactsDialog({ open, org, onClose }) {
  const theme = useTheme();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open || !org) return;
    const fetchContacts = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: '', pageNumber: 1 } });
        setContacts((data.contacts || []).slice(0, 20));
      } catch { setContacts([]); }
      finally { setLoading(false); }
    };
    fetchContacts();
  }, [open, org]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconUsers size={20} stroke={1.5} />
          <Typography variant="h4">Contatos - {org?.name}</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        {loading ? (
          <Stack alignItems="center" sx={{ py: 4 }}><CircularProgress size={30} /></Stack>
        ) : contacts.length === 0 ? (
          <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 4 }}>Nenhum contato encontrado</Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Nome</TableCell>
                  <TableCell>Número</TableCell>
                  <TableCell>Email</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {contacts.map((c) => (
                  <TableRow key={c.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, fontSize: '0.75rem', bgcolor: theme.palette.primary.main }}>
                          {(c.name || '?').charAt(0).toUpperCase()}
                        </Avatar>
                        <Typography variant="body2">{c.name}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell><Typography variant="body2">{c.number || '-'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{c.email || '-'}</Typography></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| ORGANIZAÇÕES PAGE ||============================== //

const OrganizacoesPage = () => {
  const theme = useTheme();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editOrg, setEditOrg] = useState(null);
  const [contactsOrg, setContactsOrg] = useState(null);

  const fetchOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings/organizations');
      const list = data?.value ? JSON.parse(data.value) : DEFAULT_ORGANIZATIONS;
      setOrgs(Array.isArray(list) ? list : DEFAULT_ORGANIZATIONS);
    } catch {
      setOrgs(DEFAULT_ORGANIZATIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrgs(); }, [fetchOrgs]);

  const saveOrgs = useCallback(async (list) => {
    try {
      await api.put('/settings/organizations', { value: JSON.stringify(list) });
    } catch (err) {
      console.error('Error saving organizations:', err);
    }
  }, []);

  const handleSave = async (org) => {
    let updated;
    if (org.id) {
      updated = orgs.map(o => o.id === org.id ? { ...o, name: org.name } : o);
    } else {
      updated = [...orgs, { ...org, id: `org-${Date.now()}`, conditions: [], createdAt: new Date().toISOString() }];
    }
    setOrgs(updated);
    await saveOrgs(updated);
  };

  const handleDelete = async (id) => {
    const updated = orgs.filter(o => o.id !== id);
    setOrgs(updated);
    await saveOrgs(updated);
  };

  const handleRestore = async () => {
    setOrgs(DEFAULT_ORGANIZATIONS);
    await saveOrgs(DEFAULT_ORGANIZATIONS);
  };

  const formatDate = (d) => {
    if (!d) return '';
    try { return new Date(d).toLocaleDateString('pt-BR'); } catch { return ''; }
  };

  return (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <IconBuilding size={28} stroke={1.5} color={theme.palette.primary.main} />
            <Box>
              <Typography variant="h3">Organizações</Typography>
              <Typography variant="body2" color="textSecondary">Listas dinâmicas de contatos por condições</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<IconRefresh size={16} />} onClick={handleRestore}>
              Carregar padrão
            </Button>
            <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => { setEditOrg(null); setModalOpen(true); }}>
              Nova Organização
            </Button>
          </Stack>
        </Stack>
      </Grid>

      <Grid size={12}>
        {loading ? (
          <Stack alignItems="center" sx={{ py: 6 }}><CircularProgress size={30} /></Stack>
        ) : (
          <Stack spacing={0}>
            {orgs.map((org, idx) => (
              <MainCard key={org.id} sx={{ mb: 0, borderRadius: 0, borderBottom: idx < orgs.length - 1 ? 'none' : undefined, ...(idx === 0 && { borderTopLeftRadius: 12, borderTopRightRadius: 12 }), ...(idx === orgs.length - 1 && { borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }) }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h4">{org.name}</Typography>
                    <Typography variant="caption" color="textSecondary">
                      {org.conditions?.length || 1} grupo(s) · Criado em {formatDate(org.createdAt)}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Button
                      size="small" variant="outlined"
                      startIcon={<IconEye size={14} />}
                      onClick={() => setContactsOrg(org)}
                    >
                      Ver contatos
                    </Button>
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => { setEditOrg(org); setModalOpen(true); }}>
                        <IconPencil size={16} stroke={1.5} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Excluir">
                      <IconButton size="small" color="error" onClick={() => handleDelete(org.id)}>
                        <IconTrash size={16} stroke={1.5} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Stack>
              </MainCard>
            ))}
          </Stack>
        )}
      </Grid>

      <OrgModal open={modalOpen} org={editOrg} onClose={() => setModalOpen(false)} onSave={handleSave} />
      <ContactsDialog open={!!contactsOrg} org={contactsOrg} onClose={() => setContactsOrg(null)} />
    </Grid>
  );
};

export default OrganizacoesPage;
