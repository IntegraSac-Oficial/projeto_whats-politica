import React, { useState, useEffect, useContext } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  TextField,
} from "@material-ui/core";
import {
  TrendingUp,
  AttachMoney,
  CheckCircle,
  Cancel,
  Timeline,
} from "@material-ui/icons";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useToast } from "../../hooks/useToast";
import api from "../../services/api";
import { format } from "date-fns";
import { alpha } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  dashboardContainer: {
    padding: theme.spacing(3),
  },
  metricCard: {
    height: "100%",
    borderRadius: 12,
    transition: "transform 0.2s, box-shadow 0.2s",
    "&:hover": {
      transform: "translateY(-4px)",
      boxShadow: theme.shadows[8],
    },
  },
  metricCardContent: {
    padding: theme.spacing(2.5),
  },
  metricIcon: {
    fontSize: 40,
    marginBottom: theme.spacing(1),
  },
  metricValue: {
    fontSize: "2rem",
    fontWeight: "bold",
    marginBottom: theme.spacing(0.5),
  },
  metricLabel: {
    fontSize: "0.875rem",
    color: theme.palette.text.secondary,
  },
  chartContainer: {
    padding: theme.spacing(2),
    borderRadius: 12,
    height: "100%",
    minHeight: 300,
  },
  chartTitle: {
    marginBottom: theme.spacing(2),
    fontWeight: 600,
  },
  filterContainer: {
    marginBottom: theme.spacing(3),
    display: "flex",
    gap: theme.spacing(2),
    flexWrap: "wrap",
  },
  filterField: {
    minWidth: 200,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: 400,
  },
  stageMetric: {
    padding: theme.spacing(1),
    borderRadius: 8,
    marginBottom: theme.spacing(1),
    backgroundColor: alpha(theme.palette.background.paper, 0.5),
  },
  stageName: {
    fontWeight: 600,
    marginBottom: theme.spacing(0.5),
  },
  stageStats: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.875rem",
  },
}));

const PipelineDashboard = ({ pipelineId, pipelines = [] }) => {
  const classes = useStyles();
  const toast = useToast();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [selectedPipeline, setSelectedPipeline] = useState(
    pipelineId ? String(pipelineId) : "all"
  );
  const [dateStart, setDateStart] = useState(
    format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd")
  );
  const [dateEnd, setDateEnd] = useState(format(new Date(), "yyyy-MM-dd"));

  useEffect(() => {
    fetchStatistics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPipeline, dateStart, dateEnd]);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const pipelineParam = selectedPipeline === "all" ? "all" : selectedPipeline;
      const { data } = await api.get(
        `/pipelines/${pipelineParam}/statistics`,
        {
          params: {
            dateStart,
            dateEnd,
          },
        }
      );
      setStatistics(data);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar estatísticas.");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value || 0);
  };

  if (loading) {
    return (
      <Box className={classes.loadingContainer}>
        <CircularProgress />
      </Box>
    );
  }

  if (!statistics) {
    return (
      <Box className={classes.loadingContainer}>
        <Typography>Nenhum dado disponível</Typography>
      </Box>
    );
  }

  return (
    <Box className={classes.dashboardContainer}>
      <Box className={classes.filterContainer}>
        <FormControl variant="outlined" className={classes.filterField}>
          <InputLabel>Pipeline</InputLabel>
          <Select
            value={selectedPipeline}
            onChange={(e) => setSelectedPipeline(e.target.value)}
            label="Pipeline"
          >
            <MenuItem value="all">Todos</MenuItem>
            {pipelines.map((pipeline) => (
              <MenuItem key={pipeline.id} value={pipeline.id}>
                {pipeline.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Data Início"
          type="date"
          value={dateStart}
          onChange={(e) => setDateStart(e.target.value)}
          variant="outlined"
          className={classes.filterField}
          InputLabelProps={{
            shrink: true,
          }}
        />

        <TextField
          label="Data Fim"
          type="date"
          value={dateEnd}
          onChange={(e) => setDateEnd(e.target.value)}
          variant="outlined"
          className={classes.filterField}
          InputLabelProps={{
            shrink: true,
          }}
        />
      </Box>

      <Grid container spacing={3}>
        {/* Cards de Métricas */}
        <Grid item xs={12} sm={6} md={3}>
          <Card className={classes.metricCard}>
            <CardContent className={classes.metricCardContent}>
              <TrendingUp
                className={classes.metricIcon}
                style={{ color: "#4254cb" }}
              />
              <Typography className={classes.metricValue}>
                {statistics.totalOpportunities || 0}
              </Typography>
              <Typography className={classes.metricLabel}>
                Total de Oportunidades
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card className={classes.metricCard}>
            <CardContent className={classes.metricCardContent}>
              <AttachMoney
                className={classes.metricIcon}
                style={{ color: "#06c270" }}
              />
              <Typography className={classes.metricValue}>
                {formatCurrency(statistics.totalValue || 0)}
              </Typography>
              <Typography className={classes.metricLabel}>
                Valor Total
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card className={classes.metricCard}>
            <CardContent className={classes.metricCardContent}>
              <CheckCircle
                className={classes.metricIcon}
                style={{ color: "#06c270" }}
              />
              <Typography className={classes.metricValue}>
                {formatCurrency(statistics.wonValue || 0)}
              </Typography>
              <Typography className={classes.metricLabel}>
                Valor Ganho
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card className={classes.metricCard}>
            <CardContent className={classes.metricCardContent}>
              <Timeline
                className={classes.metricIcon}
                style={{ color: "#4254cb" }}
              />
              <Typography className={classes.metricValue}>
                {statistics.conversionRate?.toFixed(1) || 0}%
              </Typography>
              <Typography className={classes.metricLabel}>
                Taxa de Conversão
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Gráfico de Valor por Estágio */}
        <Grid item xs={12} md={6}>
          <Paper className={classes.chartContainer}>
            <Typography variant="h6" className={classes.chartTitle}>
              Valor por Estágio
            </Typography>
            <Box>
              {statistics.stageMetrics?.map((stage) => (
                <Box key={stage.stageId} className={classes.stageMetric}>
                  <Typography className={classes.stageName}>
                    {stage.stageName}
                  </Typography>
                  <Box className={classes.stageStats}>
                    <Typography>
                      {stage.count} {stage.count === 1 ? "oportunidade" : "oportunidades"}
                    </Typography>
                    <Typography style={{ fontWeight: 600 }}>
                      {formatCurrency(stage.value)}
                    </Typography>
                  </Box>
                  {stage.avgDaysInStage > 0 && (
                    <Typography variant="caption" color="textSecondary">
                      Tempo médio: {stage.avgDaysInStage} dias
                    </Typography>
                  )}
                </Box>
              ))}
              {(!statistics.stageMetrics || statistics.stageMetrics.length === 0) && (
                <Typography color="textSecondary">
                  Nenhum dado disponível
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Resumo de Status */}
        <Grid item xs={12} md={6}>
          <Paper className={classes.chartContainer}>
            <Typography variant="h6" className={classes.chartTitle}>
              Resumo por Status
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Box textAlign="center">
                  <CheckCircle style={{ fontSize: 48, color: "#06c270" }} />
                  <Typography variant="h5" style={{ marginTop: 8 }}>
                    {formatCurrency(statistics.wonValue || 0)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Ganho
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box textAlign="center">
                  <Cancel style={{ fontSize: 48, color: "#e53935" }} />
                  <Typography variant="h5" style={{ marginTop: 8 }}>
                    {formatCurrency(statistics.lostValue || 0)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Perdido
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12}>
                <Box textAlign="center" style={{ marginTop: 16 }}>
                  <Timeline style={{ fontSize: 48, color: "#4254cb" }} />
                  <Typography variant="h5" style={{ marginTop: 8 }}>
                    {formatCurrency(statistics.openValue || 0)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Em Aberto
                  </Typography>
                </Box>
              </Grid>
              {statistics.forecast > 0 && (
                <Grid item xs={12}>
                  <Box
                    textAlign="center"
                    style={{
                      marginTop: 16,
                      padding: 16,
                      backgroundColor: alpha("#4254cb", 0.1),
                      borderRadius: 8,
                    }}
                  >
                    <Typography variant="h6" style={{ color: "#4254cb" }}>
                      Previsão de Receita
                    </Typography>
                    <Typography variant="h4" style={{ color: "#4254cb", fontWeight: "bold" }}>
                      {formatCurrency(statistics.forecast || 0)}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Baseado em probabilidades
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default PipelineDashboard;

