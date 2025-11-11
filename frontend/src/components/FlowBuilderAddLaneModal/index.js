import { MenuItem, Paper, Select, Typography, Box, FormControl, InputLabel } from '@material-ui/core';
import Button from '@material-ui/core/Button';
import { green } from '@material-ui/core/colors';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import IconButton from '@material-ui/core/IconButton';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiLayers,
  FiCheck,
  FiList
} from 'react-icons/fi';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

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
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    marginBottom: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    letterSpacing: '-0.01em',
  },
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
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

  // Obter cor da categoria do node (lane está na categoria Ações - vermelho)
  const nodeCategoryColor = getNodeColorByCategory('lane');
  const darkMode = theme.palette.type === 'dark';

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
        maxWidth="sm"
        PaperProps={{
          style: {
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: darkMode 
              ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
              : '0 20px 60px rgba(0, 0, 0, 0.15)',
            background: darkMode 
              ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
              : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
            border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          },
        }}
      >
        <DialogTitle 
          style={{
            background: darkMode 
              ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
              : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
            borderBottom: `2px solid ${nodeCategoryColor}40`,
            padding: '20px 28px',
            margin: 0,
            position: 'relative',
            overflow: 'hidden',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Efeito de brilho sutil */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }} />
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <Typography 
              variant="h6" 
              style={{ 
                fontWeight: 700,
                fontSize: '20px',
                letterSpacing: '-0.02em',
                color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <FiLayers style={{ fontSize: '24px', color: nodeCategoryColor }} />
              {open === 'create' ? 'Adicionar Lane' : 'Editar Lane'}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                padding: '8px',
                borderRadius: '10px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <FiX style={{ fontSize: '20px' }} />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent
          dividers
          style={{
            padding: '28px',
            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
            maxHeight: '70vh',
            overflowY: 'auto',
            backdropFilter: 'blur(20px)',
          }}
        >
          <div className={classes.sectionContainer}>
            <Typography className={classes.sectionTitle}>
              <FiList style={{ fontSize: '18px', color: nodeCategoryColor }} />
              Selecionar Lane
            </Typography>
            
            <LaneContainer
              initialLaneId={data?.data?.laneId || null}
              selectedLaneId={selectedLaneId}
              setSelectedLaneId={setSelectedLaneId}
              darkMode={darkMode}
              theme={theme}
              nodeCategoryColor={nodeCategoryColor}
            />
          </div>
        </DialogContent>
        <DialogActions
          style={{
            padding: '20px 28px',
            borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
            flexShrink: 0,
            background: darkMode 
              ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
              : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
            justifyContent: 'flex-end',
            gap: '12px',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Button 
            onClick={handleClose} 
            variant="outlined"
            className={classes.modernButton}
            style={{
              color: '#ef4444',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            className={classes.modernButton}
            style={{
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              color: '#fff',
              boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
            }}
            startIcon={<FiCheck />}
          >
            {open === 'create' ? 'Salvar' : 'Editar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

const useLaneContainerStyles = makeStyles(theme => ({
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
}));

function LaneContainer({
  initialLaneId,
  selectedLaneId,
  setSelectedLaneId,
  darkMode,
  theme,
  nodeCategoryColor,
}) {
  const isMounted = useRef(true);
  const laneClasses = useLaneContainerStyles();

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
    <FormControl fullWidth variant="outlined" className={laneClasses.modernSelect}>
      <Select
        variant="outlined"
        value={selectedLaneId || ''}
        onChange={e => setSelectedLaneId(e.target.value)}
        displayEmpty
        style={{
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
        }}
        renderValue={(value) => {
          if (!value) {
            return (
              <Typography style={{ 
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                fontSize: '14px',
              }}>
                Selecione uma lane
              </Typography>
            );
          }
          if (value === 'default') {
            return 'Em aberto (Padrão)';
          }
          const lane = lanes.find(l => l.id === value);
          return lane ? lane.name : 'Selecione uma lane';
        }}
      >
        <MenuItem value="default" style={{ fontSize: '14px' }}>Em aberto (Padrão)</MenuItem>
        {lanes.map(lane => (
          <MenuItem key={lane.id} value={lane.id} style={{ fontSize: '14px' }}>{lane.name}</MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}