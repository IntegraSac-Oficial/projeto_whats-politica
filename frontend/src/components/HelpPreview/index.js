import React from 'react';
import { Paper, Typography, Box, Divider, makeStyles, useTheme } from '@material-ui/core';

const useStyles = makeStyles((theme) => ({
  previewContainer: {
    width: '100%',
    maxWidth: 420,
    height: 500,
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.paper,
    borderRadius: theme.spacing(1),
    overflow: 'auto',
    border: `2px solid ${theme.palette.divider}`,
    position: 'relative',
    ...theme.scrollbarStyles,
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: 'bold',
    marginBottom: theme.spacing(1),
    marginTop: theme.spacing(2),
    '&:first-child': {
      marginTop: 0,
    },
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    paddingBottom: '56.25%',
    height: 0,
    overflow: 'hidden',
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  videoThumbnail: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  imagePreview: {
    width: '100%',
    maxHeight: 200,
    objectFit: 'contain',
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  textContent: {
    marginBottom: theme.spacing(1),
    '& ol': {
      paddingLeft: theme.spacing(2),
    },
    '& li': {
      marginBottom: theme.spacing(0.5),
    },
  },
  itemTitle: {
    fontWeight: 'bold',
    marginBottom: theme.spacing(0.5),
  },
  emptyState: {
    textAlign: 'center',
    color: theme.palette.text.secondary,
    fontStyle: 'italic',
    padding: theme.spacing(4),
  },
}));

/**
 * Aplica estilos de formatação de texto (mesma função do HelpContentBlock)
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

  // Se tem itens de lista, envolve em <ul>
  const hasListItems = formatted.some((item) => item.type === 'li' || item.props?.component === 'li');
  if (hasListItems) {
    const listItems = formatted.filter((item) => item.type === 'li' || item.props?.component === 'li');
    const otherItems = formatted.filter((item) => item.type !== 'li' && item.props?.component !== 'li');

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

const HelpPreview = ({ title, description, contentBlocks = [] }) => {
  const classes = useStyles();
  const theme = useTheme();

  const hasContent = contentBlocks.length > 0;

  if (!hasContent) {
    return (
      <Paper className={classes.previewContainer}>
        <div className={classes.emptyState}>
          <Typography variant="h6" gutterBottom>
            📋 Preview da Documentação
          </Typography>
          <Typography variant="body2" gutterBottom>
            Crie blocos de conteúdo para ver como ficará a documentação final.
          </Typography>
          <Typography variant="body2" color="textSecondary">
            O título e descrição das "Informações Básicas" são apenas para organização interna.
          </Typography>
        </div>
      </Paper>
    );
  }

  return (
    <Paper className={classes.previewContainer}>
      {contentBlocks
        .sort((a, b) => a.order - b.order)
        .map((block, index) => (
          <Box key={block.id} style={{ marginBottom: index < contentBlocks.length - 1 ? 24 : 0 }}>
            {block.type === 'text' && (
              <Box>
                {block.data.title && (
                  <Typography
                    className={classes.itemTitle}
                    variant="body2"
                    style={getTextStyles(block.data.titleFormat, theme)}
                  >
                    {block.data.title}
                  </Typography>
                )}
                <Typography
                  variant="body2"
                  component="div"
                  className={classes.textContent}
                  style={getTextStyles(block.data.contentFormat, theme)}
                >
                  {formatTextContent(block.data.content || '')}
                </Typography>
                {block.data.description && (
                  <Typography
                    variant="caption"
                    display="block"
                    style={{
                      marginTop: 8,
                      ...getTextStyles(block.data.descriptionFormat, theme),
                    }}
                  >
                    {block.data.description}
                  </Typography>
                )}
              </Box>
            )}

            {block.type === 'image' && (
              <Box>
                {block.data.title && (
                  <Typography
                    className={classes.itemTitle}
                    variant="body2"
                    style={getTextStyles(block.data.titleFormat, theme)}
                  >
                    {block.data.title}
                  </Typography>
                )}
                {block.data.url ? (
                  <img
                    src={block.data.url}
                    alt={block.data.title}
                    className={classes.imagePreview}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <Typography
                    variant="body2"
                    color="textSecondary"
                    style={{ fontStyle: 'italic', padding: 16, textAlign: 'center', border: '2px dashed #ccc', borderRadius: 8 }}
                  >
                    URL da imagem não fornecida
                  </Typography>
                )}
                {block.data.description && (
                  <Typography
                    variant="caption"
                    display="block"
                    style={{
                      marginTop: 8,
                      ...getTextStyles(block.data.descriptionFormat, theme),
                    }}
                  >
                    {block.data.description}
                  </Typography>
                )}
              </Box>
            )}

            {block.type === 'video' && (
              <Box>
                {block.data.title && (
                  <Typography
                    className={classes.itemTitle}
                    variant="body2"
                    style={getTextStyles(block.data.titleFormat, theme)}
                  >
                    {block.data.title}
                  </Typography>
                )}
                <div className={classes.videoContainer}>
                  {block.data.videoId ? (
                    <img
                      src={`https://img.youtube.com/vi/${block.data.videoId}/mqdefault.jpg`}
                      alt={block.data.title}
                      className={classes.videoThumbnail}
                    />
                  ) : (
                    <Typography
                      variant="body2"
                      color="textSecondary"
                      style={{ fontStyle: 'italic', padding: 16, textAlign: 'center' }}
                    >
                      ID do vídeo não fornecido
                    </Typography>
                  )}
                </div>
                {block.data.description && (
                  <Typography
                    variant="caption"
                    display="block"
                    style={{
                      marginTop: 8,
                      ...getTextStyles(block.data.descriptionFormat, theme),
                    }}
                  >
                    {block.data.description}
                  </Typography>
                )}
              </Box>
            )}

            {index < contentBlocks.length - 1 && (
              <Divider style={{ margin: `${theme.spacing(2)}px 0` }} />
            )}
          </Box>
        ))}
    </Paper>
  );
};

export default HelpPreview;
