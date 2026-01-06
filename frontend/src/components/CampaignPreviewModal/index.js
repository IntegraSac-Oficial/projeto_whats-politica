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
  Paper,
  Divider,
  IconButton,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import VisibilityIcon from "@material-ui/icons/Visibility";
import PersonIcon from "@material-ui/icons/Person";
import api from "../../services/api";
import toastError from "../../errors/toastError";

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
    padding: theme.spacing(3),
    minWidth: 400,
  },
  previewBox: {
    backgroundColor: "#DCF8C6",
    borderRadius: 10,
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    position: "relative",
    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      right: -8,
      width: 0,
      height: 0,
      borderLeft: "8px solid #DCF8C6",
      borderTop: "8px solid transparent",
      borderBottom: "8px solid transparent",
    },
  },
  originalBox: {
    backgroundColor: theme.palette.grey[100],
    borderRadius: 10,
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  contactInfo: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.background.default,
    borderRadius: 8,
  },
  label: {
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(0.5),
    fontSize: "0.85rem",
  },
  message: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  loading: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing(4),
  },
  errorText: {
    color: theme.palette.error.main,
    textAlign: "center",
    padding: theme.spacing(2),
  },
}));

const CampaignPreviewModal = ({ open, onClose, message, contactListId }) => {
  const classes = useStyles();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && message && contactListId) {
      fetchPreview();
    }
  }, [open, message, contactListId]);

  const fetchPreview = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/campaigns/preview", {
        params: { message, contactListId },
      });
      setPreview(data);
    } catch (err) {
      setError("Não foi possível gerar o preview. Verifique se há contatos na lista.");
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPreview(null);
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Box className={classes.titleText}>
          <VisibilityIcon />
          <Typography variant="h6">Preview da Mensagem</Typography>
        </Box>
        <IconButton size="small" onClick={handleClose} style={{ color: "inherit" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent className={classes.content}>
        {loading ? (
          <Box className={classes.loading}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Typography className={classes.errorText}>{error}</Typography>
        ) : preview ? (
          <>
            {preview.contact && (
              <Paper variant="outlined" className={classes.contactInfo}>
                <PersonIcon color="primary" />
                <Box>
                  <Typography variant="body2" style={{ fontWeight: "bold" }}>
                    {preview.contact.name || "Contato"}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {preview.contact.number}
                  </Typography>
                </Box>
              </Paper>
            )}

            <Typography className={classes.label}>Mensagem Original:</Typography>
            <Paper className={classes.originalBox} variant="outlined">
              <Typography variant="body2" className={classes.message}>
                {preview.original || message}
              </Typography>
            </Paper>

            <Divider style={{ margin: "16px 0" }} />

            <Typography className={classes.label}>Preview (como será enviada):</Typography>
            <Paper className={classes.previewBox} elevation={0}>
              <Typography variant="body2" className={classes.message}>
                {preview.preview}
              </Typography>
            </Paper>
          </>
        ) : (
          <Typography color="textSecondary" align="center">
            Selecione uma lista de contatos e digite uma mensagem para ver o preview.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="primary" variant="contained">
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CampaignPreviewModal;

