import React from 'react';
import { TextField } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  codeEditor: {
    '& .MuiInputBase-root': {
      fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
      fontSize: '14px',
      lineHeight: '1.5',
    },
    '& .MuiInputBase-input': {
      padding: theme.spacing(1),
    },
    '& .MuiOutlinedInput-root': {
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
    },
  },
}));

const CodeEditor = ({ 
  value, 
  onChange, 
  language = 'sql',
  placeholder = 'Digite seu código aqui...',
  minRows = 10,
  maxRows = 20,
  ...props 
}) => {
  const classes = useStyles();

  return (
    <TextField
      className={classes.codeEditor}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      multiline
      minRows={minRows}
      maxRows={maxRows}
      variant="outlined"
      fullWidth
      {...props}
    />
  );
};

export default CodeEditor;