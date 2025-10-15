import React, { useState, useEffect, useRef } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  TextField,
  Typography,
  Box,
  Paper,
  Chip,
  Grid
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Close, SwapHoriz, AccountTree, Info } from '@material-ui/icons';
import { toast } from 'react-toastify';
import api from '../../services/api';

const useStyles = makeStyles(theme => ({
  root: {
    flexWrap: 'wrap',
  },
  formControl: {
    marginBottom: theme.spacing(2),
    minWidth: 200,
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: theme.spacing(2),
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  dialogTitle: {
    backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
  },
  dialogContent: {
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    padding: theme.spacing(3),
  },
  laneItem: {
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.spacing(0.5),
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  selectedLane: {
    backgroundColor: theme.palette.primary.main + '20',
    borderColor: theme.palette.primary.main,
  },
  infoBox: {
    backgroundColor: theme.palette.info.main + '10',
    border: `1px solid ${theme.palette.info.main}40`,
    borderRadius: theme.spacing(1),
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
}));

const LANE_METHODS = [
  { value: 'move', label: 'Mover para Lane', description: 'Move o contato para a lane selecionada' },
  { value: 'copy', label: 'Copiar para Lane', description: 'Cria uma cópia do contato na lane selecionada' },
  { value: 'assign', label: 'Atribuir Lane', description: 'Atribui a lane sem mover o contato' },
];

export default function FlowBuilderAddLaneModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables,
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  
  const [activeModal, setActiveModal] = useState(false);
  const [selectedLaneId, setSelectedLaneId] = useState('');
  const [method, setMethod] = useState('move');
  const [nodeName, setNodeName] = useState('');
  const [lanes, setLanes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open === 'edit') {
      if (!data) {
        toast.error('Não é possível editar sem dados');
        return;
      }

      setNodeName(data.name || '');
      setSelectedLaneId(data.data?.laneId || '');
      setMethod(data.data?.method || 'move');
      setActiveModal(true);
    } else if (open === 'create') {
      setNodeName('');
      setSelectedLaneId('');
      setMethod('move');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  useEffect(() => {
    if (activeModal) {
      loadLanes();
    }
  }, [activeModal]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const loadLanes = async () => {
    setLoading(true);
    try {
      const { data: lanesData } = await api.get('/queues');
      if (isMounted.current) {
        setLanes(lanesData || []);
      }
    } catch (error) {
      console.error('Erro ao carregar lanes:', error);
      toast.error('Erro ao carregar lanes');
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const handleClose = () => {
    close(null);
    setActiveModal(false);
  };

  const handleSave = () => {
    if (!nodeName.trim()) {
      toast.error('Nome do nó é obrigatório');
      return;
    }

    if (!selectedLaneId) {
      toast.error('Selecione uma lane');
      return;
    }

    const formData = {
      laneId: selectedLaneId,
      method,
    };

    if (open === 'edit') {
      if (!data) {
        toast.error('Erro interno ao editar o nó');
        return;
      }

      onUpdate({
        ...data,
        name: nodeName,
        data: formData,
      });
    } else if (open === 'create') {
      onSave({
        name: nodeName,
        ...formData,
      });
    }

    handleClose();
  };

  const getSelectedLane = () => {
    if (selectedLaneId === 'default') {
      return { id: 'default', name: 'Fila Padrão', color: '#666' };
    }
    return lanes.find(lane => lane.id === selectedLaneId);
  };

  const getMethodInfo = () => {
    return LANE_METHODS.find(m => m.value === method);
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="lane-modal-title"
    >
      <DialogTitle className={classes.dialogTitle}>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <AccountTree style={{ marginRight: 8 }} />
            {open === 'edit' ? 'Editar Configuração de Lane' : 'Configurar Lane'}
          </Box>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Box className={classes.sectionContainer}>
          <TextField
            label="Nome do Nó"
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            fullWidth
            variant="outlined"
            required
            placeholder="Ex: Mover para Suporte"
          />
        </Box>

        <Box className={classes.infoBox}>
          <Box display="flex" alignItems="center" marginBottom={1}>
            <Info style={{ marginRight: 8, color: theme.palette.info.main }} />
            <Typography variant="subtitle2" color="textPrimary">
              Sobre Lanes/Filas
            </Typography>
          </Box>
          <Typography variant="body2" color="textSecondary">
            As lanes (filas) permitem organizar e direcionar conversas para diferentes departamentos ou agentes.
            Você pode mover, copiar ou atribuir contatos a diferentes lanes conforme necessário.
          </Typography>
        </Box>

        <Box className={classes.sectionContainer}>
          <Typography variant="h6" gutterBottom>
            Método de Operação
          </Typography>
          <FormControl component="fieldset">
            <RadioGroup
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {LANE_METHODS.map((methodOption) => (
                <FormControlLabel
                  key={methodOption.value}
                  value={methodOption.value}
                  control={<Radio color="primary" />}
                  label={
                    <Box>
                      <Typography variant="subtitle2">
                        {methodOption.label}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {methodOption.description}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </RadioGroup>
          </FormControl>

          {getMethodInfo() && (
            <Box mt={2}>
              <Chip
                icon={<SwapHoriz />}
                label={`Método: ${getMethodInfo().label}`}
                color="primary"
                variant="outlined"
              />
            </Box>
          )}
        </Box>

        <Box className={classes.sectionContainer}>
          <Typography variant="h6" gutterBottom>
            Selecionar Lane de Destino
          </Typography>
          
          {loading ? (
            <Typography>Carregando lanes...</Typography>
          ) : (
            <FormControl fullWidth variant="outlined" className={classes.formControl}>
              <InputLabel>Lane de Destino</InputLabel>
              <Select
                value={selectedLaneId}
                onChange={(e) => setSelectedLaneId(e.target.value)}
                label="Lane de Destino"
              >
                <MenuItem value="default">
                  <Box display="flex" alignItems="center">
                    <Box
                      width={12}
                      height={12}
                      borderRadius="50%"
                      bgcolor="#666"
                      marginRight={1}
                    />
                    Fila Padrão
                  </Box>
                </MenuItem>
                {lanes.map((lane) => (
                  <MenuItem key={lane.id} value={lane.id}>
                    <Box display="flex" alignItems="center">
                      <Box
                        width={12}
                        height={12}
                        borderRadius="50%"
                        bgcolor={lane.color || '#2196f3'}
                        marginRight={1}
                      />
                      {lane.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {selectedLaneId && (
            <Box mt={2}>
              <Typography variant="subtitle2" gutterBottom>
                Lane Selecionada:
              </Typography>
              <Paper className={classes.laneItem}>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box display="flex" alignItems="center">
                    <Box
                      width={16}
                      height={16}
                      borderRadius="50%"
                      bgcolor={getSelectedLane()?.color || '#666'}
                      marginRight={2}
                    />
                    <Typography variant="body1">
                      {getSelectedLane()?.name || 'Lane não encontrada'}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={selectedLaneId === 'default' ? 'Padrão' : 'Personalizada'}
                    color={selectedLaneId === 'default' ? 'default' : 'primary'}
                  />
                </Box>
              </Paper>
            </Box>
          )}
        </Box>

        {selectedLaneId && method && (
          <Box className={classes.sectionContainer}>
            <Typography variant="h6" gutterBottom>
              Resumo da Configuração
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="textSecondary">
                  Ação:
                </Typography>
                <Typography variant="body1">
                  {getMethodInfo()?.label}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="textSecondary">
                  Lane de Destino:
                </Typography>
                <Typography variant="body1">
                  {getSelectedLane()?.name}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="textSecondary">
                  Descrição:
                </Typography>
                <Typography variant="body2">
                  {getMethodInfo()?.description}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        )}
      </DialogContent>

      <DialogActions style={{ padding: 16 }}>
        <Button onClick={handleClose} color="default">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          startIcon={<AccountTree />}
          disabled={!selectedLaneId || !nodeName.trim()}
        >
          {open === 'edit' ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}