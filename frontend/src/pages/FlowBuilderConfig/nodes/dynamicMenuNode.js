import React from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box, Chip } from '@material-ui/core';
import { DynamicFeed } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    border: '2px solid #00BCD4',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(0, 188, 212, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(0, 188, 212, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#00ACC1',
      boxShadow: '0 0 0 3px rgba(0, 188, 212, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#00BCD4',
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
    minHeight: 40
  },
  nodeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: theme.spacing(1),
    fontWeight: 500
  },
  configContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    paddingRight: 20 // espaço para os handles
  },
  configItem: {
    backgroundColor: '#E0F7FA',
    color: '#00695C',
    width: '100%',
    justifyContent: 'flex-start',
    height: 28,
    '& .MuiChip-label': {
      padding: '0 8px',
      fontSize: '0.75rem'
    }
  },
  sourceVariable: {
    backgroundColor: '#FFF3E0',
    color: '#E65100',
  },
  template: {
    backgroundColor: '#F3E5F5',
    color: '#4A148C',
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#00BCD4',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#00ACC1'
    }
  },
  handleSource: {
    right: -6
  },
  handleTarget: {
    top: -6
  }
}));

const DynamicMenuNode = ({ data, selected }) => {
  const classes = useStyles();

  // Configurações do menu dinâmico
  const sourceVariable = data?.sourceVariable || 'dados_origem';
  const displayTemplate = data?.displayTemplate || '{{nome}}';
  const valueTemplate = data?.valueTemplate || '{{id}}';
  const identifierType = data?.identifierType || 'numbers';

  // Calcular altura dinâmica baseada nas configurações
  const headerHeight = 60; // altura do header + label
  const configHeight = 36; // altura de cada configuração (28px + gap)
  const padding = 20; // padding inferior
  const configItems = 4; // número de itens de configuração mostrados
  const dynamicHeight = headerHeight + (configItems * configHeight) + padding;

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <DynamicFeed className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          Menu Dinâmico
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.message || 'Menu gerado dinamicamente'}
        </Typography>
        
        <Box className={classes.configContainer}>
          <Chip
            label={`Origem: {{${sourceVariable}}}`}
            size="small"
            className={`${classes.configItem} ${classes.sourceVariable}`}
          />
          
          <Chip
            label={`Exibir: ${displayTemplate}`}
            size="small"
            className={`${classes.configItem} ${classes.template}`}
          />
          
          <Chip
            label={`Valor: ${valueTemplate}`}
            size="small"
            className={`${classes.configItem} ${classes.template}`}
          />
          
          <Chip
            label={`Tipo: ${identifierType === 'numbers' ? 'Números' : identifierType === 'letters' ? 'Letras' : 'Emojis'}`}
            size="small"
            className={classes.configItem}
          />
        </Box>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      {/* Handle de saída padrão (right) - para opções válidas */}
      <Handle
        type="source"
        position={Position.Right}
        id="valid"
        className={`${classes.handle} ${classes.handleSource}`}
        style={{ 
          top: '50%',
          right: -6
        }}
      />

      {/* Handle de saída para erro (bottom right) - quando não há opções ou erro */}
      <Handle
        type="source"
        position={Position.Right}
        id="error"
        className={`${classes.handle} ${classes.handleSource}`}
        style={{ 
          bottom: 20,
          right: -6
        }}
      />
    </div>
  );
};

export default DynamicMenuNode;