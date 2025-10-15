import React, { useMemo } from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Card, CardContent, Typography, CircularProgress, Chip } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import ScheduleIcon from '@material-ui/icons/Schedule';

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
      ? 'rgba(33, 150, 243, 0.1)'
      : 'rgba(33, 150, 243, 0.08)',
    color: theme.palette.error.main,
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
    color: theme.palette.error.main,
    borderColor: theme.palette.error.main,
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
    overflow: 'hidden',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  }
}));

const MemoizedChart = React.memo(({ options, series, height }) => (
  <ReactApexChart
    options={options}
    series={series}
    type="area"
    height={height}
    style={{ width: '100%', minWidth: '100%' }}
  />
));

const HourlyActivityChart = ({ data, loading, title = i18n.t("dashboard.activity.perHour") || "Atividade por Hora" }) => {
  const classes = useStyles();
  const theme = useTheme();

  const chartData = useMemo(() => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return {
        categories: [],
        series: []
      };
    }

    const allHours = Array.from({ length: 24 }, (_, i) => i);
    const sortedData = [...data].sort((a, b) => a.hour - b.hour);

    const hourCounts = allHours.map(hour => {
      const found = sortedData.find(item => +item.hour === hour);
      return found ? +found.count : 0;
    });

    return {
      categories: allHours.map(hour => `${hour}h`),
      series: [{
        name: i18n.t("dashboard.tickets.created") || 'Tickets',
        data: hourCounts
      }]
    };
  }, [data]);

  const peakInterval = useMemo(() => {
    if (!chartData.series[0]?.data || chartData.series[0].data.length === 0) return null;

    const intervalSize = 3;
    let maxSum = 0;
    let startHour = 0;

    for (let i = 0; i <= 24 - intervalSize; i++) {
      const sumInInterval = chartData.series[0].data
        .slice(i, i + intervalSize)
        .reduce((sum, val) => sum + val, 0);

      if (sumInInterval > maxSum) {
        maxSum = sumInInterval;
        startHour = i;
      }
    }

    if (maxSum === 0) return null;

    return {
      startHour,
      endHour: startHour + intervalSize - 1,
      count: maxSum
    };
  }, [chartData.series]);

  const chartOptions = useMemo(() => ({
    chart: {
      type: 'area',
      fontFamily: theme.typography.fontFamily,
      background: 'transparent',
      foreColor: theme.palette.text.primary,
      toolbar: { show: false },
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
      parentHeightOffset: 0,
      zoom: { enabled: false },
      selection: { enabled: false }
    },
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: 3,
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.7,
        opacityTo: 0.2,
        stops: [0, 100]
      }
    },
    xaxis: {
      categories: chartData.categories,
      labels: {
        style: {
          fontSize: '10px',
          fontFamily: theme.typography.fontFamily,
          colors: theme.palette.text.secondary,
        }
      },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      labels: {
        formatter: val => Math.round(val),
        style: {
          fontSize: '10px',
          fontFamily: theme.typography.fontFamily,
          colors: theme.palette.text.secondary,
        }
      },
      tickAmount: 4,
    },
    colors: [theme.palette.error.main],
    grid: {
      borderColor: theme.palette.divider,
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { top: 0, right: 0, bottom: 0, left: 10 }
    },
    tooltip: {
      x: { format: 'HH:00' },
      y: {
        formatter: val => `${val} ${val === 1 ? 'ticket' : 'tickets'}`
      },
      theme: theme.palette.type,
      style: {
        fontSize: '12px',
        fontFamily: theme.typography.fontFamily
      },
      marker: { show: true },
      followCursor: false,
      items: { display: 'flex' }
    },
    legend: { show: false },
    markers: {
      size: 0,
      hover: {
        size: 5,
        sizeOffset: 3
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
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { height: 300 }
      }
    }]
  }), [theme, chartData.categories]);

  const hasData = useMemo(() =>
    chartData.series[0]?.data &&
    chartData.series[0]?.data.length > 0 &&
    chartData.series[0]?.data.some(val => val > 0),
    [chartData.series]);

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleContainer}>
            <ScheduleIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title}
            </Typography>
          </div>
          {hasData && !loading && peakInterval && (
            <Chip
              size="small"
              label={`${i18n.t("dashboard.hourly.peak") || "Pico"}: ${i18n.t("dashboard.hourly.between") || "Entre"} ${peakInterval.startHour}h ${i18n.t("dashboard.hourly.and") || "e"} ${peakInterval.endHour}h (${peakInterval.count})`}
              className={classes.statChip}
              variant="outlined"
            />
          )}
        </div>
        <div className={classes.chartContainer} onWheel={(e) => e.stopPropagation()}>
          {loading ? (
            <div className={classes.loadingContainer}>
              <CircularProgress size={40} thickness={4} color="primary" />
            </div>
          ) : hasData ? (
            <MemoizedChart
              options={chartOptions}
              series={chartData.series}
              height="100%"
            />
          ) : (
            <MemoizedChart
              options={hasData ? chartOptions : {
                ...chartOptions,
                xaxis: {
                  ...chartOptions.xaxis,
                  categories: Array.from({ length: 24 }, (_, i) => `${i}:00`)
                }
              }}
              series={hasData ? chartData.series : [{
                name: i18n.t("dashboard.tickets.created") || "Tickets",
                data: Array(24).fill(0)
              }]}
              height="100%"
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default React.memo(HourlyActivityChart);