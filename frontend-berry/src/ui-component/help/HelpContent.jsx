import { Fragment } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import HelpContentBlock from './HelpContentBlock';

// ==============================|| HELP - CONTENT ||============================== //

const HelpContent = ({ content }) => {
  const theme = useTheme();

  if (!content) {
    return (
      <Box sx={{ textAlign: 'center', p: 4 }}>
        <Typography variant="h5" gutterBottom>Ajuda não disponível</Typography>
        <Typography variant="body2" color="text.secondary">
          Ainda não há conteúdo de ajuda para esta página.
        </Typography>
      </Box>
    );
  }

  // Sistema novo: contentBlocks
  if (content.contentBlocks?.length > 0) {
    const sorted = [...content.contentBlocks].sort((a, b) => a.order - b.order);
    return (
      <Box sx={{ p: 2.5 }}>
        {sorted.map((block, i) => (
          <Fragment key={block.id || i}>
            <HelpContentBlock block={block} />
            {i < sorted.length - 1 && <Divider sx={{ my: 1.5 }} />}
          </Fragment>
        ))}
      </Box>
    );
  }

  // Sistema legado
  return (
    <Box sx={{ p: 2.5 }}>
      {/* Textos */}
      {content.textItems?.length > 0 && (
        <SubCard title="📝 Instruções Detalhadas" sx={{ mb: 2 }}>
          {content.textItems.map((item, i) => (
            <Box key={item.id || i} sx={{ mb: i < content.textItems.length - 1 ? 2 : 0 }}>
              {item.title && <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>{item.title}</Typography>}
              <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                {item.content.split('\n').map((line, li) => {
                  const trimmed = line.trim();
                  if (/^(\d+\.|[-*])\s/.test(trimmed)) {
                    return <Box key={li} sx={{ mb: 1, pl: 2 }}><strong>{trimmed}</strong></Box>;
                  }
                  return <Fragment key={li}>{line}<br /></Fragment>;
                })}
              </Typography>
              {i < content.textItems.length - 1 && <Divider sx={{ my: 2 }} />}
            </Box>
          ))}
        </SubCard>
      )}

      {/* Texto legado simples */}
      {content.textContent && !content.textItems?.length && (
        <SubCard title="📝 Instruções Detalhadas" sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
            {content.textContent.split('\n').map((line, i) => {
              if (/^(\d+\.|[-*])\s/.test(line.trim())) {
                return <Box key={i} sx={{ mb: 1, pl: 2 }}><strong>{line.trim()}</strong></Box>;
              }
              return <Fragment key={i}>{line}<br /></Fragment>;
            })}
          </Typography>
        </SubCard>
      )}

      {/* Imagens */}
      {content.imageItems?.length > 0 && (
        <SubCard title="🖼️ Imagens Explicativas" sx={{ mb: 2 }}>
          {content.imageItems.map((item, i) => (
            <Box key={item.id || i} sx={{ mb: i < content.imageItems.length - 1 ? 2 : 0 }}>
              {item.title && <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>{item.title}</Typography>}
              <Box sx={{ width: '100%', mb: 1, '& img': { width: '100%', height: 'auto', borderRadius: 1 } }}>
                <img src={item.url} alt={item.title || 'Imagem'} onError={(e) => { e.target.style.display = 'none'; }} />
              </Box>
              {item.description && <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>{item.description}</Typography>}
            </Box>
          ))}
        </SubCard>
      )}

      {/* Imagem legada */}
      {content.imageUrl && !content.imageItems?.length && (
        <SubCard title="🖼️ Imagem Explicativa" sx={{ mb: 2 }}>
          <Box sx={{ width: '100%', '& img': { width: '100%', height: 'auto', borderRadius: 1 } }}>
            <img src={content.imageUrl} alt="Imagem explicativa" onError={(e) => { e.target.style.display = 'none'; }} />
          </Box>
        </SubCard>
      )}

      {/* Vídeos */}
      {content.videoItems?.length > 0 && (
        <SubCard title="🎥 Vídeos Tutoriais" sx={{ mb: 2 }}>
          {content.videoItems.map((item, i) => (
            <Box key={item.id || i} sx={{ mb: i < content.videoItems.length - 1 ? 2 : 0 }}>
              {item.title && <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>{item.title}</Typography>}
              <Box sx={{ position: 'relative', width: '100%', pb: '56.25%', height: 0, overflow: 'hidden', borderRadius: 1, mb: 1, '& iframe': { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 } }}>
                <iframe src={`https://www.youtube.com/embed/${item.videoId}`} title={item.title || 'Vídeo'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </Box>
              {item.description && <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>{item.description}</Typography>}
            </Box>
          ))}
        </SubCard>
      )}

      {/* Vídeo legado */}
      {content.video && !content.videoItems?.length && (
        <SubCard title="🎥 Vídeo Tutorial" sx={{ mb: 2 }}>
          <Box sx={{ position: 'relative', width: '100%', pb: '56.25%', height: 0, overflow: 'hidden', borderRadius: 1, '& iframe': { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 } }}>
            <iframe src={`https://www.youtube.com/embed/${content.video}`} title="Vídeo explicativo" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </Box>
        </SubCard>
      )}
    </Box>
  );
};

export default HelpContent;
