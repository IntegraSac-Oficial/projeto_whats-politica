import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { CalendarToday, Schedule, Person } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 220,
    minHeight: 90,
    border: '2px solid #4CAF50',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(76, 175, 80, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(76, 175, 80, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#388E3C',
      boxShadow: '0 0 0 3px rgba(76, 175, 80, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#4CAF50',
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  nodeIcon: {
    marginRight: theme.spacing(1),
    fontSize: 18
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: 600,
    flex: 1
  },
  nodeBody: {
    padding: theme.spacing(1, 1.5),
    minHeight: 50
  },
  nodeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  operationChip: {
    fontSize: 10,
    height: 20,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  endpointText: {
    fontSize: 11,
    color: '#333',
    backgroundColor: '#E8F5E8',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    wordBreak: 'break-all',
    fontFamily: 'monospace'
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
  },
  configInfo: {
    fontSize: 10,
    color: '#4CAF50',
    marginTop: theme.spacing(0.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#4CAF50',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#388E3C'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const AgendamentoNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Agendamento',
    operation = '',
    endpoint = '',
    apiUrl = '',
    configured = false
  } = data;

  const getOperationColor = (operation) => {
    const colors = {
      'listar_agendamentos': '#2196F3',
      'criar_agendamento': '#4CAF50',
      'verificar_disponibilidade': '#FF9800',
      'listar_dias_disponiveis': '#00ACC1',
      'listar_servicos': '#9C27B0',
      'listar_profissionais': '#607D8B',
      'cancelar_agendamento': '#F44336'
    };
    return colors[operation] || '#757575';
  };

  const getOperationLabel = (operation) => {
    const labels = {
      'listar_agendamentos': 'Listar',
      'criar_agendamento': 'Criar',
      'verificar_disponibilidade': 'Disponibilidade',
      'listar_dias_disponiveis': 'Dias Disponíveis',
      'listar_servicos': 'Serviços',
      'listar_profissionais': 'Profissionais',
      'cancelar_agendamento': 'Cancelar'
    };
    return labels[operation] || 'Não configurado';
  };

  const getOperationIcon = (operation) => {
    switch (operation) {
      case 'listar_agendamentos':
      case 'criar_agendamento':
      case 'cancelar_agendamento':
        return <CalendarToday style={{ fontSize: 12 }} />;
      case 'verificar_disponibilidade':
        return <Schedule style={{ fontSize: 12 }} />;
      case 'listar_dias_disponiveis':
        return <CalendarToday style={{ fontSize: 12 }} />;
      case 'listar_servicos':
      case 'listar_profissionais':
        return <Person style={{ fontSize: 12 }} />;
      default:
        return null;
    }
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <CalendarToday className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        {operation ? (
          <>
            <Chip
              label={getOperationLabel(operation)}
              className={classes.operationChip}
              style={{ backgroundColor: getOperationColor(operation), color: 'white' }}
              size="small"
              icon={getOperationIcon(operation)}
            />
            
            {endpoint && (
              <Box className={classes.endpointText}>
                {endpoint.length > 30 ? `${endpoint.substring(0, 30)}...` : endpoint}
              </Box>
            )}

            {configured && (
              <Box className={classes.configInfo}>
                <CalendarToday style={{ fontSize: 10 }} />
                <Typography style={{ fontSize: 10 }}>
                  Configurado
                </Typography>
              </Box>
            )}
          </>
        ) : (
          <Typography className={classes.infoText}>
            Clique para configurar a operação de agendamento
          </Typography>
        )}

        <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
          API: {apiUrl ? 'Configurada' : 'Não configurada'}
        </Typography>
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </Paper>
  );
};

export default AgendamentoNode;