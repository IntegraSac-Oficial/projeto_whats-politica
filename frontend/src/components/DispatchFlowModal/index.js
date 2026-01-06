import React, { useState, useEffect, useRef } from "react";
import { useHistory } from "react-router-dom";

import Select from "@material-ui/core/Select";
import FormControl from "@material-ui/core/FormControl";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import { Grid, makeStyles, Box, Typography } from "@material-ui/core";
import { GitBranch, AlertTriangle } from "lucide-react";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import useToast from "../../hooks/useToast";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  maxWidth: {
    width: "100%",
  },
  formControl: {
    margin: theme.spacing(1, 0),
    minWidth: "100%",
  },
  selectMenu: {
    height: 40,
    minHeight: 40,
    borderRadius: 12,
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: 12,
    },
    "&.MuiOutlinedInput-root": {
      fontSize: "0.9rem",
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
  menuItem: {
    fontSize: "0.9rem",
    height: 36,
    minHeight: 36,
    paddingTop: 4,
    paddingBottom: 4,
  },
  inputLabel: {
    fontSize: "0.9rem",
    transform: "translate(14px, 12px) scale(1)",
    "&.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  modalContent: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
  formContainer: {
    width: "100%",
    margin: "0 auto",
  },
  flowIcon: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    marginRight: 8,
    display: "inline-block",
    backgroundColor: theme.palette.primary.main,
  },
  warningBox: {
    display: "flex",
    alignItems: "flex-start",
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.5),
    marginTop: theme.spacing(2),
    backgroundColor: theme.palette.warning.light + "20",
    border: `1px solid ${theme.palette.warning.main}40`,
    borderRadius: 8,
  },
  warningIcon: {
    color: theme.palette.warning.main,
    flexShrink: 0,
    marginTop: 2,
  },
  warningText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    lineHeight: 1.5,
  },
  flowDescription: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    marginTop: 4,
  },
  noFlowsMessage: {
    textAlign: "center",
    padding: theme.spacing(3),
    color: theme.palette.text.secondary,
  },
}));

const DispatchFlowModal = ({
  modalOpen,
  onClose,
  ticketId,
  ticket,
}) => {
  const history = useHistory();
  const classes = useStyles();
  const toast = useToast();
  const isMounted = useRef(true);

  const [flows, setFlows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingFlows, setLoadingFlows] = useState(true);
  const [selectedFlow, setSelectedFlow] = useState("");

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Carregar fluxos ativos
  useEffect(() => {
    const loadFlows = async () => {
      if (!modalOpen) return;
      
      setLoadingFlows(true);
      try {
        const { data } = await api.get("/flowbuilder");
        const flowsList = data.flows || [];
        // Filtrar apenas fluxos ativos
        const activeFlows = flowsList.filter((flow) => flow.active === true);
        
        if (isMounted.current) {
          setFlows(activeFlows);
        }
      } catch (err) {
        toastError(err);
      } finally {
        if (isMounted.current) {
          setLoadingFlows(false);
        }
      }
    };

    loadFlows();
  }, [modalOpen]);

  const handleClose = () => {
    onClose();
    setSelectedFlow("");
  };

  const handleDispatchFlow = async () => {
    if (!ticketId || !isMounted.current) return;
    if (!selectedFlow || selectedFlow === "") return;

    setLoading(true);
    try {
      await api.post(`/tickets/${ticketId}/dispatch-flow`, {
        flowId: selectedFlow,
      });

      if (!isMounted.current) return;

      toast.success(i18n.t("dispatchFlowModal.success"));
      
      setLoading(false);
      history.push("/tickets/");
      handleClose();
    } catch (err) {
      if (!isMounted.current) return;
      setLoading(false);
      toastError(err);
    }
  };

  const selectedFlowData = flows.find((f) => f.id === selectedFlow);

  return (
    <StandardModal
      open={modalOpen}
      onClose={handleClose}
      onConfirm={handleDispatchFlow}
      title={i18n.t("dispatchFlowModal.title")}
      maxWidth="sm"
      titleIcon={<GitBranch size={20} />}
      confirmationText={i18n.t("dispatchFlowModal.buttons.ok")}
      cancelText={i18n.t("dispatchFlowModal.buttons.cancel")}
      loading={loading}
      disableConfirmButton={selectedFlow === "" || loadingFlows}
      useButtonSpinner={true}
      disableBackdropClick={true}
      disableEscapeKeyDown={true}
    >
      <div
        className={classes.modalContent}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={classes.formContainer}>
          {loadingFlows ? (
            <Typography className={classes.noFlowsMessage}>
              {i18n.t("dispatchFlowModal.loading")}
            </Typography>
          ) : flows.length === 0 ? (
            <Typography className={classes.noFlowsMessage}>
              {i18n.t("dispatchFlowModal.noFlows")}
            </Typography>
          ) : (
            <>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControl
                    variant="outlined"
                    fullWidth
                    className={classes.formControl}
                  >
                    <InputLabel className={classes.inputLabel}>
                      {i18n.t("dispatchFlowModal.fieldLabel")}
                    </InputLabel>
                    <Select
                      value={selectedFlow}
                      onChange={(e) => setSelectedFlow(e.target.value)}
                      label={i18n.t("dispatchFlowModal.fieldLabel")}
                      className={classes.selectMenu}
                      MenuProps={{
                        anchorOrigin: {
                          vertical: "bottom",
                          horizontal: "left",
                        },
                        transformOrigin: {
                          vertical: "top",
                          horizontal: "left",
                        },
                        getContentAnchorEl: null,
                      }}
                      renderValue={(selected) => {
                        const flow = flows.find((f) => f.id === selected);
                        return (
                          <Box display="flex" alignItems="center">
                            <span className={classes.flowIcon} />
                            {flow ? flow.name : i18n.t("dispatchFlowModal.selectFlow")}
                          </Box>
                        );
                      }}
                    >
                      {flows.map((flow) => (
                        <MenuItem
                          key={flow.id}
                          value={flow.id}
                          className={classes.menuItem}
                        >
                          <Box display="flex" alignItems="center">
                            <span className={classes.flowIcon} />
                            {flow.name}
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              {/* Aviso sobre o comportamento */}
              <Box className={classes.warningBox}>
                <AlertTriangle size={18} className={classes.warningIcon} />
                <Typography className={classes.warningText}>
                  {i18n.t("dispatchFlowModal.warning")}
                </Typography>
              </Box>
            </>
          )}
        </div>
      </div>
    </StandardModal>
  );
};

export default DispatchFlowModal;

