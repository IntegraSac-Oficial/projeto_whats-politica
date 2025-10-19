import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Casino } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #FFC107',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(255, 193, 7, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 193, 7, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#FFA000',
      boxShadow: '0 0 0 3px rgba(255, 193, 7, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#FFC107',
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
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  pathItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 11,
    backgroundColor: '#FFF8E1',
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginBottom: theme.spacing(0.5)
  },
  pathLabel: {
    flex: 1,
    color: '#666'
  },
  pathPercentage: {
    fontWeight: 'bold',
    fontSize: 10,
    backgroundColor: '#FFC107',
    color: 'white',
    padding: '2px 6px',
    borderRadius: 10,
    marginLeft: theme.spacing(1)
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#FFC107',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#FFA000'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const RandomizerNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Randomizador',
    percentages = [50, 50]
  } = data;

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Casino className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Porcentagens
        </Typography>
        
        {percentages && percentages.length > 0 ? (
          percentages.slice(0, 3).map((percentage, index) => (
            <Box key={index} className={classes.pathItem}>
              <span className={classes.pathLabel}>
                Caminho {index + 1}
              </span>
              <span className={classes.pathPercentage}>
                {percentage}%
              </span>
            </Box>
          ))
        ) : (
          <Typography className={classes.infoText} style={{ fontStyle: 'italic' }}>
            Clique para configurar
          </Typography>
        )}

        {percentages && percentages.length > 3 && (
          <Typography className={classes.infoText}>
            +{percentages.length - 3} mais...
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

export default RandomizerNode;
