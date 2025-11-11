import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { CallMerge } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('callFlow');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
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
    minHeight: 40
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  flowNameBox: {
    fontSize: 12,
    fontWeight: 500,
    color: nodeColor,
    backgroundColor: `${nodeColor}15`,
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5)
  },
  modeChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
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

const CallFlowNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Chamar Fluxo',
    flowId = '',
    flowName = '',
    executionMode = 'sync'
  } = data;

  const getModeLabel = (mode) => {
    const labels = {
      sync: 'Síncrono',
      async: 'Assíncrono'
    };
    return labels[mode] || mode;
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <CallMerge className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getModeLabel(executionMode)}
          className={classes.modeChip}
          size="small"
        />
        
        {flowName ? (
          <>
            <Typography className={classes.nodeLabel}>
              Fluxo chamado:
            </Typography>
            <Box className={classes.flowNameBox}>
              {flowName.length > 30 ? `${flowName.substring(0, 30)}...` : flowName}
            </Box>
          </>
        ) : (
          <Typography className={classes.infoText}>
            Clique para selecionar um fluxo
          </Typography>
        )}

        {flowId && (
          <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
            ID: {flowId}
          </Typography>
        )}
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

export default CallFlowNode;
