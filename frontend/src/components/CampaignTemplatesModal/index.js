import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  TextField,
  Divider,
  Chip,
  Paper,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import DeleteIcon from "@material-ui/icons/Delete";
import EditIcon from "@material-ui/icons/Edit";
import AddIcon from "@material-ui/icons/Add";
import FileCopyIcon from "@material-ui/icons/FileCopy";
import DescriptionIcon from "@material-ui/icons/Description";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";
import ConfirmationModal from "../ConfirmationModal";

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(1, 2),
  },
  titleText: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  content: {
    padding: theme.spacing(2),
    minWidth: 500,
    maxHeight: 500,
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  listItem: {
    borderRadius: 8,
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  templateName: {
    fontWeight: "bold",
  },
  templatePreview: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: 300,
  },
  chip: {
    marginLeft: theme.spacing(1),
  },
  createForm: {
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: 8,
  },
  loading: {
    display: "flex",
    justifyContent: "center",
    padding: theme.spacing(4),
  },
}));

const CampaignTemplatesModal = ({ open, onClose, onSelectTemplate, currentCampaignId }) => {
  const classes = useStyles();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [deletingTemplate, setDeletingTemplate] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/campaign-templates");
      setTemplates(data);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplateName.trim()) {
      toast.error("Digite um nome para o template");
      return;
    }

    if (!currentCampaignId) {
      toast.error("Salve a campanha primeiro antes de criar um template");
      return;
    }

    try {
      await api.post("/campaign-templates/from-campaign", {
        campaignId: currentCampaignId,
        name: newTemplateName,
      });
      toast.success("Template criado com sucesso!");
      setNewTemplateName("");
      setShowCreateForm(false);
      fetchTemplates();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deletingTemplate) return;

    try {
      await api.delete(`/campaign-templates/${deletingTemplate.id}`);
      toast.success("Template excluído!");
      setDeletingTemplate(null);
      setConfirmOpen(false);
      fetchTemplates();
    } catch (err) {
      toastError(err);
    }
  };

  const handleSelectTemplate = (template) => {
    if (onSelectTemplate) {
      onSelectTemplate(template);
    }
    onClose();
  };

  const handleClose = () => {
    setShowCreateForm(false);
    setNewTemplateName("");
    onClose();
  };

  return (
    <>
      <ConfirmationModal
        title="Excluir Template"
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDeleteTemplate}
      >
        Tem certeza que deseja excluir o template "{deletingTemplate?.name}"?
      </ConfirmationModal>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle disableTypography className={classes.dialogTitle}>
          <Box className={classes.titleText}>
            <FileCopyIcon />
            <Typography variant="h6">Templates de Campanha</Typography>
          </Box>
          <IconButton size="small" onClick={handleClose} style={{ color: "inherit" }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent className={classes.content}>
          {currentCampaignId && (
            <>
              {showCreateForm ? (
                <Paper className={classes.createForm} variant="outlined">
                  <Typography variant="subtitle2" gutterBottom>
                    Salvar campanha atual como template:
                  </Typography>
                  <Box display="flex" gap={1} alignItems="center">
                    <TextField
                      fullWidth
                      size="small"
                      variant="outlined"
                      placeholder="Nome do template"
                      value={newTemplateName}
                      onChange={(e) => setNewTemplateName(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleCreateTemplate()}
                    />
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={handleCreateTemplate}
                      size="small"
                    >
                      Salvar
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setShowCreateForm(false)}
                      size="small"
                    >
                      Cancelar
                    </Button>
                  </Box>
                </Paper>
              ) : (
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<AddIcon />}
                  onClick={() => setShowCreateForm(true)}
                  style={{ marginBottom: 16 }}
                  fullWidth
                >
                  Salvar campanha atual como template
                </Button>
              )}
              <Divider style={{ marginBottom: 16 }} />
            </>
          )}

          {loading ? (
            <Box className={classes.loading}>
              <CircularProgress />
            </Box>
          ) : templates.length === 0 ? (
            <Box className={classes.emptyState}>
              <DescriptionIcon style={{ fontSize: 48, marginBottom: 8 }} />
              <Typography variant="body1">Nenhum template encontrado</Typography>
              <Typography variant="body2">
                Crie templates a partir de campanhas existentes
              </Typography>
            </Box>
          ) : (
            <List>
              {templates.map((template) => (
                <ListItem
                  key={template.id}
                  className={classes.listItem}
                  button
                  onClick={() => handleSelectTemplate(template)}
                >
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center">
                        <Typography className={classes.templateName}>
                          {template.name}
                        </Typography>
                        {template.confirmation && (
                          <Chip
                            size="small"
                            label="Confirmação"
                            color="primary"
                            className={classes.chip}
                          />
                        )}
                      </Box>
                    }
                    secondary={
                      <Typography className={classes.templatePreview}>
                        {template.message1 || "Sem mensagem"}
                      </Typography>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingTemplate(template);
                        setConfirmOpen(true);
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="primary">
            Fechar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default CampaignTemplatesModal;

