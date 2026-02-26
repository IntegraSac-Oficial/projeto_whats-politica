import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import { IconGitBranch } from '@tabler/icons-react';
import api from 'services/api';

export default function DispatchFlowModal({ open, onClose, ticket }) {
  const isMounted = useRef(true);
  const [flows, setFlows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingFlows, setLoadingFlows] = useState(true);
  const [selectedFlow, setSelectedFlow] = useState('');

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    if (!open) return;
    const loadFlows = async () => {
      setLoadingFlows(true);
      try {
        const { data } = await api.get('/flowbuilder');
        const flowsList = data.flows || [];
        if (isMounted.current) setFlows(flowsList.filter(f => f.active === true));
      } catch (err) {
        console.error('Error loading flows:', err);
      } finally {
        if (isMounted.current) setLoadingFlows(false);
      }
    };
    loadFlows();
  }, [open]);

  const handleClose = () => {
    onClose();
    setSelectedFlow('');
  };

  const handleDispatch = async () => {
    if (!ticket?.id || !selectedFlow) return;
    setLoading(true);
    try {
      await api.post(`/tickets/${ticket.id}/dispatch-flow`, { flowId: selectedFlow });
      handleClose();
    } catch (err) {
      console.error('Error dispatching flow:', err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconGitBranch size={20} />
        Disparar Fluxo
      </DialogTitle>
      <DialogContent>
        {loadingFlows ? (
          <Stack sx={{ alignItems: 'center', py: 3 }}>
            <CircularProgress size={24} />
            <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>Carregando fluxos...</Typography>
          </Stack>
        ) : flows.length === 0 ? (
          <Typography variant="body2" sx={{ textAlign: 'center', py: 3, color: 'text.secondary' }}>
            Nenhum fluxo ativo encontrado
          </Typography>
        ) : (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Selecione um fluxo</InputLabel>
              <Select
                value={selectedFlow}
                onChange={(e) => setSelectedFlow(e.target.value)}
                label="Selecione um fluxo"
              >
                {flows.map((flow) => (
                  <MenuItem key={flow.id} value={flow.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />
                      {flow.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Alert severity="warning" variant="outlined" sx={{ fontSize: '0.8rem' }}>
              O fluxo selecionado será disparado para este ticket. O atendimento atual será interrompido.
            </Alert>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} size="small">Cancelar</Button>
        <Button
          onClick={handleDispatch}
          variant="contained"
          size="small"
          disabled={!selectedFlow || loading || loadingFlows}
          startIcon={loading ? <CircularProgress size={16} /> : <IconGitBranch size={16} />}
        >
          Disparar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

DispatchFlowModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
