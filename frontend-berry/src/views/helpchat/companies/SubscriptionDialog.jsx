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
import { IconRepeat } from '@tabler/icons-react';
import { createCompanySubscription } from 'services/asaasApi';

const BILLING_TYPES = [
  { value: 'PIX', label: 'PIX' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'CREDIT_CARD', label: 'Cartão de Crédito' }
];

const CYCLES = [
  { value: 'WEEKLY', label: 'Semanal' },
  { value: 'BIWEEKLY', label: 'Quinzenal' },
  { value: 'MONTHLY', label: 'Mensal' },
  { value: 'QUARTERLY', label: 'Trimestral' },
  { value: 'SEMIANNUALLY', label: 'Semestral' },
  { value: 'YEARLY', label: 'Anual' }
];

export default function SubscriptionDialog({ open, onClose, company, onSuccess }) {
  const [form, setForm] = useState({ billingType: 'PIX', value: '', cycle: 'MONTHLY', description: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleClose = () => {
    setForm({ billingType: 'PIX', value: '', cycle: 'MONTHLY', description: '' });
    setErrors({});
    onClose();
  };

  const validate = () => {
    const e = {};
    if (!form.value || parseFloat(form.value) <= 0) e.value = 'O valor deve ser maior que zero.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await createCompanySubscription({
        customerId: company.asaasCustomerId,
        billingType: form.billingType,
        value: parseFloat(form.value),
        cycle: form.cycle,
        description: form.description
      });
      onSuccess?.(`Assinatura criada com sucesso! ID: ${result.subscriptionId}`);
      handleClose();
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao criar assinatura.';
      setErrors({ submit: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconRepeat size={20} stroke={1.5} />
          <Typography variant="h4">Criar Assinatura — {company?.name}</Typography>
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
          <FormControl size="small" fullWidth>
            <InputLabel>Ciclo</InputLabel>
            <Select label="Ciclo" value={form.cycle} onChange={e => setForm(p => ({ ...p, cycle: e.target.value }))}>
              {CYCLES.map(c => <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>)}
            </Select>
          </FormControl>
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
          Criar Assinatura
          {loading && <CircularProgress size={20} sx={{ position: 'absolute' }} />}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
