import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Typography,
  Box,
  Alert,
  Chip,
} from "@material-ui/core";
import { CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import useToast from "../../hooks/useToast";

const TemplateSelectorModal = ({ 
  open, 
  onClose, 
  whatsappId, 
  ticketId,
  onTemplateSelected 
}) => {
  const toast = useToast();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  useEffect(() => {
    if (open && whatsappId) {
      loadTemplates();
    }
  }, [open, whatsappId]);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/whatsapp/${whatsappId}/meta/templates`);
      // Filtrar apenas templates aprovados
      const approvedTemplates = (data || []).filter(t => t.status === "APPROVED");
      setTemplates(approvedTemplates);
    } catch (error) {
      toastError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = async () => {
    if (!selectedTemplate || !ticketId) return;

    setSending(true);
    try {
      await api.post(`/messages/${ticketId}/send-template`, {
        templateName: selectedTemplate.name,
        language: selectedTemplate.language || "pt_BR"
      });

      toast.success("Template enviado com sucesso!");
      onTemplateSelected && onTemplateSelected(selectedTemplate);
      handleClose();
    } catch (error) {
      toastError(error);
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setSelectedTemplate(null);
    onClose();
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "APPROVED":
        return <CheckCircle size={16} color="#4caf50" />;
      case "PENDING":
        return <Clock size={16} color="#ff9800" />;
      case "REJECTED":
        return <XCircle size={16} color="#f44336" />;
      default:
        return <AlertCircle size={16} color="#757575" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case "UTILITY":
        return "primary";
      case "MARKETING":
        return "secondary";
      case "AUTHENTICATION":
        return "default";
      default:
        return "default";
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Selecionar Template
      </DialogTitle>
      <DialogContent>
        <Alert severity="info" style={{ marginBottom: 16 }}>
          Esta mensagem precisa ser enviada via template porque está fora da janela de 24 horas.
        </Alert>

        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" p={3}>
            <CircularProgress />
            <Typography variant="body2" style={{ marginLeft: 16 }}>
              Carregando templates...
            </Typography>
          </Box>
        ) : templates.length === 0 ? (
          <Alert severity="warning">
            Nenhum template aprovado encontrado. Crie templates no Facebook Developer Console ou aguarde aprovação.
          </Alert>
        ) : (
          <List>
            {templates.map((template) => (
              <ListItem
                key={template.id || template.name}
                button
                selected={selectedTemplate?.name === template.name}
                onClick={() => setSelectedTemplate(template)}
                style={{
                  backgroundColor: selectedTemplate?.name === template.name 
                    ? 'rgba(25, 118, 210, 0.08)' 
                    : 'transparent',
                  borderRadius: 4,
                  marginBottom: 8,
                  border: selectedTemplate?.name === template.name 
                    ? '2px solid #1976d2' 
                    : '1px solid transparent'
                }}
              >
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="body1" style={{ fontWeight: "bold" }}>
                        {template.name}
                      </Typography>
                      {getStatusIcon(template.status)}
                    </Box>
                  }
                  secondary={
                    <Box mt={1}>
                      <Box display="flex" gap={1} flexWrap="wrap" mb={1}>
                        <Chip 
                          label={template.language || "pt_BR"} 
                          size="small" 
                          variant="outlined"
                        />
                        <Chip 
                          label={template.category || "N/A"} 
                          size="small" 
                          color={getCategoryColor(template.category)}
                        />
                      </Box>
                      {template.components && (
                        <Typography variant="caption" color="textSecondary">
                          {template.components.find(c => c.type === "BODY")?.text || "Sem preview disponível"}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          Cancelar
        </Button>
        <Button
          onClick={handleSelectTemplate}
          variant="contained"
          color="primary"
          disabled={!selectedTemplate || sending || templates.length === 0}
        >
          {sending ? <CircularProgress size={24} /> : "Enviar Template"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default TemplateSelectorModal;

