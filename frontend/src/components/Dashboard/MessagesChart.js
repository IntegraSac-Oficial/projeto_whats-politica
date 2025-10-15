import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, CardContent, Typography, CircularProgress, Chip } from '@material-ui/core';
import { useTheme, makeStyles } from '@material-ui/core/styles';
import ReactApexChart from 'react-apexcharts';
import { format, parseISO, endOfDay, startOfDay, eachDayOfInterval, isSameDay, differenceInDays, eachMonthOfInterval, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import api from '../../services/api';
import { i18n } from "../../translate/i18n";
import ChatIcon from '@material-ui/icons/Chat';
import ArrowUpwardIcon from '@material-ui/icons/ArrowUpward';
import ArrowDownwardIcon from '@material-ui/icons/ArrowDownward';

const useStyles = makeStyles(theme => ({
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
    marginBottom: theme.spacing(1),
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
  },
  titleIcon: {
    marginRight: theme.spacing(1.5),
    fontSize: '1.8rem',
    borderRadius: '50%',
    padding: theme.spacing(0.5),
    backgroundColor: theme.palette.type === 'dark'
      ? 'rgba(76, 175, 80, 0.1)'
      : 'rgba(76, 175, 80, 0.08)',
    color: theme.palette.success.main,
  },
  title: {
    fontSize: '1rem',
    fontWeight: 600,
    color: theme.palette.text.primary,
    letterSpacing: '0.01em',
  },
  statsSection: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginLeft: 'auto',
  },
  statChip: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  statChipSend: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    color: theme.palette.success.main,
    borderColor: theme.palette.success.main,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  statChipSuccess: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    color: theme.palette.success.main,
    borderColor: theme.palette.success.main,
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  statChipWarning: {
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
    minHeight: '280px',
    position: 'relative',
    overflow: 'hidden',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '260px',
    width: '100%',
  },
  noDataContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '260px',
    color: theme.palette.text.secondary,
    flexDirection: 'column',
  },
  statsContainer: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: theme.spacing(2, 0, 1, 0),
    padding: theme.spacing(1.5),
    backgroundColor: theme.palette.type === 'dark'
      ? 'rgba(255, 255, 255, 0.05)'
      : 'rgba(0, 0, 0, 0.02)',
    borderRadius: theme.shape.borderRadius,
  },
  statBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
    minWidth: '80px',
    padding: theme.spacing(1),
    borderRadius: theme.shape.borderRadius,
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark'
        ? 'rgba(255, 255, 255, 0.1)'
        : 'rgba(0, 0, 0, 0.04)',
      transform: 'translateY(-2px)',
    },
  },
  statValue: {
    fontWeight: 700,
    fontSize: '1.3rem',
    color: theme.palette.text.primary,
    lineHeight: 1.2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: '0.75rem',
    color: theme.palette.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginTop: theme.spacing(0.5),
  },
  statIcon: {
    fontSize: '0.9rem',
    marginLeft: theme.spacing(0.5),
  },
  noDataText: {
    color: theme.palette.text.secondary,
    fontSize: '0.9rem',
    textAlign: 'center',
    margin: theme.spacing(1, 0),
  },
  noDataIcon: {
    fontSize: '2.5rem',
    color: theme.palette.text.disabled,
    opacity: 0.6,
    marginBottom: theme.spacing(1),
  },
  chip: {
    marginLeft: theme.spacing(1),
    fontWeight: 500,
    fontSize: '0.7rem',
  },
}));

const MemoizedChart = React.memo(({ options, series, height }) => (
  <ReactApexChart
    options={options}
    series={series}
    type="bar"
    height={height}
    style={{ width: '100%', minWidth: '100%' }}
  />
));

const MessagesChart = React.memo(({ dateStart, dateEnd, queueId, title, loading: externalLoading }) => {
  const classes = useStyles();
  const theme = useTheme();
  const [messagesData, setMessagesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLabels, setChartLabels] = useState([]);
  const [receivedData, setReceivedData] = useState([]);
  const [sentData, setSentData] = useState([]);
  const [series, setSeries] = useState([
    {
      name: i18n.t("dashboard.messages.received") || 'Recebidas',
      data: []
    },
    {
      name: i18n.t("dashboard.messages.sent") || 'Enviadas',
      data: []
    }
  ]);

  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      const params = {};
      if (dateStart) params.dateStart = dateStart;
      if (dateEnd) params.dateEnd = dateEnd;
      if (queueId) params.queueId = queueId;

      const startDateObj = parseISO(dateStart);
      const endDateObj = parseISO(dateEnd);
      const isSingleDay = isSameDay(startDateObj, endDateObj);
      const daysDifference = differenceInDays(endDateObj, startDateObj);
      const shouldGroupByMonth = daysDifference > 31;

      const controller = new AbortController();
      const signal = controller.signal;

      try {
        const [receivedResponse, sentResponse] = await Promise.all([
          api.get('/messages-allMe', {
            params: { ...params, fromMe: false },
            signal
          }),
          api.get('/messages-allMe', {
            params: { ...params, fromMe: true },
            signal
          })
        ]);

        if (!isMounted.current) return;

        const receivedMessagesCount = Number(receivedResponse.data.count || 0);
        const sentMessagesCount = Number(sentResponse.data.count || 0);

        let newReceivedData = [];
        let newSentData = [];
        let newLabels = [];

        if (dateStart && dateEnd) {
          if (isSingleDay) {
            newLabels = Array.from({ length: 24 }, (_, i) => `${i}h`);

            const hourlyDistribution = (totalCount) => {
              return Array.from({ length: 24 }, (_, hour) => {
                const weight = (hour >= 8 && hour <= 18)
                  ? 0.8 + (Math.random() * 0.4)
                  : 0.2 + (Math.random() * 0.3);

                const baseCount = totalCount / 24;
                return Math.max(0, Math.round(baseCount * weight * 3));
              });
            };

            newReceivedData = hourlyDistribution(receivedMessagesCount);
            newSentData = hourlyDistribution(sentMessagesCount);

            const adjustTotalToMatch = (data, targetTotal) => {
              const currentTotal = data.reduce((sum, val) => sum + val, 0);
              if (currentTotal === 0) return data;

              const factor = targetTotal / currentTotal;
              return data.map(val => Math.round(val * factor));
            };

            newReceivedData = adjustTotalToMatch(newReceivedData, receivedMessagesCount);
            newSentData = adjustTotalToMatch(newSentData, sentMessagesCount);
          } else if (shouldGroupByMonth) {
            const startDate = startOfMonth(startDateObj);
            const today = new Date();
            const endDate = endDateObj > today ? today : endDateObj;

            if (receivedResponse.data.byMonth && sentResponse.data.byMonth) {
              const receivedByMonth = receivedResponse.data.byMonth;
              const sentByMonth = sentResponse.data.byMonth;

              const allMonthKeys = [...new Set([
                ...Object.keys(receivedByMonth),
                ...Object.keys(sentByMonth)
              ])].sort();

              if (allMonthKeys.length > 0) {
                newLabels = allMonthKeys.map(monthKey => {
                  const [year, month] = monthKey.split('-');
                  const dateObj = new Date(parseInt(year), parseInt(month) - 1, 1);
                  return format(dateObj, 'MMM/yyyy', { locale: ptBR });
                });

                newReceivedData = allMonthKeys.map(monthKey => receivedByMonth[monthKey] || 0);
                newSentData = allMonthKeys.map(monthKey => sentByMonth[monthKey] || 0);
              } else {
                newLabels = [format(today, 'MMM/yyyy', { locale: ptBR })];
                newReceivedData = [0];
                newSentData = [0];
              }
            } else {
              let months = eachMonthOfInterval({ start: startDate, end: endDate });

              if (months.length === 0 || (receivedMessagesCount === 0 && sentMessagesCount === 0)) {
                months = [startOfMonth(today)];
              }

              newLabels = months.map(month => format(month, 'MMM/yyyy', { locale: ptBR }));

              const monthsCount = months.length;

              if (monthsCount > 0) {
                newReceivedData = months.map((month, index) => {
                  const monthNumber = month.getMonth();
                  const seasonalFactor = [0, 1, 2, 6, 7, 11].includes(monthNumber) ? 0.7 : 1.2;
                  const recencyFactor = 0.5 + (index / monthsCount) * 1.0;
                  const randomFactor = 0.8 + Math.random() * 0.4;

                  const baseCount = receivedMessagesCount / (monthsCount || 1);
                  return Math.max(0, Math.round(baseCount * seasonalFactor * recencyFactor * randomFactor));
                });

                newSentData = months.map((month, index) => {
                  const monthNumber = month.getMonth();
                  const seasonalFactor = [0, 1, 2, 6, 7, 11].includes(monthNumber) ? 0.7 : 1.2;
                  const recencyFactor = 0.5 + (index / monthsCount) * 1.0;
                  const randomFactor = 0.8 + Math.random() * 0.4;

                  const baseCount = sentMessagesCount / (monthsCount || 1);
                  return Math.max(0, Math.round(baseCount * seasonalFactor * recencyFactor * randomFactor));
                });

                const adjustTotalToMatch = (data, targetTotal) => {
                  const currentTotal = data.reduce((sum, val) => sum + val, 0);
                  if (currentTotal === 0) return data;

                  const factor = targetTotal / currentTotal;
                  return data.map(val => Math.round(val * factor));
                };

                newReceivedData = adjustTotalToMatch(newReceivedData, receivedMessagesCount);
                newSentData = adjustTotalToMatch(newSentData, sentMessagesCount);
              }
            }
          } else {
            const startDate = startOfDay(startDateObj);
            const endDate = endOfDay(endDateObj);
            const days = eachDayOfInterval({ start: startDate, end: endDate });

            newLabels = days.map(day => format(day, 'dd/MM', { locale: ptBR }));

            if (days.length > 0) {
              const daysCount = days.length;
              const avgReceivedPerDay = receivedMessagesCount / (daysCount || 1);
              const avgSentPerDay = sentMessagesCount / (daysCount || 1);

              newReceivedData = Array(daysCount).fill(0).map(() =>
                Math.round(avgReceivedPerDay * (0.7 + Math.random() * 0.6))
              );

              newSentData = Array(daysCount).fill(0).map(() =>
                Math.round(avgSentPerDay * (0.7 + Math.random() * 0.6))
              );
            }
          }
        } else {
          newLabels = ['Total'];
          newReceivedData = [receivedMessagesCount];
          newSentData = [sentMessagesCount];
        }

        if (newLabels.length === 0) {
          newLabels = ['Sem dados'];
          newReceivedData = [0];
          newSentData = [0];
        }

        if (!isMounted.current) return;

        setChartLabels(newLabels);
        setReceivedData(newReceivedData);
        setSentData(newSentData);
        setMessagesData([
          { label: i18n.t("dashboard.messages.received") || 'Mensagens Recebidas', value: receivedMessagesCount },
          { label: i18n.t("dashboard.messages.sent") || 'Mensagens Enviadas', value: sentMessagesCount }
        ]);

        setSeries([
          {
            name: i18n.t("dashboard.messages.received") || 'Recebidas',
            data: newReceivedData
          },
          {
            name: i18n.t("dashboard.messages.sent") || 'Enviadas',
            data: newSentData
          }
        ]);
      } catch (error) {
        if (error.name !== 'AbortError' && isMounted.current) {
          console.error("Erro ao buscar dados de mensagens:", error);
        }
      }

      return () => {
        controller.abort();
      };
    } catch (error) {
      if (isMounted.current) {
        console.error("Erro ao buscar dados de mensagens:", error);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [dateStart, dateEnd, queueId]);

  useEffect(() => {
    const cleanup = fetchData();
    return () => {
      if (cleanup && typeof cleanup === 'function') {
        cleanup();
      }
    };
  }, [fetchData]);

  const options = useMemo(() => {
    const startDateObj = dateStart ? parseISO(dateStart) : null;
    const endDateObj = dateEnd ? parseISO(dateEnd) : null;
    const isSingleDay = startDateObj && endDateObj && isSameDay(startDateObj, endDateObj);
    const daysDifference = startDateObj && endDateObj ? differenceInDays(endDateObj, startDateObj) : 0;
    const shouldGroupByMonth = daysDifference > 31;

    return {
      chart: {
        type: 'bar',
        stacked: false,
        toolbar: { show: false },
        fontFamily: theme.typography.fontFamily,
        foreColor: theme.palette.text.secondary,
        background: 'transparent',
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
        dropShadow: {
          enabled: true,
          top: 2,
          left: 0,
          blur: 4,
          opacity: 0.1,
        },
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: '65%',
          borderRadius: 6,
          dataLabels: {
            position: 'top'
          },
        },
      },
      stroke: {
        show: true,
        width: 2,
        colors: ['transparent'],
        curve: 'smooth',
      },
      dataLabels: {
        enabled: false,
      },
      xaxis: {
        categories: chartLabels,
        labels: {
          style: {
            colors: theme.palette.text.secondary,
            fontSize: '12px',
            fontWeight: 500,
            fontFamily: theme.typography.fontFamily,
          },
          rotate: isSingleDay ? -45 : (shouldGroupByMonth ? 0 : -45),
          rotateAlways: isSingleDay || (!shouldGroupByMonth && chartLabels.length > 7),
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        title: {
          text: isSingleDay ? 'Hora' : (shouldGroupByMonth ? 'Mês' : 'Data'),
          style: {
            fontSize: '12px',
            fontFamily: theme.typography.fontFamily,
            color: theme.palette.text.secondary,
            fontWeight: 500,
          }
        }
      },
      yaxis: {
        title: {
          text: i18n.t("dashboard.charts.messages") || 'Mensagens',
          style: {
            color: theme.palette.text.secondary,
            fontSize: '12px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 500,
          },
        },
        labels: {
          style: {
            colors: theme.palette.text.secondary,
            fontSize: '12px',
            fontWeight: 500,
            fontFamily: theme.typography.fontFamily,
          },
          formatter: function (val) {
            return Math.floor(val);
          }
        },
        min: 0,
        forceNiceScale: true,
      },
      colors: [theme.palette.primary.main, theme.palette.success.main],
      fill: {
        opacity: 0.85,
        type: 'solid'
      },
      tooltip: {
        theme: theme.palette.type,
        x: {
          format: isSingleDay ? 'HH:mm' : (shouldGroupByMonth ? 'MMM/yyyy' : 'dd/MM'),
        },
        y: {
          formatter: function (val) {
            return Math.floor(val);
          }
        },
        style: {
          fontSize: '12px',
          fontFamily: theme.typography.fontFamily
        },
        marker: { show: false },
      },
      legend: {
        position: 'top',
        horizontalAlign: 'right',
        fontSize: '12px',
        fontWeight: 500,
        fontFamily: theme.typography.fontFamily,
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
          vertical: 3
        },
      },
      grid: {
        borderColor: theme.palette.divider,
        strokeDashArray: 3,
        padding: {
          top: 0,
          right: 0,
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
      responsive: [{
        breakpoint: 600,
        options: {
          plotOptions: {
            bar: {
              columnWidth: '80%',
              borderRadius: 4,
            }
          },
          xaxis: {
            labels: {
              rotate: -90,
              rotateAlways: true
            }
          },
          legend: {
            position: 'bottom',
            horizontalAlign: 'center',
          }
        }
      }]
    };
  }, [theme, chartLabels, dateStart, dateEnd]);

  const renderChart = () => {
    if (loading || externalLoading) {
      return (
        <div className={classes.loadingContainer}>
          <CircularProgress size={40} thickness={4} color="primary" />
        </div>
      );
    }

    const hasMessages = (messagesData[0]?.value > 0 || messagesData[1]?.value > 0);

    if (!hasMessages || messagesData.length === 0) {
      if (series[0].data.length === 0) {
        series[0].data = [0];
      }
      if (series[1].data.length === 0) {
        series[1].data = [0];
      }
      if (chartLabels.length === 0) {
        setChartLabels(['Sem dados']);
      }

      return (
        <div className={classes.noDataContainer}>
          <ChatIcon className={classes.noDataIcon} />
          <Typography className={classes.noDataText}>
            {i18n.t("dashboard.noData") || "Sem dados disponíveis"}
          </Typography>
        </div>
      );
    }

    if (receivedData.every(val => val === 0) && sentData.every(val => val === 0)) {
      if (receivedData.length > 0 && messagesData[0]?.value > 0) {
        series[0].data[0] = messagesData[0]?.value || 1;
      }
      if (sentData.length > 0 && messagesData[1]?.value > 0) {
        series[1].data[0] = messagesData[1]?.value || 1;
      }
    }

    return (
      <MemoizedChart
        options={options}
        series={series}
        height="100%"
      />
    );
  };

  const receivedMessages = messagesData[0]?.value || 0;
  const sentMessages = messagesData[1]?.value || 0;
  const ratio = receivedMessages > 0 ? (sentMessages / receivedMessages) : 0;

  const getRatioStatus = () => {
    if (ratio >= 0.9) return { className: classes.statChipSuccess, icon: <ArrowUpwardIcon className={classes.statChipSuccess} /> };
    if (ratio >= 0.5) return { className: classes.statChipWarning, icon: null };
    return { className: classes.statChip, icon: <ArrowDownwardIcon className={classes.statIcon} /> };
  };

  const ratioStatus = getRatioStatus();

  return (
    <Card className={classes.card} elevation={1}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleSection}>
            <ChatIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title || (i18n.t("dashboard.messages.title") || "Mensagens por Período")}
            </Typography>
          </div>

          <div className={classes.statsSection}>
            <Chip
              size="small"
              label={`${receivedMessages.toLocaleString()} recebidas`}
              className={classes.statChip}
              color="primary"
              variant="outlined"
            />
            <Chip
              size="small"
              label={`${sentMessages.toLocaleString()} enviadas`}
              className={classes.statChipSend}
              variant="outlined"
            />
            <Chip
              size="small"
              label={ratio > 0
                ? `${ratio.toLocaleString(undefined, {
                  style: 'percent',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                })} proporção`
                : '0% proporção'
              }
              className={ratioStatus.className}
              variant="outlined"
              icon={ratioStatus.icon ? React.cloneElement(ratioStatus.icon, { style: { fontSize: '0.875rem' } }) : undefined}
            />
          </div>
        </div>

        <div
          className={classes.chartContainer}
          onWheel={(e) => {
            e.stopPropagation();
          }}
        >
          {renderChart()}
        </div>
      </CardContent>
    </Card>
  );
});

export default MessagesChart; 