import React, { useState, useEffect, useContext } from "react";
import { useHistory } from "react-router-dom";
import { makeStyles } from "@material-ui/core/styles";
import {
  Button,
  CircularProgress,
  Grid,
  Paper,
  TextField,
  Typography,
  Box,
  Tabs,
  Tab,
  Divider,
  Chip,
  Card,
  CardContent,
  IconButton,
  useTheme,
  useMediaQuery,
} from "@material-ui/core";
import {
  FileCopy as FileCopyIcon,
  Send as SendIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
} from "@material-ui/icons";
import { Field, Form, Formik } from "formik";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";
import SyntaxHighlighter from "react-syntax-highlighter";
import {
  docco,
  atomOneDark,
} from "react-syntax-highlighter/dist/esm/styles/hljs";

import axios from "axios";
import { getBackendUrl } from "../../config";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import MainContainer from "../../components/MainContainer";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    padding: theme.spacing(2),
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1),
    },
  },
  titleContainer: {
    margin: theme.spacing(1, 0),
  },
  instructionsBox: {
    borderRadius: "10px",
    backgroundColor: theme.palette.background.default,
    padding: theme.spacing(2),
    marginBottom: theme.spacing(3),
    boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
    "&:hover": {
      boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
    },
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1.5),
    },
  },
  accordion: {
    marginBottom: theme.spacing(2),
    border: "none",
    boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
    "&:before": {
      display: "none",
    },
    borderRadius: "10px !important",
    overflow: "hidden",
  },
  accordionSummary: {
    border: "none",
    borderRadius: "10px",
    backgroundColor: theme.palette.background.default,
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255,255,255,0.05)"
          : "rgba(0,0,0,0.02)",
    },
  },
  accordionDetails: {
    padding: theme.spacing(3),
    flexDirection: "column",
  },
  formContainer: {
    width: "100%",
  },
  textField: {
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  submitButton: {
    borderRadius: "10px",
    position: "relative",
    padding: theme.spacing(1, 3),
    textTransform: "none",
    fontWeight: 600,
  },
  button: {
    borderRadius: "10px",
    padding: theme.spacing(1, 3),
    textTransform: "none",
    fontWeight: 600,
  },
  buttonProgress: {
    color: theme.palette.primary.main,
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  textAccordion: {
    color: theme.palette.primary.main,
    fontWeight: 600,
  },
  subtitle: {
    marginBottom: theme.spacing(2),
  },
  codeBlock: {
    borderRadius: "8px",
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
    position: "relative",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.8rem",
    },
  },
  copyButton: {
    position: "absolute",
    top: theme.spacing(1),
    right: theme.spacing(1),
    zIndex: 2,
    padding: 6,
    minWidth: 32,
    height: 32,
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.1)"
        : "rgba(0,0,0,0.05)",
    color:
      theme.palette.type === "dark"
        ? theme.palette.grey[400]
        : theme.palette.grey[700],
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255,255,255,0.2)"
          : "rgba(0,0,0,0.1)",
    },
  },
  tabsContainer: {
    marginBottom: theme.spacing(3),
    [theme.breakpoints.down("sm")]: {
      marginBottom: theme.spacing(2),
    },
  },
  tab: {
    minWidth: "auto",
    padding: theme.spacing(1),
    textTransform: "none",
    fontWeight: 600,
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.875rem",
    },
  },
  chip: {
    margin: theme.spacing(0.5),
    fontWeight: 500,
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.75rem",
    },
  },
  methodChip: {
    backgroundColor: theme.palette.success.main,
    color: "#fff",
    fontWeight: 600,
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.75rem",
    },
  },
  endpointBox: {
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.03)",
    padding: theme.spacing(2),
    borderRadius: "8px",
    marginBottom: theme.spacing(2),
    display: "flex",
    alignItems: "center",
    position: "relative",
    overflowX: "auto",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1.5),
      flexDirection: "column",
      alignItems: "flex-start",
      gap: theme.spacing(1),
    },
  },
  endpointText: {
    fontFamily: "'Roboto Mono', monospace",
    fontSize: "0.9rem",
    flex: 1,
    marginRight: theme.spacing(2),
    wordBreak: "break-all",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.8rem",
      marginRight: 0,
      width: "100%",
    },
  },
  infoCard: {
    marginBottom: theme.spacing(2),
    borderRadius: "10px",
    boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
    backgroundColor:
      theme.palette.type === "dark" ? "rgba(255,255,255,0.05)" : "#f0f7ff",
    [theme.breakpoints.down("sm")]: {
      marginBottom: theme.spacing(1.5),
    },
  },
  infoCardContent: {
    padding: theme.spacing(2),
  },
  infoMessage: {
    display: "flex",
    alignItems: "flex-start",
    gap: theme.spacing(1.5),
    "& strong": {
      color: theme.palette.primary.main,
      fontWeight: 600,
    },
    [theme.breakpoints.down("sm")]: {
      gap: theme.spacing(1),
    },
  },
  infoIcon: {
    marginTop: 3,
    color: theme.palette.info.main,
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    lineHeight: 1.6,
  },
  divider: {
    margin: theme.spacing(3, 0),
  },
  successIcon: {
    color: theme.palette.success.main,
  },
  fileInput: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: "10px",
    textAlign: "center",
    cursor: "pointer",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1.5),
    },
  },
  parameterTable: {
    width: "100%",
    borderCollapse: "collapse",
    marginBottom: theme.spacing(2),
    "& th, & td": {
      padding: theme.spacing(1, 2),
      textAlign: "left",
      borderBottom: `1px solid ${theme.palette.divider}`,
      [theme.breakpoints.down("sm")]: {
        padding: theme.spacing(0.75, 1),
        fontSize: "0.875rem",
      },
    },
    "& th": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255,255,255,0.05)"
          : "rgba(0,0,0,0.02)",
      fontWeight: 600,
    },
    [theme.breakpoints.down("xs")]: {
      display: "block",
      overflowX: "auto",
      whiteSpace: "nowrap",
    },
  },
}));

const MessagesAPI = () => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [formMessageTextData] = useState({
    token: "",
    number: "",
    body: "",
    userId: "",
    queueId: "",
  });
  const [formMessageMediaData] = useState({
    token: "",
    number: "",
    medias: "",
    body: "",
    userId: "",
    queueId: "",
  });
  const [file, setFile] = useState({});
  const [tabValue, setTabValue] = useState(0);
  const [copiedText, setCopiedText] = useState("");
  const { user } = useContext(AuthContext);

  const { getPlanCompany } = usePlans();

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const planConfigs = await getPlanCompany(undefined, companyId);
      if (!planConfigs.plan.useExternalApi) {
        toast.error(
          "Esta empresa não possui permissão para acessar essa página! Estamos lhe redirecionando."
        );
        setTimeout(() => {
          history.push(`/`);
        }, 1000);
      }
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getEndpoint = () => {
    return getBackendUrl() + "/api/messages/send";
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    toast.success(`${label} copiado para a área de transferência!`);
    setTimeout(() => setCopiedText(""), 2000);
  };

  const handleSendTextMessage = async (values) => {
    const { number, body, userId, queueId } = values;
    const data = { number, body, userId, queueId };
    try {
      await axios.request({
        url: getEndpoint(),
        method: "POST",
        data,
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${values.token}`,
        },
      });
      toast.success("Mensagem enviada com sucesso");
    } catch (err) {
      toastError(err);
    }
  };

  const handleSendMediaMessage = async (values) => {
    try {
      const firstFile = file[0];
      const data = new FormData();
      data.append("number", values.number);
      data.append("body", values.body ? values.body : firstFile.name);
      data.append("userId", values.userId);
      data.append("queueId", values.queueId);
      data.append("medias", firstFile);
      await axios.request({
        url: getEndpoint(),
        method: "POST",
        data,
        headers: {
          "Content-type": "multipart/form-data",
          Authorization: `Bearer ${values.token}`,
        },
      });
      toast.success("Mensagem enviada com sucesso");
    } catch (err) {
      toastError(err);
    }
  };

  const textMessageCodeExample = `// Exemplo em JavaScript
const axios = require('axios');

const sendTextMessage = async () => {
  try {
    const response = await axios.post(
      '${getEndpoint()}',
      {
        number: '558599999999',
        body: 'Sua mensagem aqui',
        userId: '', // Opcional
        queueId: '', // Opcional
        sendSignature: false, // Opcional
        closeTicket: false // Opcional
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer SEU_TOKEN_AQUI'
        }
      }
    );
    console.log('Mensagem enviada:', response.data);
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error);
  }
};

sendTextMessage();`;

  const mediaMessageCodeExample = `// Exemplo em JavaScript
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const sendMediaMessage = async () => {
  try {
    const formData = new FormData();
    formData.append('number', '558599999999');
    formData.append('body', 'Legenda da mídia');
    formData.append('medias', fs.createReadStream('./caminho/do/arquivo.jpg'));
    formData.append('userId', ''); // Opcional
    formData.append('queueId', ''); // Opcional
    formData.append('sendSignature', false); // Opcional
    formData.append('closeTicket', false); // Opcional

    const response = await axios.post(
      '${getEndpoint()}',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': 'Bearer SEU_TOKEN_AQUI'
        }
      }
    );
    console.log('Mensagem com mídia enviada:', response.data);
  } catch (error) {
    console.error('Erro ao enviar mensagem com mídia:', error);
  }
};

sendMediaMessage();`;

  const renderFormMessageText = () => {
    return (
      <Formik
        initialValues={formMessageTextData}
        enableReinitialize={true}
        onSubmit={(values, actions) => {
          setTimeout(async () => {
            await handleSendTextMessage(values);
            actions.setSubmitting(false);
            actions.resetForm();
          }, 400);
        }}
      >
        {({ isSubmitting }) => (
          <Form className={classes.formContainer}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.token")}
                  name="token"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  required
                  helperText="Token cadastrado na conexão"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.number")}
                  name="number"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  required
                  helperText="Ex: 558599999999"
                />
              </Grid>
              <Grid item xs={12}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.body")}
                  name="body"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  multiline
                  rows={4}
                  size="small"
                  className={classes.textField}
                  required
                  helperText="Conteúdo da mensagem"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.userId")}
                  name="userId"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  helperText="ID do usuário (opcional)"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.queueId")}
                  name="queueId"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  helperText="ID da fila (opcional)"
                />
              </Grid>
              <Grid item xs={12}>
                <Button
                  type="submit"
                  color="primary"
                  variant="contained"
                  className={classes.submitButton}
                  disabled={isSubmitting}
                  startIcon={<SendIcon />}
                >
                  {isSubmitting ? (
                    <CircularProgress
                      size={24}
                      className={classes.buttonProgress}
                    />
                  ) : (
                    "Enviar Mensagem"
                  )}
                </Button>
              </Grid>
            </Grid>
          </Form>
        )}
      </Formik>
    );
  };

  const renderFormMessageMedia = () => {
    return (
      <Formik
        initialValues={formMessageMediaData}
        enableReinitialize={true}
        onSubmit={(values, actions) => {
          setTimeout(async () => {
            await handleSendMediaMessage(values);
            actions.setSubmitting(false);
            actions.resetForm();
            document.getElementById("medias").files = null;
            document.getElementById("medias").value = null;
          }, 400);
        }}
      >
        {({ isSubmitting }) => (
          <Form className={classes.formContainer}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.mediaMessage.token")}
                  name="token"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  required
                  helperText="Token cadastrado na conexão"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.mediaMessage.number")}
                  name="number"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  required
                  helperText="Ex: 558599999999"
                />
              </Grid>
              <Grid item xs={12}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.body")}
                  name="body"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  multiline
                  rows={2}
                  size="small"
                  className={classes.textField}
                  helperText="Legenda da mídia (opcional)"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.userId")}
                  name="userId"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  helperText="ID do usuário (opcional)"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Field
                  as={TextField}
                  label={i18n.t("messagesAPI.textMessage.queueId")}
                  name="queueId"
                  variant="outlined"
                  margin="dense"
                  fullWidth
                  size="small"
                  className={classes.textField}
                  helperText="ID da fila (opcional)"
                />
              </Grid>
              <Grid item xs={12}>
                <input
                  type="file"
                  name="medias"
                  id="medias"
                  required
                  onChange={(e) => setFile(e.target.files)}
                  style={{ display: "none" }}
                />
                <Button
                  variant="outlined"
                  color="primary"
                  className={classes.button}
                  onClick={() => document.getElementById("medias").click()}
                >
                  Escolher Arquivo
                </Button>
                {file[0] && (
                  <Typography variant="body2" style={{ marginTop: 8 }}>
                    Arquivo selecionado: {file[0].name}
                  </Typography>
                )}
              </Grid>
              <Grid item xs={12}>
                <Button
                  type="submit"
                  color="primary"
                  variant="contained"
                  className={classes.submitButton}
                  disabled={isSubmitting}
                  startIcon={<SendIcon />}
                >
                  {isSubmitting ? (
                    <CircularProgress
                      size={24}
                      className={classes.buttonProgress}
                    />
                  ) : (
                    "Enviar Mídia"
                  )}
                </Button>
              </Grid>
            </Grid>
          </Form>
        )}
      </Formik>
    );
  };

  return (
    <MainContainer>
      <MainHeader>
        <div className={classes.titleContainer}>
          <Title>{i18n.t("API de Mensagens")}</Title>
        </div>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        <Box className={classes.instructionsBox}>
          <Typography variant="h5" gutterBottom>
            {i18n.t("messagesAPI.API.title")}
          </Typography>

          <Card className={classes.infoCard}>
            <CardContent className={classes.infoCardContent}>
              <Typography
                variant="body1"
                component="div"
                className={classes.infoMessage}
              >
                <InfoIcon className={classes.infoIcon} />
                <div className={classes.infoText}>
                  Antes de enviar mensagens, é necessário cadastrar um token na
                  conexão que enviará as mensagens. Para isso, acesse o menu{" "}
                  <strong>Conexões</strong>, clique em editar na conexão
                  desejada e insira um token no campo apropriado.
                </div>
              </Typography>
            </CardContent>
          </Card>

          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant={isMobile ? "fullWidth" : "standard"}
            className={classes.tabsContainer}
          >
            <Tab label="Visão Geral" className={classes.tab} />
            <Tab label="Mensagens de Texto" className={classes.tab} />
            <Tab label="Mensagens com Mídia" className={classes.tab} />
          </Tabs>

          {tabValue === 0 && (
            <Box>
              <Typography variant="h6" color="primary" gutterBottom>
                Métodos Disponíveis
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card className={classes.infoCard}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        1. Mensagens de Texto
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Envie mensagens de texto simples para seus contatos.
                      </Typography>
                      <Box mt={2}>
                        <Chip
                          label="POST"
                          className={classes.methodChip}
                          size="small"
                        />
                        <Chip
                          label="application/json"
                          className={classes.chip}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Card className={classes.infoCard}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        2. Mensagens com Mídia
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Envie imagens, documentos, áudios e vídeos para seus
                        contatos.
                      </Typography>
                      <Box mt={2}>
                        <Chip
                          label="POST"
                          className={classes.methodChip}
                          size="small"
                        />
                        <Chip
                          label="multipart/form-data"
                          className={classes.chip}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              <Divider className={classes.divider} />

              <Typography variant="h6" color="primary" gutterBottom>
                Instruções Importantes
              </Typography>

              <Typography variant="body1" component="div" paragraph>
                <strong>Formato do número:</strong> O número para envio não deve
                ter máscara ou caracteres especiais e deve ser composto por:
              </Typography>

              <table className={classes.parameterTable}>
                <thead>
                  <tr>
                    <th>Componente</th>
                    <th>Descrição</th>
                    <th>Exemplo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Código do País</td>
                    <td>Código internacional do país (DDI)</td>
                    <td>55 (Brasil)</td>
                  </tr>
                  <tr>
                    <td>DDD</td>
                    <td>Código de área regional</td>
                    <td>85</td>
                  </tr>
                  <tr>
                    <td>Número</td>
                    <td>Número do telefone</td>
                    <td>99999999</td>
                  </tr>
                </tbody>
              </table>

              <Typography variant="body1" paragraph>
                <strong>Exemplo completo:</strong> 558599999999
              </Typography>

              <Box className={classes.endpointBox}>
                <Typography variant="body1" className={classes.endpointText}>
                  <strong>Endpoint:</strong> {getEndpoint()}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => copyToClipboard(getEndpoint(), "Endpoint")}
                  className={classes.copyButton}
                >
                  {copiedText === "Endpoint" ? (
                    <CheckCircleIcon
                      className={classes.successIcon}
                      fontSize="small"
                    />
                  ) : (
                    <FileCopyIcon fontSize="small" />
                  )}
                </IconButton>
              </Box>
            </Box>
          )}

          {tabValue === 1 && (
            <Box>
              <Typography variant="h6" color="primary" gutterBottom>
                Mensagens de Texto
              </Typography>

              <Typography variant="body1" paragraph>
                Envie mensagens de texto simples para seus contatos através da
                API.
              </Typography>

              <Box className={classes.endpointBox}>
                <Typography variant="body1" className={classes.endpointText}>
                  <strong>Endpoint:</strong> {getEndpoint()}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => copyToClipboard(getEndpoint(), "Endpoint")}
                  className={classes.copyButton}
                >
                  {copiedText === "Endpoint" ? (
                    <CheckCircleIcon
                      className={classes.successIcon}
                      fontSize="small"
                    />
                  ) : (
                    <FileCopyIcon fontSize="small" />
                  )}
                </IconButton>
              </Box>

              <Typography variant="body1" gutterBottom>
                <strong>Método:</strong> POST
              </Typography>

              <Typography variant="body1" gutterBottom>
                <strong>Headers:</strong>
              </Typography>

              <table className={classes.parameterTable}>
                <thead>
                  <tr>
                    <th>Header</th>
                    <th>Valor</th>
                    <th>Descrição</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Content-Type</td>
                    <td>application/json</td>
                    <td>Tipo de conteúdo da requisição</td>
                  </tr>
                  <tr>
                    <td>Authorization</td>
                    <td>Bearer {"{token}"}</td>
                    <td>Token de autenticação cadastrado na conexão</td>
                  </tr>
                </tbody>
              </table>

              <Typography variant="body1" gutterBottom>
                <strong>Parâmetros do Body (JSON):</strong>
              </Typography>

              <table className={classes.parameterTable}>
                <thead>
                  <tr>
                    <th>Parâmetro</th>
                    <th>Tipo</th>
                    <th>Obrigatório</th>
                    <th>Descrição</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>number</td>
                    <td>string</td>
                    <td>Sim</td>
                    <td>
                      Número do destinatário no formato DDI+DDD+NÚMERO (ex:
                      558599999999)
                    </td>
                  </tr>
                  <tr>
                    <td>body</td>
                    <td>string</td>
                    <td>Sim</td>
                    <td>Conteúdo da mensagem</td>
                  </tr>
                  <tr>
                    <td>userId</td>
                    <td>string</td>
                    <td>Não</td>
                    <td>ID do usuário/atendente</td>
                  </tr>
                  <tr>
                    <td>queueId</td>
                    <td>string</td>
                    <td>Não</td>
                    <td>ID da fila</td>
                  </tr>
                  <tr>
                    <td>sendSignature</td>
                    <td>boolean</td>
                    <td>Não</td>
                    <td>Assinar mensagem (true/false)</td>
                  </tr>
                  <tr>
                    <td>closeTicket</td>
                    <td>boolean</td>
                    <td>Não</td>
                    <td>Encerrar o ticket (true/false)</td>
                  </tr>
                </tbody>
              </table>

              <Typography variant="h6" gutterBottom style={{ marginTop: 24 }}>
                Exemplo de Código
              </Typography>

              <div className={classes.codeBlock}>
                <IconButton
                  size="small"
                  onClick={() =>
                    copyToClipboard(textMessageCodeExample, "Código de exemplo")
                  }
                  className={classes.copyButton}
                >
                  {copiedText === "Código de exemplo" ? (
                    <CheckCircleIcon
                      className={classes.successIcon}
                      fontSize="small"
                    />
                  ) : (
                    <FileCopyIcon fontSize="small" />
                  )}
                </IconButton>
                <SyntaxHighlighter
                  language="javascript"
                  style={theme.palette.type === "dark" ? atomOneDark : docco}
                  showLineNumbers
                  customStyle={{
                    backgroundColor:
                      theme.palette.type === "dark" ? "#1E1E1E" : "#f5f5f5",
                    borderRadius: "8px",
                    padding: "16px",
                    paddingTop: "40px",
                  }}
                >
                  {textMessageCodeExample}
                </SyntaxHighlighter>
              </div>

              <Divider className={classes.divider} />

              <Typography variant="h6" gutterBottom>
                Teste de Envio
              </Typography>

              {renderFormMessageText()}
            </Box>
          )}

          {tabValue === 2 && (
            <Box>
              <Typography variant="h6" color="primary" gutterBottom>
                Mensagens com Mídia
              </Typography>

              <Typography variant="body1" paragraph>
                Envie imagens, documentos, áudios e vídeos para seus contatos
                através da API.
              </Typography>

              <Box className={classes.endpointBox}>
                <Typography variant="body1" className={classes.endpointText}>
                  <strong>Endpoint:</strong> {getEndpoint()}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => copyToClipboard(getEndpoint(), "Endpoint")}
                  className={classes.copyButton}
                >
                  {copiedText === "Endpoint" ? (
                    <CheckCircleIcon
                      className={classes.successIcon}
                      fontSize="small"
                    />
                  ) : (
                    <FileCopyIcon fontSize="small" />
                  )}
                </IconButton>
              </Box>

              <Typography variant="h6" gutterBottom style={{ marginTop: 24 }}>
                Exemplo de Código
              </Typography>

              <div className={classes.codeBlock}>
                <IconButton
                  size="small"
                  onClick={() =>
                    copyToClipboard(
                      mediaMessageCodeExample,
                      "Código de exemplo mídia"
                    )
                  }
                  className={classes.copyButton}
                >
                  {copiedText === "Código de exemplo mídia" ? (
                    <CheckCircleIcon
                      className={classes.successIcon}
                      fontSize="small"
                    />
                  ) : (
                    <FileCopyIcon fontSize="small" />
                  )}
                </IconButton>
                <SyntaxHighlighter
                  language="javascript"
                  style={theme.palette.type === "dark" ? atomOneDark : docco}
                  showLineNumbers
                  customStyle={{
                    backgroundColor:
                      theme.palette.type === "dark" ? "#1E1E1E" : "#f5f5f5",
                    borderRadius: "8px",
                    padding: "16px",
                    paddingTop: "40px",
                  }}
                >
                  {mediaMessageCodeExample}
                </SyntaxHighlighter>
              </div>

              <Divider className={classes.divider} />

              <Typography variant="h6" gutterBottom>
                Teste de Envio
              </Typography>

              {renderFormMessageMedia()}
            </Box>
          )}
        </Box>
      </Paper>
    </MainContainer>
  );
};

export default MessagesAPI;
