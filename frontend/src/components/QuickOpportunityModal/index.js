import React, { useState, useEffect, useContext } from "react";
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
  CircularProgress,
  Typography,
  InputAdornment,
  Grid,
  Chip,
  Box,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Target, 
  AlertCircle,
  CheckCircle,
  User,
  MessageSquare
} from "lucide-react";
import api from "../../services/api";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useToast } from "../../hooks/useToast";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(2, 3),
    "& svg": {
      color: theme.palette.primary.contrastText,
    },
  },
  dialogContent: {
    padding: theme.spacing(3),
  },
  ticketInfo: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(3),
  },
  ticketInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    backgroundColor: theme.palette.primary.main,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
  },
  ticketInfoText: {
    flex: 1,
  },
  formField: {
    marginBottom: theme.spacing(2),
  },
  pipelineChip: {
    marginRight: theme.spacing(1),
    marginBottom: theme.spacing(1),
    cursor: "pointer",
    transition: "all 0.2s ease",
    "&:hover": {
      transform: "scale(1.05)",
    },
  },
  pipelineChipSelected: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: 200,
  },
  successMessage: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(4),
    textAlign: "center",
  },
  successIcon: {
    width: 64,
    height: 64,
    color: theme.palette.success.main,
    marginBottom: theme.spacing(2),
  },
  warningMessage: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    padding: theme.spacing(1.5),
    backgroundColor: theme.palette.warning.light + "30",
    borderRadius: theme.shape.borderRadius,
    marginTop: theme.spacing(2),
    "& svg": {
      color: theme.palette.warning.main,
    },
  },
  prioritySelect: {
    "& .MuiSelect-select": {
      display: "flex",
      alignItems: "center",
      gap: theme.spacing(1),
    },
  },
}));

const priorityOptions = [
  { value: "low", label: "Baixa", color: "#4CAF50" },
  { value: "medium", label: "Média", color: "#FF9800" },
  { value: "high", label: "Alta", color: "#F44336" },
  { value: "urgent", label: "Urgente", color: "#9C27B0" },
];

const QuickOpportunityModal = ({ open, onClose, ticket, onSuccess }) => {
  const classes = useStyles();
  const toast = useToast();
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [loadingPipelines, setLoadingPipelines] = useState(true);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [existingOpportunity, setExistingOpportunity] = useState(null);
  const [existingInvalid, setExistingInvalid] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false); // Mostrar formulário mesmo com oportunidade existente
  const [success, setSuccess] = useState(false);
  const [createdOpportunity, setCreatedOpportunity] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    value: "",
    expectedCloseDate: "",
    priority: "medium",
    probabilityRate: 50,
  });

  // Buscar pipelines disponíveis
  useEffect(() => {
    if (open) {
      fetchPipelines();
      setSuccess(false);
      setCreatedOpportunity(null);
      setExistingOpportunity(null);
      setExistingInvalid(false);
      setShowCreateForm(false);
      
      // Preencher título com nome do contato
      if (ticket?.contact?.name) {
        setFormData(prev => ({
          ...prev,
          title: `Oportunidade - ${ticket.contact.name}`,
        }));
      }
    }
  }, [open, ticket]);

  const fetchPipelines = async () => {
    setLoadingPipelines(true);
    try {
      const { data } = await api.get("/pipelines", {
        params: { status: true }
      });
      
      // Filtrar pipelines de tipo diferente de 'orders'
      const availablePipelines = (data.records || data || []).filter(
        p => p.type !== "orders"
      );
      
      setPipelines(availablePipelines);
      
      // Selecionar o primeiro pipeline por padrão
      if (availablePipelines.length > 0) {
        setSelectedPipeline(availablePipelines[0]);
      }
    } catch (err) {
      console.error("Erro ao buscar pipelines:", err);
      toast.error("Erro ao carregar pipelines");
    } finally {
      setLoadingPipelines(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePipelineSelect = (pipeline) => {
    setSelectedPipeline(pipeline);
  };

  const handleSubmit = async (e, forceCreate = false) => {
    if (e) e.preventDefault();
    
    if (!selectedPipeline) {
      toast.warning("Selecione um pipeline");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        pipelineId: selectedPipeline.id,
        title: formData.title,
        description: formData.description,
        value: formData.value ? parseFloat(formData.value) : 0,
        expectedCloseDate: formData.expectedCloseDate || undefined,
        priority: formData.priority,
        probabilityRate: formData.probabilityRate,
        forceCreate: forceCreate,
      };

      const { data } = await api.post(`/opportunities/from-ticket/${ticket.id}`, payload);

      if (data.isNew) {
        setCreatedOpportunity(data.opportunity);
        setSuccess(true);
        toast.success("Oportunidade criada com sucesso!");
        
        if (onSuccess) {
          onSuccess(data.opportunity);
        }
      } else {
        // Já existe uma oportunidade
        setExistingOpportunity(data.opportunity);
        setExistingInvalid(data.existingInvalid || false);
        
        if (data.existingInvalid) {
          toast.warning("Existe uma oportunidade vinculada mas com dados inválidos");
        } else {
          toast.info("Este ticket já possui uma oportunidade vinculada");
        }
      }
    } catch (err) {
      console.error("Erro ao criar oportunidade:", err);
      const errorMessage = err.response?.data?.error || "Erro ao criar oportunidade";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewAnyway = () => {
    setShowCreateForm(true);
    setExistingOpportunity(null);
  };

  const handleForceCreate = () => {
    handleSubmit(null, true);
  };

  const handleClose = () => {
    setFormData({
      title: "",
      description: "",
      value: "",
      expectedCloseDate: "",
      priority: "medium",
      probabilityRate: 50,
    });
    setSelectedPipeline(null);
    setExistingOpportunity(null);
    setExistingInvalid(false);
    setShowCreateForm(false);
    setSuccess(false);
    setCreatedOpportunity(null);
    onClose();
  };

  const handleViewOpportunity = () => {
    // Redirecionar para o pipeline com a oportunidade
    const opportunity = createdOpportunity || existingOpportunity;
    if (opportunity) {
      window.location.href = `/pipeline?opportunityId=${opportunity.id}`;
    }
    handleClose();
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <TrendingUp size={24} />
        <Typography variant="h6">
          {success ? "Oportunidade Criada" : "Criar Oportunidade"}
        </Typography>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {loadingPipelines ? (
          <div className={classes.loadingContainer}>
            <CircularProgress />
          </div>
        ) : success ? (
          <div className={classes.successMessage}>
            <CheckCircle className={classes.successIcon} />
            <Typography variant="h6" gutterBottom>
              Oportunidade criada com sucesso!
            </Typography>
            <Typography variant="body2" color="textSecondary">
              A oportunidade foi vinculada ao ticket #{ticket?.id} e está pronta
              para acompanhamento no pipeline.
            </Typography>
          </div>
        ) : existingOpportunity && !showCreateForm ? (
          <div className={classes.successMessage}>
            <AlertCircle className={classes.successIcon} style={{ color: existingInvalid ? "#F44336" : "#FF9800" }} />
            <Typography variant="h6" gutterBottom>
              {existingInvalid ? "Oportunidade com Problema" : "Oportunidade Existente"}
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              {existingInvalid 
                ? "Este ticket possui uma oportunidade vinculada, mas o pipeline/estágio foi removido:"
                : "Este ticket já possui uma oportunidade vinculada:"
              }
            </Typography>
            <Typography variant="subtitle1" style={{ fontWeight: 600 }}>
              {existingOpportunity.title}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Pipeline: {existingOpportunity.pipeline?.name || "Pipeline removido"}
            </Typography>
            {existingOpportunity.stage && (
              <Typography variant="body2" color="textSecondary">
                Estágio: {existingOpportunity.stage?.name || "Estágio removido"}
              </Typography>
            )}
            
            <Box mt={3} display="flex" flexDirection="column" style={{ gap: 12, width: "100%" }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                O que você deseja fazer?
              </Typography>
              
              {!existingInvalid && existingOpportunity.pipeline && (
                <Button
                  variant="outlined"
                  color="primary"
                  fullWidth
                  onClick={handleViewOpportunity}
                  startIcon={<TrendingUp size={18} />}
                >
                  Ver/Editar Oportunidade Existente
                </Button>
              )}
              
              <Button
                variant="contained"
                color="primary"
                fullWidth
                onClick={handleCreateNewAnyway}
                startIcon={<Target size={18} />}
              >
                Criar Nova Oportunidade
              </Button>
              
              {existingInvalid && (
                <Typography variant="caption" color="textSecondary" style={{ textAlign: "center" }}>
                  A oportunidade antiga será desvinculada deste ticket
                </Typography>
              )}
            </Box>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Info do Ticket */}
            <Box className={classes.ticketInfo}>
              <div className={classes.ticketInfoIcon}>
                <MessageSquare size={20} />
              </div>
              <div className={classes.ticketInfoText}>
                <Typography variant="subtitle1" style={{ fontWeight: 600 }}>
                  {ticket?.contact?.name || "Contato"}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Ticket #{ticket?.id} • {ticket?.contact?.number}
                </Typography>
              </div>
            </Box>

            {/* Seleção de Pipeline */}
            <Typography variant="subtitle2" gutterBottom>
              Selecione o Pipeline
            </Typography>
            <Box mb={3}>
              {pipelines.length === 0 ? (
                <div className={classes.warningMessage}>
                  <AlertCircle size={18} />
                  <Typography variant="body2">
                    Nenhum pipeline disponível. Crie um pipeline primeiro.
                  </Typography>
                </div>
              ) : (
                pipelines.map((pipeline) => (
                  <Chip
                    key={pipeline.id}
                    label={pipeline.name}
                    onClick={() => handlePipelineSelect(pipeline)}
                    className={`${classes.pipelineChip} ${
                      selectedPipeline?.id === pipeline.id ? classes.pipelineChipSelected : ""
                    }`}
                    style={{
                      borderColor: pipeline.color,
                      backgroundColor: selectedPipeline?.id === pipeline.id ? pipeline.color : "transparent",
                      border: `2px solid ${pipeline.color}`,
                    }}
                  />
                ))
              )}
            </Box>

            {/* Campos do Formulário */}
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Título"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  variant="outlined"
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Target size={18} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Valor Estimado"
                  name="value"
                  value={formData.value}
                  onChange={handleInputChange}
                  variant="outlined"
                  type="number"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <DollarSign size={18} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Prioridade</InputLabel>
                  <Select
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                    label="Prioridade"
                    className={classes.prioritySelect}
                  >
                    {priorityOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            backgroundColor: option.color,
                            marginRight: 8,
                            display: "inline-block",
                          }}
                        />
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Previsão de Fechamento"
                  name="expectedCloseDate"
                  value={formData.expectedCloseDate}
                  onChange={handleInputChange}
                  variant="outlined"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Calendar size={18} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Probabilidade (%)"
                  name="probabilityRate"
                  value={formData.probabilityRate}
                  onChange={handleInputChange}
                  variant="outlined"
                  type="number"
                  inputProps={{ min: 0, max: 100 }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Descrição"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  variant="outlined"
                  multiline
                  rows={3}
                  placeholder="Detalhes sobre a oportunidade..."
                />
              </Grid>
            </Grid>
          </form>
        )}
      </DialogContent>

      <DialogActions style={{ padding: "16px 24px" }}>
        {success ? (
          <>
            <Button onClick={handleClose} color="default">
              Fechar
            </Button>
            <Button 
              onClick={handleViewOpportunity}
              color="primary"
              variant="contained"
            >
              Ver Oportunidade
            </Button>
          </>
        ) : existingOpportunity && !showCreateForm ? (
          <Button onClick={handleClose} color="default">
            Cancelar
          </Button>
        ) : (
          <>
            <Button onClick={handleClose} color="default" disabled={loading}>
              Cancelar
            </Button>
            <Button
              onClick={showCreateForm ? handleForceCreate : handleSubmit}
              color="primary"
              variant="contained"
              disabled={loading || pipelines.length === 0 || !selectedPipeline}
              startIcon={loading ? <CircularProgress size={20} /> : <TrendingUp size={18} />}
            >
              {loading ? "Criando..." : "Criar Oportunidade"}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default QuickOpportunityModal;

