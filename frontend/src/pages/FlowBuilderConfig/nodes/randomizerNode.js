import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip, LinearProgress } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineQuestionCircle, AiOutlineCheckCircle, AiOutlineCloseCircle, AiOutlineBranches } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    border: '2px solid #fa709a',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(250, 112, 154, 0.3)',
    position: 'relative',
    color: '#8b1538',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(250, 112, 154, 0.4)',
      transform: 'translateY(-2px)',
    },
    transition: 'all 0.3s ease',
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '8px',
    gap: '8px',
  },
  nodeIcon: {
    fontSize: '20px',
    color: '#8b1538',
  },
  nodeTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#8b1538',
    margin: 0,
  },
  nodeContent: {
    fontSize: '12px',
    color: '#a0153e',
    marginBottom: '8px',
    lineHeight: 1.4,
  },
  pathContainer: {
    marginBottom: '8px',
  },
  pathItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: '#8b1538',
    backgroundColor: 'rgba(139, 21, 56, 0.1)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '4px',
    border: '1px solid rgba(139, 21, 56, 0.2)',
  },
  pathLabel: {
    fontWeight: 600,
    flex: 1,
  },
  pathPercentage: {
    fontWeight: 'bold',
    fontSize: '10px',
    backgroundColor: '#8b1538',
    color: 'white',
    padding: '2px 6px',
    borderRadius: '10px',
    marginLeft: '8px',
  },
  typeChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#e91e63',
    color: 'white',
    marginBottom: '4px',
    marginRight: '4px',
  },
  modeChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#ff5722',
    color: 'white',
    marginBottom: '4px',
  },
  statusIndicator: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    fontSize: '16px',
  },
  handle: {
    width: '12px',
    height: '12px',
    border: '2px solid #8b1538',
    background: '#fa709a',
  },
  handleTop: {
    top: '-6px',
  },
  handleBottom: {
    bottom: '-6px',
  },
  handleRight: {
    right: '-6px',
  },
  progressBar: {
    marginTop: '4px',
    height: '4px',
    borderRadius: '2px',
    backgroundColor: 'rgba(139, 21, 56, 0.2)',
  },
  progressFill: {
    backgroundColor: '#8b1538',
  },
  totalInfo: {
    fontSize: '10px',
    color: '#8b1538',
    textAlign: 'center',
    fontWeight: 600,
    marginTop: '4px',
  },
}));

const RandomizerNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Randomizador',
    type = 'percentage',
    mode = 'weighted',
    paths = [
      { id: 'path1', label: 'Caminho A', percentage: 50, weight: 1 },
      { id: 'path2', label: 'Caminho B', percentage: 50, weight: 1 }
    ],
    enabled = true,
    seed = null,
    resetOnRestart = true,
    trackingEnabled = false,
    totalExecutions = 0,
    pathExecutions = {}
  } = data;

  const getTypeDisplay = (type) => {
    const types = {
      percentage: 'Porcentagem',
      weighted: 'Peso',
      equal: 'Igual',
      sequential: 'Sequencial'
    };
    return types[type] || type;
  };

  const getModeDisplay = (mode) => {
    const modes = {
      weighted: 'Ponderado',
      random: 'Aleatório',
      round_robin: 'Round Robin',
      least_used: 'Menos Usado'
    };
    return modes[mode] || mode;
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const calculateActualPercentages = () => {
    if (totalExecutions === 0) return paths;
    
    return paths.map(path => {
      const executions = pathExecutions[path.id] || 0;
      const actualPercentage = (executions / totalExecutions) * 100;
      return { ...path, actualPercentage };
    });
  };

  const getPathDisplay = () => {
    const pathsWithActual = calculateActualPercentages();
    
    return pathsWithActual.map((path, index) => {
      let displayPercentage = path.percentage;
      
      if (type === 'weighted') {
        const totalWeight = paths.reduce((sum, p) => sum + (p.weight || 1), 0);
        displayPercentage = Math.round(((path.weight || 1) / totalWeight) * 100);
      } else if (type === 'equal') {
        displayPercentage = Math.round(100 / paths.length);
      }

      return (
        <div key={path.id} className={classes.pathItem}>
          <span className={classes.pathLabel}>
            {path.label || `Saída ${index + 1}`}
          </span>
          <span className={classes.pathPercentage}>
            {displayPercentage}%
          </span>
          {trackingEnabled && path.actualPercentage !== undefined && (
            <LinearProgress
              variant="determinate"
              value={path.actualPercentage}
              className={classes.progressBar}
              classes={{ bar: classes.progressFill }}
            />
          )}
        </div>
      );
    });
  };

  const getOutputHandles = () => {
    return paths.map((path, index) => (
      <Handle
        key={path.id}
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.handleRight}`}
        id={path.id}
        style={{ 
          top: `${30 + (index * 25)}px`,
          right: '-6px'
        }}
      />
    ));
  };

  return (
    <div className={classes.nodeContainer}>
      {/* Status Indicator */}
      <div className={classes.statusIndicator}>
        {getStatusIcon()}
      </div>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTop}`}
        id="input"
      />

      {/* Node Header */}
      <div className={classes.nodeHeader}>
        <AiOutlineQuestionCircle className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Type and Mode Chips */}
      <Box display="flex" gap="4px" marginBottom="8px">
        <Chip
          label={getTypeDisplay(type)}
          className={classes.typeChip}
          size="small"
        />
        <Chip
          label={getModeDisplay(mode)}
          className={classes.modeChip}
          size="small"
        />
      </Box>

      {/* Paths Display */}
      <div className={classes.pathContainer}>
        {getPathDisplay()}
      </div>

      {/* Additional Info */}
      <Typography className={classes.nodeContent}>
        <AiOutlineBranches style={{ marginRight: '4px' }} />
        {paths.length} saídas
        {seed && (
          <div>🎲 Seed: {seed}</div>
        )}
        {resetOnRestart && (
          <div>🔄 Reset ao reiniciar</div>
        )}
      </Typography>

      {/* Tracking Info */}
      {trackingEnabled && totalExecutions > 0 && (
        <div className={classes.totalInfo}>
          📊 Total: {totalExecutions} execuções
        </div>
      )}

      {/* Output Handles */}
      {getOutputHandles()}
    </div>
  );
};

export default RandomizerNode;