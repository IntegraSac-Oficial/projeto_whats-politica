import React, { useState } from 'react';
import { Box, Typography, Tooltip, IconButton } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { ContentCopy as CopyIcon } from '@material-ui/icons';
import { toast } from 'react-toastify';

const useStyles = makeStyles((theme) => ({
  jsonContainer: {
    fontFamily: 'monospace',
    fontSize: '0.875rem',
    lineHeight: 1.4,
    backgroundColor: '#f5f5f5',
    padding: theme.spacing(1),
    borderRadius: theme.shape.borderRadius,
    overflow: 'auto',
    maxHeight: '400px',
  },
  jsonKey: {
    color: '#d73a49',
    fontWeight: 'bold',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: '#e1f5fe',
      borderRadius: '2px',
    },
  },
  jsonValue: {
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: '#e8f5e8',
      borderRadius: '2px',
    },
  },
  jsonString: {
    color: '#032f62',
  },
  jsonNumber: {
    color: '#005cc5',
  },
  jsonBoolean: {
    color: '#d73a49',
  },
  jsonNull: {
    color: '#6f42c1',
  },
  jsonBracket: {
    color: '#24292e',
    fontWeight: 'bold',
  },
  copyButton: {
    padding: '2px',
    marginLeft: '4px',
    opacity: 0,
    transition: 'opacity 0.2s',
  },
  jsonLine: {
    '&:hover $copyButton': {
      opacity: 1,
    },
  },
  pathTooltip: {
    fontSize: '0.75rem',
    backgroundColor: '#333',
    color: '#fff',
  },
}));

const InteractiveJsonViewer = ({ data, onPathClick }) => {
  const classes = useStyles();
  const [hoveredPath, setHoveredPath] = useState(null);

  const copyToClipboard = (path) => {
    const formattedPath = `{{${path}}}`;
    navigator.clipboard.writeText(formattedPath);
    toast.success(`Caminho copiado: ${formattedPath}`);
    if (onPathClick) {
      onPathClick(formattedPath);
    }
  };

  const getValueType = (value) => {
    if (value === null) return 'null';
    if (typeof value === 'string') return 'string';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object') return 'object';
    return 'unknown';
  };

  const getValueClass = (type) => {
    switch (type) {
      case 'string': return classes.jsonString;
      case 'number': return classes.jsonNumber;
      case 'boolean': return classes.jsonBoolean;
      case 'null': return classes.jsonNull;
      default: return '';
    }
  };

  const formatValue = (value, type) => {
    switch (type) {
      case 'string': return `"${value}"`;
      case 'null': return 'null';
      case 'boolean': return value.toString();
      default: return value;
    }
  };

  const renderValue = (value, path = 'response', depth = 0) => {
    const type = getValueType(value);
    const indent = '  '.repeat(depth);

    if (type === 'object' && value !== null) {
      const keys = Object.keys(value);
      return (
        <div>
          <span className={classes.jsonBracket}>{'{'}</span>
          {keys.map((key, index) => (
            <div key={key} className={classes.jsonLine}>
              {indent}  
              <Tooltip 
                title={`Clique para copiar: {{${path}.${key}}}`}
                classes={{ tooltip: classes.pathTooltip }}
              >
                <span
                  className={classes.jsonKey}
                  onClick={() => copyToClipboard(`${path}.${key}`)}
                  onMouseEnter={() => setHoveredPath(`${path}.${key}`)}
                  onMouseLeave={() => setHoveredPath(null)}
                >
                  "{key}"
                </span>
              </Tooltip>
              : {renderValue(value[key], `${path}.${key}`, depth + 1)}
              {index < keys.length - 1 && ','}
            </div>
          ))}
          {indent}<span className={classes.jsonBracket}>{'}'}</span>
        </div>
      );
    }

    if (type === 'array') {
      return (
        <div>
          <span className={classes.jsonBracket}>{'['}</span>
          {value.map((item, index) => (
            <div key={index} className={classes.jsonLine}>
              {indent}  {renderValue(item, `${path}[${index}]`, depth + 1)}
              {index < value.length - 1 && ','}
            </div>
          ))}
          {indent}<span className={classes.jsonBracket}>{']'}</span>
        </div>
      );
    }

    // Valor primitivo
    return (
      <Tooltip 
        title={`Clique para copiar: {{${path}}}`}
        classes={{ tooltip: classes.pathTooltip }}
      >
        <span
          className={`${classes.jsonValue} ${getValueClass(type)}`}
          onClick={() => copyToClipboard(path)}
          onMouseEnter={() => setHoveredPath(path)}
          onMouseLeave={() => setHoveredPath(null)}
        >
          {formatValue(value, type)}
        </span>
      </Tooltip>
    );
  };

  return (
    <Box className={classes.jsonContainer}>
      {renderValue(data)}
    </Box>
  );
};

export default InteractiveJsonViewer;