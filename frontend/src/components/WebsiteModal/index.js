import React, { useState, useEffect, useCallback } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  CircularProgress,
  Grid,
  Typography,
  Box,
  IconButton,
  InputAdornment,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@material-ui/core";
import {
  FileCopy,
  Refresh,
  Language,
  Colorize,
} from "@material-ui/icons";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import QueueSelect from "../QueueSelect";
import { getBackendUrl } from "../../config";
import ColorBoxModal from "../ColorBoxModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formControl: {
    width: "100%",
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  btnWrapper: {
    position: "relative",
  },
  apiKeyContainer: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === "dark" 
      ? "rgba(255, 255, 255, 0.05)" 
      : theme.palette.background.default,
    borderRadius: 10,
    marginTop: theme.spacing(2),
  },
  apiKeyField: {
    "& .MuiOutlinedInput-root": {
      fontFamily: "monospace",
      fontSize: "0.875rem",
    },
  },
  copyButton: {
    minWidth: "auto",
  },
  infoBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === "dark"
      ? "rgba(33, 150, 243, 0.1)"
      : theme.palette.info.light,
    borderRadius: 10,
    marginTop: theme.spacing(2),
    border: theme.palette.type === "dark" 
      ? "1px solid rgba(33, 150, 243, 0.3)" 
      : "none",
  },
}));

const WebsiteModal = ({ open, onClose, whatsAppId }) => {
  const classes = useStyles();
  const theme = useTheme();
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [whatsApp, setWhatsApp] = useState(null);
  const [apiKey, setApiKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [flows, setFlows] = useState([]);
  const [flowIdWelcome, setFlowIdWelcome] = useState(null);
  const [colorPickerModalOpen, setColorPickerModalOpen] = useState(false);

  useEffect(() => {
    if (open && whatsAppId) {
      fetchWhatsApp();
    } else if (open && !whatsAppId) {
      // Novo website - gerar API Key
      generateApiKey();
      setFlowIdWelcome(null);
    }
  }, [open, whatsAppId]);

  // Carregar lista de flows
  useEffect(() => {
    if (open) {
      (async () => {
        try {
          const { data } = await api.get("/flowbuilder");
          const flowsList = data.flows || [];
          setFlows(flowsList);
        } catch (err) {
          console.error("Erro ao carregar flows:", err);
        }
      })();
    }
  }, [open]);

  const fetchWhatsApp = async () => {
    try {
      const { data } = await api.get(`/whatsapp/${whatsAppId}`);
      setWhatsApp(data);
      setApiKey(data.token || "");
      // Carregar flowIdWelcome se existir
      if (data.flowIdWelcome) {
        setFlowIdWelcome(Number(data.flowIdWelcome));
      } else {
        setFlowIdWelcome(null);
      }
    } catch (err) {
      toastError(err);
    }
  };

  const generateApiKey = () => {
    const charset =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let key = "";
    for (let i = 0; i < 40; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      key += charset.charAt(randomIndex);
    }
    setApiKey(key);
  };

  const handleRefreshApiKey = () => {
    generateApiKey();
    setCopied(false);
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    toast.success("API Key copiada!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = useCallback(() => {
    setWhatsApp(null);
    setApiKey("");
    setCopied(false);
    setFlowIdWelcome(null);
    onClose();
  }, [onClose]);

  const handleSubmit = async (values) => {
    try {
      setIsSubmitting(true);

      // Garantir que flowIdWelcome seja enviado corretamente
      const flowIdWelcomeValue = (flowIdWelcome !== null && flowIdWelcome !== undefined) 
        ? Number(flowIdWelcome) 
        : null;

      const whatsappData = {
        name: values.name,
        channel: "website",
        token: apiKey,
        status: "CONNECTED",
        websiteUrl: values.websiteUrl || null,
        flowIdWelcome: flowIdWelcomeValue,
        tagColor: values.tagColor || null,
      };

      if (whatsAppId) {
        // Editar conexão existente
        await api.put(`/whatsapp/${whatsAppId}`, whatsappData);
        toast.success("Conexão website atualizada com sucesso!");
      } else {
        // Criar nova conexão
        const { data } = await api.post("/whatsapp", whatsappData);
        toast.success("Conexão website criada com sucesso!");
      }

      handleClose();
    } catch (err) {
      console.error(err);
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Nome é obrigatório"),
    websiteUrl: Yup.string().url("URL inválida"),
  });

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {whatsAppId ? "Editar Conexão Website" : "Nova Conexão Website"}
      </DialogTitle>
      <Formik
        initialValues={{
          name: whatsApp?.name || "",
          websiteUrl: whatsApp?.websiteUrl || "",
          tagColor: whatsApp?.tagColor || "",
        }}
        enableReinitialize
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
      >
        {({ values, errors, touched, setFieldValue }) => (
          <Form>
            <DialogContent dividers>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label="Nome da Conexão *"
                    name="name"
                    fullWidth
                    variant="outlined"
                    className={classes.textField}
                    error={touched.name && !!errors.name}
                    helperText={touched.name && errors.name}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label="URL do Website (opcional)"
                    name="websiteUrl"
                    fullWidth
                    variant="outlined"
                    className={classes.textField}
                    placeholder="https://meusite.com.br"
                    error={touched.websiteUrl && !!errors.websiteUrl}
                    helperText={
                      touched.websiteUrl && errors.websiteUrl
                        ? errors.websiteUrl
                        : "URL do site onde o widget será integrado"
                    }
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Language />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label="Cor da Tag"
                    name="tagColor"
                    fullWidth
                    variant="outlined"
                    className={classes.textField}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <div
                            style={{
                              backgroundColor: values.tagColor || "#5B9BD5",
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              border: "1px solid #ccc",
                            }}
                          ></div>
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            color="default"
                            onClick={() => setColorPickerModalOpen(!colorPickerModalOpen)}
                          >
                            <Colorize />
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    helperText="Cor da tag que aparece na lista de tickets"
                  />
                  {colorPickerModalOpen && (
                    <ColorBoxModal
                      open={colorPickerModalOpen}
                      currentColor={values.tagColor || ""}
                      onChange={(val) => {
                        setFieldValue("tagColor", `#${val.hex}`);
                      }}
                      handleClose={() => setColorPickerModalOpen(false)}
                    />
                  )}
                </Grid>

                {/* Seleção de Chatbot/FlowBuilder */}
                <Grid item xs={12}>
                  <Paper className={classes.apiKeyContainer}>
                    <Typography variant="subtitle2" style={{ marginBottom: 8, fontWeight: "bold" }}>
                      Chatbot (FlowBuilder)
                    </Typography>
                    <Typography variant="body2" color="textSecondary" style={{ marginBottom: 12, fontSize: "0.75rem" }}>
                      Selecione um fluxo para ser executado automaticamente quando o cliente enviar a primeira mensagem
                    </Typography>
                    <FormControl variant="outlined" fullWidth size="small">
                      <InputLabel>Fluxo de Boas-Vindas</InputLabel>
                      <Select
                        value={flowIdWelcome !== null && flowIdWelcome !== undefined ? String(flowIdWelcome) : ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          const selectedFlow = flows.find(f => String(f.id) === value);
                          if (value === "") {
                            setFlowIdWelcome(null);
                          } else if (selectedFlow) {
                            setFlowIdWelcome(Number(selectedFlow.id));
                          } else {
                            setFlowIdWelcome(value ? parseInt(value, 10) : null);
                          }
                        }}
                        label="Fluxo de Boas-Vindas"
                      >
                        <MenuItem value="">Desabilitado</MenuItem>
                        {flows.map((flow) => (
                          <MenuItem key={flow.id} value={String(flow.id)}>
                            {flow.name} {flow.active !== undefined && (flow.active ? '(Ativo)' : '(Desativado)')}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Paper className={classes.apiKeyContainer}>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1}
                    >
                      <Typography variant="subtitle2" fontWeight="bold">
                        API Key
                      </Typography>
                      <Box>
                        <IconButton
                          size="small"
                          onClick={handleRefreshApiKey}
                          className={classes.copyButton}
                          title="Gerar nova API Key"
                        >
                          <Refresh fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={handleCopyApiKey}
                          className={classes.copyButton}
                          title="Copiar API Key"
                          color={copied ? "primary" : "default"}
                        >
                          <FileCopy fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                    <TextField
                      fullWidth
                      value={apiKey}
                      variant="outlined"
                      className={classes.apiKeyField}
                      InputProps={{
                        readOnly: true,
                      }}
                      helperText="Use esta API Key para autenticar o widget no seu website"
                    />
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Paper className={classes.infoBox}>
                    <Typography variant="body2" component="div">
                      <strong>Como integrar o widget:</strong>
                      <ol style={{ marginTop: 8, paddingLeft: 20 }}>
                        <li>Copie a API Key acima</li>
                        <li>Adicione o código abaixo no seu website:</li>
                      </ol>
                      {!getBackendUrl() && (
                        <Box
                          style={{
                            backgroundColor: theme.palette.type === "dark" 
                              ? "rgba(255, 152, 0, 0.15)" 
                              : "#fff3cd",
                            border: theme.palette.type === "dark"
                              ? "1px solid rgba(255, 152, 0, 0.4)"
                              : "1px solid #ffc107",
                            padding: 12,
                            borderRadius: 4,
                            marginTop: 8,
                            marginBottom: 8,
                          }}
                        >
                          <Typography 
                            variant="body2" 
                            style={{ 
                              color: theme.palette.type === "dark" 
                                ? "rgba(255, 167, 38, 0.9)" 
                                : "#856404", 
                              fontSize: "0.75rem" 
                            }}
                          >
                            <strong>⚠️ Aviso:</strong> A variável REACT_APP_BACKEND_URL não está configurada. 
                            O widget usará a URL de origem do site ({window.location.origin}). 
                            Se o backend estiver em um domínio diferente, configure a variável de ambiente corretamente.
                          </Typography>
                        </Box>
                      )}
                      <Box
                        component="pre"
                        style={{
                          backgroundColor: theme.palette.type === "dark"
                            ? "rgba(0, 0, 0, 0.3)"
                            : "#f5f5f5",
                          color: theme.palette.text.primary,
                          padding: 12,
                          borderRadius: 4,
                          overflow: "auto",
                          fontSize: "0.75rem",
                          marginTop: 8,
                          border: theme.palette.type === "dark"
                            ? "1px solid rgba(255, 255, 255, 0.1)"
                            : "none",
                        }}
                      >
{`<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${window.location.origin}/widget/helpchats-widget.js';
    script.setAttribute('data-api-key', '${apiKey}');
    script.setAttribute('data-api-url', '${getBackendUrl() || window.location.origin}');
    document.head.appendChild(script);
  })();
</script>`}
                      </Box>
                      <Typography variant="body2" style={{ marginTop: 8, fontSize: "0.75rem" }}>
                        <strong>Nota:</strong> Cole este código antes do fechamento da tag &lt;/body&gt; do seu website.
                        {getBackendUrl() && (
                          <>
                            <br />
                            <strong>Backend URL configurada:</strong> {getBackendUrl()}
                          </>
                        )}
                      </Typography>
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleClose} color="secondary">
                Cancelar
              </Button>
              <div className={classes.btnWrapper}>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={isSubmitting}
                >
                  {whatsAppId ? "Salvar" : "Criar"}
                </Button>
                {isSubmitting && (
                  <CircularProgress
                    size={24}
                    className={classes.buttonProgress}
                  />
                )}
              </div>
            </DialogActions>
          </Form>
        )}
      </Formik>
    </Dialog>
  );
};

export default WebsiteModal;

