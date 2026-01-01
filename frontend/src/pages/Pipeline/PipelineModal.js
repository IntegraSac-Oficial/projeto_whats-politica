import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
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
  ListItemSecondaryAction,
  Chip,
} from "@material-ui/core";
import CloseIcon from "@material-ui/icons/Close";
import EditIcon from "@material-ui/icons/Edit";
import DeleteIcon from "@material-ui/icons/Delete";
import AddIcon from "@material-ui/icons/Add";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import StageFormModal from "./StageFormModal";

const useStyles = makeStyles((theme) => ({
  dialogPaper: {
    borderRadius: 12,
    minWidth: 600,
    maxWidth: 800,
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
  tabs: {
    borderBottom: `1px solid ${theme.palette.divider}`,
    marginBottom: theme.spacing(2),
  },
  stageList: {
    maxHeight: 400,
    overflowY: "auto",
  },
  stageItem: {
    borderRadius: 8,
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
  },
  colorChip: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    marginRight: theme.spacing(1),
  },
}));

const PipelineModal = ({ open, onClose, pipeline, onSave }) => {
  const classes = useStyles();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [stages, setStages] = useState([]);
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "#3F51B5",
    type: "custom",
  });

  useEffect(() => {
    if (open) {
      if (pipeline) {
        setFormData({
          name: pipeline.name || "",
          description: pipeline.description || "",
          color: pipeline.color || "#3F51B5",
          type: pipeline.type || "custom",
        });
        fetchStages();
      } else {
        setFormData({
          name: "",
          description: "",
          color: "#3F51B5",
          type: "custom",
        });
        setStages([]);
      }
      setTabValue(0);
    }
  }, [open, pipeline]);

  const fetchStages = async () => {
    if (!pipeline) return;
    try {
      const { data } = await api.get(`/pipelines/${pipeline.id}/stages`);
      setStages(data || []);
    } catch (err) {
      console.error("Erro ao carregar estágios:", err);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData({
      ...formData,
      [field]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Preencha o nome do pipeline.");
      return;
    }

    setLoading(true);
    try {
      // Preparar dados para envio
      const dataToSend = {
        name: formData.name.trim(),
        description: formData.description?.trim() || "",
        color: formData.color || "#3F51B5",
        type: formData.type || "custom",
      };

      if (pipeline) {
        await api.put(`/pipelines/${pipeline.id}`, dataToSend);
        toast.success("Pipeline atualizado com sucesso.");
      } else {
        await api.post("/pipelines", dataToSend);
        toast.success("Pipeline criado com sucesso.");
      }

      if (onSave) {
        onSave();
      }
      onClose();
    } catch (err) {
      console.error("Erro ao salvar pipeline:", err);
      console.error("Dados enviados:", formData);
      console.error("Resposta do erro:", err.response?.data);
      const errorMessage = err.response?.data?.message || 
                          err.response?.data?.error || 
                          "Erro ao salvar pipeline.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!pipeline) return;

    // Verificar se é pipeline de pedidos padrão
    const isDefaultOrdersPipeline = pipeline.type === "orders" && (pipeline.isDefault === true || pipeline.isDefault === "true");
    
    if (isDefaultOrdersPipeline) {
      toast.error("O pipeline de pedidos padrão não pode ser excluído.");
      return;
    }

    const confirmMessage = `Tem certeza que deseja excluir o pipeline "${pipeline.name}"?\n\nEsta ação não pode ser desfeita.`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setLoading(true);
    try {
      await api.delete(`/pipelines/${pipeline.id}`);
      toast.success("Pipeline excluído com sucesso.");
      if (onSave) {
        onSave();
      }
      onClose();
    } catch (err) {
      console.error("Erro ao excluir pipeline:", err);
      const errorMessage = err.response?.data?.message || 
                          err.response?.data?.error || 
                          "Erro ao excluir pipeline.";
      
      // Mensagens específicas
      if (errorMessage.includes("CANNOT_DELETE_DEFAULT_ORDERS") || 
          errorMessage.includes("pipeline de pedidos")) {
        toast.error("O pipeline de pedidos padrão não pode ser excluído.");
      } else if (errorMessage.includes("ACTIVE_OPPORTUNITIES")) {
        toast.error("Este pipeline possui oportunidades ativas. Transfira-as para outro pipeline antes de excluir.");
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStageModal = (stage = null) => {
    setSelectedStage(stage);
    setStageModalOpen(true);
  };

  const handleCloseStageModal = () => {
    setStageModalOpen(false);
    setSelectedStage(null);
  };

  const handleDeleteStage = async (stageId) => {
    if (!window.confirm("Tem certeza que deseja excluir este estágio?")) {
      return;
    }

    try {
      await api.delete(`/stages/${stageId}`);
      toast.success("Estágio excluído com sucesso.");
      fetchStages();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao excluir estágio.");
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        classes={{ paper: classes.dialogPaper }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle className={classes.dialogTitle}>
          <Typography variant="h6">
            {pipeline ? "Editar Pipeline" : "Novo Pipeline"}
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
          <Tabs
            value={tabValue}
            onChange={(e, newValue) => setTabValue(newValue)}
            className={classes.tabs}
          >
            <Tab label="Informações" />
            {pipeline && <Tab label="Estágios" />}
          </Tabs>

          {tabValue === 0 && (
            <>
              <TextField
                fullWidth
                label="Nome *"
                variant="outlined"
                value={formData.name}
                onChange={handleChange("name")}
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
                  label="Cor"
                  variant="outlined"
                  type="color"
                  value={formData.color}
                  onChange={handleChange("color")}
                  className={classes.formField}
                />

                <FormControl
                  fullWidth
                  variant="outlined"
                  className={classes.formField}
                >
                  <InputLabel>Tipo</InputLabel>
                  <Select
                    value={formData.type}
                    onChange={handleChange("type")}
                    label="Tipo"
                  >
                    <MenuItem value="custom">Geral</MenuItem>
                    <MenuItem value="sales">Vendas</MenuItem>
                    <MenuItem value="orders">Pedidos</MenuItem>
                    <MenuItem value="support">Suporte</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </>
          )}

          {tabValue === 1 && pipeline && (
            <Box>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                marginBottom={2}
              >
                <Typography variant="h6">Estágios</Typography>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenStageModal()}
                  className={classes.dialogButton}
                >
                  Adicionar Estágio
                </Button>
              </Box>

              <List className={classes.stageList}>
                {stages.map((stage) => (
                  <ListItem key={stage.id} className={classes.stageItem}>
                    <Box
                      className={classes.colorChip}
                      style={{ backgroundColor: stage.color }}
                    />
                    <ListItemText
                      primary={stage.name}
                      secondary={stage.description || "Sem descrição"}
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => handleOpenStageModal(stage)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        edge="end"
                        onClick={() => handleDeleteStage(stage.id)}
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
                {stages.length === 0 && (
                  <Typography variant="body2" color="textSecondary">
                    Nenhum estágio cadastrado.
                  </Typography>
                )}
              </List>
            </Box>
          )}
        </DialogContent>

        <DialogActions style={{ padding: "16px 24px", justifyContent: "space-between" }}>
          <Box>
            {pipeline && tabValue === 0 && (
              <Button
                onClick={handleDelete}
                color="secondary"
                variant="outlined"
                className={classes.dialogButton}
                disabled={loading || (pipeline.type === "orders" && (pipeline.isDefault === true || pipeline.isDefault === "true"))}
                startIcon={<DeleteIcon />}
                style={{ marginRight: 8 }}
              >
                Excluir
              </Button>
            )}
          </Box>
          <Box>
            <Button
              onClick={onClose}
              color="secondary"
              variant="outlined"
              className={classes.dialogButton}
              disabled={loading}
              style={{ marginRight: 8 }}
            >
              Cancelar
            </Button>
            {tabValue === 0 && (
              <Button
                onClick={handleSubmit}
                color="primary"
                variant="contained"
                className={classes.dialogButton}
                disabled={loading}
              >
                {loading ? <CircularProgress size={20} /> : pipeline ? "Salvar" : "Criar"}
              </Button>
            )}
          </Box>
        </DialogActions>
      </Dialog>

      {stageModalOpen && (
        <StageFormModal
          open={stageModalOpen}
          onClose={handleCloseStageModal}
          stage={selectedStage}
          pipelineId={pipeline?.id}
          onSave={() => {
            handleCloseStageModal();
            fetchStages();
          }}
        />
      )}
    </>
  );
};

export default PipelineModal;

