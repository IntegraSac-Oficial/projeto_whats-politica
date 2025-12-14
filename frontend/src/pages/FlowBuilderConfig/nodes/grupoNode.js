import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Group, GroupAdd, PersonAdd, PersonRemove, AdminPanelSettings, PersonOff, Edit, Description, Link, Block, ExitToApp, Search } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('grupo');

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

const GrupoNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();
  
  const {
    label = 'Grupo WhatsApp',
    operation = '',
    endpoint = '',
    apiUrl = '',
    configured = false
  } = data;

  const getOperationColor = (operation) => {
    const colors = {
      'criar_grupo': '#4CAF50',
      'listar_grupos': '#2196F3',
      'obter_grupo': '#2196F3',
      'obter_membros': '#2196F3',
      'adicionar_membros': '#4CAF50',
      'remover_membros': '#F44336',
      'promover_admin': '#FF9800',
      'rebaixar_admin': '#FF9800',
      'atualizar_nome': '#9C27B0',
      'atualizar_descricao': '#9C27B0',
      'obter_codigo_convite': '#00ACC1',
      'revogar_codigo_convite': '#F44336',
      'sair_grupo': '#F44336',
      'buscar_por_convite': '#2196F3'
    };
    return colors[operation] || '#757575';
  };

  const getOperationLabel = (operation) => {
    const labels = {
      'criar_grupo': 'Criar',
      'listar_grupos': 'Listar',
      'obter_grupo': 'Obter',
      'obter_membros': 'Membros',
      'adicionar_membros': 'Adicionar',
      'remover_membros': 'Remover',
      'promover_admin': 'Promover',
      'rebaixar_admin': 'Rebaixar',
      'atualizar_nome': 'Atualizar Nome',
      'atualizar_descricao': 'Atualizar Descrição',
      'obter_codigo_convite': 'Código Convite',
      'revogar_codigo_convite': 'Revogar Convite',
      'sair_grupo': 'Sair',
      'buscar_por_convite': 'Buscar Convite'
    };
    return labels[operation] || 'Não configurado';
  };

  const getOperationIcon = (operation) => {
    switch (operation) {
      case 'criar_grupo':
        return <GroupAdd style={{ fontSize: 12 }} />;
      case 'listar_grupos':
      case 'obter_grupo':
        return <Group style={{ fontSize: 12 }} />;
      case 'obter_membros':
        return <Group style={{ fontSize: 12 }} />;
      case 'adicionar_membros':
        return <PersonAdd style={{ fontSize: 12 }} />;
      case 'remover_membros':
        return <PersonRemove style={{ fontSize: 12 }} />;
      case 'promover_admin':
        return <AdminPanelSettings style={{ fontSize: 12 }} />;
      case 'rebaixar_admin':
        return <PersonOff style={{ fontSize: 12 }} />;
      case 'atualizar_nome':
        return <Edit style={{ fontSize: 12 }} />;
      case 'atualizar_descricao':
        return <Description style={{ fontSize: 12 }} />;
      case 'obter_codigo_convite':
        return <Link style={{ fontSize: 12 }} />;
      case 'revogar_codigo_convite':
        return <Block style={{ fontSize: 12 }} />;
      case 'sair_grupo':
        return <ExitToApp style={{ fontSize: 12 }} />;
      case 'buscar_por_convite':
        return <Search style={{ fontSize: 12 }} />;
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
        <Group className={classes.nodeIcon} />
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
                <Group style={{ fontSize: 10 }} />
                <Typography style={{ fontSize: 10 }}>
                  Configurado
                </Typography>
              </Box>
            )}
          </>
        ) : (
          <Typography className={classes.infoText}>
            Clique para configurar a operação de grupo
          </Typography>
        )}

        <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
          API: Interna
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

export default GrupoNode;

