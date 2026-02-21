import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import Popover from '@mui/material/Popover';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';

// project imports
import Avatar from 'ui-component/extended/Avatar';
import SimpleBar from 'ui-component/third-party/SimpleBar';
import { gridSpacing } from 'store/constant';
import useAuth from 'hooks/useAuth';

// components
import MessageBubble from './MessageBubble';
import TransferTicketModal from './TransferTicketModal';
import ResolveTicketModal from './ResolveTicketModal';
import QuickRepliesPopover from './QuickRepliesPopover';

// assets
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import InfoIcon from '@mui/icons-material/Info';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import GroupIcon from '@mui/icons-material/Group';
import ImageIcon from '@mui/icons-material/Image';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import CloseIcon from '@mui/icons-material/Close';

// services
import api from 'services/api';

// Emoji data - common emojis
const EMOJI_LIST = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘',
  '😗', '😙', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐',
  '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢',
  '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👋', '🤚', '🖐️',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
  '✅', '❌', '⭐', '🌟', '💫', '🔥', '💯', '🎉', '🎊', '🎁', '🏆', '🥇', '🥈', '🥉', '⚡', '💪'
];

// ==============================|| TICKET CHAT ||============================== //

export default function TicketChat({ ticket, onDrawerToggle, onToggleContactInfo, showContactInfo }) {
  const { user, socket } = useAuth();
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  // States
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const [attachAnchorEl, setAttachAnchorEl] = useState(null);
  const [emojiAnchorEl, setEmojiAnchorEl] = useState(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  const contact = ticket?.contact || {};

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!ticket?.id) return;
    
    try {
      setLoading(true);
      const { data } = await api.get(`/messages/${ticket.id}`, {
        params: { pageNumber: 1 }
      });
      setMessages(data.messages || []);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  }, [ticket?.id, scrollToBottom]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Socket events for messages
  useEffect(() => {
    if (!socket || !ticket?.id || !user?.companyId) return;

    const handleAppMessage = (data) => {
      if (data.action === 'create' && data.message?.ticketId === ticket.id) {
        setMessages(prev => [...prev, data.message]);
        setTimeout(scrollToBottom, 100);
      }
    };

    socket.emit('joinChatBox', `${ticket.id}`);
    socket.on(`company-${user.companyId}-appMessage`, handleAppMessage);

    return () => {
      socket.emit('joinChatBoxLeave', `${ticket.id}`);
      socket.off(`company-${user.companyId}-appMessage`, handleAppMessage);
    };
  }, [socket, ticket?.id, user?.companyId, scrollToBottom]);

  // Send message
  const handleSendMessage = async () => {
    if (!message.trim() || sending) return;

    try {
      setSending(true);
      await api.post(`/messages/${ticket.id}`, {
        body: message,
        fromMe: true
      });
      setMessage('');
      inputRef.current?.focus();
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  // Handle enter key
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
    if (e.key === 'Escape') {
      setShowQuickReplies(false);
    }
  };

  // Handle message change with quick replies detection
  const handleMessageChange = (e) => {
    const value = e.target.value;
    setMessage(value);
    
    // Show quick replies when typing /
    if (value.startsWith('/')) {
      setShowQuickReplies(true);
    } else {
      setShowQuickReplies(false);
    }
  };

  // Handle quick reply selection
  const handleQuickReplySelect = (quickMessage) => {
    setMessage(quickMessage.message || '');
    setShowQuickReplies(false);
    inputRef.current?.focus();
  };

  // Menu handlers
  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  // Attach menu handlers
  const handleAttachOpen = (event) => setAttachAnchorEl(event.currentTarget);
  const handleAttachClose = () => setAttachAnchorEl(null);

  // Emoji handlers
  const handleEmojiOpen = (event) => setEmojiAnchorEl(event.currentTarget);
  const handleEmojiClose = () => setEmojiAnchorEl(null);
  const handleEmojiSelect = (emoji) => {
    setMessage(prev => prev + emoji);
    inputRef.current?.focus();
  };

  // File upload handlers
  const handleFileSelect = (acceptType) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptType;
      fileInputRef.current.click();
    }
    handleAttachClose();
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setSelectedFiles(files);
    }
    e.target.value = '';
  };

  const handleUploadFiles = async () => {
    if (selectedFiles.length === 0 || uploading) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('fromMe', 'true');
      selectedFiles.forEach(file => {
        formData.append('medias', file);
        formData.append('body', file.name);
      });

      await api.post(`/messages/${ticket.id}`, formData);
      setSelectedFiles([]);
    } catch (err) {
      console.error('Error uploading files:', err);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Ticket actions
  const handleReturnTicket = async () => {
    try {
      await api.put(`/tickets/${ticket.id}`, { status: 'pending', userId: null });
      handleMenuClose();
    } catch (err) {
      console.error('Error returning ticket:', err);
    }
  };

  return (
    <Grid container spacing={gridSpacing} sx={{ height: 1 }}>
      {/* Header */}
      <Grid size={12}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={onDrawerToggle} size="large">
            <MenuRoundedIcon />
          </IconButton>

          <Avatar
            alt={contact.name}
            src={contact.profilePicUrl}
            sx={{ width: 40, height: 40, bgcolor: ticket?.queue?.color || 'primary.main' }}
          >
            {ticket?.isGroup ? <GroupIcon /> : contact.name?.charAt(0)?.toUpperCase() || '?'}
          </Avatar>

          <Stack sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h4" noWrap>
                {contact.name || contact.number || 'Sem nome'}
              </Typography>
              {ticket?.queue && (
                <Chip
                  label={ticket.queue.name}
                  size="small"
                  sx={{ height: 20, fontSize: 10, bgcolor: ticket.queue.color, color: '#fff' }}
                />
              )}
            </Stack>
            <Typography variant="caption" color="textSecondary">
              {contact.number} • #{ticket?.id}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.5}>
            <Tooltip title="Informações do contato">
              <IconButton onClick={onToggleContactInfo} color={showContactInfo ? 'primary' : 'default'}>
                <InfoIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={handleMenuOpen}>
              <MoreVertIcon />
            </IconButton>
          </Stack>
        </Stack>
        <Divider sx={{ mt: 2 }} />
      </Grid>

      {/* Messages */}
      <Grid size={12}>
        <SimpleBar
          sx={{
            overflowX: 'hidden',
            height: 'calc(100vh - 380px)',
            minHeight: 300,
            '& .simplebar-content': { height: 1 }
          }}
        >
          {loading ? (
            <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
              <CircularProgress />
            </Stack>
          ) : messages.length === 0 ? (
            <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Typography variant="body2" color="textSecondary">
                Nenhuma mensagem ainda
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={1} sx={{ p: 2 }}>
              {messages.map((msg, index) => (
                <MessageBubble key={msg.id || index} message={msg} />
              ))}
              <div ref={messagesEndRef} />
            </Stack>
          )}
        </SimpleBar>
      </Grid>

      {/* Selected Files Preview */}
      {selectedFiles.length > 0 && (
        <Grid size={12}>
          <Box sx={{ p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {selectedFiles.map((file, index) => (
                <Chip
                  key={index}
                  label={file.name}
                  size="small"
                  onDelete={() => handleRemoveFile(index)}
                  icon={file.type.startsWith('image/') ? <ImageIcon /> : <InsertDriveFileIcon />}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button
                size="small"
                variant="contained"
                onClick={handleUploadFiles}
                disabled={uploading}
                startIcon={uploading ? <CircularProgress size={16} /> : <SendIcon />}
              >
                Enviar
              </Button>
              <Button size="small" onClick={() => setSelectedFiles([])}>
                Cancelar
              </Button>
            </Stack>
          </Box>
        </Grid>
      )}

      {/* Input */}
      <Grid size={12}>
        <Box sx={{ position: 'relative' }}>
          <QuickRepliesPopover
            open={showQuickReplies}
            onSelect={handleQuickReplySelect}
            searchTerm={message.startsWith('/') ? message.slice(1) : ''}
          />
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <IconButton size="large" onClick={handleAttachOpen}>
              <AttachFileIcon />
            </IconButton>
            <IconButton size="large" onClick={handleEmojiOpen}>
              <EmojiEmotionsIcon />
            </IconButton>
            <OutlinedInput
              fullWidth
              inputRef={inputRef}
              value={message}
              onChange={handleMessageChange}
              onKeyDown={handleKeyDown}
              placeholder="Digite uma mensagem... (/ para respostas rápidas)"
              disabled={ticket?.status === 'closed'}
              multiline
              maxRows={4}
              endAdornment={
                <InputAdornment position="end">
                  <IconButton
                    color="primary"
                    onClick={handleSendMessage}
                    disabled={!message.trim() || sending}
                  >
                    {sending ? <CircularProgress size={20} /> : <SendIcon />}
                  </IconButton>
                </InputAdornment>
              }
            />
          </Stack>
        </Box>
      </Grid>

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
        multiple
      />

      {/* Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => { setResolveModalOpen(true); handleMenuClose(); }}>
          <ListItemIcon><CheckCircleIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Resolver</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleReturnTicket}>
          <ListItemIcon><ReplayIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Retornar à fila</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setTransferModalOpen(true); handleMenuClose(); }}>
          <ListItemIcon><SwapHorizIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Transferir</ListItemText>
        </MenuItem>
      </Menu>

      {/* Attach Menu */}
      <Menu
        anchorEl={attachAnchorEl}
        open={Boolean(attachAnchorEl)}
        onClose={handleAttachClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <MenuItem onClick={() => handleFileSelect('image/*')}>
          <ListItemIcon><ImageIcon fontSize="small" color="primary" /></ListItemIcon>
          <ListItemText>Imagem</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleFileSelect('*/*')}>
          <ListItemIcon><InsertDriveFileIcon fontSize="small" color="secondary" /></ListItemIcon>
          <ListItemText>Documento</ListItemText>
        </MenuItem>
      </Menu>

      {/* Emoji Picker */}
      <Popover
        open={Boolean(emojiAnchorEl)}
        anchorEl={emojiAnchorEl}
        onClose={handleEmojiClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Box sx={{ p: 1, width: 320, maxHeight: 250, overflow: 'auto' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {EMOJI_LIST.map((emoji, index) => (
              <IconButton
                key={index}
                size="small"
                onClick={() => handleEmojiSelect(emoji)}
                sx={{ fontSize: 20, p: 0.5 }}
              >
                {emoji}
              </IconButton>
            ))}
          </Box>
        </Box>
      </Popover>

      {/* Modals */}
      <TransferTicketModal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        ticket={ticket}
      />
      <ResolveTicketModal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        ticket={ticket}
      />
    </Grid>
  );
}

TicketChat.propTypes = {
  ticket: PropTypes.object,
  onDrawerToggle: PropTypes.func,
  onToggleContactInfo: PropTypes.func,
  showContactInfo: PropTypes.bool
};
