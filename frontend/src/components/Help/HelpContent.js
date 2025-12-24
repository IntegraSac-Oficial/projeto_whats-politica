import React from 'react';
import { Box, Typography, makeStyles, Divider } from '@material-ui/core';
import HelpContentBlock from './HelpContentBlock';

const useStyles = makeStyles((theme) => ({
  contentContainer: {
    padding: theme.spacing(3),
  },
  emptyState: {
    textAlign: 'center',
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
    color: theme.palette.primary.main,
  },
  sectionContainer: {
    marginBottom: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.action.hover,
    borderRadius: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
  },
}));

/**
 * Renderiza conteúdo de ajuda (sistema novo e legado)
 */
const HelpContent = ({ content }) => {
  const classes = useStyles();

  if (!content) {
    return (
      <Box className={classes.emptyState}>
        <Typography variant="h6" gutterBottom>
          Ajuda não disponível
        </Typography>
        <Typography variant="body2">
          Ainda não há conteúdo de ajuda para esta página.
        </Typography>
      </Box>
    );
  }

  // Sistema novo: Blocos de conteúdo ordenados
  if (content.contentBlocks && content.contentBlocks.length > 0) {
    const sortedBlocks = [...content.contentBlocks].sort((a, b) => a.order - b.order);

    return (
      <Box className={classes.contentContainer}>
        {sortedBlocks.map((block, index) => (
          <React.Fragment key={block.id || index}>
            <HelpContentBlock block={block} />
            {index < sortedBlocks.length - 1 && (
              <Divider style={{ margin: '16px 0' }} />
            )}
          </React.Fragment>
        ))}
      </Box>
    );
  }

  // Sistema legado: Renderização compatível
  return (
    <Box className={classes.contentContainer}>
      {/* Textos */}
      {content.textItems && content.textItems.length > 0 && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            📝 Instruções Detalhadas
          </Typography>
          {content.textItems.map((textItem, index) => (
            <Box key={textItem.id || index} style={{ marginBottom: index < content.textItems.length - 1 ? 16 : 0 }}>
              {textItem.title && (
                <Typography variant="subtitle1" style={{ fontWeight: 600, marginBottom: 8 }}>
                  {textItem.title}
                </Typography>
              )}
              <Typography variant="body2" style={{ lineHeight: 1.7 }}>
                {textItem.content.split('\n').map((line, lineIndex) => {
                  const trimmed = line.trim();
                  if (/^(\d+\.|[-*])\s/.test(trimmed)) {
                    return (
                      <Box key={lineIndex} style={{ marginBottom: 8, paddingLeft: 16 }}>
                        <strong>{trimmed}</strong>
                      </Box>
                    );
                  }
                  return (
                    <React.Fragment key={lineIndex}>
                      {line}
                      <br />
                    </React.Fragment>
                  );
                })}
              </Typography>
              {index < content.textItems.length - 1 && <Divider style={{ margin: '16px 0' }} />}
            </Box>
          ))}
        </Box>
      )}

      {/* Texto legado */}
      {content.textContent && (!content.textItems || content.textItems.length === 0) && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            📝 Instruções Detalhadas
          </Typography>
          <Typography variant="body2" style={{ lineHeight: 1.7 }}>
            {content.textContent.split('\n').map((line, index) => {
              if (/^(\d+\.|[-*])\s/.test(line.trim())) {
                return (
                  <Box key={index} style={{ marginBottom: 8, paddingLeft: 16 }}>
                    <strong>{line.trim()}</strong>
                  </Box>
                );
              }
              return (
                <React.Fragment key={index}>
                  {line}
                  <br />
                </React.Fragment>
              );
            })}
          </Typography>
        </Box>
      )}

      {/* Imagens */}
      {content.imageItems && content.imageItems.length > 0 && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            🖼️ Imagens Explicativas
          </Typography>
          {content.imageItems.map((imageItem, index) => (
            <Box key={imageItem.id || index} style={{ marginBottom: index < content.imageItems.length - 1 ? 16 : 0 }}>
              {imageItem.title && (
                <Typography variant="subtitle1" style={{ fontWeight: 600, marginBottom: 8 }}>
                  {imageItem.title}
                </Typography>
              )}
              <Box style={{ width: '100%', marginBottom: 8 }}>
                <img
                  src={imageItem.url}
                  alt={imageItem.title || 'Imagem explicativa'}
                  style={{ width: '100%', height: 'auto', borderRadius: 8 }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              </Box>
              {imageItem.description && (
                <Typography variant="caption" style={{ display: 'block', marginTop: 8 }}>
                  {imageItem.description}
                </Typography>
              )}
              {index < content.imageItems.length - 1 && <Divider style={{ margin: '16px 0' }} />}
            </Box>
          ))}
        </Box>
      )}

      {/* Imagem legada */}
      {content.imageUrl && (!content.imageItems || content.imageItems.length === 0) && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            🖼️ Imagem Explicativa
          </Typography>
          <Box style={{ width: '100%' }}>
            <img
              src={content.imageUrl}
              alt="Imagem explicativa"
              style={{ width: '100%', height: 'auto', borderRadius: 8 }}
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </Box>
        </Box>
      )}

      {/* Vídeos */}
      {content.videoItems && content.videoItems.length > 0 && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            🎥 Vídeos Tutoriais
          </Typography>
          {content.videoItems.map((videoItem, index) => (
            <Box key={videoItem.id || index} style={{ marginBottom: index < content.videoItems.length - 1 ? 16 : 0 }}>
              {videoItem.title && (
                <Typography variant="subtitle1" style={{ fontWeight: 600, marginBottom: 8 }}>
                  {videoItem.title}
                </Typography>
              )}
              <Box
                style={{
                  position: 'relative',
                  width: '100%',
                  paddingBottom: '56.25%',
                  height: 0,
                  overflow: 'hidden',
                  borderRadius: 8,
                  marginBottom: 8,
                }}
              >
                <iframe
                  src={`https://www.youtube.com/embed/${videoItem.videoId}`}
                  title={videoItem.title || 'Vídeo explicativo'}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    border: 0,
                  }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </Box>
              {videoItem.description && (
                <Typography variant="caption" style={{ display: 'block', marginTop: 8 }}>
                  {videoItem.description}
                </Typography>
              )}
              {index < content.videoItems.length - 1 && <Divider style={{ margin: '16px 0' }} />}
            </Box>
          ))}
        </Box>
      )}

      {/* Vídeo legado */}
      {content.video && (!content.videoItems || content.videoItems.length === 0) && (
        <Box className={classes.sectionContainer}>
          <Typography variant="h6" className={classes.sectionTitle}>
            🎥 Vídeo Tutorial
          </Typography>
          <Box
            style={{
              position: 'relative',
              width: '100%',
              paddingBottom: '56.25%',
              height: 0,
              overflow: 'hidden',
              borderRadius: 8,
            }}
          >
            <iframe
              src={`https://www.youtube.com/embed/${content.video}`}
              title="Vídeo explicativo"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 0,
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default HelpContent;


