import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// MUI
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';

// Icons
import { IconX } from '@tabler/icons-react';

// Project
import api from 'services/api';
import { enqueueSnackbar } from 'notistack';

const StageFormModal = ({ open, onClose, stage, pipelineId, onSave }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#64B5F6',
    isClosed: false,
    isLost: false,
    isWon: false,
    autoMoveOnOrderStatus: ''
  });

  useEffect(() => {
    if (open) {
      if (stage) {
        setFormData({
          name: stage.name || '',
          description: stage.description || '',
          color: stage.color || '#64B5F6',
          isClosed: stage.isClosed || false,
          isLost: stage.isLost || false,
          isWon: stage.isWon || false,
          autoMoveOnOrderStatus: stage.autoMoveOnOrderStatus || ''
        });
      } else {
        setFormData({
          name: '',
          description: '',
          color: '#64B5F6',
          isClosed: false,
          isLost: false,
          isWon: false,
          autoMoveOnOrderStatus: ''
        });
      }
    }
  }, [open, stage]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      enqueueSnackbar('Preencha o nome do estágio.', { variant: 'error' });
      return;
    }
    setLoading(true);
    try {
      if (stage) {
        await api.put(`/stages/${stage.id}`, formData);
        enqueueSnackbar('Estágio atualizado com sucesso.', { variant: 'success' });
      } else {
        await api.post(`/pipelines/${pipelineId}/stages`, formData);
        enqueueSnackbar('Estágio criado com sucesso.', { variant: 'success' });
      }
      if (onSave) onSave();
      onClose();
    } catch (err) {
      console.error(err);
      enqueueSnackbar(err.response?.data?.message || 'Erro ao salvar estágio.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">{stage ? 'Editar Estágio' : 'Novo Estágio'}</Typography>
        <IconButton onClick={onClose} size="small"><IconX size={20} /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Nome" value={formData.name} onChange={handleChange('name')} fullWidth />
          <TextField label="Descrição" value={formData.description} onChange={handleChange('description')} fullWidth multiline rows={3} />
          <TextField label="Cor" type="color" value={formData.color} onChange={handleChange('color')} fullWidth sx={{ '& input': { height: 40, cursor: 'pointer' } }} />
          <Box>
            <FormControlLabel
              control={<Checkbox checked={formData.isClosed} onChange={handleChange('isClosed')} />}
              label="Estágio Fechado"
            />
          </Box>
          {formData.isClosed && (
            <Box>
              <FormControlLabel
                control={<Checkbox checked={formData.isWon} onChange={handleChange('isWon')} />}
                label="Marcar como Ganho"
              />
              <FormControlLabel
                control={<Checkbox checked={formData.isLost} onChange={handleChange('isLost')} />}
                label="Marcar como Perdido"
              />
            </Box>
          )}
          <TextField
            label="Auto-mover ao status do pedido (opcional)"
            value={formData.autoMoveOnOrderStatus}
            onChange={handleChange('autoMoveOnOrderStatus')}
            fullWidth
            placeholder="pending, confirmed, cancelled"
            helperText="Status do pedido que move automaticamente para este estágio"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="secondary" disabled={loading}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? <CircularProgress size={20} /> : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

StageFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  stage: PropTypes.object,
  pipelineId: PropTypes.number,
  onSave: PropTypes.func
};

export default StageFormModal;
