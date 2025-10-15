import React from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Card, CardContent, Typography, CircularProgress, Chip } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import DevicesIcon from '@material-ui/icons/Devices';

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
      ? 'rgba(255, 152, 0, 0.1)'
      : 'rgba(255, 152, 0, 0.08)',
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
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  }
}));

const ChannelDistributionChart = ({ data, loading, title = i18n.t("dashboard.distribution.byChannel") || "Distribuição por Canal" }) => {
  const classes = useStyles();
  const theme = useTheme();

  const chartData = React.useMemo(() => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return {
        labels: [],
        series: []
      };
    }

    const sortedData = [...data].sort((a, b) => b.count - a.count);

    return {
      labels: sortedData.map(item => item.channel || 'Desconhecido'),
      series: sortedData.map(item => parseFloat(item.count))
    };
  }, [data]);

  const chartOptions = {
    chart: {
      type: 'donut',
      fontFamily: theme.typography.fontFamily,
      background: 'transparent',
      foreColor: theme.palette.text.primary,
      parentHeightOffset: 0,
      height: '100%',
      width: '100%',
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
        animateGradually: {
          enabled: true,
          delay: 150
        },
        dynamicAnimation: {
          enabled: true,
          speed: 350
        }
      },
    },
    labels: chartData.labels,
    colors: [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.error.main,
      theme.palette.warning.main,
      theme.palette.info.main,
      theme.palette.success.main,
      '#9c27b0',
      '#795548',
      '#607d8b',
      '#f50057',
    ],
    legend: {
      position: 'bottom',
      fontWeight: 500,
      fontSize: '12px',
      fontFamily: theme.typography.fontFamily,
      labels: {
        colors: theme.palette.text.primary,
      },
      itemMargin: {
        horizontal: 8,
        vertical: 5
      },
    },
    dataLabels: {
      enabled: true,
      formatter: function (val) {
        return `${Math.round(val)}%`;
      },
      style: {
        fontSize: '12px',
        fontWeight: 500,
        fontFamily: theme.typography.fontFamily,
      },
      dropShadow: {
        enabled: true,
        top: 1,
        left: 1,
        blur: 3,
        opacity: 0.15
      }
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val;
        }
      },
      theme: 'dark',
      style: {
        fontSize: '12px',
        fontFamily: theme.typography.fontFamily,
      },
      marker: {
        show: true,
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '60%',
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: '14px',
              fontWeight: 600,
              fontFamily: theme.typography.fontFamily,
              color: theme.palette.text.primary,
            },
            value: {
              show: true,
              fontSize: '14px',
              fontWeight: 500,
              fontFamily: theme.typography.fontFamily,
              color: theme.palette.text.primary,
            },
            total: {
              show: true,
              label: i18n.t("dashboard.total") || 'Total',
              fontSize: '14px',
              fontWeight: 600,
              fontFamily: theme.typography.fontFamily,
              color: theme.palette.text.primary,
              formatter: function (w) {
                return w.globals.seriesTotals.reduce((a, b) => a + b, 0);
              },
            },
          },
        },
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          chart: {
            height: 300,
          },
          legend: {
            position: 'bottom',
          },
        },
      },
    ],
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
  };

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleContainer}>
            <DevicesIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title}
            </Typography>
          </div>
          {chartData.series.length > 0 && !loading && (
            <Chip
              size="small"
              label={`${chartData.labels.length} ${i18n.t("dashboard.distribution.channels") || "canais"}`}
              className={classes.statChip}
              variant="outlined"
            />
          )}
        </div>
        <div className={classes.chartContainer}>
          {loading ? (
            <div className={classes.loadingContainer}>
              <CircularProgress size={40} thickness={4} color="primary" />
            </div>
          ) : chartData.series.length > 0 ? (
            <ReactApexChart
              options={chartOptions}
              series={chartData.series}
              type="donut"
              height="100%"
              style={{ width: '100%', minWidth: '100%' }}
            />
          ) : (
            <ReactApexChart
              options={{
                ...chartOptions,
                labels: [i18n.t("dashboard.noData") || 'Sem dados'],
                plotOptions: {
                  ...chartOptions.plotOptions,
                  pie: {
                    ...chartOptions.plotOptions.pie,
                    donut: {
                      ...chartOptions.plotOptions.pie.donut,
                      labels: {
                        ...chartOptions.plotOptions.pie.donut.labels,
                        total: {
                          ...chartOptions.plotOptions.pie.donut.labels.total,
                          formatter: function () {
                            return 0;
                          },
                        },
                      },
                    },
                  },
                },
              }}
              series={[1]}
              type="donut"
              height="100%"
              style={{ width: '100%', minWidth: '100%', opacity: 0.5 }}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ChannelDistributionChart;