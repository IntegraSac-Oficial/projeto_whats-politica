import { MenuItem, Paper, Select, Typography } from '@material-ui/core';
import Button from '@material-ui/core/Button';
import { green } from '@material-ui/core/colors';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import IconButton from '@material-ui/core/IconButton';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Close } from '@material-ui/icons';

import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import toastError from '../../errors/toastError';
import api from '../../services/api';

const useStyles = makeStyles(theme => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
  },
  btnWrapper: {
    position: 'relative',
  },
  buttonProgress: {
    color: green[500],
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
  },
  sectionContainer: {
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '16px',
  },
}));

export default function FlowBuilderAddLaneModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  const [activeModal, setActiveModal] = useState(false);

  // Definindo cores baseadas no tema para evitar funções de callback nos estilos
  const darkMode = theme.palette.type === 'dark';
  const headerBgColor = darkMode ? '#2c2c2c' : '#f5f5f5';
  const contentBgColor = darkMode ? '#1e1e1e' : '#ffffff';
  const borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
  const sectionBgColor = darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';
  const inputBgColor = darkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
  const primaryTextColor = darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)';
  const deleteButtonColor = darkMode ? '#ff5252' : '#d32f2f';
  const deleteButtonBgColor = darkMode ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)';
  const deleteButtonBorderColor = darkMode ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)';
  const primaryButtonShadow = darkMode ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)';

  const [selectedLaneId, setSelectedLaneId] = useState(null);
  const [method, setMethod] = useState('move');

  useEffect(() => {
    if (open === 'edit') {
      if (!data) {
        throw new Error('Data is required');
      }

      setActiveModal(true);
      // Os dados agora estão diretamente em data.laneId e data.method
      setSelectedLaneId(data.laneId || data.data?.laneId);
      setMethod(data.method || data.data?.method || 'move');
    } else if (open === 'create') {
      setActiveModal(true);
      setSelectedLaneId(null);
      setMethod('move');
    }
    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  const handleClose = () => {
    close(null);
    setActiveModal(false);
  };

  const handleSave = () => {
    if (!selectedLaneId) {
      toast.error('Selecione uma lane para salvar.');
      return;
    }

    const formData = {
      laneId: selectedLaneId,
      method,
    };

    if (open === 'edit') {
      if (!data) {
        console.error('Propriedade data não encontrada. data: ', data);
        toast.error('Erro interno ao editar o node.');
        return;
      }

      // Passar os dados diretamente para o handleNodeConfigSave
      onUpdate(formData);
    } else if (open === 'create') {
      onSave(formData);
    }

    handleClose();
  };

  return (
    <div className={classes.root}>
      <Dialog
        open={activeModal}
        onClose={handleClose}
        fullWidth
        maxWidth="md"
        PaperProps={{
          style: {
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle 
          style={{
            backgroundColor: headerBgColor,
            borderBottom: `1px solid ${borderColor}`,
            padding: '16px 24px',
            margin: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              {open === 'create' ? 'Adicionar Lane' : 'Editar Lane'}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: primaryTextColor,
                padding: '8px'
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent
          dividers
          style={{
            padding: '24px',
            backgroundColor: contentBgColor,
            maxHeight: '70vh',
            overflowY: 'auto'
          }}
        >
          <div style={{
            backgroundColor: sectionBgColor,
            padding: '16px',
            borderRadius: '12px',
            marginBottom: '16px',
          }}>
            <Typography 
              variant="subtitle1" 
              style={{ 
                marginBottom: '12px',
                fontWeight: 500,
                color: primaryTextColor,
              }}
            >
              Selecionar Lane
            </Typography>
            
            <LaneContainer
              initialLaneId={data?.data?.laneId || null}
              selectedLaneId={selectedLaneId}
              setSelectedLaneId={setSelectedLaneId}
              inputBgColor={inputBgColor}
            />
          </div>
        </DialogContent>
        <DialogActions
          style={{
            padding: '16px 24px',
            borderTop: `1px solid ${borderColor}`,
            backgroundColor: headerBgColor,
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <Button 
            onClick={handleClose} 
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 16px',
              color: deleteButtonColor,
              borderColor: deleteButtonBorderColor,
              backgroundColor: deleteButtonBgColor,
            }}
            variant="outlined"
          >
            Cancelar
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={handleSave}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: primaryButtonShadow,
            }}
          >
            {open === 'create' ? 'Salvar' : 'Editar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

function LaneContainer({
  initialLaneId,
  selectedLaneId,
  setSelectedLaneId,
  inputBgColor,
}) {
  const isMounted = useRef(true);

  const [lanes, setLanes] = useState([]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (isMounted.current) {
      loadTags();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted.current]);

  useEffect(() => {
    if (initialLaneId === 'default') {
      setSelectedLaneId('default');
      return;
    }

    const initial = lanes.find(lane => lane.id === initialLaneId);

    setSelectedLaneId(initial?.id || null);
  }, [lanes, initialLaneId]);

  useEffect(() => {
    console.log('selectedLaneId', selectedLaneId);
  }, [selectedLaneId]);

  const loadTags = async () => {
    try {
      const { data } = await api.get('/tag/kanban/');
      setLanes(data.lista);
    } catch (err) {
      toastError(err);
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <Select
        variant="outlined"
        value={selectedLaneId}
        onChange={e => setSelectedLaneId(e.target.value)}
        placeholder="Escolha a Lane"
        fullWidth
        style={{ 
          backgroundColor: inputBgColor,
          borderRadius: '8px',
        }}
      >
        <MenuItem value="default">Em aberto (Padrão)</MenuItem>
        {lanes.map(lane => (
          <MenuItem key={lane.id} value={lane.id}>{lane.name}</MenuItem>
        ))}
      </Select>
    </div>
  );
}