import React, { useMemo } from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Card, CardContent, Typography, CircularProgress, Chip } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import { parseISO, format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import CalendarTodayIcon from '@material-ui/icons/CalendarToday';

const LoadingDisplay = React.memo(({ classes }) => (
  <div className={classes.loadingContainer}>
    <CircularProgress size={40} />
  </div>
));
const MemoizedChart = React.memo(({ options, series, height }) => (
  <ReactApexChart
    options={options}
    series={series}
    type="bar"
    height={height}
    width="100%"
    style={{ width: '100%', minWidth: '100%', flexGrow: 1 }}
  />
));

const useStyles = makeStyles((theme) => ({
  card: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    maxHeight: '350px',
    borderRadius: theme.shape.borderRadius * 2,
    boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.05)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    backgroundColor: theme.palette.background.paper,
    border: theme.palette.type === 'dark'
      ? `1px solid ${theme.palette.divider}`
      : '1px solid rgba(230, 230, 230, 0.5)',
    '&:hover': {
      boxShadow: '0 6px 25px 0 rgba(0, 0, 0, 0.1)',
      transform: 'translateY(-4px)',
    },
  },
  cardContent: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    width: '100%',
    height: '100%',
    padding: theme.spacing(2),
    '&:last-child': {
      paddingBottom: theme.spacing(2),
    },
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(1.5),
    flexWrap: 'wrap',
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
    color: theme.palette.warning.main,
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
    color: theme.palette.warning.main,
    borderColor: theme.palette.warning.main,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  chartContainer: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 'calc(100% - 40px)',
    overflow: 'hidden',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  }
}));

const DailyActivityChart = ({ data, loading, title, dateStart, dateEnd }) => {
  const classes = useStyles();
  const theme = useTheme();

  const chartData = useMemo(() => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return {
        categories: [],
        series: [],
        total: 0
      };
    }

    const daysDifference = dateStart && dateEnd ?
      differenceInDays(parseISO(dateEnd), parseISO(dateStart)) : 0;
    const shouldGroupByMonth = daysDifference > 31;
    let total = 0;

    if (shouldGroupByMonth) {
      const monthlyData = {};

      data.forEach(item => {
        const dateParts = item.date.split('/');
        const monthYear = `${dateParts[1]}/${dateParts[2]}`;
        const count = parseFloat(item.count || 0);
        total += count;

        if (!monthlyData[monthYear]) {
          monthlyData[monthYear] = {
            count: 0,
            monthDisplay: format(new Date(parseInt(dateParts[2]), parseInt(dateParts[1]) - 1, 1), 'MMM/yyyy', { locale: ptBR })
          };
        }

        monthlyData[monthYear].count += count;
      });

      const sortedMonths = Object.keys(monthlyData).sort((a, b) => {
        const [monthA, yearA] = a.split('/');
        const [monthB, yearB] = b.split('/');
        return yearA !== yearB ? parseInt(yearA) - parseInt(yearB) : parseInt(monthA) - parseInt(monthB);
      });

      return {
        categories: sortedMonths.map(key => monthlyData[key].monthDisplay),
        series: [{
          name: i18n.t("dashboard.tickets.created") || 'Tickets',
          data: sortedMonths.map(key => Math.round(monthlyData[key].count))
        }],
        total: Math.round(total)
      };
    }

    total = data.reduce((acc, item) => acc + parseFloat(item.count || 0), 0);

    return {
      categories: data.map(item => item.date),
      series: [{
        name: i18n.t("dashboard.tickets.created") || 'Tickets',
        data: data.map(item => parseFloat(item.count))
      }],
      total: Math.round(total)
    };
  }, [data, dateStart, dateEnd]);

  const chartOptions = useMemo(() => {
    const daysDifference = dateStart && dateEnd ?
      differenceInDays(parseISO(dateEnd), parseISO(dateStart)) : 0;
    const shouldGroupByMonth = daysDifference > 31;

    return {
      chart: {
        type: 'bar',
        fontFamily: theme.typography.fontFamily,
        background: 'transparent',
        foreColor: theme.palette.text.secondary,
        toolbar: { show: false },
        parentHeightOffset: 0,
        height: '100%',
        width: '100%',
        animations: {
          enabled: true,
          easing: 'easeinout',
          speed: 800,
          dynamicAnimation: {
            enabled: true,
            speed: 350
          }
        }
      },
      plotOptions: {
        bar: {
          distributed: false,
          borderRadius: 6,
          columnWidth: shouldGroupByMonth ? '50%' : '70%',
          dataLabels: {
            position: 'top'
          }
        }
      },
      dataLabels: {
        enabled: true,
        offsetY: -20,
        style: {
          fontSize: '11px',
          fontFamily: theme.typography.fontFamily,
          fontWeight: 500,
          colors: [theme.palette.text.secondary]
        },
        formatter: val => Math.round(val),
        background: {
          enabled: true,
          foreColor: theme.palette.background.paper,
          borderRadius: 4,
          padding: 4,
          opacity: 0.9,
          borderWidth: 1,
          borderColor: theme.palette.divider
        }
      },
      xaxis: {
        categories: chartData.categories,
        labels: {
          style: {
            fontSize: '10px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 500,
            colors: theme.palette.text.secondary,
          },
          rotate: shouldGroupByMonth ? 0 : -45,
          rotateAlways: !shouldGroupByMonth && chartData.categories.length > 7,
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        title: {
          text: shouldGroupByMonth ? 'Meses' : 'Dias',
          style: {
            fontSize: '10px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 500,
            color: theme.palette.text.secondary,
          }
        }
      },
      yaxis: {
        labels: {
          style: {
            fontSize: '10px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 500,
            colors: theme.palette.text.secondary,
          },
          formatter: val => Math.round(val)
        },
        title: {
          text: 'Tickets',
          style: {
            fontSize: '10px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 500,
            color: theme.palette.text.secondary,
          }
        }
      },
      colors: [theme.palette.warning.main],
      legend: { show: false },
      grid: {
        borderColor: theme.palette.divider,
        strokeDashArray: 4,
        xaxis: { lines: { show: false } },
        padding: { top: 20, right: 10, bottom: 0, left: 10 }
      },
      tooltip: {
        theme: theme.palette.type,
        y: {
          formatter: val => `${Math.round(val)} tickets`
        },
        style: {
          fontSize: '12px',
          fontFamily: theme.typography.fontFamily
        },
        marker: { show: true }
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
          chart: { height: '100%' },
          plotOptions: {
            bar: { borderRadius: 4 }
          },
          dataLabels: {
            style: { fontSize: '9px' }
          }
        }
      }]
    };
  }, [theme, chartData.categories, dateStart, dateEnd]);

  const renderContent = useMemo(() => {
    if (loading) {
      return <LoadingDisplay classes={classes} />;
    }

    if (!chartData.series[0]?.data.length) {
      const defaultData = {
        categories: ['Sem dados'],
        series: [{
          name: i18n.t("dashboard.tickets.created") || 'Tickets',
          data: [0]
        }]
      };

      return (
        <MemoizedChart
          options={{
            ...chartOptions,
            xaxis: {
              ...chartOptions.xaxis,
              categories: defaultData.categories
            }
          }}
          series={defaultData.series}
          height="100%"
        />
      );
    }

    return (
      <MemoizedChart
        options={chartOptions}
        series={chartData.series}
        height="100%"
      />
    );
  }, [loading, chartData, chartOptions, classes]);

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleContainer}>
            <CalendarTodayIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title || i18n.t("dashboard.activity.daily") || "Atividade Diária"}
            </Typography>
          </div>
          {chartData.total > 0 && (
            <Chip
              size="small"
              label={`Total: ${chartData.total.toLocaleString()} tickets`}
              className={classes.statChip}
              variant="outlined"
            />
          )}
        </div>
        <div className={classes.chartContainer}>
          {renderContent}
        </div>
      </CardContent>
    </Card>
  );
};

export default React.memo(DailyActivityChart); 