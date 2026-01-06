import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Checkbox,
  CircularProgress,
  IconButton,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import GetAppIcon from "@material-ui/icons/GetApp";
import DescriptionIcon from "@material-ui/icons/Description";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";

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
  section: {
    marginBottom: theme.spacing(3),
  },
  sectionTitle: {
    fontWeight: "bold",
    marginBottom: theme.spacing(1),
  },
  optionsBox: {
    paddingLeft: theme.spacing(2),
  },
}));

const CampaignExportModal = ({ open, onClose, campaignId, campaignName }) => {
  const classes = useStyles();
  const toast = useToast();
  const [format, setFormat] = useState("xlsx");
  const [includeMessage, setIncludeMessage] = useState(false);
  const [includeErrorDetails, setIncludeErrorDetails] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/campaigns/${campaignId}/export`, {
        params: {
          format,
          includeMessage,
          includeErrorDetails,
        },
        responseType: "blob",
      });

      // Criar link para download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      
      const extension = format === "xlsx" ? "xlsx" : "csv";
      const filename = `campanha_${campaignName || campaignId}_${new Date().toISOString().split("T")[0]}.${extension}`;
      link.setAttribute("download", filename);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Relatório exportado com sucesso!");
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm">
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Box className={classes.titleText}>
          <GetAppIcon />
          <Typography variant="h6">Exportar Relatório</Typography>
        </Box>
        <IconButton size="small" onClick={onClose} style={{ color: "inherit" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent className={classes.content}>
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>Formato:</Typography>
          <FormControl component="fieldset">
            <RadioGroup value={format} onChange={(e) => setFormat(e.target.value)}>
              <FormControlLabel
                value="xlsx"
                control={<Radio color="primary" />}
                label={
                  <Box display="flex" alignItems="center" gap={1}>
                    <DescriptionIcon fontSize="small" style={{ color: "#217346" }} />
                    <Typography>Excel (.xlsx)</Typography>
                  </Box>
                }
              />
              <FormControlLabel
                value="csv"
                control={<Radio color="primary" />}
                label={
                  <Box display="flex" alignItems="center" gap={1}>
                    <DescriptionIcon fontSize="small" style={{ color: "#666" }} />
                    <Typography>CSV (.csv)</Typography>
                  </Box>
                }
              />
            </RadioGroup>
          </FormControl>
        </Box>

        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>Opções:</Typography>
          <Box className={classes.optionsBox}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={includeMessage}
                  onChange={(e) => setIncludeMessage(e.target.checked)}
                  color="primary"
                />
              }
              label="Incluir conteúdo das mensagens"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={includeErrorDetails}
                  onChange={(e) => setIncludeErrorDetails(e.target.checked)}
                  color="primary"
                />
              }
              label="Incluir detalhes de erros"
            />
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="default">
          Cancelar
        </Button>
        <Button
          onClick={handleExport}
          color="primary"
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={20} /> : <GetAppIcon />}
        >
          {loading ? "Exportando..." : "Exportar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CampaignExportModal;

