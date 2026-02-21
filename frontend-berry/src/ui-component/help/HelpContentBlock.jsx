import { Fragment } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import { sanitizeURL } from 'utils/help/contentSanitizer';

// ==============================|| HELP - CONTENT BLOCK ||============================== //

const getTextStyles = (format = {}, theme) => {
  const styles = {};
  switch (format.fontSize) {
    case 'small': styles.fontSize = '0.875rem'; break;
    case 'large': styles.fontSize = '1.125rem'; break;
    default: styles.fontSize = '1rem';
  }
  if (format.bold) styles.fontWeight = 'bold';
  if (format.italic) styles.fontStyle = 'italic';
  if (format.textAlign) styles.textAlign = format.textAlign;
  const colorMap = { primary: 'primary.main', secondary: 'secondary.main', success: 'success.main', warning: 'warning.main', error: 'error.main' };
  if (colorMap[format.textColor]) styles.color = theme.palette[format.textColor]?.main;
  return styles;
};

const formatTextContent = (content) => {
  if (!content) return '';
  return content.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (/^(\d+\.|[-*])\s/.test(trimmed)) {
      return <Box key={i} component="li" sx={{ mb: 0.5 }}>{trimmed.replace(/^(\d+\.|[-*])\s/, '')}</Box>;
    }
    if (!trimmed) return <br key={i} />;
    return <Fragment key={i}>{trimmed}<br /></Fragment>;
  });
};

const HelpContentBlock = ({ block }) => {
  const theme = useTheme();
  if (!block) return null;

  const { type, data } = block;

  if (type === 'text') {
    return (
      <SubCard sx={{ mb: 2 }}>
        {data.title && (
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1, ...getTextStyles(data.titleFormat, theme) }}>
            {data.title}
          </Typography>
        )}
        <Typography variant="body2" component="div" sx={{ lineHeight: 1.7, ...getTextStyles(data.contentFormat, theme) }}>
          {formatTextContent(data.content)}
        </Typography>
        {data.description && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary', ...getTextStyles(data.descriptionFormat, theme) }}>
            {data.description}
          </Typography>
        )}
      </SubCard>
    );
  }

  if (type === 'image') {
    const url = sanitizeURL(data.url);
    return (
      <SubCard sx={{ mb: 2 }}>
        {data.title && (
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1, ...getTextStyles(data.titleFormat, theme) }}>
            {data.title}
          </Typography>
        )}
        {url ? (
          <Box sx={{ width: '100%', mb: 1, '& img': { width: '100%', height: 'auto', borderRadius: 1, boxShadow: theme.shadows[2] } }}>
            <img src={url} alt={data.title || 'Imagem explicativa'} onError={(e) => { e.target.style.display = 'none'; }} />
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>URL da imagem não fornecida</Typography>
        )}
        {data.description && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>{data.description}</Typography>
        )}
      </SubCard>
    );
  }

  if (type === 'video') {
    return (
      <SubCard sx={{ mb: 2 }}>
        {data.title && (
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1, ...getTextStyles(data.titleFormat, theme) }}>
            {data.title}
          </Typography>
        )}
        {data.videoId ? (
          <Box sx={{ position: 'relative', width: '100%', pb: '56.25%', height: 0, overflow: 'hidden', borderRadius: 1, mb: 1, '& iframe': { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 } }}>
            <iframe
              src={`https://www.youtube.com/embed/${data.videoId}`}
              title={data.title || 'Vídeo explicativo'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>ID do vídeo não fornecido</Typography>
        )}
        {data.description && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>{data.description}</Typography>
        )}
      </SubCard>
    );
  }

  return null;
};

export default HelpContentBlock;
