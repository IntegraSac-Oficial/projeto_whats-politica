import React, { useMemo } from 'react';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Card, CardContent, Typography, Divider, CircularProgress, Box, Chip } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import ThumbsUpDownIcon from '@material-ui/icons/ThumbsUpDown';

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
    padding: theme.spacing(2, 2, 0, 2),
    '&:last-child': {
      paddingBottom: theme.spacing(0.5),
    },
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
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
      ? 'rgba(156, 39, 176, 0.1)'
      : 'rgba(156, 39, 176, 0.08)',
    color: theme.palette.secondary.main,
  },
  title: {
    fontSize: '1rem',
    fontWeight: 600,
    color: theme.palette.text.primary,
    letterSpacing: '0.01em',
  },
  ratingChip: {
    height: 24,
    fontSize: '0.75rem',
    fontWeight: 500,
    marginLeft: theme.spacing(1),
    '& .MuiChip-label': {
      padding: '0 8px',
    },
  },
  npsScore: {
    fontSize: '2rem',
    fontWeight: 700,
    textAlign: 'center',
    lineHeight: 1.1,
    textShadow: '0 2px 4px rgba(0,0,0,0.1)',
    transition: 'color 0.3s ease',
    marginBottom: theme.spacing(0),
    marginTop: theme.spacing(0),
    position: 'relative',
    top: theme.spacing(2),
  },
  divider: {
    margin: theme.spacing(0.5, 0),
    opacity: 0.8,
  },
  chartWrapper: {
    flex: 1,
    height: '290px',
    width: '100%',
    marginBottom: theme.spacing(0),
    position: 'relative',
    marginTop: 'auto',
  },
  legend: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: theme.spacing(0),
    fontSize: '0.75rem',
    flexWrap: 'wrap',
    padding: theme.spacing(0, 1),
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    transition: 'transform 0.2s ease',
    '&:hover': {
      transform: 'translateY(-2px)',
    },
  },
  legendMarker: {
    width: 12,
    height: 12,
    borderRadius: 3,
    marginRight: theme.spacing(0.5),
    boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
  },
  legendValue: {
    marginLeft: 4,
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    width: '100%',
    flex: 1,
  },
  noDataContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    width: '100%',
    flex: 1,
  },
  noDataText: {
    color: theme.palette.text.secondary,
    fontSize: '0.9rem',
    textAlign: 'center',
    margin: theme.spacing(1, 0),
  }
}));

const NPSChart = ({ npsScore, npsPromotersPerc, npsPassivePerc, npsDetractorsPerc, title, loading, percRating }) => {
  const classes = useStyles();
  const theme = useTheme();

  const hasData = (npsScore !== undefined && npsScore !== null) ||
    (npsPromotersPerc > 0 || npsPassivePerc > 0 || npsDetractorsPerc > 0);

  const chartData = useMemo(() => [
    npsPromotersPerc || 0,
    npsPassivePerc || 0,
    npsDetractorsPerc || 0,
  ], [npsPromotersPerc, npsPassivePerc, npsDetractorsPerc]);

  const chartLabels = useMemo(() => [
    i18n.t("dashboard.assessments.prosecutors") || "Promotores",
    i18n.t("dashboard.assessments.neutral") || "Neutros",
    i18n.t("dashboard.assessments.detractors") || "Detratores",
  ], []);

  const formattedScore = Math.round(npsScore || 0);

  const getNpsScoreColor = (score) => {
    if (score >= 50) return '#4caf50';
    if (score >= 0) return '#ff9800';
    return '#f44336';
  };

  const chartOptions = useMemo(() => ({
    chart: {
      type: 'radialBar',
      toolbar: {
        show: false,
      },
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
      dropShadow: {
        enabled: true,
        top: 2,
        left: 0,
        blur: 4,
        opacity: 0.15,
        color: '#000',
      },
    },
    colors: ['#4caf50', '#ff9800', '#f44336'],
    plotOptions: {
      radialBar: {
        startAngle: -135,
        endAngle: 135,
        offsetY: 5,
        hollow: {
          size: '35%',
          background: theme.palette.type === 'dark' ? 'rgba(40, 40, 40, 0.3)' : '#fafafa',
          margin: 5,
          imageOffsetX: 0,
          imageOffsetY: 0,
          position: 'front',
          dropShadow: {
            enabled: true,
            top: 0,
            left: 0,
            blur: 3,
            opacity: 0.1
          }
        },
        track: {
          background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f2f2f2',
          strokeWidth: '97%',
          margin: 2,
          dropShadow: {
            enabled: true,
            top: 0,
            left: 0,
            blur: 3,
            opacity: 0.1
          }
        },
        dataLabels: {
          name: {
            fontSize: '13px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 600,
            color: theme.palette.text.primary,
            offsetY: -10,
          },
          value: {
            offsetY: 2,
            fontSize: '17px',
            fontFamily: theme.typography.fontFamily,
            fontWeight: 700,
            color: theme.palette.text.primary,
            formatter: function (val) {
              return val + '%';
            },
          },
          total: {
            show: false,
            label: 'Total',
            formatter: function () {
              return '';
            }
          }
        }
      },
    },
    stroke: {
      lineCap: 'round',
      curve: 'smooth',
    },
    labels: chartLabels,
    legend: {
      show: false,
    },
    tooltip: {
      theme: theme.palette.type,
      style: {
        fontSize: '12px',
        fontFamily: theme.typography.fontFamily
      },
      y: {
        formatter: function (val) {
          return val + '%';
        }
      },
      marker: {
        show: false,
      },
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
          radialBar: {
            hollow: {
              size: '30%',
            },
            track: {
              strokeWidth: '90%',
            },
            dataLabels: {
              name: {
                fontSize: '11px',
              },
              value: {
                fontSize: '15px',
              }
            }
          }
        }
      }
    }],
  }), [theme, chartLabels]);

  const renderContent = () => {
    if (loading) {
      return (
        <div className={classes.loadingContainer}>
          <CircularProgress size={40} thickness={4} color="secondary" />
        </div>
      );
    }

    if (!hasData) {
      return (
        <div className={classes.noDataContainer}>
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            p={2}
          >
            <ThumbsUpDownIcon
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
      <>
        <Typography
          className={classes.npsScore}
          style={{ color: getNpsScoreColor(formattedScore) }}
        >
          {formattedScore}
        </Typography>

        <div className={classes.chartWrapper}>
          <ReactApexChart
            options={chartOptions}
            series={chartData}
            type="radialBar"
            height="100%"
            width="100%"
          />
        </div>

        <Divider className={classes.divider} />

        <div className={classes.legend}>
          <div className={classes.legendItem}>
            <div
              className={classes.legendMarker}
              style={{ backgroundColor: '#4caf50' }}
            />
            <span>{i18n.t("dashboard.assessments.prosecutors") || "Promotores"}</span>
            <strong className={classes.legendValue}>{Math.round(npsPromotersPerc || 0)}%</strong>
          </div>

          <div className={classes.legendItem}>
            <div
              className={classes.legendMarker}
              style={{ backgroundColor: '#ff9800' }}
            />
            <span>{i18n.t("dashboard.assessments.neutral") || "Neutros"}</span>
            <strong className={classes.legendValue}>{Math.round(npsPassivePerc || 0)}%</strong>
          </div>

          <div className={classes.legendItem}>
            <div
              className={classes.legendMarker}
              style={{ backgroundColor: '#f44336' }}
            />
            <span>{i18n.t("dashboard.assessments.detractors") || "Detratores"}</span>
            <strong className={classes.legendValue}>{Math.round(npsDetractorsPerc || 0)}%</strong>
          </div>
        </div>
      </>
    );
  };

  return (
    <Card className={classes.card}>
      <CardContent className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.titleSection}>
            <ThumbsUpDownIcon className={classes.titleIcon} />
            <Typography className={classes.title}>
              {title || i18n.t("dashboard.assessments.title") || "Índice de Avaliação"}
            </Typography>
          </div>

          <Chip
            size="small"
            label={`${Math.round(percRating || 0)}% ${i18n.t("dashboard.assessments.ratingTooltip") || "avaliados"}`}
            className={classes.ratingChip}
            color="secondary"
            variant="outlined"
          />
        </div>

        {renderContent()}
      </CardContent>
    </Card>
  );
};

export default NPSChart;