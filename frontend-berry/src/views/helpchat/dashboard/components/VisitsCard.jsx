import { useEffect, useState, useCallback } from 'react';

// material-ui
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';

import CloseIcon from '@mui/icons-material/Close';

// third party
import { format } from 'date-fns';

// project imports
import api from 'services/api';
import MetricCard from './MetricCard';

// assets
import { IconMapPin } from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

/**
 * Formats a date string from YYYY-MM-DD to DD/MM/YYYY.
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Formats a time string from HH:mm:ss (or HH:mm) to HH:mm.
 * @param {string} timeStr
 * @returns {string}
 */
export function formatTime(timeStr) {
  if (!timeStr) return '';
  return timeStr.substring(0, 5);
}

// ==============================|| VISITS CARD ||============================== //

export default function VisitsCard() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchVisits = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/visits', { params: { limit: 5 } });
      setVisits(data.visits || []);
    } catch (err) {
      console.error('Erro ao buscar visitas:', err);
      setVisits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits]);

  const handleCreated = () => {
    setDialogOpen(false);
    fetchVisits();
  };

  return (
    <MetricCard title="Últimas Visitas" icon={IconMapPin} loading={loading} gradient="#00897b" action={{ label: 'Nova visita', onClick: () => setDialogOpen(true) }}>
      {visits.length > 0 ? (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ py: 0.5, px: 1, fontWeight: 600, fontSize: '0.75rem', color: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.15)' }}>Nome</TableCell>
                <TableCell sx={{ py: 0.5, px: 1, fontWeight: 600, fontSize: '0.75rem', color: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.15)' }}>Data</TableCell>
                <TableCell sx={{ py: 0.5, px: 1, fontWeight: 600, fontSize: '0.75rem', color: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.15)' }}>Horário</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visits.map((visit) => (
                <TableRow key={visit.id} sx={{ '&:last-child td': { border: 0 } }}>
                  <TableCell sx={{ py: 0.5, px: 1, fontSize: '0.75rem', color: '#fff', borderColor: 'rgba(255,255,255,0.1)' }}>{visit.contactName || '—'}</TableCell>
                  <TableCell sx={{ py: 0.5, px: 1, fontSize: '0.75rem', color: '#fff', borderColor: 'rgba(255,255,255,0.1)' }}>{formatDate(visit.visitDate)}</TableCell>
                  <TableCell sx={{ py: 0.5, px: 1, fontSize: '0.75rem', color: '#fff', borderColor: 'rgba(255,255,255,0.1)' }}>{formatTime(visit.visitTime)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Sem dados
        </Typography>
      )}

      <NewVisitDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreated={handleCreated} />
    </MetricCard>
  );
}

// ==============================|| NEW VISIT DIALOG ||============================== //

function NewVisitDialog({ open, onClose, onCreated }) {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [visitDate, setVisitDate] = useState(null);
  const [visitTime, setVisitTime] = useState(null);
  const [observations, setObservations] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [contactSearch, setContactSearch] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(false);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedContact(null);
      setVisitDate(new Date());
      setVisitTime(new Date());
      setObservations('');
      setErrors({});
      setContactSearch('');
    }
  }, [open]);

  // Fetch contacts for autocomplete
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const fetchContacts = async () => {
      try {
        setLoadingContacts(true);
        const { data } = await api.get('/contacts/list');
        if (!cancelled) {
          const list = Array.isArray(data) ? data.map((c) => ({ id: c.id, name: c.name })) : [];
          setContacts(list);
        }
      } catch (err) {
        console.error('Erro ao buscar contatos:', err);
        if (!cancelled) setContacts([]);
      } finally {
        if (!cancelled) setLoadingContacts(false);
      }
    };

    fetchContacts();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const validate = () => {
    const e = {};
    if (!selectedContact) e.contact = 'Contato é obrigatório';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        contactId: selectedContact.id,
        visitDate: visitDate ? format(visitDate, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
        visitTime: visitTime ? format(visitTime, 'HH:mm') : format(new Date(), 'HH:mm'),
        observations: observations || undefined
      };
      await api.post('/visits', payload);
      onCreated();
    } catch (err) {
      console.error('Erro ao criar visita:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h4">Nova Visita</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Autocomplete
              fullWidth
              size="small"
              options={contacts}
              getOptionLabel={(o) => o.name || ''}
              value={selectedContact}
              onChange={(_, nv) => {
                setSelectedContact(nv);
                if (errors.contact) setErrors((prev) => ({ ...prev, contact: null }));
              }}
              inputValue={contactSearch}
              onInputChange={(_, nv) => setContactSearch(nv)}
              loading={loadingContacts}
              noOptionsText="Nenhum contato encontrado"
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Contato"
                  required
                  error={!!errors.contact}
                  helperText={errors.contact}
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingContacts ? <CircularProgress size={18} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }
                  }}
                />
              )}
            />

            <DatePicker
              label="Data da visita"
              value={visitDate}
              onChange={(nv) => setVisitDate(nv)}
              format="dd/MM/yyyy"
              slotProps={{ textField: { fullWidth: true, size: 'small' } }}
            />

            <TimePicker
              label="Horário"
              value={visitTime}
              onChange={(nv) => setVisitTime(nv)}
              ampm={false}
              format="HH:mm"
              slotProps={{ textField: { fullWidth: true, size: 'small' } }}
            />

            <TextField
              fullWidth
              size="small"
              label="Observações"
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              multiline
              rows={3}
              placeholder="Observações sobre a visita (opcional)"
            />
          </Stack>
        </LocalizationProvider>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">
          Cancelar
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          Salvar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
