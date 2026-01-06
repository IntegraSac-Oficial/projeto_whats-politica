import React, { useState, useEffect, useReducer, useContext } from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { makeStyles } from "@material-ui/core/styles";
import Paper from "@material-ui/core/Paper";
import Button from "@material-ui/core/Button";
import Table from "@material-ui/core/Table";
import TableBody from "@material-ui/core/TableBody";
import TableCell from "@material-ui/core/TableCell";
import TableHead from "@material-ui/core/TableHead";
import TableRow from "@material-ui/core/TableRow";
import IconButton from "@material-ui/core/IconButton";
import SearchIcon from "@material-ui/icons/Search";
import TextField from "@material-ui/core/TextField";
import InputAdornment from "@material-ui/core/InputAdornment";

import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import DescriptionIcon from "@material-ui/icons/Description";
import PlayCircleOutlineIcon from "@material-ui/icons/PlayCircleOutline";
import PauseCircleOutlineIcon from "@material-ui/icons/PauseCircleOutline";
import StopIcon from "@material-ui/icons/Stop";
import GetAppIcon from "@material-ui/icons/GetApp";
import FileCopyIcon from "@material-ui/icons/FileCopy";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";

import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import CampaignModal from "../../components/CampaignModal";
import ConfirmationModal from "../../components/ConfirmationModal";
import CampaignsConfigModal from "../../components/CampaignsConfigModal";
import CampaignExportModal from "../../components/CampaignExportModal";
import CampaignTemplatesModal from "../../components/CampaignTemplatesModal";
import toastError from "../../errors/toastError";
import { isArray } from "lodash";
import { useDate } from "../../hooks/useDate";
import ForbiddenPage from "../../components/ForbiddenPage";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";

const reducer = (state, action) => {
  if (action.type === "LOAD_CAMPAIGNS") {
    const campaigns = action.payload;
    const newCampaigns = [];

    if (isArray(campaigns)) {
      campaigns.forEach((campaign) => {
        const campaignIndex = state.findIndex((u) => u.id === campaign.id);
        if (campaignIndex !== -1) {
          state[campaignIndex] = { ...state[campaignIndex], ...campaign };
        } else {
          newCampaigns.push(campaign);
        }
      });
    }

    return [...state, ...newCampaigns];
  }

  if (action.type === "UPDATE_CAMPAIGNS") {
    const campaign = action.payload;
    const campaignIndex = state.findIndex((u) => u.id === campaign.id);

    if (campaignIndex !== -1) {
      state[campaignIndex] = { ...state[campaignIndex], ...campaign };
      return [...state];
    } else {
      return [campaign, ...state];
    }
  }

  if (action.type === "DELETE_CAMPAIGN") {
    const campaignId = action.payload;

    const campaignIndex = state.findIndex((u) => u.id === campaignId);
    if (campaignIndex !== -1) {
      state.splice(campaignIndex, 1);
    }
    return [...state];
  }

  if (action.type === "RESET") {
    return [];
  }
};

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    overflowY: "auto",
    overflowX: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
  },
  searchField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  button: {
    borderRadius: "10px",
  },
  actionsCell: {
    whiteSpace: "nowrap",
  },
  actionsContainer: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    flexWrap: "nowrap",
  },
}));

const Campaigns = () => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [deletingCampaign, setDeletingCampaign] = useState(null);
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [campaigns, dispatch] = useReducer(reducer, []);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingCampaign, setExportingCampaign] = useState(null);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);

  const { user, socket } = useContext(AuthContext);

  const { datetimeToClient } = useDate();
  const { getPlanCompany } = usePlans();

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const planConfigs = await getPlanCompany(undefined, companyId);
      if (!planConfigs.plan.useCampaigns) {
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

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      fetchCampaigns();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, pageNumber]);

  useEffect(() => {
    const companyId = user.companyId;

    const onCompanyCampaign = (data) => {
      if (data.action === "update" || data.action === "create") {
        dispatch({ type: "UPDATE_CAMPAIGNS", payload: data.record });
      }
      if (data.action === "delete") {
        dispatch({ type: "DELETE_CAMPAIGN", payload: +data.id });
      }
    };

    socket.on(`company-${companyId}-campaign`, onCompanyCampaign);
    return () => {
      socket.off(`company-${companyId}-campaign`, onCompanyCampaign);
    };
  }, [user, socket]);

  const fetchCampaigns = async () => {
    try {
      const { data } = await api.get("/campaigns/", {
        params: { searchParam, pageNumber },
      });
      dispatch({ type: "LOAD_CAMPAIGNS", payload: data.records });
      setHasMore(data.hasMore);
      setLoading(false);
    } catch (err) {
      toastError(err);
    }
  };

  const handleOpenCampaignModal = () => {
    setSelectedCampaign(null);
    setCampaignModalOpen(true);
  };

  const handleCloseCampaignModal = () => {
    setSelectedCampaign(null);
    setCampaignModalOpen(false);
  };

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleEditCampaign = (campaign) => {
    setSelectedCampaign(campaign);
    setCampaignModalOpen(true);
  };

  const handleDeleteCampaign = async (campaignId) => {
    try {
      await api.delete(`/campaigns/${campaignId}`);
      toast.success(i18n.t("campaigns.toasts.deleted"));
    } catch (err) {
      toastError(err);
    }
    setDeletingCampaign(null);
    setSearchParam("");
    setPageNumber(1);
  };

  const loadMore = () => {
    setPageNumber((prevState) => prevState + 1);
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      loadMore();
    }
  };

  const formatStatus = (val) => {
    switch (val) {
      case "INATIVA":
        return "Inativa";
      case "PROGRAMADA":
        return "Programada";
      case "EM_ANDAMENTO":
        return "Em Andamento";
      case "CANCELADA":
        return "Cancelada";
      case "FINALIZADA":
        return "Finalizada";
      default:
        return val;
    }
  };

  const cancelCampaign = async (campaign) => {
    try {
      await api.post(`/campaigns/${campaign.id}/cancel`);
      toast.success(i18n.t("campaigns.toasts.cancel"));
      setPageNumber(1);
      fetchCampaigns();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const restartCampaign = async (campaign) => {
    try {
      await api.post(`/campaigns/${campaign.id}/restart`);
      toast.success(i18n.t("campaigns.toasts.restart"));
      setPageNumber(1);
      fetchCampaigns();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const stopCampaign = async (campaign) => {
    try {
      await api.post(`/campaigns/${campaign.id}/stop`);
      toast.success("Campanha finalizada");
      setPageNumber(1);
      fetchCampaigns();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleOpenConfigModal = () => {
    setConfigModalOpen(true);
  };

  const handleCloseConfigModal = () => {
    setConfigModalOpen(false);
  };

  const handleOpenExportModal = (campaign) => {
    setExportingCampaign(campaign);
    setExportModalOpen(true);
  };

  const handleCloseExportModal = () => {
    setExportingCampaign(null);
    setExportModalOpen(false);
  };

  const handleOpenTemplatesModal = () => {
    setTemplatesModalOpen(true);
  };

  const handleCloseTemplatesModal = () => {
    setTemplatesModalOpen(false);
  };

  const handleSelectTemplate = (template) => {
    // Ao selecionar um template, abre o modal de campanha com os dados do template
    setSelectedCampaign({
      ...template,
      id: null, // Para criar nova campanha
      name: "", // Limpa o nome para o usuário definir
    });
    setCampaignModalOpen(true);
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={
          deletingCampaign &&
          `${i18n.t("campaigns.confirmationModal.deleteTitle")} ${
            deletingCampaign.name
          }?`
        }
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={() => handleDeleteCampaign(deletingCampaign.id)}
      >
        {i18n.t("campaigns.confirmationModal.deleteMessage")}
      </ConfirmationModal>
      {campaignModalOpen && (
        <CampaignModal
          resetPagination={() => {
            setPageNumber(1);
            fetchCampaigns();
          }}
          open={campaignModalOpen}
          onClose={handleCloseCampaignModal}
          aria-labelledby="form-dialog-title"
          campaignId={selectedCampaign?.id || null}
          initialValues={selectedCampaign?.id ? null : selectedCampaign}
        />
      )}
      <CampaignsConfigModal
        open={configModalOpen}
        onClose={handleCloseConfigModal}
      />
      <CampaignExportModal
        open={exportModalOpen}
        onClose={handleCloseExportModal}
        campaignId={exportingCampaign?.id}
        campaignName={exportingCampaign?.name}
      />
      <CampaignTemplatesModal
        open={templatesModalOpen}
        onClose={handleCloseTemplatesModal}
        onSelectTemplate={handleSelectTemplate}
      />
      {user.profile === "user" ? (
        <ForbiddenPage />
      ) : (
        <>
          <MainHeader>
            <Title>{i18n.t("campaigns.title")}</Title>
            <MainHeaderButtonsWrapper>
              <TextField
                placeholder={i18n.t("campaigns.searchPlaceholder")}
                type="search"
                variant="outlined"
                size="small"
                value={searchParam}
                onChange={handleSearch}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon style={{ color: "gray" }} />
                    </InputAdornment>
                  ),
                }}
                className={classes.searchField}
              />
              <Button
                variant="contained"
                onClick={handleOpenTemplatesModal}
                color="primary"
                className={classes.button}
                startIcon={<FileCopyIcon />}
              >
                Templates
              </Button>
              <Button
                variant="contained"
                onClick={handleOpenConfigModal}
                color="primary"
                className={classes.button}
              >
                {i18n.t("Configurações")}
              </Button>
              <Button
                variant="contained"
                onClick={handleOpenCampaignModal}
                color="primary"
                className={classes.button}
              >
                {i18n.t("campaigns.buttons.add")}
              </Button>
            </MainHeaderButtonsWrapper>
          </MainHeader>
          <Paper
            className={classes.mainPaper}
            variant="outlined"
            onScroll={handleScroll}
          >
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.name")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.status")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.contactList")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.whatsapp")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.scheduledAt")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.completedAt")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.confirmation")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("campaigns.table.actions")}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <>
                  {campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell align="center">{campaign.name}</TableCell>
                      <TableCell align="center">
                        {formatStatus(campaign.status)}
                      </TableCell>
                      <TableCell align="center">
                        {campaign.contactListId
                          ? campaign.contactList?.name || "Não definida"
                          : "Não definida"}
                      </TableCell>
                      <TableCell align="center">
                        {campaign.whatsappId
                          ? campaign.whatsapp?.name || "Não definido"
                          : "Não definido"}
                      </TableCell>
                      <TableCell align="center">
                        {campaign.scheduledAt
                          ? datetimeToClient(campaign.scheduledAt)
                          : "Sem agendamento"}
                      </TableCell>
                      <TableCell align="center">
                        {campaign.completedAt
                          ? datetimeToClient(campaign.completedAt)
                          : "Não concluída"}
                      </TableCell>
                      <TableCell align="center">
                        {campaign.confirmation ? "Habilitada" : "Desabilitada"}
                      </TableCell>
                      <TableCell align="center" className={classes.actionsCell}>
                        <div className={classes.actionsContainer}>
                          {campaign.status === "EM_ANDAMENTO" && (
                            <>
                              <IconButton
                                onClick={() => cancelCampaign(campaign)}
                                title="Cancelar Campanha (pode ser reiniciada)"
                                size="small"
                              >
                                <PauseCircleOutlineIcon />
                              </IconButton>
                              <IconButton
                                onClick={() => stopCampaign(campaign)}
                                title="Parar Campanha (finalizar)"
                                size="small"
                              >
                                <StopIcon />
                              </IconButton>
                            </>
                          )}
                          {campaign.status === "CANCELADA" && (
                            <IconButton
                              onClick={() => restartCampaign(campaign)}
                              title="Reiniciar Campanha"
                              size="small"
                            >
                              <PlayCircleOutlineIcon />
                            </IconButton>
                          )}
                          <IconButton
                            onClick={() =>
                              history.push(`/campaign/${campaign.id}/report`)
                            }
                            size="small"
                            title="Ver Relatório"
                          >
                            <DescriptionIcon />
                          </IconButton>
                          <IconButton
                            onClick={() => handleOpenExportModal(campaign)}
                            size="small"
                            title="Exportar Relatório"
                          >
                            <GetAppIcon />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleEditCampaign(campaign)}
                            title="Editar Campanha"
                          >
                            <EditIcon />
                          </IconButton>

                          <IconButton
                            size="small"
                            onClick={(e) => {
                              setConfirmModalOpen(true);
                              setDeletingCampaign(campaign);
                            }}
                            title="Excluir Campanha"
                          >
                            <DeleteOutlineIcon />
                          </IconButton>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {loading && <TableRowSkeleton columns={8} />}
                </>
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
    </MainContainer>
  );
};

export default Campaigns;
