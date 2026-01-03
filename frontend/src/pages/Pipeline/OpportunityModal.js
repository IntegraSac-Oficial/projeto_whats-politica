import React, { useState, useEffect, Fragment, useContext } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { AuthContext } from "../../context/Auth/AuthContext";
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
  IconButton,
  Box,
  Typography,
  CircularProgress,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Chip,
  Divider,
  Link,
} from "@material-ui/core";
import Autocomplete from "@material-ui/lab/Autocomplete";
import CloseIcon from "@material-ui/icons/Close";
import HistoryIcon from "@material-ui/icons/History";
import ShoppingCartIcon from "@material-ui/icons/ShoppingCart";
import LocalOfferIcon from "@material-ui/icons/LocalOffer";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { format, parseISO } from "date-fns";
import { useHistory } from "react-router-dom";
import { alpha } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  dialogPaper: {
    borderRadius: 12,
    minWidth: 500,
  },
  dialogTitle: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(1.5, 2),
    "& .MuiTypography-root": {
      fontWeight: 500,
    },
  },
  closeButton: {
    color: theme.palette.primary.contrastText,
  },
  dialogContent: {
    padding: theme.spacing(3),
  },
  formField: {
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  dialogButton: {
    borderRadius: "10px",
    textTransform: "none",
    fontWeight: 500,
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing(4),
  },
  tabs: {
    borderBottom: `1px solid ${theme.palette.divider}`,
    marginBottom: theme.spacing(2),
  },
  historyItem: {
    padding: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
    borderRadius: 8,
    backgroundColor: alpha(theme.palette.background.paper, 0.5),
  },
  historyAction: {
    fontWeight: 600,
    marginBottom: theme.spacing(0.5),
  },
  historyDescription: {
    fontSize: "0.875rem",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(0.5),
  },
  historyDate: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
  },
  orderLink: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: alpha(theme.palette.primary.main, 0.1),
    borderRadius: 8,
    textDecoration: "none",
    "&:hover": {
      backgroundColor: alpha(theme.palette.primary.main, 0.2),
    },
  },
}));

const OpportunityModal = ({
  open,
  onClose,
  opportunity,
  pipelineId,
  stages = [],
  onSave,
}) => {
  const classes = useStyles();
  const toast = useToast();
  const history = useHistory();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [contactSearchTerm, setContactSearchTerm] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [users, setUsers] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [fullOpportunity, setFullOpportunity] = useState(null); // Dados completos da oportunidade
  const [opportunityLoading, setOpportunityLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    value: "",
    contactId: "",
    userId: "",
    stageId: "",
    expectedCloseDate: "",
    probabilityRate: "",
    priority: "medium",
    lossReason: "",
  });

  // Função para buscar dados completos da oportunidade
  const fetchFullOpportunity = async (opportunityId) => {
    try {
      setOpportunityLoading(true);
      const { data } = await api.get(`/opportunities/${opportunityId}`);
      setFullOpportunity(data);
      return data;
    } catch (err) {
      console.error("Erro ao carregar oportunidade:", err);
      setFullOpportunity(null);
      return null;
    } finally {
      setOpportunityLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      if (opportunity) {
        // Editar oportunidade existente - buscar dados completos da API
        fetchFullOpportunity(opportunity.id);
        setFormData({
          title: opportunity.title || "",
          description: opportunity.description || "",
          value: opportunity.value || "",
          contactId: opportunity.contactId || "",
          userId: opportunity.userId || "",
          stageId: opportunity.stageId || "",
          expectedCloseDate: opportunity.expectedCloseDate
            ? format(new Date(opportunity.expectedCloseDate), "yyyy-MM-dd")
            : "",
          probabilityRate: opportunity.probabilityRate || "",
          priority: opportunity.priority || "medium",
          lossReason: opportunity.lossReason || "",
        });
      } else {
        // Nova oportunidade
        setFullOpportunity(null);
        setFormData({
          title: "",
          description: "",
          value: "",
          contactId: "",
          userId: "",
          stageId: stages.length > 0 ? stages[0].id : "",
          expectedCloseDate: "",
          probabilityRate: "",
          priority: "medium",
          lossReason: "",
        });
      }
      fetchContacts();
      fetchUsers();
      if (opportunity) {
        fetchHistory();
      }
      setTabValue(0);
      setContactSearchTerm("");
      setSelectedContact(null);
    }
  }, [open, opportunity, stages]);

  // Atualizar selectedContact quando formData.contactId mudar
  useEffect(() => {
    if (formData.contactId) {
      const contact = contacts.find((c) => c.id === parseInt(formData.contactId)) || 
                      filteredContacts.find((c) => c.id === parseInt(formData.contactId));
      if (contact && contact !== selectedContact) {
        setSelectedContact(contact);
        const name = contact.name || "Sem nome";
        const number = contact.number ? ` (${contact.number})` : "";
        setContactSearchTerm(`${name}${number}`);
      }
    } else {
      if (selectedContact) {
        setSelectedContact(null);
        setContactSearchTerm("");
      }
    }
  }, [formData.contactId, contacts, filteredContacts]);

  // Buscar contatos na API quando o usuário digita
  useEffect(() => {
    const searchContacts = async () => {
      // Se não há termo de busca ou tem menos de 2 caracteres
      if (!contactSearchTerm || contactSearchTerm.trim() === "" || contactSearchTerm.length < 2) {
        // Se não há termo de busca, usar os contatos já carregados inicialmente
        if (!contactSearchTerm || contactSearchTerm.trim() === "") {
          setFilteredContacts(contacts);
        } else {
          // Se tem menos de 2 caracteres, limpar resultados
          setFilteredContacts([]);
        }
        return;
      }

      setContactsLoading(true);
      try {
        const { data } = await api.get("/contacts/", {
          params: {
            pageNumber: 1,
            searchParam: contactSearchTerm,
          },
        });
        const contactsList = Array.isArray(data?.contacts) ? data.contacts : (Array.isArray(data) ? data : []);
        console.log(`Busca por "${contactSearchTerm}": ${contactsList.length} contatos encontrados`, contactsList);
        setFilteredContacts(contactsList);
      } catch (err) {
        console.error("Erro ao buscar contatos:", err);
        setFilteredContacts([]);
      } finally {
        setContactsLoading(false);
      }
    };

    const timeoutId = setTimeout(searchContacts, 300); // Debounce de 300ms
    return () => clearTimeout(timeoutId);
  }, [contactSearchTerm, contacts]);

  const fetchContacts = async () => {
    try {
      setContactsLoading(true);
      const { data } = await api.get("/contacts/", {
        params: { 
          pageNumber: 1,
          searchParam: ""
        },
      });
      // A API retorna { contacts, count, hasMore }
      const contactsList = Array.isArray(data?.contacts) ? data.contacts : (Array.isArray(data) ? data : []);
      setContacts(contactsList);
      // Só atualizar filteredContacts se não houver busca ativa
      if (!contactSearchTerm || contactSearchTerm.trim() === "") {
        setFilteredContacts(contactsList);
      }
      // Se há um contactId no formData, encontrar e definir o contato selecionado
      if (formData.contactId) {
        const contact = contactsList.find((c) => c.id === parseInt(formData.contactId));
        if (contact) {
          setSelectedContact(contact);
          const name = contact.name || "Sem nome";
          const number = contact.number ? ` (${contact.number})` : "";
          setContactSearchTerm(`${name}${number}`);
        }
      }
    } catch (err) {
      console.error("Erro ao carregar contatos:", err);
      setContacts([]);
      setFilteredContacts([]);
      toast.error("Erro ao carregar contatos.");
    } finally {
      setContactsLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const { data } = await api.get("/users");
      // A API retorna { users, count, hasMore }
      const usersList = Array.isArray(data?.users) ? data.users : (Array.isArray(data) ? data : []);
      console.log("Usuários carregados:", usersList.length);
      setUsers(usersList);
    } catch (err) {
      console.error("Erro ao carregar usuários:", err);
      console.error("Resposta do erro:", err.response?.data);
      setUsers([]); // Garantir que seja sempre um array
      toast.error("Erro ao carregar usuários.");
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!opportunity) return;
    try {
      setHistoryLoading(true);
      const { data } = await api.get(`/opportunities/${opportunity.id}/history`);
      setHistoryRecords(data.records || []);
    } catch (err) {
      console.error("Erro ao carregar histórico:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData({
      ...formData,
      [field]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    // Validar apenas campos obrigatórios: Título e Contato
    if (!formData.title || !formData.title.trim()) {
      toast.error("O campo Título é obrigatório.");
      return;
    }

    if (!formData.contactId || formData.contactId === "") {
      toast.error("O campo Contato é obrigatório.");
      return;
    }

    // Garantir que há um stageId (usar o primeiro estágio se não houver selecionado)
    const finalStageId = formData.stageId || (stages.length > 0 ? stages[0].id : null);
    if (!finalStageId) {
      toast.error("Erro: Nenhum estágio disponível. Tente novamente.");
      return;
    }

    setLoading(true);
    try {
      // Converter valores numéricos de forma segura
      let parsedValue = 0;
      if (formData.value && formData.value !== "") {
        const numValue = parseFloat(formData.value);
        parsedValue = isNaN(numValue) ? 0 : numValue;
      }

      let parsedProbabilityRate = null;
      if (formData.probabilityRate && formData.probabilityRate !== "") {
        const numProb = parseInt(formData.probabilityRate);
        if (!isNaN(numProb) && numProb >= 0 && numProb <= 100) {
          parsedProbabilityRate = numProb;
        }
      }

      const payload = {
        title: formData.title.trim(),
        description: formData.description ? formData.description.trim() : null,
        value: parsedValue,
        contactId: parseInt(formData.contactId),
        userId: formData.userId && formData.userId !== "" ? parseInt(formData.userId) : null,
        pipelineId: parseInt(pipelineId),
        stageId: parseInt(finalStageId),
        expectedCloseDate: formData.expectedCloseDate && formData.expectedCloseDate !== "" ? formData.expectedCloseDate : null,
        probabilityRate: parsedProbabilityRate,
        priority: formData.priority || "medium",
        lossReason: formData.lossReason ? formData.lossReason.trim() : null,
      };

      console.log("Payload sendo enviado:", payload);

      if (opportunity) {
        await api.put(`/opportunities/${opportunity.id}`, payload);
        toast.success("Oportunidade atualizada com sucesso.");
      } else {
        await api.post("/opportunities", payload);
        toast.success("Oportunidade criada com sucesso.");
      }

      if (onSave) {
        onSave();
      }
      onClose();
    } catch (err) {
      console.error("Erro ao salvar oportunidade:", err);
      console.error("Resposta do erro:", err.response?.data);
      
      // Melhorar tratamento de erros
      let errorMessage = "Erro ao salvar oportunidade.";
      
      if (err.response?.data) {
        const errorData = err.response.data;
        
        // Tratar erros de validação do backend
        if (errorData.message) {
          errorMessage = errorData.message;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        } else if (Array.isArray(errorData.errors)) {
          // Se for um array de erros, pegar o primeiro
          errorMessage = errorData.errors[0]?.message || errorData.errors[0] || errorMessage;
        } else if (typeof errorData === 'string') {
          errorMessage = errorData;
        }
        
        // Mensagens mais amigáveis para erros comuns
        if (errorMessage.includes("probabilityRate") && errorMessage.includes("NaN")) {
          errorMessage = "O campo Probabilidade deve ser um número entre 0 e 100.";
        } else if (errorMessage.includes("contactId")) {
          errorMessage = "Selecione um contato válido.";
        } else if (errorMessage.includes("title")) {
          errorMessage = "O título é obrigatório.";
        } else if (errorMessage.includes("stageId")) {
          errorMessage = "Selecione um estágio válido.";
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleConvertToOrder = async () => {
    console.log("[ConvertToOrder] Iniciando conversão...");
    console.log("[ConvertToOrder] opportunity:", opportunity);
    console.log("[ConvertToOrder] fullOpportunity:", fullOpportunity);
    
    if (!opportunity) {
      console.log("[ConvertToOrder] Sem oportunidade, retornando");
      return;
    }

    if (!window.confirm("Deseja converter esta oportunidade em um pedido?")) {
      return;
    }

    setLoading(true);
    try {
      console.log("[ConvertToOrder] Chamando API POST /opportunities/" + opportunity.id + "/convert-to-order");
      const { data } = await api.post(`/opportunities/${opportunity.id}/convert-to-order`);
      console.log("[ConvertToOrder] Resposta da API:", data);
      
      toast.success("Oportunidade convertida em pedido com sucesso!");
      
      // Fechar modal primeiro
      onClose();
      
      // Aguardar um pouco para garantir que o WebSocket processou
      setTimeout(() => {
        // Chamar onSave para atualizar a lista de oportunidades
        if (onSave) {
          onSave();
        }
        
        // Redirecionar para pedidos
        if (data.order) {
          history.push(`/orders`);
        }
      }, 500);
    } catch (err) {
      console.error("[ConvertToOrder] Erro completo:", err);
      console.error("[ConvertToOrder] err.response:", err.response);
      console.error("[ConvertToOrder] err.response?.data:", err.response?.data);
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Erro ao converter oportunidade.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      classes={{ paper: classes.dialogPaper }}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle className={classes.dialogTitle}>
        <Typography variant="h6">
          {opportunity ? "Editar Oportunidade" : "Nova Oportunidade"}
        </Typography>
        <IconButton
          className={classes.closeButton}
          onClick={onClose}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {opportunity && (
          <Tabs
            value={tabValue}
            onChange={(e, newValue) => setTabValue(newValue)}
            className={classes.tabs}
          >
            <Tab label="Informações" />
            {(fullOpportunity?.products && fullOpportunity.products.length > 0) && (
              <Tab label={`Produtos (${fullOpportunity.products.length})`} icon={<LocalOfferIcon />} />
            )}
            <Tab label="Histórico" icon={<HistoryIcon />} />
          </Tabs>
        )}

        {(fullOpportunity?.orderId || opportunity?.orderId) && tabValue === 0 && (
          <Box className={classes.orderLink} onClick={() => history.push(`/orders`)} style={{ cursor: "pointer" }}>
            <ShoppingCartIcon />
            <Typography>
              Ver Pedido #{fullOpportunity?.order?.orderNumber || opportunity?.order?.orderNumber || fullOpportunity?.orderId || opportunity?.orderId}
            </Typography>
          </Box>
        )}

        {tabValue === 0 && (
          <>
            {loading && !opportunity ? (
              <Box className={classes.loadingContainer}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                <TextField
              fullWidth
              label="Título *"
              variant="outlined"
              value={formData.title}
              onChange={handleChange("title")}
              className={classes.formField}
            />

            <TextField
              fullWidth
              label="Descrição"
              variant="outlined"
              multiline
              rows={3}
              value={formData.description}
              onChange={handleChange("description")}
              className={classes.formField}
            />

            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                label="Valor"
                variant="outlined"
                type="number"
                value={formData.value}
                onChange={handleChange("value")}
                className={classes.formField}
                InputProps={{
                  startAdornment: "R$",
                }}
              />

              <TextField
                fullWidth
                label="Probabilidade (%)"
                variant="outlined"
                type="number"
                value={formData.probabilityRate}
                onChange={handleChange("probabilityRate")}
                className={classes.formField}
                inputProps={{
                  min: 0,
                  max: 100,
                }}
              />
            </Box>

            <Autocomplete
              fullWidth
              options={filteredContacts}
              loading={contactsLoading}
              value={selectedContact}
              inputValue={contactSearchTerm}
              onChange={(event, newValue) => {
                setSelectedContact(newValue);
                setFormData((prev) => ({
                  ...prev,
                  contactId: newValue ? newValue.id.toString() : "",
                }));
                // Atualizar termo de busca para mostrar o nome do contato selecionado
                if (newValue) {
                  const name = newValue.name || "Sem nome";
                  const number = newValue.number ? ` (${newValue.number})` : "";
                  setContactSearchTerm(`${name}${number}`);
                } else {
                  setContactSearchTerm("");
                }
              }}
              onInputChange={(event, newInputValue, reason) => {
                // Só atualizar o termo de busca se for digitação manual
                if (reason === "input") {
                  setContactSearchTerm(newInputValue);
                } else if (reason === "clear") {
                  setContactSearchTerm("");
                  setSelectedContact(null);
                  setFormData((prev) => ({
                    ...prev,
                    contactId: "",
                  }));
                } else if (reason === "reset" || reason === "blur") {
                  // Quando resetar ou perder foco, manter o valor selecionado se houver
                  if (selectedContact) {
                    const name = selectedContact.name || "Sem nome";
                    const number = selectedContact.number ? ` (${selectedContact.number})` : "";
                    setContactSearchTerm(`${name}${number}`);
                  } else {
                    // Se não há contato selecionado, manter o que foi digitado ou limpar
                    if (!newInputValue || newInputValue.trim() === "") {
                      setContactSearchTerm("");
                    }
                  }
                }
              }}
              getOptionLabel={(option) => {
                if (!option) return "";
                if (typeof option === "string") return option;
                const name = option.name || "Sem nome";
                const number = option.number ? ` (${option.number})` : "";
                return `${name}${number}`;
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Contato *"
                  variant="outlined"
                  placeholder="Buscar contato..."
                  className={classes.formField}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <Fragment>
                        {contactsLoading ? (
                          <CircularProgress color="inherit" size={20} />
                        ) : null}
                        {params.InputProps.endAdornment}
                      </Fragment>
                    ),
                  }}
                />
              )}
              noOptionsText={
                contactSearchTerm && contactSearchTerm.length >= 2
                  ? "Nenhum contato encontrado"
                  : contactSearchTerm && contactSearchTerm.length < 2
                  ? "Digite pelo menos 2 caracteres"
                  : "Digite para buscar contatos"
              }
              filterOptions={(options) => options}
              openOnFocus={false}
              clearOnEscape
              autoHighlight
            />

            <FormControl
              fullWidth
              variant="outlined"
              className={classes.formField}
            >
              <InputLabel>Responsável</InputLabel>
              <Select
                value={formData.userId}
                onChange={handleChange("userId")}
                label="Responsável"
                disabled={usersLoading}
              >
                <MenuItem value="">Nenhum</MenuItem>
                {usersLoading ? (
                  <MenuItem disabled>
                    <CircularProgress size={20} style={{ marginRight: 8 }} />
                    Carregando usuários...
                  </MenuItem>
                ) : Array.isArray(users) && users.length > 0 ? (
                  users.map((user) => (
                    <MenuItem key={user.id} value={user.id}>
                      {user.name}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled>Nenhum usuário encontrado</MenuItem>
                )}
              </Select>
            </FormControl>

            <FormControl
              fullWidth
              variant="outlined"
              className={classes.formField}
            >
              <InputLabel>Estágio</InputLabel>
              <Select
                value={formData.stageId || (stages.length > 0 ? stages[0].id : "")}
                onChange={handleChange("stageId")}
                label="Estágio"
              >
                {stages.map((stage) => (
                  <MenuItem key={stage.id} value={stage.id}>
                    {stage.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                label="Data Prevista de Fechamento"
                variant="outlined"
                type="date"
                value={formData.expectedCloseDate}
                onChange={handleChange("expectedCloseDate")}
                className={classes.formField}
                InputLabelProps={{
                  shrink: true,
                }}
              />

              <FormControl
                fullWidth
                variant="outlined"
                className={classes.formField}
              >
                <InputLabel>Prioridade</InputLabel>
                <Select
                  value={formData.priority}
                  onChange={handleChange("priority")}
                  label="Prioridade"
                >
                  <MenuItem value="low">Baixa</MenuItem>
                  <MenuItem value="medium">Média</MenuItem>
                  <MenuItem value="high">Alta</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {formData.priority === "low" && (
              <TextField
                fullWidth
                label="Motivo da Perda"
                variant="outlined"
                multiline
                rows={2}
                value={formData.lossReason}
                onChange={handleChange("lossReason")}
                className={classes.formField}
              />
            )}
              </>
            )}
          </>
        )}

        {tabValue === 1 && fullOpportunity?.products && fullOpportunity.products.length > 0 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Produtos de Interesse
            </Typography>
            {opportunityLoading ? (
              <Box className={classes.loadingContainer}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                <List>
                  {fullOpportunity.products.map((oppProduct, index) => (
                    <Fragment key={oppProduct.id || index}>
                      <ListItem className={classes.historyItem}>
                        <Box display="flex" width="100%" alignItems="center" gap={2}>
                          {oppProduct.product?.image && (
                            <img
                              src={oppProduct.product.image}
                              alt={oppProduct.product.name}
                              style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8 }}
                            />
                          )}
                          <Box flex={1}>
                            <Typography variant="subtitle1" style={{ fontWeight: 600 }}>
                              {oppProduct.product?.name || "Produto removido"}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              Quantidade: {oppProduct.quantity} x R$ {Number(oppProduct.unitPrice).toFixed(2).replace(".", ",")} = R$ {(Number(oppProduct.unitPrice) * oppProduct.quantity).toFixed(2).replace(".", ",")}
                            </Typography>
                            {oppProduct.sentAt && (
                              <Typography variant="caption" color="textSecondary">
                                Enviado em: {format(parseISO(oppProduct.sentAt), "dd/MM/yyyy HH:mm")}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </ListItem>
                      {index < fullOpportunity.products.length - 1 && <Divider />}
                    </Fragment>
                  ))}
                </List>
                {/* Debug: verificar condições */}
                {console.log("[OpportunityModal] Verificando botão converter:", {
                  source: fullOpportunity?.source,
                  orderId: fullOpportunity?.orderId,
                  status: fullOpportunity?.status,
                  showButton: fullOpportunity?.source === "catalog" && !fullOpportunity?.orderId && fullOpportunity?.status === "open"
                })}
                {fullOpportunity?.source === "catalog" && !fullOpportunity?.orderId && fullOpportunity?.status === "open" && (
                  <Box mt={3} display="flex" justifyContent="center">
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={<CheckCircleIcon />}
                      onClick={handleConvertToOrder}
                      disabled={loading}
                    >
                      Converter em Pedido
                    </Button>
                  </Box>
                )}
                {/* Se não tiver source=catalog, mostrar botão manual */}
                {fullOpportunity && fullOpportunity.products && fullOpportunity.products.length > 0 && 
                 fullOpportunity.source !== "catalog" && !fullOpportunity.orderId && (
                  <Box mt={3} display="flex" justifyContent="center" flexDirection="column" alignItems="center">
                    <Typography variant="caption" color="textSecondary" style={{ marginBottom: 8 }}>
                      Source: {fullOpportunity.source || "não definido"}
                    </Typography>
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={<CheckCircleIcon />}
                      onClick={handleConvertToOrder}
                      disabled={loading}
                    >
                      Converter em Pedido
                    </Button>
                  </Box>
                )}
              </>
            )}
          </Box>
        )}

        {tabValue === (fullOpportunity?.products && fullOpportunity.products.length > 0 ? 2 : 1) && opportunity && (
          <Box>
            {historyLoading ? (
              <Box className={classes.loadingContainer}>
                <CircularProgress />
              </Box>
            ) : (
              <List>
                {historyRecords.length === 0 ? (
                  <Typography color="textSecondary" style={{ padding: 16, textAlign: "center" }}>
                    Nenhum histórico disponível
                  </Typography>
                ) : (
                  historyRecords.map((record, index) => (
                    <Fragment key={record.id}>
                      <ListItem className={classes.historyItem}>
                        <ListItemText
                          primary={
                            <Typography className={classes.historyAction}>
                              {record.action === "create" && "Criada"}
                              {record.action === "update" && "Atualizada"}
                              {record.action === "stage_change" && "Movida de estágio"}
                              {record.action === "delete" && "Excluída"}
                            </Typography>
                          }
                          secondary={
                            <Box>
                              {record.description && (
                                <Typography className={classes.historyDescription}>
                                  {record.description}
                                </Typography>
                              )}
                              {record.user && (
                                <Typography variant="caption" color="textSecondary">
                                  Por: {record.user.name}
                                </Typography>
                              )}
                              <Typography className={classes.historyDate}>
                                {format(parseISO(record.createdAt), "dd/MM/yyyy HH:mm")}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < historyRecords.length - 1 && <Divider />}
                    </Fragment>
                  ))
                )}
              </List>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions style={{ padding: "16px 24px" }}>
        <Button
          onClick={onClose}
          color="secondary"
          variant={tabValue === 1 ? "contained" : "outlined"}
          className={classes.dialogButton}
          disabled={loading}
        >
          {tabValue === 1 ? "Fechar" : "Cancelar"}
        </Button>
        {tabValue === 0 && (
          <Button
            onClick={handleSubmit}
            color="primary"
            variant="contained"
            className={classes.dialogButton}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : "Salvar"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default OpportunityModal;

