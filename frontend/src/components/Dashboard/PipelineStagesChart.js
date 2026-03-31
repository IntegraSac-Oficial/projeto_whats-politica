import React, { useState, useEffect, useMemo } from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Box, Typography, CircularProgress } from "@material-ui/core";
import ReactApexChart from "react-apexcharts";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    padding: theme.spacing(2),
    border: `1px solid ${theme.palette.divider}`,
    height: "100%",
  },
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
    marginBottom: theme.spacing(1.5),
  },
  chartContainer: {
    height: 220,
  },
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: 220,
  },
  emptyText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
    padding: theme.spacing(4),
  },
}));

const STAGE_COLORS = [
  "#90a4ae", "#42a5f5", "#29b6f6", "#ffa726", "#ef5350", "#66bb6a",
  "#ab47bc", "#26c6da", "#8d6e63", "#78909c",
];

const PipelineStagesChart = () => {
  const classes = useStyles();
  const theme = useTheme();
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStages = async () => {
      try {
        const { data } = await api.get("/pipeline-stages/contacts-count");
        setStages(Array.isArray(data) ? data : []);
      } catch {
        setStages([]);
      } finally {
        setLoading(false);
      }
    };
    fetchStages();
  }, []);

  const chartOptions = useMemo(() => ({
    chart: {
      type: "bar",
      toolbar: { show: false },
      fontFamily: theme.typography.fontFamily,
      background: "transparent",
      foreColor: theme.palette.text.secondary,
    },
    plotOptions: {
      bar: {
        distributed: true,
        borderRadius: 6,
        columnWidth: "55%",
      },
    },
    colors: stages.map((s, i) => s.color || STAGE_COLORS[i % STAGE_COLORS.length]),
    dataLabels: { enabled: false },
    xaxis: {
      categories: stages.map((s) => s.name || i18n.t("dashboardHome.pipeline.noName")),
      labels: {
        style: {
          fontSize: "10px",
          colors: theme.palette.text.secondary,
        },
        rotate: -45,
        rotateAlways: stages.length > 4,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { fontSize: "10px", colors: theme.palette.text.secondary },
        formatter: (val) => Math.round(val),
      },
    },
    grid: {
      borderColor: theme.palette.divider,
      strokeDashArray: 3,
      xaxis: { lines: { show: false } },
    },
    tooltip: {
      theme: theme.palette.type,
      y: { formatter: (val) => `${val} ${i18n.t("dashboardHome.pipeline.contacts")}` },
    },
    legend: { show: false },
  }), [stages, theme]);

  const series = useMemo(() => [{
    name: i18n.t("dashboardHome.pipeline.contacts"),
    data: stages.map((s) => s.contactsCount || s.count || 0),
  }], [stages]);

  if (loading) {
    return (
      <Box className={classes.card}>
        <Typography className={classes.title}>{i18n.t("dashboardHome.pipeline.title")}</Typography>
        <Box className={classes.loadingContainer}>
          <CircularProgress size={30} />
        </Box>
      </Box>
    );
  }

  return (
    <Box className={classes.card}>
      <Typography className={classes.title}>{i18n.t("dashboardHome.pipeline.title")}</Typography>
      {stages.length === 0 ? (
        <Typography className={classes.emptyText}>{i18n.t("dashboardHome.pipeline.noStages")}</Typography>
      ) : (
        <Box className={classes.chartContainer}>
          <ReactApexChart options={chartOptions} series={series} type="bar" height="100%" />
        </Box>
      )}
    </Box>
  );
};

export default React.memo(PipelineStagesChart);
