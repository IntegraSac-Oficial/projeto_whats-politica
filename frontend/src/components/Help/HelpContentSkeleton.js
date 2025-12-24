import React from 'react';
import { Box, makeStyles } from '@material-ui/core';

const useStyles = makeStyles((theme) => ({
  skeletonContainer: {
    padding: theme.spacing(3),
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  skeletonItem: {
    width: '100%',
    height: 20,
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.action.hover,
    borderRadius: 4,
    animation: '$pulse 1.5s ease-in-out infinite',
  },
  skeletonTitle: {
    width: '60%',
    height: 32,
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.action.hover,
    borderRadius: 4,
    animation: '$pulse 1.5s ease-in-out infinite',
  },
  skeletonImage: {
    width: '100%',
    height: 200,
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.action.hover,
    borderRadius: theme.spacing(1),
    animation: '$pulse 1.5s ease-in-out infinite',
  },
  '@keyframes pulse': {
    '0%, 100%': {
      opacity: 1,
    },
    '50%': {
      opacity: 0.5,
    },
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(4),
  },
}));

/**
 * Skeleton loading para conteúdo de ajuda
 * Usa animação CSS customizada já que Skeleton não está disponível nesta versão do Material-UI
 */
const HelpContentSkeleton = () => {
  const classes = useStyles();

  return (
    <Box className={classes.skeletonContainer}>
      {/* Título */}
      <Box className={classes.skeletonTitle} />

      {/* Texto */}
      <Box className={classes.skeletonItem} style={{ width: '100%' }} />
      <Box className={classes.skeletonItem} style={{ width: '90%' }} />
      <Box className={classes.skeletonItem} style={{ width: '95%' }} />

      {/* Imagem */}
      <Box className={classes.skeletonImage} />

      {/* Mais texto */}
      <Box className={classes.skeletonItem} style={{ width: '100%' }} />
      <Box className={classes.skeletonItem} style={{ width: '85%' }} />
    </Box>
  );
};

export default HelpContentSkeleton;
