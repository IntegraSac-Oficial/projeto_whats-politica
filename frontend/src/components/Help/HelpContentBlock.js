import React from 'react';
import { Box, Typography, makeStyles, useTheme } from '@material-ui/core';
import { sanitizeURL } from '../../utils/help/contentSanitizer';

const useStyles = makeStyles((theme) => ({
  blockContainer: {
    marginBottom: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.action.hover,
    borderRadius: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
  },
  title: {
    marginBottom: theme.spacing(1),
    fontWeight: 600,
  },
  content: {
    lineHeight: 1.7,
    marginBottom: theme.spacing(1),
  },
  description: {
    marginTop: theme.spacing(1),
    fontSize: '0.875rem',
    color: theme.palette.text.secondary,
  },
  imageContainer: {
    width: '100%',
    marginBottom: theme.spacing(1),
    '& img': {
      width: '100%',
      height: 'auto',
      borderRadius: theme.spacing(1),
      boxShadow: theme.shadows[2],
    },
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    paddingBottom: '56.25%', // 16:9
    height: 0,
    overflow: 'hidden',
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(1),
    '& iframe': {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      border: 0,
    },
  },
  textList: {
    paddingLeft: theme.spacing(2),
    '& li': {
      marginBottom: theme.spacing(0.5),
    },
  },
}));

/**
 * Aplica estilos de formatação de texto
 */
const getTextStyles = (format = {}, theme) => {
  const styles = {};

  // Tamanho da fonte
  switch (format.fontSize) {
    case 'small':
      styles.fontSize = '0.875rem';
      break;
    case 'large':
      styles.fontSize = '1.125rem';
      break;
    default:
      styles.fontSize = '1rem';
  }

  // Negrito e itálico
  styles.fontWeight = format.bold ? 'bold' : 'normal';
  styles.fontStyle = format.italic ? 'italic' : 'normal';

  // Alinhamento
  styles.textAlign = format.textAlign || 'left';

  // Cor
  switch (format.textColor) {
    case 'primary':
      styles.color = theme.palette.primary.main;
      break;
    case 'secondary':
      styles.color = theme.palette.secondary.main;
      break;
    case 'success':
      styles.color = theme.palette.success.main;
      break;
    case 'warning':
      styles.color = theme.palette.warning.main;
      break;
    case 'error':
      styles.color = theme.palette.error.main;
      break;
    default:
      styles.color = theme.palette.text.primary;
  }

  return styles;
};

/**
 * Formata texto preservando quebras de linha e listas
 */
const formatTextContent = (content) => {
  if (!content) return '';

  const lines = content.split('\n');
  const formatted = [];

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // Lista numerada
    if (/^\d+\.\s/.test(trimmed)) {
      formatted.push(
        <Box key={index} component="li" style={{ marginBottom: 4 }}>
          {trimmed.replace(/^\d+\.\s/, '')}
        </Box>
      );
    }
    // Lista com marcadores
    else if (/^[-*]\s/.test(trimmed)) {
      formatted.push(
        <Box key={index} component="li" style={{ marginBottom: 4 }}>
          {trimmed.replace(/^[-*]\s/, '')}
        </Box>
      );
    }
    // Linha vazia
    else if (!trimmed) {
      formatted.push(<br key={index} />);
    }
    // Texto normal
    else {
      formatted.push(
        <React.Fragment key={index}>
          {trimmed}
          <br />
        </React.Fragment>
      );
    }
  });

  // Se tem itens de lista, envolve em <ul> ou <ol>
  const hasListItems = formatted.some((item) => item.type === 'li');
  if (hasListItems) {
    const listItems = formatted.filter((item) => item.type === 'li');
    const otherItems = formatted.filter((item) => item.type !== 'li');

    return (
      <>
        {otherItems}
        <Box component="ul" style={{ paddingLeft: 16, marginTop: 8, marginBottom: 8 }}>
          {listItems}
        </Box>
      </>
    );
  }

  return formatted;
};

/**
 * Componente para renderizar um bloco de conteúdo de ajuda
 */
const HelpContentBlock = ({ block }) => {
  const classes = useStyles();
  const theme = useTheme();

  if (!block) return null;

  const { type, data } = block;

  // Bloco de texto
  if (type === 'text') {
    return (
      <Box className={classes.blockContainer}>
        {data.title && (
          <Typography
            variant="subtitle1"
            className={classes.title}
            style={getTextStyles(data.titleFormat, theme)}
          >
            {data.title}
          </Typography>
        )}
        <Typography
          variant="body2"
          className={classes.content}
          style={getTextStyles(data.contentFormat, theme)}
          component="div"
        >
          {formatTextContent(data.content || '')}
        </Typography>
        {data.description && (
          <Typography
            variant="caption"
            className={classes.description}
            style={getTextStyles(data.descriptionFormat, theme)}
          >
            {data.description}
          </Typography>
        )}
      </Box>
    );
  }

  // Bloco de imagem
  if (type === 'image') {
    const sanitizedUrl = sanitizeURL(data.url);

    return (
      <Box className={classes.blockContainer}>
        {data.title && (
          <Typography
            variant="subtitle1"
            className={classes.title}
            style={getTextStyles(data.titleFormat, theme)}
          >
            {data.title}
          </Typography>
        )}
        {sanitizedUrl ? (
          <Box className={classes.imageContainer}>
            <img
              src={sanitizedUrl}
              alt={data.title || 'Imagem explicativa'}
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </Box>
        ) : (
          <Typography variant="body2" color="textSecondary" style={{ fontStyle: 'italic' }}>
            URL da imagem não fornecida
          </Typography>
        )}
        {data.description && (
          <Typography
            variant="caption"
            className={classes.description}
            style={getTextStyles(data.descriptionFormat, theme)}
          >
            {data.description}
          </Typography>
        )}
      </Box>
    );
  }

  // Bloco de vídeo
  if (type === 'video') {
    const videoId = data.videoId;

    return (
      <Box className={classes.blockContainer}>
        {data.title && (
          <Typography
            variant="subtitle1"
            className={classes.title}
            style={getTextStyles(data.titleFormat, theme)}
          >
            {data.title}
          </Typography>
        )}
        {videoId ? (
          <Box className={classes.videoContainer}>
            <iframe
              src={`https://www.youtube.com/embed/${videoId}`}
              title={data.title || 'Vídeo explicativo'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </Box>
        ) : (
          <Typography variant="body2" color="textSecondary" style={{ fontStyle: 'italic' }}>
            ID do vídeo não fornecido
          </Typography>
        )}
        {data.description && (
          <Typography
            variant="caption"
            className={classes.description}
            style={getTextStyles(data.descriptionFormat, theme)}
          >
            {data.description}
          </Typography>
        )}
      </Box>
    );
  }

  return null;
};

export default HelpContentBlock;

