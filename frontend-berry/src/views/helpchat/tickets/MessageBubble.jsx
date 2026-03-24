import { useState, memo } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Popover from '@mui/material/Popover';
import CircularProgress from '@mui/material/CircularProgress';

// components
import ImageViewerModal from './ImageViewerModal';
import VcardPreview from './VcardPreview';

// assets - Tabler icons
import {
  IconArrowBackUp,
  IconChevronDown,
  IconTrash,
  IconEdit,
  IconShare,
  IconDownload,
  IconFileText,
  IconEye,
  IconEyeOff,
  IconFileTypePdf,
  IconFileSpreadsheet,
  IconFileTypeDoc,
  IconFileTypePpt,
  IconFileZip,
  IconFileTypeCsv,
  IconFile,
  IconBan,
  IconMoodSmile
} from '@tabler/icons-react';
import DoneIcon from '@mui/icons-material/Done';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ImageIcon from '@mui/icons-material/Image';
import AudiotrackIcon from '@mui/icons-material/Audiotrack';
import VideocamIcon from '@mui/icons-material/Videocam';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ContactsIcon from '@mui/icons-material/Contacts';
import DownloadIcon from '@mui/icons-material/Download';
import ZoomInIcon from '@mui/icons-material/ZoomIn';

// utils
import { format } from 'date-fns';
import { getContrastText } from 'utils/colorUtils';
import applyMessageVariables from 'utils/applyMessageVariables';

// services
import api from 'services/api';

// ==============================|| MESSAGE BUBBLE ||============================== //

const getDocumentIcon = (filename, size = 20, color) => {
  const ext = (filename || '').split('.').pop()?.toLowerCase();
  const props = { size, stroke: 1.5, color };
  switch (ext) {
    case 'pdf': return <IconFileTypePdf {...props} color={color || '#e53935'} />;
    case 'xls': case 'xlsx': case 'ods': case 'csv':
      return ext === 'csv' ? <IconFileTypeCsv {...props} color={color || '#2e7d32'} /> : <IconFileSpreadsheet {...props} color={color || '#2e7d32'} />;
    case 'doc': case 'docx': case 'odt': return <IconFileTypeDoc {...props} color={color || '#1565c0'} />;
    case 'ppt': case 'pptx': case 'odp': return <IconFileTypePpt {...props} color={color || '#e65100'} />;
    case 'zip': case 'rar': case '7z': case 'tar': case 'gz': return <IconFileZip {...props} color={color || '#6d4c41'} />;
    case 'txt': case 'md': case 'json': case 'xml': case 'html': case 'css': case 'js':
      return <IconFileText {...props} color={color || '#546e7a'} />;
    default: return <IconFile {...props} color={color || undefined} />;
  }
};

const getMessageIcon = (mediaType) => {
  switch (mediaType) {
    case 'image':
      return <ImageIcon fontSize="small" />;
    case 'audio':
    case 'ptt':
      return <AudiotrackIcon fontSize="small" />;
    case 'video':
      return <VideocamIcon fontSize="small" />;
    case 'document':
      return <InsertDriveFileIcon fontSize="small" />;
    case 'location':
      return <LocationOnIcon fontSize="small" />;
    case 'vcard':
    case 'multi_vcard':
      return <ContactsIcon fontSize="small" />;
    default:
      return null;
  }
};

const getAckIcon = (ack, textColor = '#fff', mediaType = '') => {
  const iconColor = textColor === '#fff' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)';
  const readColor = '#53bdeb';
  const playedColor = '#4caf50';
  
  switch (ack) {
    case 0:
      return <AccessTimeIcon className="ack-icon" htmlColor={iconColor} sx={{ fontSize: 14 }} />;
    case 1:
      return <DoneIcon className="ack-icon" htmlColor={iconColor} sx={{ fontSize: 14 }} />;
    case 2:
      return <DoneAllIcon className="ack-icon" htmlColor={iconColor} sx={{ fontSize: 14 }} />;
    case 3:
      // Entregue - cinza normal, mas verde se for áudio (ouvido)
      return <DoneAllIcon className="ack-icon" htmlColor={mediaType === 'audio' || mediaType === 'ptt' ? playedColor : iconColor} sx={{ fontSize: 14 }} />;
    case 4:
    case 5:
      // Visualizado - azul
      return <DoneAllIcon className="ack-icon" htmlColor={readColor} sx={{ fontSize: 14 }} />;
    case -1:
      return <ErrorOutlineIcon className="ack-icon" htmlColor="#f44336" sx={{ fontSize: 14 }} />;
    default:
      return null;
  }
};

function MessageBubble({ message, ticket, isGroup, onReply, onEdit, onForward, highlightTerm }) {
  const theme = useTheme();
  const isFromMe = message.fromMe;
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [reactionAnchor, setReactionAnchor] = useState(null);
  const [sendingReaction, setSendingReaction] = useState(false);

  const REACTION_EMOJIS = ['👍', '❤️', '🤣', '🤝', '😬', '🙏'];

  // Apply variable replacement to message body
  const displayBody = message.body ? applyMessageVariables(message.body, { ticket }) : message.body;

  // Get primary color and calculate contrast text
  const primaryColor = theme.palette.primary.main;
  const messageTextColor = isFromMe ? getContrastText(primaryColor) : theme.palette.text.primary;

  // Colors for private messages (yellow tint)
  const isPrivate = message.isPrivate;

  // Parse WhatsApp formatting: *bold*, _italic_, ~strikethrough~
  const formatWhatsAppText = (text) => {
    if (!text) return text;
    // Remove left-to-right mark
    const cleaned = text.replace(/\u200e/g, '');
    const parts = [];
    let lastIndex = 0;
    const regex = /(\*([^*\n]+)\*)|(_([^_\n]+)_)|(~([^~\n]+)~)/g;
    let match;
    while ((match = regex.exec(cleaned)) !== null) {
      if (match.index > lastIndex) parts.push(cleaned.slice(lastIndex, match.index));
      if (match[2]) parts.push(<strong key={match.index}>{match[2]}</strong>);
      else if (match[4]) parts.push(<em key={match.index}>{match[4]}</em>);
      else if (match[6]) parts.push(<s key={match.index}>{match[6]}</s>);
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < cleaned.length) parts.push(cleaned.slice(lastIndex));
    return parts.length > 0 ? parts : cleaned;
  };

  // Highlight search term in text
  const renderHighlightedText = (text) => {
      if (!text) return text;
      if (!highlightTerm) return formatWhatsAppText(text);
      const cleaned = text.replace(/\u200e/g, '');
      const regex = new RegExp(`(${highlightTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      const parts = cleaned.split(regex);
      if (parts.length === 1) return formatWhatsAppText(text);
      return parts.map((part, i) =>
        regex.test(part) ? (
          <Box key={i} component="mark" sx={{ bgcolor: 'error.light', color: 'error.contrastText', borderRadius: 0.5, px: 0.25 }}>
            {part}
          </Box>
        ) : <span key={i}>{formatWhatsAppText(part)}</span>
      );
    };
  const privateBgColor = 'rgba(255, 248, 220, 0.85)';
  const privateDarkBgColor = 'rgba(63, 62, 54, 0.85)';

  // Check if message is a vCard
  const isVcard =
    message.mediaType === 'contactMessage' ||
    message.mediaType === 'contactsArrayMessage' ||
    (message.body && message.body.includes('BEGIN:VCARD'));

  const isAudio = message.mediaType === 'audio' || message.mediaType === 'ptt';
  const isEditable = isFromMe && !message.isDeleted && isWithin15Min(message.createdAt);

  // Check if within 15 minutes
  function isWithin15Min(date) {
    if (!date) return false;
    return (Date.now() - new Date(date).getTime()) <= 15 * 60 * 1000;
  }

  // Format time
  const formatTime = (date) => {
    if (!date) return '';
    try {
      return format(new Date(date), 'HH:mm');
    } catch {
      return '';
    }
  };

  // Handle download
  const handleDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'download';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle reply
  const handleReply = () => {
    onReply?.(message);
    setMenuAnchor(null);
  };

  // Handle edit
  const handleEdit = () => {
    onEdit?.(message);
    setMenuAnchor(null);
  };

  // Handle delete
  const handleDelete = async () => {
    try {
      await api.delete(`/messages/${message.id}`);
    } catch (err) {
      console.error('Error deleting message:', err);
    }
    setMenuAnchor(null);
  };

  // Handle forward
  const handleForward = () => {
    onForward?.(message);
    setMenuAnchor(null);
  };

  // Handle reaction
  const handleReaction = async (emoji) => {
    if (sendingReaction) return;
    setSendingReaction(true);
    try {
      const shouldRemove = message.reaction === emoji;
      await api.post(`/messages/${ticket?.uuid}/reaction`, {
        messageId: message.id,
        reaction: shouldRemove ? '' : emoji
      });
      setReactionAnchor(null);
    } catch (err) {
      console.error('Error sending reaction:', err);
    } finally {
      setSendingReaction(false);
    }
  };

  // Handle transcribe audio
  const handleTranscribe = async (privateMode = false) => {
    try {
      await api.post('/transcribe/from-me', { messageId: message.id, privateMode });
    } catch (err) {
      console.error('Error transcribing audio:', err);
    }
    setMenuAnchor(null);
  };

  // Build menu items (dropdown via chevron button)
  const getMenuItems = () => {
    const items = [];
    items.push({ key: 'reply', icon: <IconArrowBackUp size={16} stroke={1.5} />, label: 'Responder', action: handleReply });
    items.push({ key: 'forward', icon: <IconShare size={16} stroke={1.5} />, label: 'Encaminhar', action: handleForward });
    if (isAudio && message.mediaUrl) {
      items.push({ key: 'transcribe-public', icon: <IconEye size={16} stroke={1.5} />, label: 'Transcrever (público)', action: () => handleTranscribe(false), dividerBefore: true });
      items.push({ key: 'transcribe-private', icon: <IconEyeOff size={16} stroke={1.5} />, label: 'Transcrever (privado)', action: () => handleTranscribe(true), color: 'warning.main' });
      items.push({ key: 'download', icon: <IconDownload size={16} stroke={1.5} />, label: 'Baixar áudio', action: () => { handleDownload(message.mediaUrl, 'audio'); setMenuAnchor(null); } });
    }
    if (isFromMe && !message.isDeleted) {
      if (isEditable) {
        items.push({ key: 'edit', icon: <IconEdit size={16} stroke={1.5} />, label: 'Editar', action: handleEdit, dividerBefore: !isAudio });
      }
      items.push({ key: 'delete', icon: <IconTrash size={16} stroke={1.5} />, label: 'Apagar', action: handleDelete, color: 'error.main', dividerBefore: !isEditable && !isAudio });
    }
    return items;
  };

  // Check if message is a sticker
  const isSticker = message.mediaType === 'stickerMessage' || 
    (message.mediaType === 'image' && message.body === 'sticker');

  // Render media content
  const renderMedia = () => {
    if (!message.mediaUrl) return null;

    const mediaType = message.mediaType;
    const hasCaption = displayBody && displayBody.trim() !== '' && !isSticker;

    // Sticker rendering — transparent background, no bubble, no caption
    if (isSticker) {
      return (
        <Box
          component="img"
          src={message.mediaUrl}
          alt="Sticker"
          sx={{
            width: 180,
            height: 180,
            objectFit: 'contain',
            display: 'block'
          }}
        />
      );
    }

    if (mediaType === 'image') {
      return (
        <Box>
          <Box
            sx={{
              position: 'relative',
              maxWidth: 300,
              borderRadius: 1.5,
              overflow: 'hidden',
              mb: hasCaption ? 1 : 0,
              cursor: 'pointer',
              '&:hover .image-overlay': {
                opacity: 1
              }
            }}
            onClick={() => setImageViewerOpen(true)}
          >
            <Box
              component="img"
              src={message.mediaUrl}
              alt="Imagem"
              sx={{
                width: '100%',
                maxHeight: 300,
                objectFit: 'cover',
                display: 'block'
              }}
            />
            <Box
              className="image-overlay"
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                bgcolor: 'rgba(0,0,0,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0,
                transition: 'opacity 0.2s'
              }}
            >
              <ZoomInIcon sx={{ color: 'white', fontSize: 40 }} />
            </Box>
          </Box>
          {/* Caption/Description below image */}
          {hasCaption && (
            <Typography
              variant="body2"
              sx={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                lineHeight: 1.5
              }}
            >
              {renderHighlightedText(displayBody)}
            </Typography>
          )}
        </Box>
      );
    }

    if (mediaType === 'audio' || mediaType === 'ptt') {
      return (
        <Box
          component="audio"
          controls
          src={message.mediaUrl}
          sx={{ display: 'block', minWidth: 220, maxWidth: 280 }}
        />
      );
    }

    if (mediaType === 'video') {
      return (
        <Box
          sx={{
            position: 'relative',
            maxWidth: 300,
            borderRadius: 1.5,
            overflow: 'hidden',
            mb: displayBody ? 1 : 0
          }}
        >
          <Box
            component="video"
            controls
            src={message.mediaUrl}
            sx={{
              width: '100%',
              maxHeight: 250,
              display: 'block'
            }}
          />
        </Box>
      );
    }

    // Document or other files
    const docExt = (message.body || '').split('.').pop()?.toLowerCase();
    const docBgColors = {
      pdf: 'rgba(229,57,53,0.12)', xls: 'rgba(46,125,50,0.12)', xlsx: 'rgba(46,125,50,0.12)', ods: 'rgba(46,125,50,0.12)', csv: 'rgba(46,125,50,0.12)',
      doc: 'rgba(21,101,192,0.12)', docx: 'rgba(21,101,192,0.12)', odt: 'rgba(21,101,192,0.12)',
      ppt: 'rgba(230,81,0,0.12)', pptx: 'rgba(230,81,0,0.12)', odp: 'rgba(230,81,0,0.12)',
      zip: 'rgba(109,76,65,0.12)', rar: 'rgba(109,76,65,0.12)', '7z': 'rgba(109,76,65,0.12)',
      txt: 'rgba(84,110,122,0.12)'
    };
    const docIconBg = docBgColors[docExt] || 'action.selected';
    return (
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: 'center',
          p: 1.5,
          bgcolor: 'action.hover',
          borderRadius: 1.5,
          mb: displayBody ? 1 : 0,
          minWidth: 200
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 1,
            bgcolor: docIconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {getDocumentIcon(message.body, 22)}
        </Box>
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {displayBody || 'Arquivo'}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {(() => {
              const ext = (message.body || '').split('.').pop()?.toUpperCase();
              if (!ext) return 'Documento';
              const labels = { PDF: 'PDF', XLS: 'Excel', XLSX: 'Excel', CSV: 'CSV', DOC: 'Word', DOCX: 'Word', PPT: 'PowerPoint', PPTX: 'PowerPoint', ZIP: 'Arquivo ZIP', RAR: 'Arquivo RAR', TXT: 'Texto' };
              return labels[ext] || 'Documento';
            })()}
          </Typography>
        </Stack>
        <Tooltip title="Download">
          <IconButton
            size="small"
            onClick={() => handleDownload(message.mediaUrl, message.body)}
          >
            <DownloadIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    );
  };

  // Render quoted message
  const renderQuotedMessage = () => {
    if (!message.quotedMsg) return null;

    const quotedBorderColor = isFromMe 
      ? (messageTextColor === '#fff' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.3)')
      : 'primary.main';
    
    const quotedBgColor = isFromMe
      ? (messageTextColor === '#fff' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)')
      : 'action.hover';

    const quotedNameColor = isFromMe
      ? (messageTextColor === '#fff' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.9)')
      : 'primary.main';

    const quotedTextColor = isFromMe
      ? (messageTextColor === '#fff' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)')
      : 'text.secondary';

    // Fallback: para status replies antigos, o thumbnail pode estar no dataJson
    const quotedMediaUrl = message.quotedMsg.mediaUrl || (() => {
      try {
        const dj = typeof message.quotedMsg.dataJson === 'string'
          ? JSON.parse(message.quotedMsg.dataJson)
          : message.quotedMsg.dataJson;
        return dj?.statusThumbnail || null;
      } catch { return null; }
    })();

    return (
      <Box
        sx={{
          borderLeft: 3,
          borderColor: quotedBorderColor,
          pl: 1.5,
          py: 1,
          mb: 1,
          bgcolor: quotedBgColor,
          borderRadius: '0 8px 8px 0'
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: quotedNameColor,
            fontWeight: 600,
            display: 'block',
            mb: 0.25
          }}
        >
          {message.quotedMsg.fromMe ? 'Você' : message.quotedMsg.contact?.name || 'Contato'}
        </Typography>
        {/* Quoted content by type */}
        {(message.quotedMsg.mediaType === 'audio' || message.quotedMsg.mediaType === 'ptt') && message.quotedMsg.mediaUrl ? (
          <Box
            component="audio"
            controls
            src={message.quotedMsg.mediaUrl}
            sx={{
              display: 'block',
              width: '100%',
              height: 36,
              mt: 0.5,
              borderRadius: 1,
              '& *': { color: 'unset !important' }
            }}
          />
        ) : message.quotedMsg.mediaType === 'image' && quotedMediaUrl ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
            <Box
              component="img"
              src={quotedMediaUrl}
              sx={{ width: 48, height: 48, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
            />
            {message.quotedMsg.body && (
              <Typography variant="body2" noWrap sx={{ color: quotedTextColor, fontSize: '0.8125rem' }}>
                {message.quotedMsg.body}
              </Typography>
            )}
          </Stack>
        ) : message.quotedMsg.mediaType === 'video' && quotedMediaUrl ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
            {/* Se é JPEG/PNG (thumbnail extraído), renderizar como imagem. Se é .mp4, usar video com poster */}
            {quotedMediaUrl.match(/\.(jpg|jpeg|png)(\?.*)?$/i) || quotedMediaUrl.startsWith('data:image') ? (
              <Box
                component="img"
                src={quotedMediaUrl}
                sx={{ width: 48, height: 48, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <Box
                component="video"
                src={quotedMediaUrl}
                muted
                preload="metadata"
                sx={{ width: 48, height: 48, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
                onLoadedData={(e) => { e.target.currentTime = 0.5; }}
              />
            )}
            <Typography variant="body2" sx={{ color: quotedTextColor, fontSize: '0.8125rem' }}>
              🎥 {message.quotedMsg.body || 'Vídeo'}
            </Typography>
          </Stack>
        ) : message.quotedMsg.mediaType === 'video' ? (
          <Typography variant="body2" sx={{ color: quotedTextColor, fontSize: '0.8125rem' }}>
            🎥 Vídeo
          </Typography>
        ) : (message.quotedMsg.mediaType === 'contactMessage' || message.quotedMsg.mediaType === 'contactsArrayMessage') ? (
          <Typography variant="body2" sx={{ color: quotedTextColor, fontSize: '0.8125rem' }}>
            👤 Contato
          </Typography>
        ) : (
          <Typography
            variant="body2"
            sx={{
              color: quotedTextColor,
              fontSize: '0.8125rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical'
            }}
          >
            {message.quotedMsg.body}
          </Typography>
        )}
      </Box>
    );
  };

  return (
    <>
      <Stack
        direction="row"
        sx={{
          justifyContent: isFromMe ? 'flex-end' : 'flex-start',
          alignItems: 'center',
          mb: 0.5
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => { if (!menuAnchor && !reactionAnchor) setHover(false); }}
      >
        {/* Render vCard separately without Paper wrapper */}
        {isVcard ? (
          <Box
            sx={{ maxWidth: { xs: '90%', sm: '70%' }, position: 'relative' }}
          >
            {/* Hover actions - inside top corner */}
            {(hover || menuAnchor) && (
              <Stack
                direction="row"
                spacing={0.25}
                sx={{
                  position: 'absolute',
                  top: 2,
                  ...(isFromMe ? { right: 2 } : { right: 2 }),
                  zIndex: 2
                }}
              >
                <IconButton size="small" onClick={handleForward} sx={{ p: 0.25, bgcolor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(4px)', '&:hover': { bgcolor: 'grey.200' } }}>
                  <IconShare size={13} stroke={1.5} />
                </IconButton>
                <IconButton size="small" onClick={(e) => setMenuAnchor(e.currentTarget)} sx={{ p: 0.25, bgcolor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(4px)', '&:hover': { bgcolor: 'grey.200' } }}>
                  <IconChevronDown size={13} stroke={1.5} />
                </IconButton>
              </Stack>
            )}

            <VcardPreview message={message} />
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                justifyContent: isFromMe ? 'flex-end' : 'flex-start',
                alignItems: 'center',
                mt: 0.5,
                px: 1
              }}
            >
              <Typography variant="caption" sx={{ fontSize: 10, color: 'text.secondary' }}>
                {formatTime(message.createdAt)}
              </Typography>
              {isFromMe && getAckIcon(message.ack, messageTextColor, message.mediaType)}
            </Stack>
          </Box>
        ) : (
          <Paper
            elevation={0}
            sx={{
              maxWidth: isSticker ? 200 : { xs: '90%', sm: '70%' },
              minWidth: isSticker ? 'auto' : ((message.quotedMsg?.mediaType === 'audio' || message.quotedMsg?.mediaType === 'ptt') ? 280 : 80),
              px: isSticker ? 0.5 : 1.25,
              py: isSticker ? 0.5 : 0.75,
              position: 'relative',
              borderRadius: 2,
              bgcolor: isSticker ? 'transparent' : (isPrivate ? privateBgColor : (isFromMe ? 'primary.main' : 'background.paper')),
              color: isPrivate ? '#303030' : messageTextColor,
              border: isSticker ? 'none' : (isFromMe && !isPrivate ? 'none' : `1px solid ${isPrivate ? 'rgba(200, 180, 100, 0.4)' : theme.palette.divider}`),
              borderTopRightRadius: isFromMe ? 4 : 16,
              borderTopLeftRadius: isFromMe ? 16 : 4,
              boxShadow: isSticker ? 'none' : '0 1px 2px rgba(0,0,0,0.1)',
              ...(!isSticker && {
                '& *:not(.sender-name):not(.ack-icon):not(.ack-icon *):not(.deleted-indicator):not(.deleted-indicator *)': {
                  color: `${isPrivate ? '#303030' : messageTextColor} !important`
                }
              }),
              ...theme.applyStyles('dark', {
                bgcolor: isSticker ? 'transparent' : (isPrivate ? privateDarkBgColor : (isFromMe ? 'primary.dark' : 'dark.800')),
                color: isPrivate ? '#ffffff' : (isFromMe ? undefined : '#e0e0e0'),
                ...(!isSticker && {
                  '& *:not(.sender-name):not(.ack-icon):not(.ack-icon *):not(.deleted-indicator):not(.deleted-indicator *)': isPrivate ? { color: '#ffffff !important' } : (isFromMe ? undefined : { color: '#e0e0e0 !important' })
                }),
                boxShadow: isSticker ? 'none' : '0 1px 2px rgba(0,0,0,0.3)'
              })
            }}
          >
            {/* Hover actions - inside top corner of bubble */}
            {(hover || menuAnchor) && (
              <Stack
                direction="row"
                spacing={0.25}
                sx={{
                  position: 'absolute',
                  top: 4,
                  ...(isFromMe ? { right: 4 } : { right: 4 }),
                  zIndex: 2
                }}
              >
                <IconButton
                  size="small"
                  onClick={handleForward}
                  sx={{
                    p: 0.25,
                    bgcolor: isFromMe ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)',
                    '&:hover': { bgcolor: isFromMe ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.1)' },
                    '& *': { color: `${messageTextColor} !important` }
                  }}
                >
                  <IconShare size={13} stroke={1.5} />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={(e) => setMenuAnchor(e.currentTarget)}
                  sx={{
                    p: 0.25,
                    bgcolor: isFromMe ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)',
                    '&:hover': { bgcolor: isFromMe ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.1)' },
                    '& *': { color: `${messageTextColor} !important` }
                  }}
                >
                  <IconChevronDown size={13} stroke={1.5} />
                </IconButton>
              </Stack>
            )}

            {/* Sender name for group messages */}
            {isGroup && !isFromMe && message.contact?.name && (
              <Typography
                variant="caption"
                className="sender-name"
                sx={{
                  fontWeight: 700,
                  color: `${theme.palette.secondary.main} !important`,
                  display: 'block',
                  mb: 0.5,
                  fontSize: '0.8rem'
                }}
              >
                {message.contact.name}
              </Typography>
            )}

            {/* Quoted message */}
            {renderQuotedMessage()}

            {/* Media */}
            {renderMedia()}

            {/* Message body */}
            {displayBody && !message.mediaUrl && !isSticker && (
              <Typography
                variant="body2"
                sx={{
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  lineHeight: 1.5
                }}
              >
                {renderHighlightedText(displayBody)}
              </Typography>
            )}

            {/* Deleted message indicator */}
            {message.isDeleted && (
              <Stack direction="row" spacing={0.5} className="deleted-indicator" sx={{ alignItems: 'center', mt: 0.5, '&.deleted-indicator, &.deleted-indicator *': { color: '#e53935 !important' } }}>
                <IconBan size={14} stroke={1.5} color="#e53935" />
                <Typography variant="caption" sx={{ fontStyle: 'italic', fontSize: '0.75rem', fontWeight: 600 }}>
                  Mensagem apagada
                </Typography>
              </Stack>
            )}

            {/* Time and status */}
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                justifyContent: 'flex-end',
                alignItems: 'center',
                mt: 0.5
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontSize: 10,
                  color: isFromMe 
                    ? (messageTextColor === '#fff' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)')
                    : 'text.secondary'
                }}
              >
                {formatTime(message.createdAt)}
                {message.isEdited && (
                  <Typography component="span" sx={{ fontSize: 9, fontStyle: 'italic', ml: 0.5, opacity: 0.7 }}>editada</Typography>
                )}
              </Typography>
              {isFromMe && getAckIcon(message.ack, messageTextColor, message.mediaType)}
              {!isFromMe && !message.isDeleted && (hover || reactionAnchor) && (
                <IconButton
                  size="small"
                  onClick={(e) => setReactionAnchor(e.currentTarget)}
                  sx={{
                    p: 0.5,
                    ml: 0.5,
                    alignSelf: 'center',
                    color: 'text.secondary',
                    opacity: reactionAnchor ? 1 : 0.6,
                    transition: 'opacity 0.15s, transform 0.15s',
                    '&:hover': { opacity: 1, transform: 'scale(1.15)', bgcolor: 'action.hover' }
                  }}
                >
                  <IconMoodSmile size={16} stroke={1.5} />
                </IconButton>
              )}
            </Stack>
          </Paper>
        )}
      </Stack>

      {/* Reaction badge below bubble */}
      {message.reaction && (
        <Stack direction="row" sx={{ justifyContent: isFromMe ? 'flex-end' : 'flex-start', mt: -0.25, mb: 0.5, px: 1 }}>
          <Tooltip title={isFromMe ? 'Reação recebida' : 'Você reagiu'} placement="bottom">
            <Box sx={{
              display: 'inline-flex',
              alignItems: 'center',
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 3,
              px: 0.75,
              py: 0.25,
              fontSize: '0.85rem',
              boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
              cursor: 'default',
              ...theme.applyStyles('dark', { bgcolor: 'dark.800' })
            }}>
              {message.reaction}
            </Box>
          </Tooltip>
        </Stack>
      )}

      {/* Reaction Emoji Popover */}
      <Popover
        open={Boolean(reactionAnchor)}
        anchorEl={reactionAnchor}
        onClose={() => { setReactionAnchor(null); setHover(false); }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        slotProps={{ paper: { sx: { borderRadius: 5, px: 0.5, py: 0.25, boxShadow: 3, mt: -0.5 } } }}
      >
        <Stack direction="row" spacing={0} alignItems="center" sx={{ position: 'relative' }}>
          {sendingReaction && (
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.6)', borderRadius: 5, zIndex: 1 }}>
              <CircularProgress size={18} />
            </Box>
          )}
          {REACTION_EMOJIS.map((emoji) => (
            <Box
              component="span"
              key={emoji}
              onClick={() => !sendingReaction && handleReaction(emoji)}
              sx={{
                fontSize: '1.25rem',
                width: 36,
                height: 36,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: sendingReaction ? 'default' : 'pointer',
                borderRadius: '50%',
                transition: 'transform 0.15s, background-color 0.15s',
                userSelect: 'none',
                ...(message.reaction === emoji && { bgcolor: 'primary.lighter' }),
                '&:hover': sendingReaction ? {} : { transform: 'scale(1.25)', bgcolor: 'action.hover' }
              }}
            >
              {emoji}
            </Box>
          ))}
        </Stack>
      </Popover>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => { setMenuAnchor(null); setHover(false); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: isFromMe ? 'left' : 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: isFromMe ? 'left' : 'right' }}
        slotProps={{ paper: { sx: { minWidth: 160, boxShadow: 3, borderRadius: 2 } } }}
      >
        {getMenuItems().map((item) => [
          item.dividerBefore && <Divider key={`div-${item.key}`} sx={{ my: 0.5 }} />,
          <MenuItem key={item.key} onClick={item.action} sx={{ py: 0.75, px: 1.5, borderRadius: 1, mx: 0.5 }}>
            <ListItemIcon sx={{ minWidth: 28, color: item.color || 'text.secondary' }}>{item.icon}</ListItemIcon>
            <ListItemText primaryTypographyProps={{ variant: 'body2', fontSize: '0.8125rem', color: item.color || 'text.primary' }}>{item.label}</ListItemText>
          </MenuItem>
        ])}
      </Menu>

      {/* Image Viewer Modal */}
      {message.mediaType === 'image' && (
        <ImageViewerModal
          open={imageViewerOpen}
          onClose={() => setImageViewerOpen(false)}
          imageUrl={message.mediaUrl}
          imageName={displayBody || 'Imagem'}
        />
      )}
    </>
  );
}

MessageBubble.propTypes = {
  message: PropTypes.object.isRequired,
  ticket: PropTypes.object,
  isGroup: PropTypes.bool,
  onReply: PropTypes.func,
  onEdit: PropTypes.func,
  onForward: PropTypes.func,
  highlightTerm: PropTypes.string
};

export { getDocumentIcon };
export default memo(MessageBubble);
