import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import { IconCash } from '@tabler/icons-react';
import { createCompanyPayment } from 'services/asaasApi';

const BILLING_TYPES = [
  { value: 'PIX', label: 'PIX' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'CREDIT_CARD', label: 'Cartão de Crédito' }
];

export default function ChargeDialog({ open, onClose, company, onSuccess }) {
  const [form, setForm] = useState({ billingType: 'PIX', value: '', dueDate: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleClose = () => {
    setForm({ billingType: 'PIX', value: '', dueDate: '', description: '' });
    setErrors({});
    onClose();
  };

  const validate = () => {
    const e = {};
    if (!form.value || parseFloat(form.value) <= 0) e.value = 'O valor deve ser maior que zero.';
    if (!form.dueDate) e.dueDate = 'Data de vencimento é obrigatória.';
    else {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (new Date(form.dueDate) < today) e.dueDate = 'A data não pode ser anterior a hoje.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await createCompanyPayment(company.id, {
        billingType: form.billingType,
        value: parseFloat(form.value),
        dueDate: form.dueDate,
        description: form.description
      });
      onSuccess?.(`Cobrança criada com sucesso! ID: ${result.paymentId}`);
      handleClose();
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao criar cobrança.';
      setErrors({ submit: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconCash size={20} stroke={1.5} />
          <Typography variant="h4">Gerar Cobrança — {company?.name}</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Tipo de Pagamento</InputLabel>
            <Select label="Tipo de Pagamento" value={form.billingType} onChange={e => setForm(p => ({ ...p, billingType: e.target.value }))}>
              {BILLING_TYPES.map(bt => <MenuItem key={bt.value} value={bt.value}>{bt.label}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            label="Valor (R$)" size="small" fullWidth type="number"
            value={form.value} onChange={e => setForm(p => ({ ...p, value: e.target.value }))}
            error={!!errors.value} helperText={errors.value}
            inputProps={{ min: 0.01, step: 0.01 }}
          />
          <TextField
            label="Data de Vencimento" size="small" fullWidth type="date"
            value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
            error={!!errors.dueDate} helperText={errors.dueDate}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Descrição" size="small" fullWidth
            value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          />
          {errors.submit && <Typography color="error" sx={{ fontSize: '0.85rem' }}>{errors.submit}</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={handleClose} variant="outlined" color="secondary" sx={{ borderRadius: 2 }}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading} sx={{ borderRadius: 2, position: 'relative' }}>
          Gerar Cobrança
          {loading && <CircularProgress size={20} sx={{ position: 'absolute' }} />}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
