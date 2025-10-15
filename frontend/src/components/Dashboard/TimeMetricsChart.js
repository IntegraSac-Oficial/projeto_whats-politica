import React, { useMemo } from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Card, CardContent, Typography, CircularProgress, Box, Chip } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import AccessTimeIcon from '@material-ui/icons/AccessTime';
import moment from 'moment';

const useStyles = makeStyles((theme) => ({
  card: {
    height: '100%',
    borderRadius: theme.shape.borderRadius * 2,
    boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.05)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    backgroundColor: theme.palette.background.paper,
    border: theme.palette.type === 'dark'
      ? `1px solid ${theme.palette.divider}`
      : '1px solid rgba(230, 230, 230, 0.5)',
    overflow: 'hidden',
    '&:hover': {
      boxShadow: '0 6px 25px 0 rgba(0, 0, 0, 0.1)',
      transform: 'translateY(-4px)',
    },
  },
  cardContent: {
    height: '100%',
    padding: theme.spacing(2),
    '&:last-child': {
      paddingBottom: theme.spacing(2),
    },
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(2),
  },
  titleContainer: {
    display: 'flex',
    alignItems: 'center',
  },
  titleIcon: {
    marginRight: theme.spacing(1.5),
    fontSize: '1.8rem',
    borderRadius: '50%',
    padding: theme.spacing(0.5),
    backgroundColor: theme.palette.type === 'dark'
      ? 'rgba(144, 202, 249, 0.1)'
      : 'rgba(33, 150, 243, 0.08)',
    color: theme.palette.info.main,
  },
  title: {
    fontSize: '1rem',
    fontWeight: 600,
    color: theme.palette.text.primary,
    letterSpacing: '0.01em',
  },
  statChip: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  statChipInfo: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    color: theme.palette.info.main,
    borderColor: theme.palette.info.main,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  chartContainer: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 'calc(100% - 48px)',
    width: '100%',
    position: 'relative',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    width: '100%',
  },
  noDataContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    width: '100%',
    color: theme.palette.text.secondary,
  },
  noDataText: {
    color: theme.palette.text.secondary,
    fontSize: '0.9rem',
    textAlign: 'center',
    margin: theme.spacing(1, 0),
  },
}));

const TimeMetricsChart = ({ counters, extendedMetrics, title, loading }) => {
  const classes = useStyles();
  const theme = useTheme();

  const formatTime = (minutes) => {
    if (minutes === null || minutes === undefined || isNaN(minutes)) return '0min';
    if (minutes === 0) return '0min';

    const duration = moment.duration(minutes, 'minutes');
    const hours = Math.floor(duration.asHours());
    const mins = duration.minutes();

    if (hours > 0) {
      return `${hours}h ${mins}min`;
    }
    return `${mins}min`;
  };

  const totalAvgTime = useMemo(() => {
    const supportTime = counters?.avgSupportTime || 0;
    const waitTime = counters?.avgWaitTime || 0;
    return supportTime + waitTime;
  }, [counters]);

  const isDataAvailable = useMemo(() => {
    return (
      (counters?.avgSupportTime > 0 || counters?.avgWaitTime > 0 || extendedMetrics?.firstResponseTime > 0) &&
      !loading
    );
  }, [counters, extendedMetrics, loading]);

  const chartData = useMemo(() => {
    const data = [
      counters?.avgSupportTime || 0,
      counters?.avgWaitTime || 0,
      extendedMetrics?.firstResponseTime || 0
    ];

    const labels = [
      i18n.t("dashboard.cards.averageServiceTime") || "T.M. Atendimento",
      i18n.t("dashboard.cards.averageWaitingTime") || "T.M. Espera",
      i18n.t("dashboard.firstResponseTime") || "Primeira Resposta"
    ];

    return { data, labels };
  }, [counters, extendedMetrics]);

  const maxValue = useMemo(() => {
    const max = Math.max(...chartData.data);
    return max <= 0 ? 1 : max * 1.2;
  }, [chartData.data]);

  const chartOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      foreColor: theme.palette.text.secondary,
      fontFamily: theme.typography.fontFamily,
      toolbar: {
        show: false,
      },
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
        dynamicAnimation: {
          enabled: true,
          speed: 350
        }
      },
    },
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '60%',
        distributed: true,
        borderRadius: 6,
        dataLabels: {
          position: 'right',
          offsetX: 0,
          offsetY: 0
        },
      }
    },
    colors: [
      theme.palette.info.main,
      theme.palette.secondary.main,
      theme.palette.primary.main
    ],
    dataLabels: {
      enabled: true,
      formatter: function (val) {
        return formatTime(val);
      },
      textAnchor: 'start',
      style: {
        fontSize: '11px',
        fontFamily: theme.typography.fontFamily,
        fontWeight: 500,
        colors: [theme.palette.text.secondary]
      },
      offsetX: 5,
      background: {
        enabled: true,
        foreColor: theme.palette.background.paper,
        borderRadius: 4,
        padding: 4,
        opacity: 0.9,
        borderWidth: 1,
        borderColor: theme.palette.divider,
        dropShadow: {
          enabled: true,
          top: 0,
          left: 0,
          blur: 3,
          opacity: 0.2
        }
      }
    },
    grid: {
      borderColor: theme.palette.divider,
      strokeDashArray: 3,
      xaxis: {
        lines: {
          show: false
        }
      },
      yaxis: {
        lines: {
          show: false
        }
      },
      padding: {
        top: 0,
        right: 30,
        bottom: 0,
        left: 10
      }
    },
    states: {
      hover: {
        filter: {
          type: 'darken',
          value: 0.9,
        }
      },
      active: {
        filter: {
          type: 'darken',
          value: 0.85,
        }
      }
    },
    tooltip: {
      theme: theme.palette.type,
      x: {
        show: false
      },
      y: {
        title: {
          formatter: function () {
            return '';
          }
        },
        formatter: (val) => formatTime(val)
      },
      style: {
        fontFamily: theme.typography.fontFamily,
      },
      marker: {
        show: false,
      },
    },
    xaxis: {
      categories: chartData.labels,
      labels: {
        style: {
          fontFamily: theme.typography.fontFamily,
          colors: theme.palette.text.secondary,
          fontSize: '12px',
          fontWeight: 500,
        },
      },
      axisBorder: {
        show: false
      },
      axisTicks: {
        show: false
      },
      max: maxValue
    },
    yaxis: {
      labels: {
        style: {
          fontFamily: theme.typography.fontFamily,
          colors: theme.palette.text.secondary,
          fontSize: '12px',
          fontWeight: 500,
        },
      }
    },
    responsive: [
      {
        breakpoint: 600,
        options: {
          chart: {
            height: 240
          },
          plotOptions: {
            bar: {
              horizontal: false,
              borderRadius: 4,
              dataLabels: {
                position: 'top'
              }
            }
          },
          dataLabels: {
            style: {
              fontSize: '10px'
            },
            offsetY: -15,
            textAnchor: 'middle'
          },
          xaxis: {
            labels: {
              show: false
            }
          },
          grid: {
            padding: {
              top: 20,
              right: 0,
              bottom: 0,
              left: 0
            }
          }
        }
      }
    ],
  }), [theme, chartData.labels, maxValue]);

  const renderChart = () => {
    if (loading) {
      return (
        <div className={classes.loadingContainer}>
          <CircularProgress size={40} thickness={4} color="primary" />
        </div>
      );
    }

    if (!isDataAvailable) {
      return (
        <div className={classes.noDataContainer}>
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            p={2}
          >
            <AccessTimeIcon
              style={{
                fontSize: 40,
                color: theme.palette.text.disabled,
                opacity: 0.6,
                marginBottom: theme.spacing(1)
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
      <div style={{ width: '100%', height: '100%' }}>
        <ReactApexChart
          options={chartOptions}
          series={[{ name: 'Tempo Médio', data: chartData.data }]}
          type="bar"
          height="100%"
        />
      </div>
    );
  };

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleContainer}>
            <AccessTimeIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title || i18n.t("dashboard.timeMetrics") || "Métricas de Tempo"}
            </Typography>
          </div>
          {isDataAvailable && (
            <Chip
              size="small"
              label={`Total: ${formatTime(totalAvgTime)}`}
              className={classes.statChipInfo}
              variant="outlined"
            />
          )}
        </div>
        <div className={classes.chartContainer}>
          {renderChart()}
        </div>
      </CardContent>
    </Card>
  );
};

function arePropsEqual(prevProps, nextProps) {
  const countersEqual =
    prevProps.counters?.avgSupportTime === nextProps.counters?.avgSupportTime &&
    prevProps.counters?.avgWaitTime === nextProps.counters?.avgWaitTime;

  const firstResponseEqual =
    prevProps.extendedMetrics?.firstResponseTime === nextProps.extendedMetrics?.firstResponseTime;

  return (
    countersEqual &&
    firstResponseEqual &&
    prevProps.loading === nextProps.loading &&
    prevProps.title === nextProps.title
  );
}

export default React.memo(TimeMetricsChart, arePropsEqual); 