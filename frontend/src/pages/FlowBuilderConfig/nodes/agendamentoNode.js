import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { CalendarToday, Schedule, Person, Payment } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('agendamento');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 220,
    minHeight: 90,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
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
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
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
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#333',
    backgroundColor: theme.palette.type === 'dark' 
      ? `${nodeColor}30` 
      : `${nodeColor}15`,
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    wordBreak: 'break-all',
    fontFamily: 'monospace'
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
  },
  configInfo: {
    fontSize: 10,
    color: nodeColor,
    marginTop: theme.spacing(0.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : 'white'}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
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
  const theme = useTheme();
  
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
      'cancelar_agendamento': '#F44336',
      'listar_clientes': '#9C27B0',
      'obter_cliente': '#2196F3',
      'criar_cliente': '#4CAF50',
      'atualizar_cliente': '#FF9800',
      'excluir_cliente': '#F44336',
      'gerar_link_pagamento': '#FF5722',
      'verificar_status_pagamento': '#9C27B0'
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
      'cancelar_agendamento': 'Cancelar',
      'listar_clientes': 'Listar Clientes',
      'obter_cliente': 'Obter Cliente',
      'criar_cliente': 'Criar Cliente',
      'atualizar_cliente': 'Atualizar Cliente',
      'excluir_cliente': 'Excluir Cliente',
      'gerar_link_pagamento': 'Gerar Link Pagamento',
      'verificar_status_pagamento': 'Status Pagamento'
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
      case 'listar_clientes':
      case 'obter_cliente':
      case 'criar_cliente':
      case 'atualizar_cliente':
      case 'excluir_cliente':
        return <Person style={{ fontSize: 12 }} />;
      case 'gerar_link_pagamento':
      case 'verificar_status_pagamento':
        return <Payment style={{ fontSize: 12 }} />;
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
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Paper>
  );
};

export default AgendamentoNode;