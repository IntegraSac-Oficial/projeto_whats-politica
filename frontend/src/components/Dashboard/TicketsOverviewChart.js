import React, { useMemo, useCallback } from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import {
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Box,
  Chip,
} from "@material-ui/core";
import { i18n } from "../../translate/i18n";
import { OptimizedChart } from "./OptimizedCharts";
import PieChartIcon from "@material-ui/icons/PieChart";

const useStyles = makeStyles((theme) => ({
  card: {
    height: "100%",
    borderRadius: theme.shape.borderRadius * 2,
    boxShadow: "0 4px 20px 0 rgba(0, 0, 0, 0.05)",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    backgroundColor: theme.palette.background.paper,
    border:
      theme.palette.type === "dark"
        ? `1px solid ${theme.palette.divider}`
        : "1px solid rgba(230, 230, 230, 0.5)",
    overflow: "hidden",
    "&:hover": {
      boxShadow: "0 6px 25px 0 rgba(0, 0, 0, 0.1)",
      transform: "translateY(-4px)",
    },
  },
  cardContent: {
    height: "100%",
    padding: theme.spacing(2),
    "&:last-child": {
      paddingBottom: theme.spacing(2),
    },
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    marginBottom: theme.spacing(2),
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  titleSection: {
    display: "flex",
    alignItems: "center",
  },
  titleIcon: {
    marginRight: theme.spacing(1.5),
    fontSize: "1.8rem",
    borderRadius: "50%",
    padding: theme.spacing(0.5),
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(94, 53, 177, 0.1)"
        : "rgba(94, 53, 177, 0.08)",
    color: theme.palette.primary.main,
  },
  title: {
    fontSize: "1rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
    letterSpacing: "0.01em",
  },
  resolutionChip: {
    height: 24,
    fontSize: "0.75rem",
    fontWeight: 500,
    marginLeft: theme.spacing(1),
    "& .MuiChip-label": {
      padding: "0 8px",
    },
  },
  chartContainer: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "calc(100% - 48px)",
    width: "100%",
    position: "relative",
  },
  loadingContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    width: "100%",
  },
  noDataContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    width: "100%",
    color: theme.palette.text.secondary,
  },
  noDataText: {
    color: theme.palette.text.secondary,
    fontSize: "0.9rem",
    textAlign: "center",
    margin: theme.spacing(1, 0),
  },
}));

const TicketsOverviewChart = React.memo(
  ({ counters, extendedMetrics, title, loading }) => {
    const classes = useStyles();
    const theme = useTheme();

    const data = useMemo(
      () => [
        counters?.supportHappening || 0,
        counters?.supportPending || 0,
        counters?.supportFinished || 0,
      ],
      [counters]
    );

    const labels = useMemo(
      () => [
        i18n.t("dashboard.cards.inAttendance") || "Em Atendimento",
        i18n.t("dashboard.cards.waiting") || "Aguardando",
        i18n.t("dashboard.cards.finalized") || "Finalizados",
      ],
      []
    );

    const totalTickets = useMemo(
      () => data.reduce((sum, value) => sum + value, 0),
      [data]
    );

    const resolutionRate = useMemo(
      () => Math.round(extendedMetrics?.resolutionRate || 0),
      [extendedMetrics]
    );

    const chartOptions = useMemo(
      () => ({
        chart: {
          id: "tickets-overview",
          foreColor: theme.palette.text.secondary,
          fontFamily: theme.typography.fontFamily,
          background: "transparent",
          toolbar: {
            show: false,
          },
          parentHeightOffset: 0,
          height: "100%",
          width: "100%",
          redrawOnWindowResize: false,
          animations: {
            enabled: true,
            easing: "easeinout",
            speed: 800,
            animateGradually: {
              enabled: true,
              delay: 150,
            },
            dynamicAnimation: {
              enabled: true,
              speed: 350,
            },
          },
          dropShadow: {
            enabled: true,
            top: 2,
            left: 0,
            blur: 4,
            opacity: 0.1,
          },
        },
        colors: [
          theme.palette.primary.main,
          theme.palette.info.main,
          theme.palette.error.main,
        ],
        plotOptions: {
          pie: {
            donut: {
              size: "65%",
              labels: {
                show: true,
                name: {
                  show: true,
                  fontSize: "13px",
                  fontFamily: theme.typography.fontFamily,
                  fontWeight: 500,
                  color: theme.palette.text.primary,
                  offsetY: 0,
                },
                value: {
                  show: true,
                  fontSize: "18px",
                  fontFamily: theme.typography.fontFamily,
                  fontWeight: 600,
                  color: theme.palette.text.primary,
                  offsetY: 8,
                  formatter: function (val) {
                    return val;
                  },
                },
                total: {
                  show: true,
                  label:
                    i18n.t("dashboard.tickets.created") || "Tickets Criados",
                  fontSize: "14px",
                  fontWeight: 600,
                  fontFamily: theme.typography.fontFamily,
                  color: theme.palette.text.primary,
                  formatter: function () {
                    return `${totalTickets}`;
                  },
                },
              },
            },
            customScale: 0.92,
            offsetX: 0,
            offsetY: 0,
            dataLabels: {
              offset: 0,
            },
            borderRadius: 8,
            startAngle: -10,
            endAngle: 350,
          },
        },
        stroke: {
          width: 4,
          curve: "smooth",
          colors: [theme.palette.background.paper],
          lineCap: "round",
        },
        labels: labels,
        legend: {
          position: "bottom",
          fontSize: "12px",
          fontFamily: theme.typography.fontFamily,
          fontWeight: 500,
          labels: {
            colors: theme.palette.text.primary,
          },
          markers: {
            width: 12,
            height: 12,
            radius: 6,
            offsetX: -2,
          },
          itemMargin: {
            horizontal: 10,
            vertical: 5,
          },
          onItemClick: {
            toggleDataSeries: false,
          },
          onItemHover: {
            highlightDataSeries: true,
          },
        },
        dataLabels: {
          enabled: false,
        },
        responsive: [
          {
            breakpoint: 600,
            options: {
              chart: {
                height: 240,
              },
              legend: {
                position: "bottom",
                fontSize: "10px",
                horizontalAlign: "center",
                itemMargin: {
                  horizontal: 8,
                  vertical: 2,
                },
              },
              plotOptions: {
                pie: {
                  customScale: 0.85,
                  donut: {
                    size: "70%",
                    labels: {
                      value: {
                        fontSize: "16px",
                      },
                      total: {
                        fontSize: "12px",
                      },
                    },
                  },
                },
              },
            },
          },
        ],
        tooltip: {
          theme: theme.palette.type,
          style: {
            fontSize: "12px",
            fontFamily: theme.typography.fontFamily,
          },
          marker: {
            show: false,
          },
          x: {
            show: false,
          },
          y: {
            title: {
              formatter: function (seriesName) {
                return seriesName + ": ";
              },
            },
          },
          fillSeriesColor: false,
          shared: false,
          followCursor: true,
        },
        states: {
          hover: {
            filter: {
              type: "darken",
              value: 0.9,
            },
          },
          active: {
            filter: {
              type: "darken",
              value: 0.85,
            },
          },
        },
      }),
      [theme, labels, totalTickets]
    );

    const isFullscreen = useMemo(() => {
      const dashboardRoot = document.getElementById("dashboard-root");
      return dashboardRoot && dashboardRoot.style.position === "fixed";
    }, []);

    const chartComponent = useMemo(
      () => (
        <OptimizedChart
          options={chartOptions}
          series={data}
          type="donut"
          height="100%"
          width="100%"
        />
      ),
      [chartOptions, data]
    );

    const renderChart = useCallback(() => {
      if (loading) {
        return (
          <div className={classes.loadingContainer}>
            <CircularProgress size={40} thickness={4} color="primary" />
          </div>
        );
      }

      if (data.every((value) => value === 0)) {
        return (
          <div className={classes.noDataContainer}>
            <Box
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              p={2}
            >
              <PieChartIcon
                style={{
                  fontSize: 40,
                  color: theme.palette.text.disabled,
                  opacity: 0.6,
                  marginBottom: theme.spacing(1),
                }}
              />
              <Typography className={classes.noDataText}>
                {i18n.t("dashboard.noData") || "Sem dados disponíveis"}
              </Typography>
            </Box>
          </div>
        );
      }

      return (
        <div style={{ width: "100%", height: "100%" }}>{chartComponent}</div>
      );
    }, [loading, data, classes, theme, chartComponent]);

    if (isFullscreen && !loading && data.some((v) => v > 0)) {
      return (
        <Card className={classes.card}>
          <CardContent className={classes.cardContent}>
            <div className={classes.header}>
              <div className={classes.titleSection}>
                <PieChartIcon className={classes.titleIcon} />
                <Typography className={classes.title}>
                  {title ||
                    i18n.t("dashboard.ticketsOverview") ||
                    "Visão Geral de Tickets"}
                </Typography>
              </div>

              <Chip
                size="small"
                label={`${resolutionRate}% resolvidos`}
                className={classes.resolutionChip}
                color="primary"
                variant="outlined"
              />
            </div>
            <div className={classes.chartContainer} style={{ opacity: 0.99 }}>
              {chartComponent}
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className={classes.card}>
        <CardContent className={classes.cardContent}>
          <div className={classes.header}>
            <div className={classes.titleSection}>
              <PieChartIcon className={classes.titleIcon} />
              <Typography className={classes.title}>
                {title ||
                  i18n.t("dashboard.ticketsOverview") ||
                  "Visão Geral de Tickets"}
              </Typography>
            </div>

            <Chip
              size="small"
              label={`${resolutionRate}% resolvidos`}
              className={classes.resolutionChip}
              color="primary"
              variant="outlined"
            />
          </div>
          <div className={classes.chartContainer}>{renderChart()}</div>
        </CardContent>
      </Card>
    );
  },
  (prevProps, nextProps) => {
    const dashboardRoot = document.getElementById("dashboard-root");
    if (dashboardRoot && dashboardRoot.style.position === "fixed") {
      return true;
    }

    return (
      prevProps.loading === nextProps.loading &&
      JSON.stringify(prevProps.counters) ===
        JSON.stringify(nextProps.counters) &&
      JSON.stringify(prevProps.extendedMetrics) ===
        JSON.stringify(nextProps.extendedMetrics)
    );
  }
);

export default TicketsOverviewChart;
