import { useState, useEffect } from 'react';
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
import Timeline from '@mui/lab/Timeline';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import TimelineOppositeContent from '@mui/lab/TimelineOppositeContent';

// assets
import { 
  IconX, 
  IconCircleCheck, 
  IconClock, 
  IconTransfer, 
  IconUser,
  IconMessage,
  IconPhone
} from '@tabler/icons-react';

// services
import api from 'services/api';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { jsPDF } from 'jspdf';

// ==============================|| TICKET HISTORY MODAL ||============================== //

export default function TicketHistoryModal({ open, onClose, ticket }) {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Funções auxiliares definidas antes de serem usadas
  const getActionIcon = (action) => {
    switch (action) {
      case 'create': return <IconMessage size={16} />;
      case 'open': return <IconPhone size={16} />;
      case 'pending': return <IconClock size={16} />;
      case 'closed': return <IconCircleCheck size={16} />;
      case 'transfer': return <IconTransfer size={16} />;
      case 'update': return <IconUser size={16} />;
      default: return <IconClock size={16} />;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'create': return 'primary';
      case 'open': return 'info';
      case 'pending': return 'warning';
      case 'closed': return 'success';
      case 'transfer': return 'secondary';
      case 'update': return 'info';
      default: return 'grey';
    }
  };

  const getActionLabel = (log) => {
    const userName = log.user?.name || 'Sistema';
    const queueName = log.queue?.name || '';
    
    switch (log.type) {
      case 'create':
        return `Ticket criado por ${userName}`;
      case 'open':
        return `Ticket aberto por ${userName}`;
      case 'pending':
        return `Ticket retornado à fila por ${userName}`;
      case 'closed':
        return `Ticket resolvido por ${userName}`;
      case 'transfer':
        return queueName ? `Transferido para ${queueName}` : `Transferido por ${userName}`;
      case 'update':
        return `Ticket atualizado por ${userName}`;
      default:
        return `${log.type} - ${userName}`;
    }
  };

  useEffect(() => {
    const fetchHistory = async () => {
      if (!ticket?.id || !open) return;
      
      try {
        setLoading(true);
        const { data } = await api.get(`/tickets-log/${ticket.id}`);
        // Backend retorna array direto ou objeto com logs
        const logsArray = Array.isArray(data) ? data : (data?.logs || []);
        setLogs(logsArray);
      } catch (err) {
        console.error('Error fetching ticket history:', err);
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [ticket?.id, open]);

  const handleExportPdf = async () => {
    if (!ticket?.id || logs.length === 0) return;

    try {
      setExportingPdf(true);
      
      const doc = new jsPDF();
      const pageMargin = 15;
      let yPosition = pageMargin + 10;

      // Título
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('Histórico de Atendimento', 105, yPosition, { align: 'center' });
      yPosition += 12;

      // Informações do ticket
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Ticket: #${ticket.id}`, pageMargin, yPosition);
      yPosition += 5;
      
      if (ticket.contact) {
        doc.text(`Contato: ${ticket.contact.name || ticket.contact.number}`, pageMargin, yPosition);
        yPosition += 5;
      }
      
      doc.text(`Exportado em: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ptBR })}`, pageMargin, yPosition);
      yPosition += 10;

      // Linha separadora
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.5);
      doc.line(pageMargin, yPosition, 195, yPosition);
      yPosition += 12;

      // Timeline de logs
      const timelineX = pageMargin + 25; // Posição X da linha vertical
      const dotRadius = 2;
      
      logs.forEach((log, index) => {
        // Verificar se precisa de nova página
        if (yPosition > 260) {
          doc.addPage();
          yPosition = pageMargin + 10;
        }

        // Data/Hora (lado esquerdo)
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(100, 100, 100);
        const dateStr = format(new Date(log.createdAt), 'dd/MM/yy', { locale: ptBR });
        const timeStr = format(new Date(log.createdAt), 'HH:mm', { locale: ptBR });
        doc.text(dateStr, pageMargin, yPosition);
        doc.setFont('helvetica', 'bold');
        doc.text(timeStr, pageMargin, yPosition + 4);

        // Linha vertical da timeline
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        if (index < logs.length - 1) {
          doc.line(timelineX, yPosition - 2, timelineX, yPosition + 12);
        }

        // Círculo (dot) colorido baseado no tipo
        const colors = {
          create: [33, 150, 243],    // azul
          open: [3, 169, 244],       // azul claro
          pending: [255, 152, 0],    // laranja
          closed: [76, 175, 80],     // verde
          transfer: [156, 39, 176],  // roxo
          update: [3, 169, 244]      // azul claro
        };
        const color = colors[log.type] || [158, 158, 158];
        doc.setFillColor(color[0], color[1], color[2]);
        doc.setDrawColor(color[0], color[1], color[2]);
        doc.circle(timelineX, yPosition + 2, dotRadius, 'FD');

        // Ação (lado direito)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        const actionText = getActionLabel(log);
        const actionLines = doc.splitTextToSize(actionText, 150);
        doc.text(actionLines, timelineX + 8, yPosition + 1);
        
        // Detalhes adicionais (se houver fila)
        if (log.queue?.name) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(100, 100, 100);
          doc.text(`Fila: ${log.queue.name}`, timelineX + 8, yPosition + 1 + (actionLines.length * 4) + 2);
        }

        yPosition += Math.max(10, actionLines.length * 4 + 8);
      });

      // Rodapé
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(`Gerado por HelpChats - ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 105, 285, { align: 'center' });

      // Salvar PDF
      const fileName = `historico-ticket-${ticket.id}-${format(new Date(), 'yyyyMMdd-HHmmss')}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Erro ao exportar PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="xs"
      slotProps={{
        paper: {
          sx: { 
            minHeight: '60vh', 
            maxHeight: '80vh',
            width: '380px'
          }
        }
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h4">Histórico #{ticket?.id}</Typography>
          <IconButton size="small" onClick={onClose}>
            <IconX size={18} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {loading ? (
          <Stack sx={{ py: 4, alignItems: 'center' }}>
            <CircularProgress />
          </Stack>
        ) : logs.length === 0 ? (
          <Stack sx={{ py: 4, alignItems: 'center' }}>
            <Typography variant="body2" color="textSecondary">
              Nenhum histórico disponível
            </Typography>
          </Stack>
        ) : (
          <Timeline position="right" sx={{ my: 0, py: 0 }}>
            {logs.map((log, index) => (
              <TimelineItem key={log.id || index}>
                <TimelineOppositeContent color="textSecondary" sx={{ flex: 0.3, py: 0.5, px: 0.5 }}>
                  <Typography variant="caption" display="block" fontSize="0.65rem">
                    {format(new Date(log.createdAt), 'dd/MM/yy', { locale: ptBR })}
                  </Typography>
                  <Typography variant="caption" display="block" fontWeight={600} fontSize="0.7rem">
                    {format(new Date(log.createdAt), 'HH:mm', { locale: ptBR })}
                  </Typography>
                </TimelineOppositeContent>
                
                <TimelineSeparator>
                  <TimelineDot color={getActionColor(log.type)} variant="outlined" sx={{ my: 0.5, p: 0.5 }}>
                    {getActionIcon(log.type)}
                  </TimelineDot>
                  {index < logs.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
                
                <TimelineContent sx={{ py: 0.5, px: 1 }}>
                  <Typography variant="body2" fontWeight={600} fontSize="0.8rem">
                    {getActionLabel(log)}
                  </Typography>
                  {log.queue?.name && (
                    <Typography variant="caption" color="textSecondary" fontSize="0.65rem">
                      Fila: {log.queue.name}
                    </Typography>
                  )}
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 2, py: 1.5 }}>
        <Button onClick={onClose} size="small">Fechar</Button>
        {logs.length > 0 && (
          <Button 
            onClick={handleExportPdf} 
            variant="contained" 
            size="small"
            disabled={exportingPdf}
            startIcon={exportingPdf ? <CircularProgress size={14} /> : null}
          >
            {exportingPdf ? 'Exportando...' : 'Exportar PDF'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

TicketHistoryModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
