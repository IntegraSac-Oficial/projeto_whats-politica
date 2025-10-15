import React, { useEffect, useMemo, useState } from 'react';
import { Typography, CircularProgress } from '@material-ui/core';
import ReactApexChart from 'react-apexcharts';
import { i18n } from "../../translate/i18n";
import { useMountedState, useAbortController } from '../../utils/chartOptimizer';

export const ChartPlaceholders = {
  Loading: React.memo(({ classes }) => (
    <div className={classes?.loadingContainer || { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
      <CircularProgress size={40} />
    </div>
  )),

  NoData: React.memo(({ classes }) => (
    <div className={classes?.noDataContainer || { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
      <Typography className={classes?.noDataText || { color: 'rgba(0, 0, 0, 0.54)', fontSize: '0.9rem' }}>
        {i18n.t("dashboard.noData") || "Sem dados disponíveis"}
      </Typography>
    </div>
  ))
};

export const withChartSafety = (ChartComponent) => {
  return React.memo(({ data, loading, ...props }) => {
    const hasData = useMemo(() => {
      if (!data) return false;
      if (Array.isArray(data)) return data.length > 0;
      if (Array.isArray(data?.series)) {
        return data.series.some(s => s.data && s.data.length > 0);
      }
      return false;
    }, [data]);

    if (loading) {
      return <ChartPlaceholders.Loading classes={props.classes} />;
    }

    if (!hasData) {
      return <ChartPlaceholders.NoData classes={props.classes} />;
    }

    return <ChartComponent data={data} {...props} />;
  });
};

export const useSafeDataFetching = (fetchFn, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMounted = useMountedState();
  const controller = useAbortController();

  useEffect(() => {
    const fetchData = async () => {
      if (isMounted.current) setLoading(true);

      try {
        const result = await fetchFn(controller.signal);
        if (isMounted.current) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (err.name !== 'AbortError' && isMounted.current) {
          console.error("Erro ao buscar dados:", err);
          setError(err);
        }
      } finally {
        if (isMounted.current) setLoading(false);
      }
    };

    fetchData();
  }, [fetchFn, controller.signal, isMounted]);

  return { data, loading, error };
};

export const OptimizedChart = React.memo(({
  type = 'bar',
  options = {},
  series = [],
  height = '100%',
  width = '100%',
}) => {
  const optimizedOptions = useMemo(() => {
    return {
      ...options,
      chart: {
        ...(options.chart || {}),
        redrawOnWindowResize: false,
        animations: {
          ...(options.chart?.animations || {}),
          enabled: false,
          dynamicAnimation: {
            enabled: false,
          }
        },
        background: 'transparent',
        events: {
          beforeResetZoom: () => false,
          beforeZoom: () => false,
          beforeMount: function (chartContext) {
            if (chartContext.w && chartContext.w.globals && chartContext.w.globals.prevSeries) {
              return false;
            }
          }
        }
      },
      dataLabels: {
        ...(options.dataLabels || {}),
        formatter: function (val) {
          if (typeof val === 'number') {
            return Math.round(val * 100) / 100;
          }
          return val;
        }
      },
      states: {
        ...(options.states || {}),
        hover: {
          filter: {
            type: 'none'
          }
        },
        active: {
          filter: {
            type: 'none'
          }
        }
      }
    };
  }, [options]);

  const isCurrentlyFullscreen = useMemo(() => {
    const dashboardRoot = document.getElementById('dashboard-root');
    return dashboardRoot && dashboardRoot.style.position === 'fixed';
  }, []);

  if (isCurrentlyFullscreen) {
    return (
      <div style={{ width, height }}>
        <ReactApexChart
          options={optimizedOptions}
          series={series}
          type={type}
          height={height}
          width={width}
        />
      </div>
    );
  }

  return (
    <div style={{ width, height }}>
      <ReactApexChart
        options={optimizedOptions}
        series={series}
        type={type}
        height={height}
        width={width}
      />
    </div>
  );
}, (prevProps, nextProps) => {
  const seriesEqual = JSON.stringify(prevProps.series) === JSON.stringify(nextProps.series);

  const dashboardRoot = document.getElementById('dashboard-root');
  const isFullscreen = dashboardRoot && dashboardRoot.style.position === 'fixed';

  if (isFullscreen) {
    return true;
  }

  return seriesEqual;
});

export const createSafeChart = (chartComponent, fetchFn) => {
  return (props) => {
    const { data, loading, error } = useSafeDataFetching(
      (signal) => fetchFn(props, signal),
      [props.dateStart, props.dateEnd, props.queueId, props.refreshKey]
    );

    return chartComponent({ ...props, data, loading, error });
  };
}; 