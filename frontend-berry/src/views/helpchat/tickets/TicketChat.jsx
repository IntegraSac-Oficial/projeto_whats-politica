import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import OutlinedInput from '@mui/material/OutlinedInput';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import Popover from '@mui/material/Popover';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Modal from '@mui/material/Modal';

// project imports
import Avatar from 'ui-component/extended/Avatar';
import SimpleBar from 'ui-component/third-party/SimpleBar';
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';
import useTextCorrector from 'hooks/useTextCorrector';

// utils
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

// components
import MessageBubble from './MessageBubble';
import TransferTicketModal from './TransferTicketModal';
import ResolveTicketModal from './ResolveTicketModal';
import QuickRepliesPopover from './QuickRepliesPopover';
import TicketHistoryModal from './TicketHistoryModal';
import ExportPdfModal from './ExportPdfModal';
import CreateOpportunityModal from './CreateOpportunityModal';
import SendVideoLinkModal from './SendVideoLinkModal';
import SendContactModal from './SendContactModal';
import CameraModal from './CameraModal';
import ProductSelectorModal from './ProductSelectorModal';
import CreateOrderModal from './CreateOrderModal';
import ForwardMessageModal from './ForwardMessageModal';
import ScheduleMessageModal from './ScheduleMessageModal';
import DispatchFlowModal from './DispatchFlowModal';

// assets
import { 
  IconMenu2, 
  IconSend, 
  IconPaperclip, 
  IconMoodSmile, 
  IconDots, 
  IconCircleCheck, 
  IconArrowBackUp, 
  IconTransfer, 
  IconUsers, 
  IconPhoto, 
  IconFile,
  IconTag,
  IconHistory,
  IconFileText,
  IconTrendingUp,
  IconCamera,
  IconVideo,
  IconShoppingCart,
  IconReceipt,
  IconUserPlus,
  IconX,
  IconSearch,
  IconChevronUp,
  IconChevronDown,
  IconMicrophone,
  IconPlayerStop,
  IconSignature,
  IconLock,
  IconLockOpen,
  IconCalendarTime,
  IconGitBranch,
  IconWriting
} from '@tabler/icons-react';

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

export default function TicketChat({ ticket, onDrawerToggle, onToggleContactInfo, onTicketAction }) {
  const theme = useTheme();
  const { user, socket } = useAuth();
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);

  const contact = ticket?.contact || {};

  // States
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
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
  const [tagsAnchorEl, setTagsAnchorEl] = useState(null);
  const [availableTags, setAvailableTags] = useState([]);
  const [contactTags, setContactTags] = useState(contact?.tags || []);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [exportPdfModalOpen, setExportPdfModalOpen] = useState(false);
  const [opportunityModalOpen, setOpportunityModalOpen] = useState(false);
  const [productSelectorOpen, setProductSelectorOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [sendContactModalOpen, setSendContactModalOpen] = useState(false);
  const [videoLinkModalOpen, setVideoLinkModalOpen] = useState(false);
  const [replyingMessage, setReplyingMessage] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);

  // Audio recording states
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recorderRef = useRef(null);
  const recordedAudioRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);

  // Signature & private message states
  const [signMessage, setSignMessage] = useState(true);
  const [privateMessage, setPrivateMessage] = useState(false);
  const [signMessageEnabled, setSignMessageEnabled] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [dispatchFlowModalOpen, setDispatchFlowModalOpen] = useState(false);

  // Text corrector
  const { correct: correctText, isLoading: isCorrectingText } = useTextCorrector();
  const [textCorrectorEnabled, setTextCorrectorEnabled] = useState(false);

  // Chat search states
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchTerm, setChatSearchTerm] = useState('');
  const [matchingMsgIds, setMatchingMsgIds] = useState([]);
  const [currentMatchIdx, setCurrentMatchIdx] = useState(0);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!ticket?.id) return;
    
    try {
      setLoading(true);
      setPageNumber(1);
      const { data } = await api.get(`/messages/${ticket.id}`, {
        params: { pageNumber: 1 }
      });
      setMessages(data.messages || []);
      setHasMore(data.hasMore || false);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  }, [ticket?.id, scrollToBottom]);

  // Load more (older messages)
  const loadMore = useCallback(async () => {
    if (!ticket?.id || loadingMore || !hasMore) return;
    const nextPage = pageNumber + 1;
    setLoadingMore(true);
    try {
      // Capturar scrollHeight antes do prepend
      const scrollEl = scrollRef.current?.querySelector?.('.simplebar-content-wrapper');
      const prevHeight = scrollEl?.scrollHeight || 0;

      const { data } = await api.get(`/messages/${ticket.id}`, {
        params: { pageNumber: nextPage }
      });
      const older = data.messages || [];
      if (older.length > 0) {
        setMessages(prev => [...older, ...prev]);
        setPageNumber(nextPage);
        // Manter posição do scroll após prepend
        requestAnimationFrame(() => {
          if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight - prevHeight;
        });
      }
      setHasMore(data.hasMore || false);
    } catch (err) {
      console.error('Error loading more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [ticket?.id, pageNumber, hasMore, loadingMore]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Scroll detection — load more when near top
  const handleScroll = useCallback((e) => {
    const el = e.target;
    if (!el || loadingMore || !hasMore) return;
    if (el.scrollTop < 150) loadMore();
  }, [loadMore, loadingMore, hasMore]);

  // Chat search — find matches in loaded messages
  useEffect(() => {
    if (!chatSearchTerm) { setMatchingMsgIds([]); setCurrentMatchIdx(0); return; }
    const term = chatSearchTerm.toLowerCase();
    const ids = messages.filter(m => m.body?.toLowerCase().includes(term)).map(m => m.id);
    setMatchingMsgIds(ids);
    setCurrentMatchIdx(0);
    // Scroll to first match
    if (ids.length > 0) {
      setTimeout(() => {
        document.getElementById(`msg-${ids[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [chatSearchTerm, messages]);

  const navigateMatch = useCallback((dir) => {
    if (matchingMsgIds.length === 0) return;
    const next = dir === 'next'
      ? (currentMatchIdx + 1) % matchingMsgIds.length
      : (currentMatchIdx === 0 ? matchingMsgIds.length - 1 : currentMatchIdx - 1);
    setCurrentMatchIdx(next);
    setTimeout(() => {
      document.getElementById(`msg-${matchingMsgIds[next]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }, [matchingMsgIds, currentMatchIdx]);

  const closeChatSearch = () => {
    setChatSearchOpen(false);
    setChatSearchTerm('');
    setMatchingMsgIds([]);
    setCurrentMatchIdx(0);
  };

  // Fetch tags
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const { data } = await api.get('/tags');
        // Garantir que seja um array
        const tagsArray = Array.isArray(data) ? data : (data?.tags || []);
        setAvailableTags(tagsArray);
      } catch (err) {
        console.error('Error fetching tags:', err);
        setAvailableTags([]);
      }
    };
    fetchTags();
  }, []);

  // Fetch company settings for signMessage
  useEffect(() => {
    const fetchCompanySettings = async () => {
      try {
        const { data } = await api.get(`/companySettings/${user?.companyId}`);
        if (data) {
          setSignMessageEnabled(data.sendSignMessage === 'enabled');
          setTextCorrectorEnabled(data.useTextCorrector === 'enabled');
        }
      } catch (err) {
        console.error('Error fetching company settings:', err);
      }
    };
    if (user?.companyId) fetchCompanySettings();
  }, [user?.companyId]);

  // Update contact tags when contact changes
  useEffect(() => {
    setContactTags(contact?.tags || []);
  }, [contact?.tags]);

  // Socket events for messages
  useEffect(() => {
    if (!socket || !ticket?.id || !user?.companyId) return;

    const handleAppMessage = (data) => {
      if (data.action === 'create' && data.message?.ticketId === ticket.id) {
        // Verificar se a mensagem já existe antes de adicionar
        setMessages(prev => {
          const messageExists = prev.some(msg => msg.id === data.message.id);
          if (messageExists) {
            return prev;
          }
          return [...prev, data.message];
        });
        setTimeout(scrollToBottom, 100);
      }

      if (data.action === 'update' && (data.message?.ticketId === ticket.id || data.message?.ticket?.id === ticket.id)) {
        setMessages(prev => prev.map(msg => msg.id === data.message.id ? { ...msg, ...data.message } : msg));
      }

      if (data.action === 'delete' && (data.message?.ticketId === ticket.id || data.message?.ticket?.id === ticket.id)) {
        setMessages(prev => prev.filter(msg => msg.id !== data.message.id));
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
      const sendMessage = message.trim();
      const userName = privateMessage
        ? `${user.name} - Mensagem Privada`
        : user.name;

      const payload = {
        body: (signMessage && signMessageEnabled) || privateMessage
          ? `*${userName}:*\n${sendMessage}`
          : sendMessage,
        fromMe: true,
        isPrivate: privateMessage ? "true" : "false"
      };
      if (replyingMessage) {
        payload.quotedMsg = replyingMessage;
      }
      if (editingMessage) {
        await api.post(`/messages/edit/${editingMessage.id}`, { ...payload, ticketId: ticket.id });
      } else {
        await api.post(`/messages/${ticket.id}`, payload);
      }
      setMessage('');
      setReplyingMessage(null);
      setEditingMessage(null);
      setPrivateMessage(false);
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
      if (replyingMessage) {
        setReplyingMessage(null);
        return;
      }
      if (editingMessage) {
        setEditingMessage(null);
        setMessage('');
        return;
      }
      setShowQuickReplies(false);
    }
  };

  // Text corrector
  const handleCorrectText = async () => {
    if (!message.trim() || isCorrectingText) return;
    try {
      const result = await correctText(message);
      if (result && result.text) {
        setMessage(result.text);
      }
    } catch (err) {
      console.error('Error correcting text:', err);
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

  // Attachment actions
  const attachmentActions = [
    {
      icon: <IconShoppingCart size={16} />,
      label: 'Produtos',
      color: '#25D366',
      action: () => {
        setProductSelectorOpen(true);
        handleAttachClose();
      }
    },
    {
      icon: <IconReceipt size={16} />,
      label: 'Criar Pedido',
      color: '#FF9800',
      action: () => {
        setOrderModalOpen(true);
        handleAttachClose();
      }
    },
    {
      icon: <IconFileText size={16} />,
      label: 'Documentos',
      color: '#7950F2',
      action: () => {
        handleFileSelect('application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.doc,.docx,.pdf,.txt');
      }
    },
    {
      icon: <IconCamera size={16} />,
      label: 'Câmera',
      color: '#FF4B4B',
      action: () => {
        setCameraModalOpen(true);
        handleAttachClose();
      }
    },
    {
      icon: <IconUserPlus size={16} />,
      label: 'Contato',
      color: '#0288D1',
      action: () => {
        setSendContactModalOpen(true);
        handleAttachClose();
      }
    },
    {
      icon: <IconPhoto size={16} />,
      label: 'Fotos e vídeos',
      color: '#7950F2',
      action: () => {
        handleFileSelect('image/*,video/*');
      }
    },
    {
      icon: <IconVideo size={16} />,
      label: 'Reunião',
      color: '#00897B',
      action: () => {
        setVideoLinkModalOpen(true);
        handleAttachClose();
      }
    }
  ];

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

  // Audio recording functions
  const cleanupAudioResources = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    recorderRef.current = null;
    recordedAudioRef.current = null;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const handleStartRecording = async () => {
    try {
      cleanupAudioResources();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      mediaStreamRef.current = stream;

      const options = { mimeType: 'audio/webm' };
      if (typeof MediaRecorder.isTypeSupported === 'function' && !MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'audio/ogg; codecs=opus';
        if (!MediaRecorder.isTypeSupported(options.mimeType)) options.mimeType = '';
      }

      const chunks = [];
      const recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        if (chunks.length > 0) recordedAudioRef.current = new Blob(chunks, { type: options.mimeType || 'audio/webm' });
      };

      recorderRef.current = recorder;
      recorder.start(1000);
      setRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
    }
  };

  const handleCancelRecording = () => {
    setRecording(false);
    setRecordingTime(0);
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop();
    cleanupAudioResources();
  };

  const handleSendRecording = async () => {
    if (!recorderRef.current) return;
    setSending(true);
    setRecording(false);
    setRecordingTime(0);
    if (recorderRef.current.state !== 'inactive') recorderRef.current.stop();

    // Stop media stream
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }

    // Wait for onstop to fire
    await new Promise(r => setTimeout(r, 500));

    const blob = recordedAudioRef.current;
    if (!blob || blob.size < 10000) {
      setSending(false);
      return;
    }

    try {
      const formData = new FormData();
      const filename = `${Date.now()}.mp3`;
      formData.append('medias', blob, filename);
      formData.append('body', filename);
      formData.append('fromMe', 'true');
      await api.post(`/messages/${ticket.id}`, formData);
    } catch (err) {
      console.error('Error sending audio:', err);
    } finally {
      setSending(false);
      recorderRef.current = null;
      recordedAudioRef.current = null;
    }
  };

  // Format recording time
  const formatRecordingTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanupAudioResources();
  }, [cleanupAudioResources]);

  // Ticket actions
  const handleReturnTicket = async () => {
    try {
      await api.put(`/tickets/${ticket.id}`, { status: 'pending', userId: null });
      handleMenuClose();
      onTicketAction?.();
    } catch (err) {
      console.error('Error returning ticket:', err);
    }
  };

  // Tags handlers
  const handleTagsOpen = (event) => setTagsAnchorEl(event.currentTarget);
  const handleTagsClose = () => setTagsAnchorEl(null);

  const handleAddTag = async (tag) => {
    if (!tag) return;
    try {
      await api.put(`/contacts/${contact.id}`, {
        tags: [...contactTags.map(t => t.id), tag.id]
      });
      setContactTags(prev => [...prev, tag]);
    } catch (err) {
      console.error('Error adding tag:', err);
    }
  };

  const handleRemoveTag = async (tagId) => {
    try {
      await api.put(`/contacts/${contact.id}`, {
        tags: contactTags.filter(t => t.id !== tagId).map(t => t.id)
      });
      setContactTags(prev => prev.filter(t => t.id !== tagId));
    } catch (err) {
      console.error('Error removing tag:', err);
    }
  };

  return (
    <Grid container spacing={1} sx={{ height: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Grid size={12}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 1, py: 0.5 }}>
          <IconButton onClick={onDrawerToggle} size="small" sx={{ color: 'text.primary' }}>
            <IconMenu2 size={22} stroke={1.5} />
          </IconButton>

          <Avatar
            alt={contact.name}
            src={resolveContactAvatar(contact, ticket?.channel, ticket)}
            sx={{ width: 44, height: 44, bgcolor: ticket?.queue?.color || 'primary.main', fontSize: '1.1rem', fontWeight: 600 }}
          >
            {ticket?.isGroup ? <IconUsers size={24} /> : contact.name?.charAt(0)?.toUpperCase() || '?'}
          </Avatar>

          <Stack sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={onToggleContactInfo}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="h4" noWrap sx={{ fontWeight: 700, fontSize: '1rem', '&:hover': { color: 'primary.main' }, transition: 'color 0.2s' }}>
                {contact.name || contact.number || 'Sem nome'}
              </Typography>
              {ticket?.queue && (
                <Chip
                  label={ticket.queue.name}
                  size="small"
                  sx={{ 
                    height: 20, 
                    fontSize: 10, 
                    fontWeight: 600,
                    bgcolor: ticket.queue.color, 
                    color: getContrastText(ticket.queue.color)
                  }}
                />
              )}
            </Stack>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                {contact.number}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.7rem' }}>
                •
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.7rem', fontWeight: 500 }}>
                #{ticket?.id}
              </Typography>
              {contactTags.map((tag) => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  size="small"
                  onDelete={() => handleRemoveTag(tag.id)}
                  variant="outlined"
                  sx={{ 
                    height: 18, 
                    fontSize: 9,
                    borderColor: tag.color,
                    color: tag.color,
                    '& .MuiChip-label': {
                      px: 0.75
                    },
                    '& .MuiChip-deleteIcon': {
                      color: tag.color,
                      fontSize: '0.8rem',
                      '&:hover': { 
                        color: tag.color,
                        opacity: 0.7
                      }
                    }
                  }}
                />
              ))}
            </Stack>
          </Stack>

          <Stack direction="row" spacing={0.5}>
            <Tooltip title="Buscar mensagens">
              <IconButton size="small" onClick={() => setChatSearchOpen(prev => !prev)}>
                <IconSearch size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Gerenciar tags">
              <IconButton size="small" onClick={handleTagsOpen}>
                <IconTag size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Criar oportunidade">
              <IconButton size="small" onClick={() => setOpportunityModalOpen(true)}>
                <IconTrendingUp size={18} />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={handleMenuOpen}>
              <IconDots size={18} />
            </IconButton>
          </Stack>
        </Stack>
        <Divider sx={{ mt: 1 }} />
      </Grid>

      {/* Chat Search Bar */}
      {chatSearchOpen && (
        <Grid size={12}>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              px: 1.5,
              py: 0.75,
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider'
            }}
          >
            <IconSearch size={16} stroke={1.5} style={{ color: 'var(--mui-palette-text-secondary)', flexShrink: 0 }} />
            <OutlinedInput
              size="small"
              fullWidth
              placeholder="Buscar na conversa..."
              value={chatSearchTerm}
              onChange={(e) => setChatSearchTerm(e.target.value)}
              autoFocus
              sx={{
                '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '& .MuiOutlinedInput-input': { py: 0.5, px: 0.5, fontSize: '0.8rem' }
              }}
            />
            <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
              {chatSearchTerm
                ? matchingMsgIds.length > 0
                  ? `${currentMatchIdx + 1} de ${matchingMsgIds.length}`
                  : '0 resultados'
                : ''}
            </Typography>
            <IconButton size="small" onClick={() => navigateMatch('prev')} disabled={matchingMsgIds.length <= 1}>
              <IconChevronUp size={16} stroke={1.5} />
            </IconButton>
            <IconButton size="small" onClick={() => navigateMatch('next')} disabled={matchingMsgIds.length <= 1}>
              <IconChevronDown size={16} stroke={1.5} />
            </IconButton>
            <IconButton size="small" onClick={closeChatSearch}>
              <IconX size={16} stroke={1.5} />
            </IconButton>
          </Stack>
        </Grid>
      )}

      {/* Messages */}
      <Grid size={12} sx={{ flex: 1, minHeight: 0 }} ref={scrollRef}>
        <SimpleBar
          scrollableNodeProps={{ onScroll: handleScroll }}
          sx={{
            overflowX: 'hidden',
            height: '100%',
            bgcolor: '#eae6df',
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.18%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3Ctext x='20' y='110'%3E😄%3C/text%3E%3Ctext x='80' y='95'%3E🤝%3C/text%3E%3Ctext x='140' y='115'%3E📝%3C/text%3E%3Ctext x='200' y='100'%3E🎯%3C/text%3E%3Ctext x='260' y='108'%3E💡%3C/text%3E%3Ctext x='320' y='118'%3E🚀%3C/text%3E%3Ctext x='380' y='98'%3E⭐%3C/text%3E%3Ctext x='50' y='145'%3E📩%3C/text%3E%3Ctext x='110' y='155'%3E😍%3C/text%3E%3Ctext x='170' y='140'%3E🔗%3C/text%3E%3Ctext x='230' y='150'%3E🎈%3C/text%3E%3Ctext x='290' y='138'%3E💪%3C/text%3E%3Ctext x='350' y='148'%3E🌈%3C/text%3E%3Ctext x='15' y='185'%3E📎%3C/text%3E%3Ctext x='75' y='175'%3E🤗%3C/text%3E%3Ctext x='135' y='190'%3E💬%3C/text%3E%3Ctext x='195' y='180'%3E🎶%3C/text%3E%3Ctext x='255' y='192'%3E😉%3C/text%3E%3Ctext x='315' y='178'%3E📌%3C/text%3E%3Ctext x='375' y='188'%3E🔥%3C/text%3E%3Ctext x='35' y='225'%3E✅%3C/text%3E%3Ctext x='95' y='215'%3E💯%3C/text%3E%3Ctext x='155' y='230'%3E🎁%3C/text%3E%3Ctext x='215' y='220'%3E📲%3C/text%3E%3Ctext x='275' y='228'%3E😎%3C/text%3E%3Ctext x='335' y='218'%3E💫%3C/text%3E%3Ctext x='10' y='265'%3E🤩%3C/text%3E%3Ctext x='70' y='255'%3E📣%3C/text%3E%3Ctext x='130' y='268'%3E❤️%3C/text%3E%3Ctext x='190' y='258'%3E🏆%3C/text%3E%3Ctext x='250' y='270'%3E💬%3C/text%3E%3Ctext x='310' y='260'%3E🎊%3C/text%3E%3Ctext x='370' y='265'%3E👍%3C/text%3E%3Ctext x='45' y='305'%3E📱%3C/text%3E%3Ctext x='105' y='295'%3E😃%3C/text%3E%3Ctext x='165' y='308'%3E🔔%3C/text%3E%3Ctext x='225' y='298'%3E✨%3C/text%3E%3Ctext x='285' y='310'%3E🎵%3C/text%3E%3Ctext x='345' y='300'%3E💭%3C/text%3E%3Ctext x='25' y='345'%3E🌟%3C/text%3E%3Ctext x='85' y='335'%3E📞%3C/text%3E%3Ctext x='145' y='348'%3E😊%3C/text%3E%3Ctext x='205' y='340'%3E🎉%3C/text%3E%3Ctext x='265' y='350'%3E📷%3C/text%3E%3Ctext x='325' y='338'%3E💡%3C/text%3E%3Ctext x='385' y='345'%3E🤝%3C/text%3E%3Ctext x='55' y='385'%3E🚀%3C/text%3E%3Ctext x='115' y='375'%3E📝%3C/text%3E%3Ctext x='175' y='390'%3E👋%3C/text%3E%3Ctext x='235' y='380'%3E🎯%3C/text%3E%3Ctext x='295' y='388'%3E💬%3C/text%3E%3Ctext x='355' y='378'%3E⭐%3C/text%3E%3C/svg%3E")`,
            backgroundSize: '400px 400px',
            ...theme.applyStyles?.('dark', {
              bgcolor: 'dark.900',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cstyle%3Etext%7Bfont-size:14px;opacity:.06%7D%3C/style%3E%3Ctext x='10' y='20'%3E💬%3C/text%3E%3Ctext x='70' y='35'%3E😊%3C/text%3E%3Ctext x='130' y='18'%3E📱%3C/text%3E%3Ctext x='190' y='40'%3E❤️%3C/text%3E%3Ctext x='250' y='25'%3E🎉%3C/text%3E%3Ctext x='310' y='15'%3E✨%3C/text%3E%3Ctext x='370' y='38'%3E👋%3C/text%3E%3Ctext x='40' y='70'%3E🔔%3C/text%3E%3Ctext x='100' y='60'%3E📞%3C/text%3E%3Ctext x='160' y='75'%3E🎵%3C/text%3E%3Ctext x='220' y='55'%3E📷%3C/text%3E%3Ctext x='280' y='68'%3E🌟%3C/text%3E%3Ctext x='340' y='72'%3E💭%3C/text%3E%3Ctext x='20' y='110'%3E😄%3C/text%3E%3Ctext x='80' y='95'%3E🤝%3C/text%3E%3Ctext x='140' y='115'%3E📝%3C/text%3E%3Ctext x='200' y='100'%3E🎯%3C/text%3E%3Ctext x='260' y='108'%3E💡%3C/text%3E%3Ctext x='320' y='118'%3E🚀%3C/text%3E%3Ctext x='380' y='98'%3E⭐%3C/text%3E%3Ctext x='50' y='145'%3E📩%3C/text%3E%3Ctext x='110' y='155'%3E😍%3C/text%3E%3Ctext x='170' y='140'%3E🔗%3C/text%3E%3Ctext x='230' y='150'%3E🎈%3C/text%3E%3Ctext x='290' y='138'%3E💪%3C/text%3E%3Ctext x='350' y='148'%3E🌈%3C/text%3E%3Ctext x='15' y='185'%3E📎%3C/text%3E%3Ctext x='75' y='175'%3E🤗%3C/text%3E%3Ctext x='135' y='190'%3E💬%3C/text%3E%3Ctext x='195' y='180'%3E🎶%3C/text%3E%3Ctext x='255' y='192'%3E😉%3C/text%3E%3Ctext x='315' y='178'%3E📌%3C/text%3E%3Ctext x='375' y='188'%3E🔥%3C/text%3E%3Ctext x='35' y='225'%3E✅%3C/text%3E%3Ctext x='95' y='215'%3E💯%3C/text%3E%3Ctext x='155' y='230'%3E🎁%3C/text%3E%3Ctext x='215' y='220'%3E📲%3C/text%3E%3Ctext x='275' y='228'%3E😎%3C/text%3E%3Ctext x='335' y='218'%3E💫%3C/text%3E%3Ctext x='10' y='265'%3E🤩%3C/text%3E%3Ctext x='70' y='255'%3E📣%3C/text%3E%3Ctext x='130' y='268'%3E❤️%3C/text%3E%3Ctext x='190' y='258'%3E🏆%3C/text%3E%3Ctext x='250' y='270'%3E💬%3C/text%3E%3Ctext x='310' y='260'%3E🎊%3C/text%3E%3Ctext x='370' y='265'%3E👍%3C/text%3E%3Ctext x='45' y='305'%3E📱%3C/text%3E%3Ctext x='105' y='295'%3E😃%3C/text%3E%3Ctext x='165' y='308'%3E🔔%3C/text%3E%3Ctext x='225' y='298'%3E✨%3C/text%3E%3Ctext x='285' y='310'%3E🎵%3C/text%3E%3Ctext x='345' y='300'%3E💭%3C/text%3E%3Ctext x='25' y='345'%3E🌟%3C/text%3E%3Ctext x='85' y='335'%3E📞%3C/text%3E%3Ctext x='145' y='348'%3E😊%3C/text%3E%3Ctext x='205' y='340'%3E🎉%3C/text%3E%3Ctext x='265' y='350'%3E📷%3C/text%3E%3Ctext x='325' y='338'%3E💡%3C/text%3E%3Ctext x='385' y='345'%3E🤝%3C/text%3E%3Ctext x='55' y='385'%3E🚀%3C/text%3E%3Ctext x='115' y='375'%3E📝%3C/text%3E%3Ctext x='175' y='390'%3E👋%3C/text%3E%3Ctext x='235' y='380'%3E🎯%3C/text%3E%3Ctext x='295' y='388'%3E💬%3C/text%3E%3Ctext x='355' y='378'%3E⭐%3C/text%3E%3C/svg%3E")`
            }),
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
              {loadingMore && (
                <Stack sx={{ alignItems: 'center', py: 1 }}>
                  <CircularProgress size={24} />
                </Stack>
              )}
              {messages.map((msg, index) => {
                const isMatch = chatSearchTerm && matchingMsgIds.includes(msg.id);
                const isActive = isMatch && matchingMsgIds[currentMatchIdx] === msg.id;
                return (
                  <Box
                    key={msg.id || index}
                    id={`msg-${msg.id}`}
                    sx={{
                      transition: 'all 0.3s',
                      borderRadius: 2,
                      ...(isMatch && {
                        borderLeft: 3,
                        borderColor: isActive ? 'warning.main' : 'warning.dark',
                        bgcolor: isActive ? 'rgba(255,167,38,0.18)' : 'rgba(255,167,38,0.07)',
                        pl: 1,
                        ...(isActive && { boxShadow: '0 0 0 1px rgba(255,167,38,0.4)' })
                      })
                    }}
                  >
                    <MessageBubble
                      message={msg}
                      isGroup={ticket?.isGroup}
                      highlightTerm={chatSearchTerm}
                      onReply={(m) => {
                        setReplyingMessage(m);
                        inputRef.current?.focus();
                      }}
                      onEdit={(m) => {
                        setEditingMessage(m);
                        setMessage(m.body || '');
                        inputRef.current?.focus();
                      }}
                      onForward={(m) => setForwardingMessage(m)}
                    />
                  </Box>
                );
              })}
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
                  icon={file.type.startsWith('image/') ? <IconPhoto size={16} /> : <IconFile size={16} />}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button
                size="small"
                variant="contained"
                onClick={handleUploadFiles}
                disabled={uploading}
                startIcon={uploading ? <CircularProgress size={16} /> : <IconSend size={18} />}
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
        {ticket?.status === 'pending' ? (
          <Box sx={{ px: 2, py: 1.5, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Aceite o ticket para responder
            </Typography>
          </Box>
        ) : (
        <>
        {/* Reply / Edit preview bar */}
        {(replyingMessage || editingMessage) && (
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              px: 1.5,
              py: 0.75,
              bgcolor: 'grey.100',
              borderLeft: 3,
              borderColor: editingMessage ? 'warning.main' : 'primary.main',
              ...theme.applyStyles?.('dark', { bgcolor: 'dark.800' })
            }}
          >
            <Stack sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: editingMessage ? 'warning.main' : 'primary.main', fontSize: '0.7rem' }}>
                {editingMessage ? 'Editando mensagem' : (replyingMessage.fromMe ? 'Respondendo a você' : `Respondendo a ${replyingMessage.contact?.name || 'Contato'}`)}
              </Typography>
              <Typography variant="body2" noWrap sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                {(() => {
                  const msg = editingMessage || replyingMessage;
                  const type = msg.mediaType;
                  if (type === 'image') return `📷 ${msg.body || 'Foto'}`;
                  if (type === 'video') return '🎥 Vídeo';
                  if (type === 'contactMessage' || type === 'contactsArrayMessage') return '👤 Contato';
                  if (type !== 'audio' && type !== 'ptt') return msg.body?.substring(0, 100) || '';
                  return null;
                })()}
              </Typography>
              {/* Mini audio player for audio replies */}
              {((editingMessage || replyingMessage).mediaType === 'audio' || (editingMessage || replyingMessage).mediaType === 'ptt') && (editingMessage || replyingMessage).mediaUrl && (
                <Box
                  component="audio"
                  controls
                  src={(editingMessage || replyingMessage).mediaUrl}
                  sx={{ display: 'block', width: '100%', maxWidth: 260, height: 28 }}
                />
              )}
            </Stack>
            {/* Thumbnail for image replies */}
            {(editingMessage || replyingMessage).mediaType === 'image' && (editingMessage || replyingMessage).mediaUrl && (
              <Box
                component="img"
                src={(editingMessage || replyingMessage).mediaUrl}
                sx={{ width: 40, height: 40, borderRadius: 1, objectFit: 'cover', ml: 1, flexShrink: 0 }}
              />
            )}
            <IconButton size="small" onClick={() => { setReplyingMessage(null); setEditingMessage(null); setMessage(''); }} sx={{ ml: 0.5, flexShrink: 0 }}>
              <IconX size={16} stroke={1.5} />
            </IconButton>
          </Stack>
        )}
        <Box sx={{ position: 'relative', px: 2, pt: 1, pb: 0.5 }}>
          <QuickRepliesPopover
            open={showQuickReplies}
            onSelect={handleQuickReplySelect}
            searchTerm={message.startsWith('/') ? message.slice(1) : ''}
          />
          {recording ? (
            /* Audio recording UI */
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: 'center',
                bgcolor: 'background.paper',
                borderRadius: 3,
                p: 0.75,
                boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
                border: '1px solid',
                borderColor: 'error.light'
              }}
            >
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'error.main', animation: 'pulse 1.5s infinite', '@keyframes pulse': { '0%': { opacity: 1 }, '50%': { opacity: 0.3 }, '100%': { opacity: 1 } } }} />
              <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'error.main', fontWeight: 600, minWidth: 40 }}>
                {formatRecordingTime(recordingTime)}
              </Typography>
              <Box sx={{ flex: 1 }} />
              <Tooltip title="Cancelar">
                <IconButton size="small" onClick={handleCancelRecording} sx={{ color: 'error.main' }}>
                  <IconX size={20} stroke={1.5} />
                </IconButton>
              </Tooltip>
              <IconButton
                onClick={handleSendRecording}
                disabled={sending}
                sx={{
                  width: 36, height: 36, flexShrink: 0,
                  bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2,
                  '&:hover': { bgcolor: 'primary.dark' },
                  '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' }
                }}
              >
                {sending ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <IconSend size={18} stroke={2} />}
              </IconButton>
            </Stack>
          ) : (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: 'flex-end',
                bgcolor: privateMessage ? 'rgba(255, 193, 7, 0.32)' : 'background.paper',
                borderRadius: 3,
                p: 0.75,
                boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
                border: '1px solid',
                borderColor: privateMessage ? 'warning.main' : 'divider',
                transition: 'border-color 0.2s, background-color 0.2s',
                '&:focus-within': { borderColor: privateMessage ? 'warning.dark' : 'primary.light' }
              }}
            >
              {/* Action icons */}
              <Stack direction="row" sx={{ alignItems: 'center', gap: 0.25, mb: 0.25 }}>
                <IconButton size="small" onClick={handleAttachOpen} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                  <IconPaperclip size={20} stroke={1.5} />
                </IconButton>
                <IconButton size="small" onClick={handleEmojiOpen} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                  <IconMoodSmile size={20} stroke={1.5} />
                </IconButton>
                <Tooltip title={privateMessage ? 'Mensagem pública' : 'Mensagem privada (interna)'}>
                  <IconButton size="small" onClick={() => setPrivateMessage(prev => !prev)} sx={{ color: privateMessage ? 'warning.main' : 'text.secondary', '&:hover': { color: privateMessage ? 'warning.dark' : 'text.primary', bgcolor: 'action.hover' } }}>
                    {privateMessage ? <IconLock size={20} stroke={1.5} /> : <IconLockOpen size={20} stroke={1.5} />}
                  </IconButton>
                </Tooltip>
                {signMessageEnabled && (
                  <Tooltip title={signMessage ? 'Assinatura ativada' : 'Assinatura desativada'}>
                    <IconButton size="small" onClick={() => setSignMessage(prev => !prev)} sx={{ color: signMessage ? 'primary.main' : 'text.secondary', '&:hover': { bgcolor: 'action.hover' } }}>
                      <IconSignature size={20} stroke={1.5} />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title="Agendar mensagem">
                  <IconButton size="small" onClick={() => setScheduleModalOpen(true)} disabled={!ticket?.contact?.id} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                    <IconCalendarTime size={20} stroke={1.5} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Disparar fluxo">
                  <IconButton size="small" onClick={() => setDispatchFlowModalOpen(true)} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                    <IconGitBranch size={20} stroke={1.5} />
                  </IconButton>
                </Tooltip>
                {message.trim() && textCorrectorEnabled && (
                  <Tooltip title="Corrigir texto">
                    <IconButton size="small" onClick={handleCorrectText} disabled={isCorrectingText} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'action.hover' } }}>
                      {isCorrectingText ? <CircularProgress size={16} /> : <IconWriting size={20} stroke={1.5} />}
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>

              {/* Input */}
              <OutlinedInput
                fullWidth
                inputRef={inputRef}
                value={message}
                onChange={handleMessageChange}
                onKeyDown={handleKeyDown}
                placeholder={privateMessage ? 'Mensagem privada (não será enviada ao cliente)...' : 'Digite uma mensagem... (/ para respostas rápidas)'}
                disabled={ticket?.status === 'closed'}
                multiline
                maxRows={4}
                sx={{
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                  '& .MuiOutlinedInput-input': { py: 0.75, px: 0.5, fontSize: '0.875rem' },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' }
                }}
              />

              {/* Send or Mic */}
              {message.trim() ? (
                <IconButton
                  onClick={handleSendMessage}
                  disabled={sending}
                  sx={{
                    width: 36, height: 36, mb: 0.25, flexShrink: 0,
                    bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2,
                    transition: 'background-color 0.2s',
                    '&:hover': { bgcolor: 'primary.dark' },
                    '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' }
                  }}
                >
                  {sending ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <IconSend size={18} stroke={2} />}
                </IconButton>
              ) : (
                <Tooltip title="Gravar áudio">
                  <IconButton
                    onClick={handleStartRecording}
                    disabled={sending || ticket?.status === 'closed'}
                    sx={{
                      width: 36, height: 36, mb: 0.25, flexShrink: 0,
                      bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 2,
                      transition: 'background-color 0.2s',
                      '&:hover': { bgcolor: 'primary.dark' },
                      '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' }
                    }}
                  >
                    <IconMicrophone size={18} stroke={2} />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          )}
        </Box>
        </>
        )}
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
          <ListItemIcon><IconCircleCheck size={18} /></ListItemIcon>
          <ListItemText>Resolver</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleReturnTicket}>
          <ListItemIcon><IconArrowBackUp size={18} /></ListItemIcon>
          <ListItemText>Retornar à fila</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setTransferModalOpen(true); handleMenuClose(); }}>
          <ListItemIcon><IconTransfer size={18} /></ListItemIcon>
          <ListItemText>Transferir</ListItemText>
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={() => { setExportPdfModalOpen(true); handleMenuClose(); }}>
          <ListItemIcon><IconFileText size={18} /></ListItemIcon>
          <ListItemText>Exportar PDF</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setHistoryModalOpen(true); handleMenuClose(); }}>
          <ListItemIcon><IconHistory size={18} /></ListItemIcon>
          <ListItemText>Ver histórico</ListItemText>
        </MenuItem>
      </Menu>

      {/* Tags Popover */}
      <Popover
        open={Boolean(tagsAnchorEl)}
        anchorEl={tagsAnchorEl}
        onClose={handleTagsClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: { width: 320, p: 2 }
          }
        }}
      >
        <Stack spacing={1.5}>
          <Typography variant="subtitle2" fontWeight={600}>
            Adicionar Tags
          </Typography>
          <Autocomplete
            multiple
            size="small"
            options={Array.isArray(availableTags) ? availableTags.filter(tag => !contactTags.find(ct => ct.id === tag.id)) : []}
            getOptionLabel={(option) => option.name}
            value={[]}
            onChange={(_, newValue) => {
              if (newValue.length > 0) {
                handleAddTag(newValue[newValue.length - 1]);
              }
            }}
            disableCloseOnSelect
            renderInput={(params) => (
              <TextField {...params} placeholder="Buscar tags..." autoFocus />
            )}
            renderOption={(props, option, { selected }) => {
              const { key, ...otherProps } = props;
              return (
                <li key={option.id} {...otherProps}>
                  <Box
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      bgcolor: option.color,
                      mr: 1.5
                    }}
                  />
                  <Typography variant="body2">{option.name}</Typography>
                </li>
              );
            }}
            noOptionsText={
              !Array.isArray(availableTags) 
                ? 'Carregando tags...' 
                : availableTags.filter(tag => !contactTags.find(ct => ct.id === tag.id)).length === 0
                  ? 'Todas as tags já foram adicionadas'
                  : 'Nenhuma tag encontrada'
            }
          />
        </Stack>
      </Popover>

      {/* Attach Menu */}
      <Popover
        open={Boolean(attachAnchorEl)}
        anchorEl={attachAnchorEl}
        onClose={handleAttachClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: { 
              p: 1,
              width: 200,
              bgcolor: 'background.paper',
              boxShadow: 3
            }
          }
        }}
      >
        <Stack spacing={0.5}>
          {attachmentActions.map((action, index) => (
            <Box
              key={index}
              onClick={action.action}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                p: 0.75,
                borderRadius: 1,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: 'action.hover',
                  transform: 'translateX(3px)'
                }
              }}
            >
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1,
                  bgcolor: action.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  flexShrink: 0,
                  boxShadow: `0 2px 6px ${action.color}30`
                }}
              >
                {action.icon}
              </Box>
              <Typography variant="body2" fontSize={13} fontWeight={500} sx={{ flex: 1 }}>
                {action.label}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Popover>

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
        onTransferred={onTicketAction}
      />
      <ResolveTicketModal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        ticket={ticket}
        onResolved={onTicketAction}
      />
      <TicketHistoryModal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        ticket={ticket}
      />
      <ExportPdfModal
        open={exportPdfModalOpen}
        onClose={() => setExportPdfModalOpen(false)}
        ticket={ticket}
      />
      <CreateOpportunityModal
        open={opportunityModalOpen}
        onClose={() => setOpportunityModalOpen(false)}
        ticket={ticket}
        onSuccess={() => {
          // Opcional: atualizar algo após criar oportunidade
        }}
      />
      <SendVideoLinkModal
        open={videoLinkModalOpen}
        onClose={() => setVideoLinkModalOpen(false)}
        ticket={ticket}
      />
      <SendContactModal
        open={sendContactModalOpen}
        onClose={() => setSendContactModalOpen(false)}
        ticket={ticket}
      />

      {/* Product Selector Modal */}
      {productSelectorOpen && (
        <ProductSelectorModal
          open={productSelectorOpen}
          onClose={() => setProductSelectorOpen(false)}
          ticket={ticket}
        />
      )}
      <CreateOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        ticket={ticket}
      />
      {cameraModalOpen && (
        <CameraModal
          open={cameraModalOpen}
          onClose={() => setCameraModalOpen(false)}
          ticket={ticket}
        />
      )}
      <ForwardMessageModal
        open={!!forwardingMessage}
        onClose={() => setForwardingMessage(null)}
        messages={forwardingMessage ? [forwardingMessage] : []}
      />
      {scheduleModalOpen && (
        <ScheduleMessageModal
          open={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          ticket={ticket}
          message={message}
          contactId={ticket?.contact?.id}
        />
      )}
      {dispatchFlowModalOpen && (
        <DispatchFlowModal
          open={dispatchFlowModalOpen}
          onClose={() => setDispatchFlowModalOpen(false)}
          ticket={ticket}
        />
      )}
    </Grid>
  );
}

TicketChat.propTypes = {
  ticket: PropTypes.object,
  onDrawerToggle: PropTypes.func,
  onToggleContactInfo: PropTypes.func,
  onTicketAction: PropTypes.func
};
