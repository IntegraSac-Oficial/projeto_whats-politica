import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Portal,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { ExpandMore as ExpandMoreIcon } from "@material-ui/icons";
import { Plus, X } from "lucide-react";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import useToast from "../../hooks/useToast";

const CreateTemplateModal = ({ 
  open, 
  onClose, 
  whatsappId,
  onTemplateCreated 
}) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  
  // Debug
  React.useEffect(() => {
    console.log("🔵 CreateTemplateModal - open:", open, "whatsappId:", whatsappId);
  }, [open, whatsappId]);
  const [formData, setFormData] = useState({
    name: "",
    language: "pt_BR",
    category: "UTILITY",
    components: {
      header: { enabled: false, type: "TEXT", text: "" },
      body: { enabled: true, text: "" },
      footer: { enabled: false, text: "" },
      buttons: { enabled: false, buttons: [] }
    }
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleComponentChange = (component, field, value) => {
    setFormData(prev => ({
      ...prev,
      components: {
        ...prev.components,
        [component]: {
          ...prev.components[component],
          [field]: value
        }
      }
    }));
  };

  const handleAddButton = () => {
    const newButton = { type: "QUICK_REPLY", text: "", id: Date.now().toString() };
    setFormData(prev => ({
      ...prev,
      components: {
        ...prev.components,
        buttons: {
          ...prev.components.buttons,
          buttons: [...(prev.components.buttons.buttons || []), newButton]
        }
      }
    }));
  };

  const handleRemoveButton = (buttonId) => {
    setFormData(prev => ({
      ...prev,
      components: {
        ...prev.components,
        buttons: {
          ...prev.components.buttons,
          buttons: prev.components.buttons.buttons.filter(b => b.id !== buttonId)
        }
      }
    }));
  };

  const handleButtonChange = (buttonId, field, value) => {
    setFormData(prev => ({
      ...prev,
      components: {
        ...prev.components,
        buttons: {
          ...prev.components.buttons,
          buttons: prev.components.buttons.buttons.map(b => 
            b.id === buttonId ? { ...b, [field]: value } : b
          )
        }
      }
    }));
  };

  const buildComponents = () => {
    const components = [];

    // Header
    if (formData.components.header.enabled && formData.components.header.text) {
      components.push({
        type: "HEADER",
        format: formData.components.header.type,
        text: formData.components.header.text
      });
    }

    // Body (obrigatório)
    if (formData.components.body.text) {
      components.push({
        type: "BODY",
        text: formData.components.body.text
      });
    }

    // Footer
    if (formData.components.footer.enabled && formData.components.footer.text) {
      components.push({
        type: "FOOTER",
        text: formData.components.footer.text
      });
    }

    // Buttons
    if (formData.components.buttons.enabled && formData.components.buttons.buttons.length > 0) {
      const buttons = formData.components.buttons.buttons
        .filter(b => b.text)
        .map((b, index) => {
          // Meta API espera estrutura específica para botões
          if (b.type === "QUICK_REPLY" || !b.type) {
            return {
              type: "QUICK_REPLY",
              text: b.text
            };
          } else if (b.type === "URL") {
            return {
              type: "URL",
              text: b.text,
              url: b.url || ""
            };
          } else {
            return {
              type: "QUICK_REPLY",
              text: b.text
            };
          }
        });

      if (buttons.length > 0) {
        components.push({
          type: "BUTTONS",
          buttons: buttons
        });
      }
    }

    return components;
  };

  const handleSubmit = async () => {
    // Validações
    if (!formData.name.trim()) {
      toast.error("Nome do template é obrigatório");
      return;
    }

    if (!formData.components.body.text.trim()) {
      toast.error("Corpo da mensagem (Body) é obrigatório");
      return;
    }

    // Validar nome (sem espaços, apenas letras, números e underscore)
    if (!/^[a-zA-Z0-9_]+$/.test(formData.name)) {
      toast.error("Nome do template deve conter apenas letras, números e underscore (sem espaços)");
      return;
    }

    // Validar variáveis no body
    const bodyText = formData.components.body.text;
    const variableRegex = /\{\{(\d+)\}\}/g;
    const variables = bodyText.match(variableRegex) || [];
    
    if (variables.length > 0) {
      // Verificar se as variáveis são sequenciais (1, 2, 3...)
      const numbers = variables.map(v => parseInt(v.match(/\d+/)[0])).sort((a, b) => a - b);
      for (let i = 0; i < numbers.length; i++) {
        if (numbers[i] !== i + 1) {
          toast.error(`Variáveis devem ser sequenciais ({{1}}, {{2}}, {{3}}...). Encontrado: {{${numbers[i]}}}`);
          return;
        }
      }

      // Verificar se não começa ou termina com variável
      const trimmedBody = bodyText.trim();
      if (trimmedBody.startsWith("{{") || trimmedBody.endsWith("}}")) {
        toast.error("O texto não pode começar ou terminar com variável. Adicione texto antes e depois.");
        return;
      }

      // Verificar se não tem duas variáveis seguidas
      if (bodyText.includes("}}{{") || bodyText.includes("}} {{")) {
        toast.error("Não pode ter duas variáveis seguidas. Adicione texto entre elas.");
        return;
      }
    }

    // Validar footer (máximo 60 caracteres)
    if (formData.components.footer.enabled && formData.components.footer.text) {
      if (formData.components.footer.text.length > 60) {
        toast.error("Footer deve ter no máximo 60 caracteres");
        return;
      }
    }

    // Validar botões (máximo 3)
    if (formData.components.buttons.enabled) {
      if (formData.components.buttons.buttons.length > 3) {
        toast.error("Máximo de 3 botões permitidos");
        return;
      }

      // Validar texto dos botões (máximo 20 caracteres)
      for (let i = 0; i < formData.components.buttons.buttons.length; i++) {
        const button = formData.components.buttons.buttons[i];
        if (!button.text || button.text.trim().length === 0) {
          toast.error(`Botão ${i + 1}: texto é obrigatório`);
          return;
        }
        if (button.text.length > 20) {
          toast.error(`Botão ${i + 1}: texto deve ter no máximo 20 caracteres`);
          return;
        }
      }
    }

    setLoading(true);
    try {
      const components = buildComponents();
      
      // Converter nome para minúsculas (requisito da Meta API)
      const templateName = formData.name.toLowerCase().trim();
      
      const payload = {
        name: templateName,
        language: formData.language,
        category: formData.category,
        components
      };

      await api.post(`/whatsapp/${whatsappId}/meta/templates`, payload);
      
      toast.success("Template criado com sucesso! Aguarde aprovação da Meta.");
      onTemplateCreated && onTemplateCreated();
      handleClose();
    } catch (error) {
      toastError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: "",
      language: "pt_BR",
      category: "UTILITY",
      components: {
        header: { enabled: false, type: "TEXT", text: "" },
        body: { enabled: true, text: "" },
        footer: { enabled: false, text: "" },
        buttons: { enabled: false, buttons: [] }
      }
    });
    onClose();
  };

  console.log("🔵 CreateTemplateModal render - open:", open, "whatsappId:", whatsappId);

  // Se não estiver aberto, não renderizar nada
  if (!open) {
    return null;
  }

  return (
    <Portal>
      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth="md" 
        fullWidth
        style={{ zIndex: 1400 }}
      >
      <DialogTitle>
        Criar Template Meta API
      </DialogTitle>
      <DialogContent>
        <Alert severity="info" style={{ marginBottom: 16 }}>
          Templates precisam ser aprovados pela Meta antes de poderem ser usados. O processo pode levar algumas horas ou dias.
        </Alert>

        <Box display="flex" flexDirection="column" gap={2}>
          {/* Nome */}
          <TextField
            label="Nome do Template"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            fullWidth
            required
            helperText="Apenas letras, números e underscore (sem espaços). Ex: hello_world"
            placeholder="hello_world"
          />

          {/* Idioma */}
          <FormControl fullWidth>
            <InputLabel>Idioma</InputLabel>
            <Select
              value={formData.language}
              onChange={(e) => handleChange("language", e.target.value)}
            >
              <MenuItem value="pt_BR">Português (Brasil)</MenuItem>
              <MenuItem value="en_US">English (US)</MenuItem>
              <MenuItem value="es_ES">Español</MenuItem>
            </Select>
          </FormControl>

          {/* Categoria */}
          <FormControl fullWidth>
            <InputLabel>Categoria</InputLabel>
            <Select
              value={formData.category}
              onChange={(e) => handleChange("category", e.target.value)}
            >
              <MenuItem value="UTILITY">UTILITY (Mais fácil de aprovar)</MenuItem>
              <MenuItem value="MARKETING">MARKETING (Requer mais aprovações)</MenuItem>
              <MenuItem value="AUTHENTICATION">AUTHENTICATION</MenuItem>
            </Select>
          </FormControl>

          {/* Header */}
          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography>Header (Opcional)</Typography>
                <input
                  type="checkbox"
                  checked={formData.components.header.enabled}
                  onChange={(e) => handleComponentChange("header", "enabled", e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                {formData.components.header.enabled && (
                  <TextField
                    label="Texto do Header"
                    value={formData.components.header.text}
                    onChange={(e) => handleComponentChange("header", "text", e.target.value)}
                    fullWidth
                    multiline
                    rows={2}
                  />
                )}
              </Box>
            </AccordionDetails>
          </Accordion>

          {/* Body (obrigatório) */}
          <Box>
            <Typography variant="subtitle2" style={{ marginBottom: 8, fontWeight: "bold" }}>
              Body (Obrigatório) *
            </Typography>
            <TextField
              label="Texto do Body"
              value={formData.components.body.text}
              onChange={(e) => handleComponentChange("body", "text", e.target.value)}
              fullWidth
              multiline
              rows={4}
              required
              helperText="Use {{1}}, {{2}}, etc. para variáveis. Ex: Olá {{1}}, seu pedido #{{2}} foi confirmado!"
              placeholder="Olá {{1}}, bem-vindo ao nosso sistema!"
              variant="outlined"
            />
          </Box>

          {/* Footer */}
          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography>Footer (Opcional)</Typography>
                <input
                  type="checkbox"
                  checked={formData.components.footer.enabled}
                  onChange={(e) => handleComponentChange("footer", "enabled", e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                {formData.components.footer.enabled && (
                  <TextField
                    label="Texto do Footer"
                    value={formData.components.footer.text}
                    onChange={(e) => handleComponentChange("footer", "text", e.target.value)}
                    fullWidth
                    helperText="Máximo 60 caracteres"
                    inputProps={{ maxLength: 60 }}
                  />
                )}
              </Box>
            </AccordionDetails>
          </Accordion>

          {/* Buttons */}
          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography>Botões (Opcional - Máx. 3)</Typography>
                <input
                  type="checkbox"
                  checked={formData.components.buttons.enabled}
                  onChange={(e) => handleComponentChange("buttons", "enabled", e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                {formData.components.buttons.enabled && (
                  <Box>
                    {formData.components.buttons.buttons.map((button, index) => (
                      <Box key={button.id} display="flex" gap={1} mb={1}>
                        <TextField
                          label={`Botão ${index + 1}`}
                          value={button.text}
                          onChange={(e) => handleButtonChange(button.id, "text", e.target.value)}
                          fullWidth
                          size="small"
                          helperText="Máximo 20 caracteres"
                          inputProps={{ maxLength: 20 }}
                        />
                        <IconButton
                          onClick={() => handleRemoveButton(button.id)}
                          size="small"
                        >
                          <X size={16} />
                        </IconButton>
                      </Box>
                    ))}
                    {formData.components.buttons.buttons.length < 3 && (
                      <Button
                        startIcon={<Plus size={16} />}
                        onClick={handleAddButton}
                        size="small"
                        variant="outlined"
                      >
                        Adicionar Botão
                      </Button>
                    )}
                  </Box>
                )}
              </Box>
            </AccordionDetails>
          </Accordion>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          Cancelar
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          color="primary"
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} /> : "Criar Template"}
        </Button>
      </DialogActions>
    </Dialog>
    </Portal>
  );
};

export default CreateTemplateModal;

