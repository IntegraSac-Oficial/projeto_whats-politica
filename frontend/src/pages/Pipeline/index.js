import React, { useState, useEffect, useContext } from "react";
import { makeStyles } from "@material-ui/core/styles";
import api from "../../services/api";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useToast } from "../../hooks/useToast";
import { i18n } from "../../translate/i18n";
import { useHistory } from "react-router-dom";
import usePlans from "../../hooks/usePlans";
import {
  Box,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  CircularProgress,
  Typography,
  InputAdornment,
} from "@material-ui/core";
import AddIcon from "@material-ui/icons/Add";
import SettingsIcon from "@material-ui/icons/Settings";
import SearchIcon from "@material-ui/icons/Search";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import PipelineBoard from "./PipelineBoard";
import PipelineModal from "./PipelineModal";
import OpportunityModal from "./OpportunityModal";
import PipelineDashboard from "./PipelineDashboard";
import ConvertOpportunityToOrderModal from "./ConvertOpportunityToOrderModal";
import { alpha } from "@material-ui/core/styles";
import { Tabs, Tab } from "@material-ui/core";
import BarChartIcon from "@material-ui/icons/BarChart";
import ViewColumnIcon from "@material-ui/icons/ViewColumn";

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    display: "flex",
    overflowX: "auto",
    ...theme.scrollbarStyles,
    border: "none",
    backgroundColor: alpha(theme.palette.background.default, 0.7),
    height: "calc(100vh - 120px)",
  },
  button: {
    borderRadius: "10px",
    textTransform: "none",
    fontWeight: 500,
  },
  headerContainer: {
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.paper,
    borderRadius: "10px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  },
  headerTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    paddingBottom: theme.spacing(1),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  headerBottomRow: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(2),
    flexWrap: "wrap",
  },
  pipelineSelect: {
    minWidth: 220,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  searchField: {
    flex: 1,
    minWidth: 250,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  viewTabs: {
    minHeight: 40,
    "& .MuiTab-root": {
      minHeight: 40,
      textTransform: "none",
      fontWeight: 500,
      fontSize: "0.875rem",
    },
  },
  actionButtons: {
    display: "flex",
    gap: theme.spacing(1),
    alignItems: "center",
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "calc(100vh - 200px)",
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "calc(100vh - 200px)",
    color: theme.palette.text.secondary,
  },
}));

const Pipeline = () => {
  const classes = useStyles();
  const toast = useToast();
  const history = useHistory();
  const { user, socket } = useContext(AuthContext);
  const { getPlanCompany } = usePlans();

  const [pipelines, setPipelines] = useState([]);
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [stages, setStages] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [searchParam, setSearchParam] = useState("");
  const [pipelineModalOpen, setPipelineModalOpen] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState(null); // Pipeline sendo editado no modal
  const [opportunityModalOpen, setOpportunityModalOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("board"); // 'board' ou 'dashboard'
  const [convertOrderModalOpen, setConvertOrderModalOpen] = useState(false);
  const [opportunityToConvert, setOpportunityToConvert] = useState(null);
  const [originalStageId, setOriginalStageId] = useState(null); // Para reverter se cancelar

  useEffect(() => {
    checkPipelineAccess();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedPipeline) {
      fetchStages();
      fetchOpportunities();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPipeline, searchParam]);

  useEffect(() => {
    if (!socket) return;

    const handlePipelineUpdate = (data) => {
      if (data.action === "create" || data.action === "update") {
        fetchPipelines();
      } else if (data.action === "delete") {
        fetchPipelines();
        if (selectedPipeline?.id === data.pipelineId) {
          setSelectedPipeline(null);
        }
      }
    };

    const handleStageUpdate = (data) => {
      if (selectedPipeline?.id === data.pipelineId) {
        fetchStages();
      }
    };

    const handleOpportunityUpdate = (data) => {
      const opportunityPipelineId = data.pipelineId || data.opportunity?.pipelineId;
      
      // Se a oportunidade foi deletada do pipeline atual, remover da lista
      if (data.action === "delete") {
        if (selectedPipeline?.id === opportunityPipelineId || !opportunityPipelineId) {
          fetchOpportunities();
        }
      }
      // Se a oportunidade foi criada no pipeline atual, adicionar à lista
      else if (data.action === "create") {
        if (selectedPipeline?.id === opportunityPipelineId) {
          fetchOpportunities();
        }
      }
      // Se a oportunidade foi movida de estágio (drag & drop), atualizar lista
      else if (data.action === "move") {
        if (selectedPipeline?.id === opportunityPipelineId) {
          fetchOpportunities();
        }
      }
      // Se a oportunidade foi atualizada no pipeline atual, atualizar lista
      else if (data.action === "update") {
        if (selectedPipeline?.id === opportunityPipelineId) {
          fetchOpportunities();
        }
      }
      // Se a oportunidade foi movida de/para o pipeline atual, atualizar
      else if (data.action === "pipeline_change") {
        // Se saiu do pipeline atual OU chegou no pipeline atual, atualizar
        if (selectedPipeline?.id === data.oldPipelineId || 
            selectedPipeline?.id === data.newPipelineId ||
            selectedPipeline?.id === opportunityPipelineId) {
          fetchOpportunities();
        }
      }
    };

    socket.on(`company-${user.companyId}-pipeline`, handlePipelineUpdate);
    socket.on(`company-${user.companyId}-pipelineStage`, handleStageUpdate);
    socket.on(`company-${user.companyId}-opportunity`, handleOpportunityUpdate);

    return () => {
      socket.off(`company-${user.companyId}-pipeline`, handlePipelineUpdate);
      socket.off(`company-${user.companyId}-pipelineStage`, handleStageUpdate);
      socket.off(`company-${user.companyId}-opportunity`, handleOpportunityUpdate);
    };
  }, [socket, user.companyId, selectedPipeline]);

  const checkPipelineAccess = async () => {
    try {
      if (!user?.companyId) {
        toast.error("Erro ao verificar acesso ao Pipeline.");
        history.push("/tickets");
        return;
      }

      // Verificar se o plano permite pipeline
      const planConfigs = await getPlanCompany(undefined, user.companyId);
      if (!planConfigs?.plan?.usePipeline) {
        toast.error("Seu plano não permite acesso ao Pipeline. Entre em contato com o administrador.");
        history.push("/tickets");
        return;
      }

      // Verificar permissão do usuário (admins têm acesso automático)
      if (user.profile !== "admin" && user.allowPipeline !== "enabled") {
        toast.error("Você não tem permissão para acessar o Pipeline. Entre em contato com o administrador.");
        history.push("/tickets");
        return;
      }

      fetchPipelines();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao verificar acesso ao Pipeline.");
      history.push("/tickets");
    }
  };

  const fetchPipelines = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/pipelines", {
        params: {
          status: true,
        },
      });
      setPipelines(data.records || []);
      
      // Selecionar primeiro pipeline se não houver selecionado
      if (data.records?.length > 0 && !selectedPipeline) {
        setSelectedPipeline(data.records[0]);
      }
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar pipelines.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStages = async () => {
    if (!selectedPipeline) return;

    try {
      const { data } = await api.get(`/pipelines/${selectedPipeline.id}/stages`);
      setStages(data || []);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar estágios.");
    }
  };

  const fetchOpportunities = async () => {
    if (!selectedPipeline) return;

    try {
      const { data } = await api.get("/opportunities", {
        params: {
          pipelineId: selectedPipeline.id,
          searchParam: searchParam || undefined,
        },
      });
      setOpportunities(data.records || []);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar oportunidades.");
    }
  };

  const handleCardMove = async (opportunityId, newStageId, opportunity = null) => {
    // Verificar se o stage de destino é "Converter" ou "Convertido"
    const targetStage = stages.find(s => s.id === newStageId);
    const isConversionStage = targetStage && (
      targetStage.name.toLowerCase() === "converter" || 
      targetStage.name.toLowerCase() === "convertido"
    );

    // Verificar se está no pipeline de Leads
    const isLeadsPipeline = selectedPipeline?.type === "leads" || 
                            selectedPipeline?.name?.toLowerCase().includes("lead");

    if (isConversionStage && isLeadsPipeline) {
      // Interceptar e abrir modal de conversão
      const opp = opportunity || opportunities.find(o => 
        o.id === Number(opportunityId) || o.id.toString() === opportunityId.toString()
      );
      if (opp) {
        setOpportunityToConvert(opp);
        setOriginalStageId(opp.stageId); // Guardar stage original para reverter
        setConvertOrderModalOpen(true);
      } else {
        console.error("Oportunidade não encontrada para conversão:", opportunityId);
        toast.error("Erro: Oportunidade não encontrada");
      }
      return; // Não mover ainda, aguardar confirmação do modal
    }

    // Movimento normal
    try {
      await api.put(`/opportunities/${opportunityId}/stage`, {
        stageId: newStageId,
      });
      // O socket atualizará automaticamente
      toast.success("Oportunidade movida com sucesso.");
    } catch (err) {
      console.error(err);
      const errorMessage =
        err.response?.data?.message || "Erro ao mover oportunidade.";
      toast.error(errorMessage);
      fetchOpportunities(); // Recarregar em caso de erro
    }
  };

  const handleOpenNewOpportunityModal = (stageId) => {
    setSelectedOpportunity(null);
    setOpportunityModalOpen(true);
  };

  const handleOpenOpportunityModal = (opportunity) => {
    setSelectedOpportunity(opportunity);
    setOpportunityModalOpen(true);
  };

  const handleConvertOrderCancel = () => {
    // Reverter para o stage original se cancelar
    if (opportunityToConvert && originalStageId) {
      api.put(`/opportunities/${opportunityToConvert.id}/stage`, {
        stageId: originalStageId,
      }).catch(err => {
        console.error("Erro ao reverter oportunidade:", err);
        fetchOpportunities(); // Recarregar em caso de erro
      });
    }
    setConvertOrderModalOpen(false);
    setOpportunityToConvert(null);
    setOriginalStageId(null);
  };

  const handleConvertOrderConfirm = async (orderData) => {
    if (!opportunityToConvert) return;

    try {
      // Converter oportunidade em pedido com dados editados
      const { data } = await api.post(
        `/opportunities/${opportunityToConvert.id}/convert-to-order`,
        {
          items: orderData.items,
          discount: orderData.discount || 0,
          notes: orderData.notes || ""
        }
      );

      toast.success("Oportunidade convertida em pedido com sucesso!");
      
      // Fechar modal
      setConvertOrderModalOpen(false);
      setOpportunityToConvert(null);
      setOriginalStageId(null);

      // Atualizar lista (o WebSocket também atualizará)
      setTimeout(() => {
        fetchOpportunities();
      }, 500);
    } catch (err) {
      console.error("Erro ao converter oportunidade:", err);
      const errorMessage = err.response?.data?.message || "Erro ao converter oportunidade.";
      toast.error(errorMessage);
      
      // Reverter para o stage original em caso de erro
      if (originalStageId) {
        try {
          await api.put(`/opportunities/${opportunityToConvert.id}/stage`, {
            stageId: originalStageId,
          });
        } catch (revertErr) {
          console.error("Erro ao reverter oportunidade:", revertErr);
        }
      }
    }
  };

  const handleCloseOpportunityModal = () => {
    setOpportunityModalOpen(false);
    setSelectedOpportunity(null);
  };

  const handleDeleteOpportunity = async (opportunityId) => {
    if (!window.confirm("Tem certeza que deseja excluir esta oportunidade?")) {
      return;
    }

    try {
      await api.delete(`/opportunities/${opportunityId}`);
      toast.success("Oportunidade excluída com sucesso.");
      fetchOpportunities();
    } catch (err) {
      console.error(err);
      const errorMessage =
        err.response?.data?.message || "Erro ao excluir oportunidade.";
      toast.error(errorMessage);
    }
  };

  // Preparar lanes para o board
  const lanes = stages.map((stage) => ({
    id: stage.id,
    title: stage.name,
    color: stage.color,
    stageName: stage.name, // Nome completo do stage para verificação
    cards: opportunities
      .filter((opp) => opp.stageId === stage.id)
      .map((opp) => ({
        id: opp.id,
        title: opp.title,
        value: opp.value,
        contact: opp.contact,
        user: opp.user,
        expectedCloseDate: opp.expectedCloseDate,
        probabilityRate: opp.probabilityRate,
        status: opp.status,
        priority: opp.priority,
      })),
    totalValue: opportunities
      .filter((opp) => opp.stageId === stage.id)
      .reduce((sum, opp) => sum + (parseFloat(opp.value) || 0), 0),
    leadCount: opportunities.filter((opp) => opp.stageId === stage.id).length,
  }));

  return (
    <MainContainer>
      <MainHeader>
        <Title>{i18n.t("pipeline.title")}</Title>
        <MainHeaderButtonsWrapper>
          <Tooltip title="Criar Pipeline">
            <IconButton
              onClick={() => {
                setEditingPipeline(null); // Criar novo pipeline
                setPipelineModalOpen(true);
              }}
              className={classes.button}
              color="primary"
            >
              <AddIcon />
            </IconButton>
          </Tooltip>
          {selectedPipeline && (
            <Tooltip title="Gerenciar Pipeline">
              <IconButton
                onClick={() => {
                  setSelectedOpportunity(null);
                  setEditingPipeline(selectedPipeline); // Editar pipeline selecionado
                  setPipelineModalOpen(true);
                }}
                className={classes.button}
                color="primary"
              >
                <SettingsIcon />
              </IconButton>
            </Tooltip>
          )}
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Box className={classes.headerContainer}>
        {/* Linha Inferior: Filtros e Visualização */}
        <Box className={classes.headerBottomRow}>
          <FormControl variant="outlined" className={classes.pipelineSelect} size="small">
            <InputLabel>Pipeline</InputLabel>
            <Select
              value={selectedPipeline?.id || ""}
              onChange={(e) => {
                const pipeline = pipelines.find((p) => p.id === e.target.value);
                setSelectedPipeline(pipeline);
              }}
              label="Pipeline"
            >
              {pipelines.map((pipeline) => (
                <MenuItem key={pipeline.id} value={pipeline.id}>
                  {pipeline.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {viewMode === "board" && (
            <TextField
              className={classes.searchField}
              placeholder="Buscar oportunidades..."
              variant="outlined"
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon style={{ color: "rgba(0, 0, 0, 0.54)", fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
            />
          )}

          <Tabs
            value={viewMode}
            onChange={(e, newValue) => setViewMode(newValue)}
            indicatorColor="primary"
            textColor="primary"
            className={classes.viewTabs}
          >
            <Tab
              icon={<ViewColumnIcon style={{ marginBottom: 0 }} />}
              label="Board"
              value="board"
            />
            <Tab
              icon={<BarChartIcon style={{ marginBottom: 0 }} />}
              label="Dashboard"
              value="dashboard"
            />
          </Tabs>
        </Box>
      </Box>

      {loading && (
        <Box className={classes.loadingContainer}>
          <CircularProgress />
        </Box>
      )}

      {!loading && !selectedPipeline && pipelines.length === 0 && (
        <Box className={classes.emptyState}>
          <Typography variant="h6" gutterBottom>
            Nenhum pipeline encontrado
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Crie um pipeline para começar a gerenciar oportunidades
          </Typography>
        </Box>
      )}

      {selectedPipeline && !loading && viewMode === "board" && (
        <Box className={classes.mainPaper}>
          {lanes.length === 0 ? (
            <Box className={classes.emptyState}>
              <Typography variant="h6" gutterBottom>
                Nenhum estágio encontrado
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Adicione estágios ao pipeline para começar
              </Typography>
            </Box>
          ) : (
            <PipelineBoard
              lanes={lanes}
              onCardMove={handleCardMove}
              onOpenNewOpportunityModal={handleOpenNewOpportunityModal}
              onOpenOpportunityModal={handleOpenOpportunityModal}
              onDeleteOpportunity={handleDeleteOpportunity}
              pipelineId={selectedPipeline.id}
            />
          )}
        </Box>
      )}

      {!loading && viewMode === "dashboard" && (
        <PipelineDashboard
          pipelineId={selectedPipeline?.id || "all"}
          pipelines={pipelines}
        />
      )}

      {pipelineModalOpen && (
        <PipelineModal
          open={pipelineModalOpen}
          onClose={() => {
            setPipelineModalOpen(false);
            setEditingPipeline(null);
          }}
          pipeline={editingPipeline}
          onSave={() => {
            setPipelineModalOpen(false);
            setEditingPipeline(null);
            fetchPipelines();
          }}
        />
      )}

      {opportunityModalOpen && (
        <OpportunityModal
          open={opportunityModalOpen}
          onClose={handleCloseOpportunityModal}
          opportunity={selectedOpportunity}
          pipelineId={selectedPipeline?.id}
          stages={stages}
          onSave={() => {
            handleCloseOpportunityModal();
            fetchOpportunities();
          }}
        />
      )}

      {convertOrderModalOpen && opportunityToConvert && (
        <ConvertOpportunityToOrderModal
          open={convertOrderModalOpen}
          onClose={handleConvertOrderCancel}
          opportunity={opportunityToConvert}
          onConfirm={handleConvertOrderConfirm}
        />
      )}
    </MainContainer>
  );
};

export default Pipeline;

