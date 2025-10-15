import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineClockCircle, AiOutlineCheckCircle, AiOutlineCloseCircle, AiOutlinePause } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    border: '2px solid #fcb69f',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(252, 182, 159, 0.3)',
    position: 'relative',
    color: '#8b4513',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(252, 182, 159, 0.4)',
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
    color: '#8b4513',
  },
  nodeTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#8b4513',
    margin: 0,
  },
  nodeContent: {
    fontSize: '12px',
    color: '#a0522d',
    marginBottom: '8px',
    lineHeight: 1.4,
  },
  intervalInfo: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#8b4513',
    backgroundColor: 'rgba(139, 69, 19, 0.1)',
    padding: '8px',
    borderRadius: '6px',
    marginBottom: '8px',
    textAlign: 'center',
    border: '1px solid rgba(139, 69, 19, 0.2)',
  },
  typeChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#ff6b35',
    color: 'white',
    marginBottom: '4px',
    marginRight: '4px',
  },
  unitChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#f7931e',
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
    border: '2px solid #8b4513',
    background: '#ffecd2',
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
    width: '100%',
    height: '4px',
    backgroundColor: 'rgba(139, 69, 19, 0.2)',
    borderRadius: '2px',
    marginBottom: '8px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#ff6b35',
    borderRadius: '2px',
    transition: 'width 0.3s ease',
  },
  timeDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12px',
    color: '#8b4513',
    fontWeight: 600,
  },
}));

const IntervalNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Intervalo',
    duration = 5,
    unit = 'seconds',
    type = 'delay',
    enabled = true,
    skipWeekends = false,
    skipHolidays = false,
    businessHours = false,
    startTime = '09:00',
    endTime = '18:00',
    timezone = 'America/Sao_Paulo',
    currentProgress = 0,
    isRunning = false
  } = data;

  const getUnitDisplay = (unit) => {
    const units = {
      seconds: 'segundos',
      minutes: 'minutos',
      hours: 'horas',
      days: 'dias',
      weeks: 'semanas'
    };
    return units[unit] || unit;
  };

  const getTypeDisplay = (type) => {
    const types = {
      delay: 'Atraso',
      wait: 'Aguardar',
      schedule: 'Agendar',
      timeout: 'Timeout'
    };
    return types[type] || type;
  };

  const getTypeColor = (type) => {
    const colors = {
      delay: '#ff6b35',
      wait: '#f7931e',
      schedule: '#ffaa00',
      timeout: '#ff4757'
    };
    return colors[type] || '#ff6b35';
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    if (isRunning) {
      return <AiOutlinePause color="#FF9800" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const formatDuration = () => {
    if (duration === 1) {
      return `${duration} ${getUnitDisplay(unit).slice(0, -1)}`;
    }
    return `${duration} ${getUnitDisplay(unit)}`;
  };

  const getTimeInfo = () => {
    const info = [];
    
    if (businessHours) {
      info.push(`⏰ ${startTime} - ${endTime}`);
    }
    
    if (skipWeekends) {
      info.push('📅 Pular fins de semana');
    }
    
    if (skipHolidays) {
      info.push('🎉 Pular feriados');
    }
    
    if (timezone && timezone !== 'America/Sao_Paulo') {
      info.push(`🌍 ${timezone}`);
    }
    
    return info;
  };

  const getProgressPercentage = () => {
    return Math.min(Math.max(currentProgress, 0), 100);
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
        <AiOutlineClockCircle className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Type and Unit Chips */}
      <Box display="flex" gap="4px" marginBottom="8px">
        <Chip
          label={getTypeDisplay(type)}
          className={classes.typeChip}
          style={{ backgroundColor: getTypeColor(type) }}
          size="small"
        />
        <Chip
          label={getUnitDisplay(unit)}
          className={classes.unitChip}
          size="small"
        />
      </Box>

      {/* Duration Display */}
      <div className={classes.intervalInfo}>
        <div className={classes.timeDisplay}>
          <AiOutlineClockCircle />
          {formatDuration()}
        </div>
      </div>

      {/* Progress Bar (if running) */}
      {isRunning && (
        <div className={classes.progressBar}>
          <div 
            className={classes.progressFill}
            style={{ width: `${getProgressPercentage()}%` }}
          />
        </div>
      )}

      {/* Additional Time Info */}
      {getTimeInfo().length > 0 && (
        <Typography className={classes.nodeContent}>
          {getTimeInfo().map((info, index) => (
            <div key={index}>{info}</div>
          ))}
        </Typography>
      )}

      {/* Running Status */}
      {isRunning && (
        <Typography className={classes.nodeContent}>
          ⏳ Executando... {Math.round(getProgressPercentage())}%
        </Typography>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleBottom}`}
        id="output"
      />
    </div>
  );
};

export default IntervalNode;