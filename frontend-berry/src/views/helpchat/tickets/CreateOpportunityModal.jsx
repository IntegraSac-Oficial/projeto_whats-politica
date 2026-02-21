import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// material-ui
import Modal from '@mui/material/Modal';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Divider from '@mui/material/Divider';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import InputLabel from 'ui-component/extended/Form/InputLabel';
import { gridSpacing } from 'store/constant';

// assets
import { 
  IconX, 
  IconTrendingUp, 
  IconCurrencyDollar, 
  IconCalendar, 
  IconTarget,
  IconAlertCircle,
  IconCircleCheck,
  IconMessage
} from '@tabler/icons-react';

// services
import api from 'services/api';

const priorityOptions = [
  { value: 'low', label: 'Baixa', color: '#4CAF50' },
  { value: 'medium', label: 'Média', color: '#FF9800' },
  { value: 'high', label: 'Alta', color: '#F44336' },
  { value: 'urgent', label: 'Urgente', color: '#9C27B0' }
];

// ==============================|| CREATE OPPORTUNITY MODAL ||============================== //

export default function CreateOpportunityModal({ open, onClose, ticket, onSuccess }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingPipelines, setLoadingPipelines] = useState(true);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [existingOpportunity, setExistingOpportunity] = useState(null);
  const [existingInvalid, setExistingInvalid] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdOpportunity, setCreatedOpportunity] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    value: '',
    expectedCloseDate: '',
    priority: 'medium',
    probabilityRate: 50
  });

  // Carregar pipelines
  useEffect(() => {
    if (!open) return;

    const fetchPipelines = async () => {
      setLoadingPipelines(true);
      try {
        const { data } = await api.get('/pipelines', {
          params: { status: true }
        });

        const available = (data.records || data || []).filter(p => p.type !== 'orders');
        setPipelines(available);

        if (available.length > 0) {
          setSelectedPipeline(available[0]);
        }
      } catch (err) {
        console.error('Error loading pipelines:', err);
      } finally {
        setLoadingPipelines(false);
      }
    };

    fetchPipelines();
    setSuccess(false);
    setCreatedOpportunity(null);
    setExistingOpportunity(null);
    setExistingInvalid(false);
    setShowCreateForm(false);

    if (ticket?.contact?.name) {
      setFormData(prev => ({
        ...prev,
        title: `Oportunidade - ${ticket.contact.name}`
      }));
    }
  }, [open, ticket]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (forceCreate = false) => {
    if (!selectedPipeline) {
      alert('Selecione um pipeline');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        pipelineId: selectedPipeline.id,
        title: formData.title,
        description: formData.description,
        value: formData.value ? parseFloat(formData.value) : 0,
        expectedCloseDate: formData.expectedCloseDate || undefined,
        priority: formData.priority,
        probabilityRate: formData.probabilityRate,
        forceCreate
      };

      const { data } = await api.post(`/opportunities/from-ticket/${ticket.id}`, payload);

      if (data.isNew) {
        setCreatedOpportunity(data.opportunity);
        setSuccess(true);
        if (onSuccess) onSuccess(data.opportunity);
      } else {
        setExistingOpportunity(data.opportunity);
        setExistingInvalid(data.existingInvalid || false);
      }
    } catch (err) {
      console.error('Error creating opportunity:', err);
      alert(err.response?.data?.error || 'Erro ao criar oportunidade');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      description: '',
      value: '',
      expectedCloseDate: '',
      priority: 'medium',
      probabilityRate: 50
    });
    setSelectedPipeline(null);
    setExistingOpportunity(null);
    setExistingInvalid(false);
    setShowCreateForm(false);
    setSuccess(false);
    setCreatedOpportunity(null);
    onClose();
  };

  const handleViewOpportunity = () => {
    handleClose();
    navigate('/helpchat/pipeline');
  };

  const renderContent = () => {
    if (loadingPipelines) {
      return (
        <CardContent>
          <Stack alignItems="center" py={4}>
            <CircularProgress />
          </Stack>
        </CardContent>
      );
    }

    if (success) {
      return (
        <CardContent>
          <Stack alignItems="center" spacing={2} py={3}>
            <IconCircleCheck size={64} color="#4CAF50" />
            <Typography variant="h4">Oportunidade criada!</Typography>
            <Typography variant="body2" color="textSecondary" textAlign="center">
              A oportunidade foi vinculada ao ticket #{ticket?.id} e está pronta para acompanhamento.
            </Typography>
          </Stack>
        </CardContent>
      );
    }

    if (existingOpportunity && !showCreateForm) {
      return (
        <CardContent>
          <Stack alignItems="center" spacing={2} py={3}>
            <IconAlertCircle size={64} color={existingInvalid ? '#F44336' : '#FF9800'} />
            <Typography variant="h4">
              {existingInvalid ? 'Oportunidade com Problema' : 'Oportunidade Existente'}
            </Typography>
            <Typography variant="body2" color="textSecondary" textAlign="center">
              {existingInvalid
                ? 'Este ticket possui uma oportunidade vinculada, mas o pipeline/estágio foi removido'
                : 'Este ticket já possui uma oportunidade vinculada'}
            </Typography>
            <Typography variant="subtitle1" fontWeight={600}>{existingOpportunity.title}</Typography>
            <Typography variant="body2" color="textSecondary">
              Pipeline: {existingOpportunity.pipeline?.name || 'Pipeline removido'}
            </Typography>
            {existingOpportunity.stage && (
              <Typography variant="body2" color="textSecondary">
                Estágio: {existingOpportunity.stage?.name || 'Estágio removido'}
              </Typography>
            )}

            <Stack spacing={1.5} width="100%" mt={2}>
              {!existingInvalid && existingOpportunity.pipeline && (
                <Button variant="outlined" fullWidth onClick={handleViewOpportunity} startIcon={<IconTrendingUp size={18} />}>
                  Ver/Editar Oportunidade
                </Button>
              )}
              <Button variant="contained" fullWidth onClick={() => setShowCreateForm(true)} startIcon={<IconTarget size={18} />}>
                Criar Nova Oportunidade
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      );
    }

    return (
      <>
        <CardContent>
          <Grid container spacing={gridSpacing}>
            {/* Info do Ticket */}
            <Grid size={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                  <IconMessage size={20} />
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle1" fontWeight={600}>{ticket?.contact?.name || 'Contato'}</Typography>
                  <Typography variant="body2" color="textSecondary">
                    Ticket #{ticket?.id} • {ticket?.contact?.number}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Seleção de Pipeline */}
            <Grid size={12}>
              <InputLabel>Pipeline</InputLabel>
              {pipelines.length === 0 ? (
                <Alert severity="warning" icon={<IconAlertCircle size={18} />}>
                  Nenhum pipeline disponível
                </Alert>
              ) : (
                <Stack direction="row" flexWrap="wrap" gap={1} mt={1}>
                  {pipelines.map((pipeline) => (
                    <Chip
                      key={pipeline.id}
                      label={pipeline.name}
                      onClick={() => setSelectedPipeline(pipeline)}
                      variant={selectedPipeline?.id === pipeline.id ? 'filled' : 'outlined'}
                      sx={{
                        borderColor: pipeline.color,
                        bgcolor: selectedPipeline?.id === pipeline.id ? pipeline.color : 'transparent',
                        color: selectedPipeline?.id === pipeline.id ? 'white' : 'inherit'
                      }}
                    />
                  ))}
                </Stack>
              )}
            </Grid>

            {/* Título */}
            <Grid size={12}>
              <InputLabel required>Título</InputLabel>
              <TextField
                fullWidth
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Nome da oportunidade"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><IconTarget size={18} /></InputAdornment>
                  }
                }}
              />
            </Grid>

            {/* Valor e Prioridade */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <InputLabel>Valor Estimado</InputLabel>
              <TextField
                fullWidth
                name="value"
                value={formData.value}
                onChange={handleInputChange}
                type="number"
                placeholder="0.00"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><IconCurrencyDollar size={18} /></InputAdornment>
                  }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <InputLabel>Prioridade</InputLabel>
              <FormControl fullWidth>
                <Select
                  name="priority"
                  value={formData.priority}
                  onChange={handleInputChange}
                >
                  {priorityOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: option.color }} />
                        <span>{option.label}</span>
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Data e Probabilidade */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <InputLabel>Previsão de Fechamento</InputLabel>
              <TextField
                fullWidth
                name="expectedCloseDate"
                value={formData.expectedCloseDate}
                onChange={handleInputChange}
                type="date"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><IconCalendar size={18} /></InputAdornment>
                  },
                  inputLabel: { shrink: true }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <InputLabel>Probabilidade (%)</InputLabel>
              <TextField
                fullWidth
                name="probabilityRate"
                value={formData.probabilityRate}
                onChange={handleInputChange}
                type="number"
                slotProps={{
                  htmlInput: { min: 0, max: 100 }
                }}
              />
            </Grid>

            {/* Descrição */}
            <Grid size={12}>
              <InputLabel>Descrição</InputLabel>
              <TextField
                fullWidth
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Detalhes sobre a oportunidade..."
              />
            </Grid>
          </Grid>
        </CardContent>
        <Divider />
        <CardActions>
          <Grid container justifyContent="flex-end" spacing={1}>
            <Grid>
              <Button onClick={handleClose} disabled={loading}>Cancelar</Button>
            </Grid>
            <Grid>
              <Button
                onClick={() => handleSubmit(showCreateForm)}
                variant="contained"
                disabled={loading || pipelines.length === 0 || !selectedPipeline}
                startIcon={loading ? <CircularProgress size={16} /> : <IconTrendingUp size={18} />}
              >
                {loading ? 'Criando...' : 'Criar Oportunidade'}
              </Button>
            </Grid>
          </Grid>
        </CardActions>
      </>
    );
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <MainCard
        sx={{
          position: 'absolute',
          width: { xs: '90%', sm: 600 },
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxHeight: '90vh',
          overflow: 'auto'
        }}
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IconTrendingUp size={20} />
            <span>{success ? 'Oportunidade Criada' : 'Criar Oportunidade'}</span>
          </Stack>
        }
        content={false}
        secondary={
          <IconButton onClick={handleClose} size="small" disabled={loading}>
            <IconX size={18} />
          </IconButton>
        }
      >
        {success ? (
          <>
            {renderContent()}
            <Divider />
            <CardActions>
              <Grid container justifyContent="flex-end" spacing={1}>
                <Grid>
                  <Button onClick={handleClose}>Fechar</Button>
                </Grid>
                <Grid>
                  <Button onClick={handleViewOpportunity} variant="contained">Ver Oportunidade</Button>
                </Grid>
              </Grid>
            </CardActions>
          </>
        ) : existingOpportunity && !showCreateForm ? (
          <>
            {renderContent()}
            <Divider />
            <CardActions>
              <Grid container justifyContent="flex-end">
                <Button onClick={handleClose}>Cancelar</Button>
              </Grid>
            </CardActions>
          </>
        ) : (
          renderContent()
        )}
      </MainCard>
    </Modal>
  );
}

CreateOpportunityModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  onSuccess: PropTypes.func
};
