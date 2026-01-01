import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControlLabel,
  Checkbox,
  IconButton,
  Typography,
  CircularProgress,
  Box,
} from "@material-ui/core";
import CloseIcon from "@material-ui/icons/Close";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";

const useStyles = makeStyles((theme) => ({
  dialogPaper: {
    borderRadius: 12,
    minWidth: 400,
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
}));

const StageFormModal = ({ open, onClose, stage, pipelineId, onSave }) => {
  const classes = useStyles();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "#64B5F6",
    isClosed: false,
    isLost: false,
    isWon: false,
    autoMoveOnOrderStatus: "",
  });

  useEffect(() => {
    if (open) {
      if (stage) {
        setFormData({
          name: stage.name || "",
          description: stage.description || "",
          color: stage.color || "#64B5F6",
          isClosed: stage.isClosed || false,
          isLost: stage.isLost || false,
          isWon: stage.isWon || false,
          autoMoveOnOrderStatus: stage.autoMoveOnOrderStatus || "",
        });
      } else {
        setFormData({
          name: "",
          description: "",
          color: "#64B5F6",
          isClosed: false,
          isLost: false,
          isWon: false,
          autoMoveOnOrderStatus: "",
        });
      }
    }
  }, [open, stage]);

  const handleChange = (field) => (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setFormData({
      ...formData,
      [field]: value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Preencha o nome do estágio.");
      return;
    }

    setLoading(true);
    try {
      if (stage) {
        await api.put(`/stages/${stage.id}`, formData);
        toast.success("Estágio atualizado com sucesso.");
      } else {
        await api.post(`/pipelines/${pipelineId}/stages`, formData);
        toast.success("Estágio criado com sucesso.");
      }

      if (onSave) {
        onSave();
      }
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(
        err.response?.data?.message || "Erro ao salvar estágio."
      );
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
          {stage ? "Editar Estágio" : "Novo Estágio"}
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
        </Box>

        <Box marginTop={2}>
          <FormControlLabel
            control={
              <Checkbox
                checked={formData.isClosed}
                onChange={handleChange("isClosed")}
                color="primary"
              />
            }
            label="Estágio Fechado"
          />
        </Box>

        {formData.isClosed && (
          <Box>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isWon}
                  onChange={handleChange("isWon")}
                  color="primary"
                />
              }
              label="Marcar como Ganho"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isLost}
                  onChange={handleChange("isLost")}
                  color="primary"
                />
              }
              label="Marcar como Perdido"
            />
          </Box>
        )}

        <TextField
          fullWidth
          label="Auto-mover ao status do pedido (opcional)"
          variant="outlined"
          value={formData.autoMoveOnOrderStatus}
          onChange={handleChange("autoMoveOnOrderStatus")}
          className={classes.formField}
          placeholder="pending, confirmed, cancelled"
          helperText="Status do pedido que move automaticamente para este estágio"
        />
      </DialogContent>

      <DialogActions style={{ padding: "16px 24px" }}>
        <Button
          onClick={onClose}
          color="secondary"
          variant="outlined"
          className={classes.dialogButton}
          disabled={loading}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSubmit}
          color="primary"
          variant="contained"
          className={classes.dialogButton}
          disabled={loading}
        >
          {loading ? <CircularProgress size={20} /> : "Salvar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StageFormModal;

