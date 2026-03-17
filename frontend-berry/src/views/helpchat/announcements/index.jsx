import { useState, useEffect, useReducer, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { getBackendUrl } from 'config';

// assets
import {
  IconSearch, IconPlus, IconEdit, IconTrash, IconUpload, IconX,
  IconFile, IconPhoto, IconAlertTriangle
} from '@tabler/icons-react';

const BACKEND_URL = getBackendUrl();

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD': {
      const existing = new Map(state.map(a => [a.id, a]));
      action.payload.forEach(a => existing.set(a.id, a));
      return [...existing.values()];
    }
    case 'UPDATE': {
      const idx = state.findIndex(a => a.id === action.payload.id);
      if (idx !== -1) { const n = [...state]; n[idx] = action.payload; return n; }
      return [action.payload, ...state];
    }
    case 'DELETE':
      return state.filter(a => a.id !== action.payload);
    case 'RESET':
      return [];
    default:
      return state;
  }
};

const priorityMap = { 1: { label: 'Alta', color: 'error' }, 2: { label: 'Média', color: 'warning' }, 3: { label: 'Baixa', color: 'default' } };

// ==============================|| ANNOUNCEMENT MODAL ||============================== //

function AnnouncementModal({ open, onClose, announcementId, onSaved }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', text: '', priority: 3, status: true });
  const [attachment, setAttachment] = useState(null);
  const [existingMedia, setExistingMedia] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (!announcementId) {
      setForm({ title: '', text: '', priority: 3, status: true });
      setAttachment(null);
      setExistingMedia(null);
      return;
    }
    (async () => {
      try {
        const { data } = await api.get(`/announcements/${announcementId}`);
        setForm({ title: data.title || '', text: data.text || '', priority: data.priority || 3, status: data.status ?? true });
        if (data.mediaPath) {
          const url = data.mediaPath.startsWith('http') ? data.mediaPath : `${BACKEND_URL}/public/${data.mediaPath.replace(/^\/public\//, '')}`;
          setExistingMedia({ name: data.mediaName, url });
        } else {
          setExistingMedia(null);
        }
        setAttachment(null);
      } catch (err) { console.error(err); }
    })();
  }, [open, announcementId]);

  const handleSave = async () => {
    if (!form.title.trim() || !form.text.trim()) return;
    setSaving(true);
    try {
      let id = announcementId;
      if (id) {
        await api.put(`/announcements/${id}`, form);
      } else {
        const { data } = await api.post('/announcements', form);
        id = data.id;
      }
      // Handle attachment
      if (attachment) {
        const fd = new FormData();
        fd.append('typeArch', 'announcements');
        fd.append('file', attachment);
        await api.post(`/announcements/${id}/media-upload`, fd);
      } else if (!existingMedia && announcementId) {
        // Media was removed
        try { await api.delete(`/announcements/${announcementId}/media-upload`); } catch (_) {}
      }
      onSaved?.();
      onClose();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleRemoveMedia = () => {
    setAttachment(null);
    setExistingMedia(null);
  };

  const previewUrl = attachment ? URL.createObjectURL(attachment) : existingMedia?.url;
  const previewName = attachment?.name || existingMedia?.name;
  const isImage = (name) => /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(name || '');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{announcementId ? 'Editar Informativo' : 'Novo Informativo'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <TextField label="Título" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} fullWidth required />
          <TextField label="Texto" value={form.text} onChange={e => setForm(p => ({ ...p, text: e.target.value }))} fullWidth multiline rows={5} required />
          <Stack direction="row" spacing={2}>
            <TextField select label="Status" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} sx={{ minWidth: 140 }}>
              <MenuItem value={true}>Ativo</MenuItem>
              <MenuItem value={false}>Inativo</MenuItem>
            </TextField>
            <TextField select label="Prioridade" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))} sx={{ minWidth: 140 }}>
              <MenuItem value={1}>Alta</MenuItem>
              <MenuItem value={2}>Média</MenuItem>
              <MenuItem value={3}>Baixa</MenuItem>
            </TextField>
          </Stack>

          {/* Attachment */}
          {previewUrl ? (
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, position: 'relative' }}>
              <IconButton size="small" onClick={handleRemoveMedia} sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'background.paper' }}>
                <IconX size={16} />
              </IconButton>
              <Stack direction="row" spacing={1.5} alignItems="center">
                {isImage(previewName) ? (
                  <Box component="img" src={previewUrl} alt={previewName} sx={{ width: 64, height: 64, borderRadius: 1, objectFit: 'cover' }} />
                ) : (
                  <Box sx={{ width: 64, height: 64, borderRadius: 1, bgcolor: 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconFile size={28} />
                  </Box>
                )}
                <Typography variant="body2" noWrap>{previewName}</Typography>
              </Stack>
            </Paper>
          ) : (
            <Button variant="outlined" component="label" startIcon={<IconUpload size={18} />} sx={{ borderStyle: 'dashed', py: 1.5 }}>
              Anexar imagem
              <input type="file" hidden accept="image/*" onChange={e => { if (e.target.files?.[0]) setAttachment(e.target.files[0]); }} />
            </Button>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} disabled={saving} color="secondary">Cancelar</Button>
        <Button onClick={handleSave} disabled={saving || !form.title.trim() || !form.text.trim()} variant="contained"
          startIcon={saving ? <CircularProgress size={16} /> : null}
        >
          {announcementId ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| ANNOUNCEMENTS PAGE ||============================== //

export default function HelpChatAnnouncements() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, socket } = useAuth();

  const [announcements, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Access check
  useEffect(() => {
    if (user && !user.super) navigate('/');
  }, [user, navigate]);

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/announcements', { params: { searchParam: search, pageNumber } });
      dispatch({ type: 'LOAD', payload: data.records || [] });
      setHasMore(data.hasMore || false);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [search, pageNumber]);

  useEffect(() => { dispatch({ type: 'RESET' }); setPageNumber(1); }, [search]);
  useEffect(() => { fetchAnnouncements(); }, [fetchAnnouncements]);

  // Socket
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handler = (data) => {
      if (data.action === 'update' || data.action === 'create') dispatch({ type: 'UPDATE', payload: data.record });
      if (data.action === 'delete') dispatch({ type: 'DELETE', payload: +data.id });
    };
    socket.on('company-announcement', handler);
    return () => socket.off('company-announcement', handler);
  }, [socket, user?.companyId]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.mediaName) await api.delete(`/announcements/${deleteTarget.id}/media-upload`).catch(() => {});
      await api.delete(`/announcements/${deleteTarget.id}`);
      dispatch({ type: 'DELETE', payload: deleteTarget.id });
    } catch (err) { console.error(err); }
    finally { setDeleting(false); setDeleteTarget(null); }
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) setPageNumber(p => p + 1);
  };

  return (
    <MainCard
      title={`Informativos (${announcements.length})`}
      secondary={
        <Stack direction="row" spacing={1.5} alignItems="center">
          <OutlinedInput
            size="small"
            placeholder="Pesquisar..."
            value={search}
            onChange={e => setSearch(e.target.value.toLowerCase())}
            startAdornment={<InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>}
            sx={{ width: 220 }}
          />
          <Button variant="contained" size="small" startIcon={<IconPlus size={18} />}
            onClick={() => { setSelectedId(null); setModalOpen(true); }}
          >
            Novo Informativo
          </Button>
        </Stack>
      }
    >
      <TableContainer sx={{ maxHeight: 'calc(100vh - 240px)', overflow: 'auto' }} onScroll={handleScroll}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell>Título</TableCell>
              <TableCell align="center">Prioridade</TableCell>
              <TableCell align="center">Anexo</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell align="center" sx={{ width: 100 }}>Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {announcements.map(a => {
              const p = priorityMap[a.priority] || priorityMap[3];
              return (
                <TableRow key={a.id} hover>
                  <TableCell>{a.title}</TableCell>
                  <TableCell align="center"><Chip label={p.label} color={p.color} size="small" /></TableCell>
                  <TableCell align="center">
                    {a.mediaName ? (
                      <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                        <IconPhoto size={16} stroke={1.5} />
                        <Typography variant="caption" noWrap sx={{ maxWidth: 120 }}>{a.mediaName}</Typography>
                      </Stack>
                    ) : (
                      <Typography variant="caption" color="textSecondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={a.status ? 'Ativo' : 'Inativo'} color={a.status ? 'success' : 'default'} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => { setSelectedId(a.id); setModalOpen(true); }}><IconEdit size={18} stroke={1.5} /></IconButton>
                    <IconButton size="small" color="error" onClick={() => setDeleteTarget(a)}><IconTrash size={18} stroke={1.5} /></IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
            {loading && [1,2,3].map(i => (
              <TableRow key={`sk-${i}`}><TableCell colSpan={5}><Skeleton height={36} /></TableCell></TableRow>
            ))}
            {!loading && announcements.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center"><Typography variant="body2" color="textSecondary" sx={{ py: 4 }}>Nenhum informativo encontrado</Typography></TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create/Edit Modal */}
      <AnnouncementModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedId(null); }}
        announcementId={selectedId}
        onSaved={() => { dispatch({ type: 'RESET' }); setPageNumber(1); fetchAnnouncements(); }}
      />

      {/* Delete Confirmation */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconAlertTriangle size={20} stroke={1.5} color={theme.palette.error.main} />
            <Typography variant="h4">Excluir Informativo</Typography>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">Tem certeza que deseja excluir o informativo "{deleteTarget?.title}"?</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting} color="secondary">Cancelar</Button>
          <Button onClick={handleDelete} disabled={deleting} variant="contained" color="error"
            startIcon={deleting ? <CircularProgress size={16} /> : null}
          >
            Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
