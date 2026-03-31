import React, {
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  Suspense,
  lazy,
  StrictMode,
  useRef,
} from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Grid, Typography, Box, CircularProgress } from "@material-ui/core";
import { useToast } from "../../hooks/useToast";
import { isArray, isEmpty } from "lodash";
import moment from "moment";

import { AuthContext } from "../../context/Auth/AuthContext";
import { i18n } from "../../translate/i18n";
import useDashboard from "../../hooks/useDashboard";
import { DashboardProvider } from "../../context/Dashboard/DashboardContext";

import MainContainer from "../../components/MainContainer";
import ForbiddenPage from "../../components/ForbiddenPage";

import GreetingHeader from "../../components/Dashboard/GreetingHeader";
import KPICards from "../../components/Dashboard/KPICards";
import WhatsAppStatusCard from "../../components/Dashboard/WhatsAppStatusCard";
import TodayAgendaCard from "../../components/Dashboard/TodayAgendaCard";
import BirthdaysCard from "../../components/Dashboard/BirthdaysCard";
import PipelineStagesChart from "../../components/Dashboard/PipelineStagesChart";
import UrgentItemsCard from "../../components/Dashboard/UrgentItemsCard";
import PriorityAttendanceCard from "../../components/Dashboard/PriorityAttendanceCard";
import KanbanColumnsCard from "../../components/Dashboard/KanbanColumnsCard";
import ContactsByOriginCard from "../../components/Dashboard/ContactsByOriginCard";
import RecentActivitiesCard from "../../components/Dashboard/RecentActivitiesCard";
import ContactsMapSection from "../../components/Dashboard/ContactsMapSection";

export const dashboardChartColors = {
  primary: ["#4254cb", "#6a75ca", "#8e99e5", "#b8bfff"],
  secondary: ["#e53935", "#f56c67", "#ff9e99", "#ffcdd2"],
  success: ["#06c270", "#39d990", "#6bfab6", "#9cffd7"],
  warning: ["#ffc107", "#ffce38", "#ffde67", "#ffecb3"],
  neutral: ["#607d8b", "#8eacbb", "#b0bec5", "#cfd8dc"],
  info: ["#03a9f4", "#4fc3f7", "#81d4fa", "#b3e5fc"],
  charts: {
    donut: ["#4254cb", "#03a9f4", "#06c270", "#ffc107", "#e53935", "#607d8b"],
    bar: ["#4254cb", "#6a75ca", "#8e99e5", "#b8bfff"],
    line: ["#4254cb", "#e53935", "#06c270", "#ffc107"],
    area: ["#4254cb20", "#e5393520", "#06c27020", "#ffc10720"],
    mix: ["#4254cb", "#e53935", "#06c270", "#ffc107", "#03a9f4", "#607d8b"],
  },
};

const useStyles = makeStyles((theme) => ({
  dashboardContainer: {
    position: "relative",
    backgroundColor: theme.palette.background.default,
    padding: theme.spacing(2, 3),
    transition: "all 0.3s ease-in-out",
    maxWidth: 1200,
    margin: "0 auto",
  },
  sectionLabel: {
    fontSize: "0.8rem",
    fontWeight: 600,
    color: theme.palette.text.secondary,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    marginBottom: theme.spacing(1.5),
    marginTop: theme.spacing(3),
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(8),
    height: "50vh",
  },
}));

const Dashboard = () => {
  const classes = useStyles();
  const toast = useToast();
  const theme = useTheme();

  const [counters, setCounters] = useState({});
  const [attendants, setAttendants] = useState([]);
  const [extendedMetrics, setExtendedMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [shouldLoadData, setShouldLoadData] = useState(false);
  const {
    findWithExtendedMetrics,
    getExtendedMetrics,
    preloadDashboardData,
    forceRefresh,
  } = useDashboard();

  const refreshTimerRef = useRef(null);

  const today = useMemo(() => new Date(), []);
  const [dateStartTicket] = useState(() => moment(today).format("YYYY-MM-DD"));
  const [dateEndTicket] = useState(() => moment(today).format("YYYY-MM-DD"));

  const { user, socket } = useContext(AuthContext);

  const apiParams = useMemo(() => ({
    date_from: moment(today).format("YYYY-MM-DD"),
    date_to: moment(today).format("YYYY-MM-DD"),
  }), [today]);

  const fetchData = useCallback(
    async (forceUpdate = false) => {
      setLoading(true);
      try {
        const data = forceUpdate
          ? await findWithExtendedMetrics(apiParams, { skipCache: true })
          : await findWithExtendedMetrics(apiParams);

        setCounters(data.counters);
        setAttendants(isArray(data.attendants) ? data.attendants : []);

        if (data.extendedMetrics) {
          setExtendedMetrics(data.extendedMetrics);
        } else {
          try {
            const metricsData = await getExtendedMetrics(apiParams);
            setExtendedMetrics(metricsData);
          } catch {
            // silently fail
          }
        }
        return data;
      } catch {
        toast.error(i18n.t("dashboardHome.errors.fetchData"));
      } finally {
        setLoading(false);
      }
    },
    [findWithExtendedMetrics, getExtendedMetrics, apiParams, toast]
  );

  const handleForceRefresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await forceRefresh(apiParams);
      setCounters(data.counters);
      setAttendants(isArray(data.attendants) ? data.attendants : []);
      if (data.extendedMetrics) setExtendedMetrics(data.extendedMetrics);
      return data;
    } catch {
      toast.error(i18n.t("dashboardHome.errors.refreshData"));
    } finally {
      setLoading(false);
    }
  }, [forceRefresh, apiParams, toast]);

  // Delayed initial load
  useEffect(() => {
    const timer = setTimeout(() => setShouldLoadData(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (shouldLoadData) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldLoadData]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => handleForceRefresh().catch(() => {});
    socket.on("dashboard:viewsRefreshed", onRefresh);
    return () => socket.off("dashboard:viewsRefreshed", onRefresh);
  }, [socket, handleForceRefresh]);

  const connectionStatus = useMemo(() => {
    if (!socket) return "disconnected";
    return socket.connected ? "connected" : "disconnected";
  }, [socket]);

  if (!shouldLoadData) {
    return (
      <MainContainer>
        <Box className={classes.loadingContainer}>
          <CircularProgress size={40} />
        </Box>
      </MainContainer>
    );
  }

  return (
    <StrictMode>
      {user.profile === "user" && user.showDashboard === "disabled" ? (
        <ForbiddenPage />
      ) : (
        <MainContainer>
          <Box id="dashboard-root" className={classes.dashboardContainer}>
            {/* Greeting */}
            <GreetingHeader
              userName={user?.name}
              connectionStatus={connectionStatus}
            />

            {/* KPIs em Tempo Real */}
            <Typography className={classes.sectionLabel}>
              {i18n.t("dashboardHome.sections.kpiRealtime")}
            </Typography>
            <KPICards counters={counters} extendedMetrics={extendedMetrics} />

            {/* WhatsApp + Agenda + Aniversariantes */}
            <Box mt={3}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <WhatsAppStatusCard counters={counters} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TodayAgendaCard />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <BirthdaysCard />
                </Grid>
              </Grid>
            </Box>

            {/* Pipeline + Urgente/Hoje */}
            <Box mt={3}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <PipelineStagesChart />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <UrgentItemsCard type="urgent" />
                    </Grid>
                    <Grid item xs={12}>
                      <UrgentItemsCard type="today" />
                    </Grid>
                  </Grid>
                </Grid>
              </Grid>
            </Box>

            {/* Prioridade + Kanban */}
            <Box mt={3}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <PriorityAttendanceCard />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <KanbanColumnsCard />
                </Grid>
              </Grid>
            </Box>

            {/* Origem + Atividades Recentes */}
            <Box mt={3} mb={3}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <ContactsByOriginCard
                    channelData={extendedMetrics?.ticketsByChannel}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <RecentActivitiesCard />
                </Grid>
              </Grid>
            </Box>

            {/* Mapa de Contatos */}
            <Box mt={3} mb={3}>
              <ContactsMapSection />
            </Box>
          </Box>
        </MainContainer>
      )}
    </StrictMode>
  );
};

const DashboardWithProvider = () => (
  <DashboardProvider>
    <Dashboard />
  </DashboardProvider>
);

export default React.memo(DashboardWithProvider);
