import { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import InputLabel from '@mui/material/InputLabel';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';

// assets
import { IconX, IconFileText } from '@tabler/icons-react';

// services
import api from 'services/api';
import { jsPDF } from 'jspdf';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const exportTypes = {
  CURRENT: 'current',
  SPECIFIC: 'specific',
  ALL: 'all'
};

// ==============================|| EXPORT PDF MODAL ||============================== //

export default function ExportPdfModal({ open, onClose, ticket }) {
  const [loading, setLoading] = useState(false);
  const [exportType, setExportType] = useState(exportTypes.CURRENT);
  const [messages, setMessages] = useState([]);
  const [previewMessages, setPreviewMessages] = useState([]);
  const [ticketOptions, setTicketOptions] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [loadingTickets, setLoadingTickets] = useState(false);
  
  const ticketsLoadedRef = useRef(null);
  const isFetchingRef = useRef(false);

  // Carregar mensagens de um ticket
  const loadTicketMessages = useCallback(async (ticketId, allTickets = false) => {
    try {
      let hasMore = true;
      let page = 1;
      let allMessages = [];

      while (hasMore) {
        const { data } = await api.get(`/messages/${ticketId}`, {
          params: { pageNumber: page, limit: 50 }
        });

        const filtered = allTickets 
          ? (data.messages || [])
          : (data.messages || []).filter(m => m.ticketId === parseInt(ticketId));

        allMessages = [...allMessages, ...filtered];
        hasMore = data.hasMore;
        page++;

        if (page > 200) break;
      }

      return allMessages;
    } catch (err) {
      console.error('Error loading messages:', err);
      return [];
    }
  }, []);

  // Carregar ticket atual
  useEffect(() => {
    if (!open || !ticket?.id) return;

    const loadCurrent = async () => {
      setLoading(true);
      try {
        const msgs = await loadTicketMessages(ticket.id);
        setMessages(msgs);
        setPreviewMessages(msgs);
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadCurrent();
    setExportType(exportTypes.CURRENT);
    setSelectedTicketId('');
  }, [open, ticket?.id, loadTicketMessages]);

  // Carregar outros tickets do contato
  const loadContactTickets = useCallback(async () => {
    if (!ticket?.contact?.id) return;
    if (ticketsLoadedRef.current === ticket.contact.id) return;
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    setLoadingTickets(true);

    try {
      const { data } = await api.get(`/tickets/contact/${ticket.contact.id}`);
      const filtered = data
        .filter(t => t.id !== ticket.id)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      
      setTicketOptions(filtered);
      ticketsLoadedRef.current = ticket.contact.id;
    } catch (err) {
      console.error('Error loading tickets:', err);
      setTicketOptions([]);
    } finally {
      setLoadingTickets(false);
      isFetchingRef.current = false;
    }
  }, [ticket?.contact?.id, ticket?.id]);

  // Mudar tipo de exportação
  useEffect(() => {
    if (exportType === exportTypes.CURRENT) {
      setPreviewMessages(messages);
      setSelectedTicketId('');
    } else if (exportType === exportTypes.ALL) {
      setLoading(true);
      loadTicketMessages(ticket.id, true).then(msgs => {
        setPreviewMessages(msgs);
        setLoading(false);
      });
    } else if (exportType === exportTypes.SPECIFIC) {
      setPreviewMessages([]);
      loadContactTickets();
    }
  }, [exportType, messages, ticket?.id, loadTicketMessages, loadContactTickets]);

  // Carregar ticket específico
  useEffect(() => {
    if (!selectedTicketId || exportType !== exportTypes.SPECIFIC) return;

    setLoading(true);
    loadTicketMessages(selectedTicketId).then(msgs => {
      setPreviewMessages(msgs);
      setLoading(false);
    });
  }, [selectedTicketId, exportType, loadTicketMessages]);

  const handleExport = async () => {
    if (!ticket?.id || previewMessages.length === 0) return;

    try {
      setLoading(true);

      const sorted = [...previewMessages].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );

      const doc = new jsPDF();
      const pageMargin = 10;
      const pageWidth = doc.internal.pageSize.width;
      const maxY = doc.internal.pageSize.height - pageMargin;
      let currentY = pageMargin + 10;

      // Título
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Relatório de Conversas', 105, currentY, { align: 'center' });
      currentY += 10;

      // Info
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      if (exportType === exportTypes.ALL) {
        doc.text('Todos os tickets deste contato', pageMargin, currentY);
      } else {
        doc.text(`Ticket: #${exportType === exportTypes.CURRENT ? ticket.id : selectedTicketId}`, pageMargin, currentY);
      }
      currentY += 5;
      doc.text(`Contato: ${ticket.contact?.name || ticket.contact?.number || 'Sem nome'}`, pageMargin, currentY);
      currentY += 5;
      doc.text(`Exportado em: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ptBR })}`, pageMargin, currentY);
      currentY += 8;

      // Linha
      doc.setDrawColor(200, 200, 200);
      doc.line(pageMargin, currentY, pageWidth - pageMargin, currentY);
      currentY += 7;

      // Mensagens estilo chat
      doc.setFontSize(9);
      sorted.forEach((msg) => {
        const date = format(new Date(msg.createdAt), 'dd/MM HH:mm', { locale: ptBR });
        const isFromMe = msg.fromMe;
        const userName = isFromMe ? 'Atendente' : (ticket.contact?.name || 'Cliente');
        const body = msg.body || '[Mídia]';

        const bubbleWidth = 145;
        const splitText = doc.splitTextToSize(body, bubbleWidth - 8);
        const lineHeight = 4.5;
        const textHeight = splitText.length * lineHeight;
        const bubbleHeight = textHeight + 10;

        // Nova página se necessário
        if (currentY + bubbleHeight > maxY) {
          doc.addPage();
          currentY = pageMargin;
        }

        const bubbleX = isFromMe ? pageWidth - bubbleWidth - pageMargin : pageMargin;

        // Bolha
        doc.setFillColor(isFromMe ? '#005c4b' : '#f8f9fa');
        doc.roundedRect(bubbleX, currentY, bubbleWidth, bubbleHeight, 2, 2, 'F');

        // Texto
        doc.setTextColor(isFromMe ? '#ffffff' : '#000000');
        doc.setFont('helvetica', 'bold');
        doc.text(userName, bubbleX + 3, currentY + 5);
        doc.setFont('helvetica', 'normal');
        doc.text(splitText, bubbleX + 3, currentY + 9);

        // Hora
        doc.setFontSize(7);
        doc.text(date, bubbleX + bubbleWidth - 20, currentY + bubbleHeight - 2);
        doc.setFontSize(9);

        currentY += bubbleHeight + 5;
      });

      // Salvar
      const fileName = exportType === exportTypes.ALL
        ? `contato-${ticket.contact?.name || 'contato'}-${format(new Date(), 'yyyyMMdd-HHmmss')}.pdf`
        : `ticket-${exportType === exportTypes.CURRENT ? ticket.id : selectedTicketId}-${format(new Date(), 'yyyyMMdd-HHmmss')}.pdf`;
      
      doc.save(fileName);
      onClose();
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Erro ao exportar PDF');
    } finally {
      setLoading(false);
    }
  };

  const renderPreview = () => {
    if (loading) {
      return (
        <Stack alignItems="center" py={2}>
          <CircularProgress size={20} />
          <Typography variant="caption" color="textSecondary" mt={1}>
            Carregando mensagens...
          </Typography>
        </Stack>
      );
    }

    if (previewMessages.length === 0) {
      return (
        <Stack alignItems="center" py={2}>
          <Typography variant="caption" color="textSecondary">
            {exportType === exportTypes.SPECIFIC && !selectedTicketId
              ? 'Selecione um ticket'
              : 'Nenhuma mensagem encontrada'}
          </Typography>
        </Stack>
      );
    }

    const preview = [...previewMessages]
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(0, 15);

    return (
      <Stack spacing={0.5}>
        {preview.map((msg) => (
          <Stack
            key={msg.id}
            direction="row"
            justifyContent={msg.fromMe ? 'flex-end' : 'flex-start'}
          >
            <Box
              sx={{
                maxWidth: '75%',
                bgcolor: msg.fromMe ? '#005c4b' : 'grey.100',
                color: msg.fromMe ? 'white' : 'text.primary',
                borderRadius: msg.fromMe ? '10px 10px 0 10px' : '10px 10px 10px 0',
                px: 1.5,
                py: 0.8,
                boxShadow: 1
              }}
            >
              <Typography variant="caption" fontWeight={600} display="block" fontSize="0.7rem">
                {msg.fromMe ? 'Atendente' : (ticket.contact?.name || 'Cliente')}
              </Typography>
              <Typography variant="body2" fontSize="0.8rem" sx={{ wordBreak: 'break-word' }}>
                {msg.body || '[Mídia]'}
              </Typography>
              <Typography 
                variant="caption" 
                fontSize="0.65rem" 
                sx={{ opacity: 0.7, display: 'block', textAlign: 'right', mt: 0.3 }}
              >
                {format(new Date(msg.createdAt), 'HH:mm', { locale: ptBR })}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    );
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <IconFileText size={20} />
            <Typography variant="h4">Exportar Conversas</Typography>
          </Stack>
          <IconButton size="small" onClick={onClose} disabled={loading}>
            <IconX size={18} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <FormControl component="fieldset">
            <Typography variant="subtitle2" gutterBottom>
              O que você deseja exportar?
            </Typography>
            <RadioGroup
              value={exportType}
              onChange={(e) => setExportType(e.target.value)}
            >
              <FormControlLabel
                value={exportTypes.CURRENT}
                control={<Radio size="small" />}
                label="Ticket atual"
              />
              <FormControlLabel
                value={exportTypes.SPECIFIC}
                control={<Radio size="small" />}
                label="Ticket específico deste contato"
              />
              <FormControlLabel
                value={exportTypes.ALL}
                control={<Radio size="small" />}
                label="Todos os tickets deste contato"
              />
            </RadioGroup>
          </FormControl>

          {exportType === exportTypes.SPECIFIC && (
            <FormControl fullWidth size="small">
              <InputLabel>Selecione o ticket</InputLabel>
              <Select
                value={selectedTicketId}
                onChange={(e) => setSelectedTicketId(e.target.value)}
                label="Selecione o ticket"
                disabled={loadingTickets}
              >
                {loadingTickets ? (
                  <MenuItem value="" disabled>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CircularProgress size={16} />
                      <span>Carregando...</span>
                    </Stack>
                  </MenuItem>
                ) : ticketOptions.length === 0 ? (
                  <MenuItem value="" disabled>
                    Nenhum ticket disponível
                  </MenuItem>
                ) : (
                  ticketOptions.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      Ticket #{t.id} - {format(new Date(t.updatedAt), 'dd/MM HH:mm', { locale: ptBR })}
                      {t.status && ` - ${t.status.toUpperCase()}`}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
          )}

          <Divider />

          <Typography variant="subtitle2">
            Pré-visualização ({previewMessages.length > 15 ? 'primeiras 15' : 'todas as'} mensagens)
          </Typography>
          
          <Box
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              p: 1.5,
              maxHeight: 280,
              overflowY: 'auto',
              bgcolor: 'background.default'
            }}
          >
            {renderPreview()}
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={loading} size="small">
          Cancelar
        </Button>
        <Button
          onClick={handleExport}
          variant="contained"
          disabled={loading || previewMessages.length === 0 || (exportType === exportTypes.SPECIFIC && !selectedTicketId)}
          startIcon={loading ? <CircularProgress size={16} /> : <IconFileText size={18} />}
          size="small"
        >
          {loading ? 'Exportando...' : 'Exportar PDF'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ExportPdfModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
