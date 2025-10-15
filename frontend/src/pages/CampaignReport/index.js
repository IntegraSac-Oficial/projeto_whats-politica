import React, {
  useEffect,
  useRef,
  useState,
  useContext,
  useMemo,
  useCallback,
} from "react";
import { useParams } from "react-router-dom";
import { useHistory } from "react-router-dom";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import Paper from "@material-ui/core/Paper";
import { useToast } from "../../hooks/useToast";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import {
  Grid,
  Typography,
  Box,
  Chip,
  Tooltip,
  CircularProgress,
  IconButton,
  useMediaQuery,
  Badge,
  TextField,
  InputAdornment,
} from "@material-ui/core";
import api from "../../services/api";
import { has, get, isNull, isNil } from "lodash";
import GroupIcon from "@material-ui/icons/Group";
import ScheduleIcon from "@material-ui/icons/Schedule";
import DoneIcon from "@material-ui/icons/Done";
import DoneAllIcon from "@material-ui/icons/DoneAll";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import WhatsAppIcon from "@material-ui/icons/WhatsApp";
import ListAltIcon from "@material-ui/icons/ListAlt";
import ErrorOutlineIcon from "@material-ui/icons/ErrorOutline";
import TimerIcon from "@material-ui/icons/Timer";
import RefreshIcon from "@material-ui/icons/Refresh";
import ArrowBackIcon from "@material-ui/icons/ArrowBack";
import DonutLargeIcon from "@material-ui/icons/DonutLarge";
import { useDate } from "../../hooks/useDate";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";
import Chart from "react-apexcharts";
import StandardModal from "../../components/ui/StandardModal";
import SearchIcon from "@material-ui/icons/Search";

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    padding: theme.spacing(2),
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: theme.borderRadius.medium,
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1),
    },
    boxShadow: theme.palette.shadow.light,
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    margin: theme.spacing(1, 0),
    backgroundColor: theme.palette.background.contrast,
    "& .MuiLinearProgress-bar": {
      borderRadius: 6,
    },
  },
  statusText: {
    marginBottom: theme.spacing(0.5),
    fontWeight: 600,
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    [theme.breakpoints.down("xs")]: {
      flexDirection: "column",
      alignItems: "flex-start",
      "& > *": {
        marginBottom: theme.spacing(0.5),
      },
    },
  },
  button: {
    borderRadius: theme.borderRadius.small,
    marginLeft: theme.spacing(1),
    padding: theme.spacing(0.75, 2),
    boxShadow: "none",
    textTransform: "none",
    fontWeight: 600,
    [theme.breakpoints.down("xs")]: {
      padding: theme.spacing(0.5, 1),
      fontSize: "0.8rem",
      marginLeft: 0,
      marginTop: theme.spacing(0.5),
    },
  },
  sectionTitle: {
    margin: theme.spacing(1, 0),
    fontWeight: 600,
    position: "relative",
    paddingBottom: theme.spacing(0.5),
    display: "flex",
    alignItems: "center",
    fontSize: "1rem",
    "&:after": {
      content: '""',
      position: "absolute",
      left: 0,
      bottom: 0,
      height: 2,
      width: 40,
      backgroundColor: theme.palette.primary.main,
      borderRadius: 1,
    },
  },
  statusChip: {
    fontWeight: 600,
    padding: theme.spacing(0.5, 1),
    height: 24,
    fontSize: "0.75rem",
  },
  inProgress: {
    backgroundColor: theme.palette.info.light,
    color: theme.palette.info.dark,
  },
  completed: {
    backgroundColor: theme.palette.success.light,
    color: theme.palette.success.dark,
  },
  scheduled: {
    backgroundColor: theme.palette.warning.light,
    color: theme.palette.warning.dark,
  },
  cancelled: {
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.dark,
  },
  inactive: {
    backgroundColor: theme.palette.grey[300],
    color: theme.palette.text.secondary,
  },
  chartContainer: {
    padding: theme.spacing(2),
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.palette.shadow.light,
    height: "100%",
  },
  chartTitle: {
    textAlign: "center",
    fontWeight: 600,
    marginBottom: theme.spacing(1),
    fontSize: "0.9rem",
    [theme.breakpoints.down("xs")]: {
      fontSize: "0.8rem",
      marginBottom: theme.spacing(0.5),
    },
  },
  chartLegend: {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: theme.spacing(1),
    "& > *": {
      margin: theme.spacing(0.25),
    },
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    margin: theme.spacing(0, 0.5),
  },
  legendColor: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    marginRight: theme.spacing(0.5),
  },
  refreshButton: {
    marginLeft: "auto",
    borderRadius: "50%",
    minWidth: 36,
    width: 36,
    height: 36,
    boxShadow: "none",
    color: theme.palette.primary.main,
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.primary.main}`,
  },
  updateTimer: {
    display: "flex",
    alignItems: "center",
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    marginLeft: theme.spacing(1),
    [theme.breakpoints.down("xs")]: {
      fontSize: "0.7rem",
    },
  },
  progressText: {
    fontWeight: 600,
    color: theme.palette.text.primary,
    position: "absolute",
    top: 0,
    right: theme.spacing(2),
    fontSize: "0.75rem",
  },
  detailsModal: {
    padding: theme.spacing(1.5),
    display: "flex",
    flexDirection: "column",
    height: "auto",
    maxHeight: "65vh",
    overflow: "hidden",
    [theme.breakpoints.down("xs")]: {
      padding: theme.spacing(1),
      maxHeight: "70vh",
    },
  },
  detailsTable: {
    width: "100%",
    borderCollapse: "collapse",
    "& th, & td": {
      padding: theme.spacing(0.75, 1),
      textAlign: "left",
      borderBottom: `1px solid ${theme.palette.divider}`,
      fontSize: "0.85rem",
      [theme.breakpoints.down("xs")]: {
        padding: theme.spacing(0.5),
        fontSize: "0.75rem",
      },
    },
    "& th": {
      fontWeight: 600,
      backgroundColor: theme.palette.background.contrast,
      position: "sticky",
      top: 0,
      zIndex: 10,
    },
    "& tr:hover td": {
      backgroundColor: theme.palette.action.hover,
    },
    "& tr:last-child td": {
      borderBottom: "none",
    },
  },
  tableContainer: {
    flex: 1,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    margin: theme.spacing(0.5, 0),
    maxHeight: "calc(65vh - 110px)",
    [theme.breakpoints.down("xs")]: {
      maxHeight: "calc(70vh - 90px)",
    },
  },
  contactStatusValid: {
    color: theme.palette.success.main,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1rem",
    },
  },
  contactStatusFailed: {
    color: theme.palette.error.main,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1rem",
    },
  },
  contactStatusPending: {
    color: theme.palette.warning.main,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1rem",
    },
  },
  errorTooltip: {
    maxWidth: 300,
    fontSize: "0.75rem",
  },
  filterControls: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(0.75),
    [theme.breakpoints.down("xs")]: {
      marginBottom: theme.spacing(0.5),
    },
  },
  noData: {
    textAlign: "center",
    padding: theme.spacing(2),
    color: theme.palette.text.secondary,
  },
  icon: {
    marginRight: theme.spacing(0.5),
    color: theme.palette.primary.main,
    fontSize: "1.2rem",
  },
  cardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: theme.spacing(2),
    margin: theme.spacing(1, 0),
    [theme.breakpoints.down("xs")]: {
      gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
      gap: theme.spacing(1),
    },
  },
  miniCard: {
    display: "flex",
    flexDirection: "column",
    borderRadius: theme.borderRadius.medium,
    overflow: "hidden",
    boxShadow: theme.palette.shadow.light,
    height: "100%",
    transition: "transform 0.2s ease-in-out",
    "&:hover": {
      transform: "translateY(-2px)",
      boxShadow: theme.palette.shadow.medium,
    },
  },
  miniCardHeader: {
    padding: theme.spacing(0.75, 1),
    backgroundColor: theme.palette.primary.main,
    color: "#FFF",
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: "0.85rem",
  },
  miniCardContent: {
    padding: theme.spacing(0.75, 1),
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  miniCardValue: {
    fontSize: "1.4rem",
    fontWeight: 600,
    lineHeight: 1.2,
  },
  tabs: {
    marginBottom: theme.spacing(1),
    "& .MuiTab-root": {
      minWidth: 0,
      padding: theme.spacing(1, 2),
      textTransform: "none",
      fontWeight: 600,
      fontSize: "0.85rem",
    },
  },
  notification: {
    position: "relative",
  },
  liveIndicator: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    color: theme.palette.success.main,
    fontSize: "0.75rem",
    fontWeight: 600,
    animation: "$pulse 2s infinite",
  },
  "@keyframes pulse": {
    "0%": {
      opacity: 0.7,
    },
    "50%": {
      opacity: 1,
    },
    "100%": {
      opacity: 0.7,
    },
  },
  notificationDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    backgroundColor: theme.palette.success.main,
    display: "inline-block",
  },
  compactCardCounter: {
    "& .MuiCardContent-root": {
      padding: theme.spacing(1),
    },
    "& .MuiTypography-h6": {
      fontSize: "1rem",
    },
  },
  clickableCard: {
    cursor: "pointer",
    transition: "all 0.2s",
    "&:hover": {
      transform: "translateY(-3px)",
      boxShadow: theme.palette.shadow.medium,
    },
    "&:active": {
      transform: "translateY(-1px)",
    },
  },
  statsCard: {
    margin: theme.spacing(1, 0),
    flex: 1,
    minHeight: "90px",
    [theme.breakpoints.down("xs")]: {
      margin: theme.spacing(0.5, 0),
    },
  },
  cardContainer: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  modalHeader: {
    marginBottom: theme.spacing(1),
  },
  modalContent: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    minHeight: 200,
  },
  contactsCount: {
    marginBottom: theme.spacing(0.5),
    color: theme.palette.text.secondary,
    fontSize: "0.85rem",
  },
}));

const CampaignReport = () => {
  const classes = useStyles();

  const toast = useToast();
  const theme = useTheme();
  const history = useHistory();
  const isXsScreen = useMediaQuery(theme.breakpoints.down("xs"));

  const { campaignId } = useParams();

  const [campaign, setCampaign] = useState({});
  const [validContacts, setValidContacts] = useState(0);
  const [delivered, setDelivered] = useState(0);
  const [failed, setFailed] = useState(0);
  const [pending, setPending] = useState(0);
  const [confirmationRequested, setConfirmationRequested] = useState(0);
  const [notConfirmed, setNotConfirmed] = useState(0);
  const [confirmed, setConfirmed] = useState(0);
  const [percent, setPercent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [updateInterval, setUpdateInterval] = useState(null);
  const [newEvents, setNewEvents] = useState(0);
  const [contactFilter, setContactFilter] = useState("");

  const mounted = useRef(true);
  const { user, socket } = useContext(AuthContext);
  const lastMessageRef = useRef(null);

  const { datetimeToClient } = useDate();
  const { getPlanCompany } = usePlans();

  const requestInProgressRef = useRef(false);

  const findCampaign = useCallback(async () => {
    if (requestInProgressRef.current) return;

    if (loading || refreshing) return;

    try {
      requestInProgressRef.current = true;

      if (!campaign.id) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      let campaignData;
      try {
        const { data } = await api.get(`/campaigns/${campaignId}/detailed`);
        setCampaign(data);
        campaignData = data;
      } catch (detailError) {
        const { data } = await api.get(`/campaigns/${campaignId}`);
        setCampaign(data);
        campaignData = data;
      }

      setLastUpdate(new Date());
      setNewEvents(0);

      if (
        campaignData &&
        (campaignData.status === "PROCESSANDO" ||
          campaignData.status === "EM_ANDAMENTO")
      ) {
        if (updateInterval) clearInterval(updateInterval);
        const interval = setInterval(() => {
          if (mounted.current) {
            findCampaign();
          }
        }, 30000);
        setUpdateInterval(interval);
      } else if (updateInterval) {
        clearInterval(updateInterval);
      }

      if (mounted.current && campaignData) {
        try {
          if (
            has(campaignData, "contactList") &&
            !isNil(campaignData.contactList)
          ) {
            const contactList = get(campaignData, "contactList");
            const valids =
              contactList.contacts?.filter((c) => c.isWhatsappValid) || [];
            setValidContacts(valids.length);
          }

          let deliveredCount = 0;
          let failedCount = 0;
          let pendingCount = 0;
          let confirmedCount = 0;

          if (
            has(campaignData, "shipping") &&
            Array.isArray(campaignData.shipping) &&
            campaignData.shipping.length > 0
          ) {
            const contacts = get(campaignData, "shipping");
            const deliveredContacts = contacts.filter(
              (c) => !isNull(c.deliveredAt)
            );
            const failedContacts = contacts.filter((c) => c.error);
            const pendingContacts = contacts.filter(
              (c) => isNull(c.deliveredAt) && !c.error
            );
            const confirmationRequestedContacts = contacts.filter(
              (c) => !isNull(c.confirmationRequestedAt)
            );
            const notConfirmedContacts = contacts.filter(
              (c) => !isNull(c.notConfirmedAt)
            );
            const confirmedContacts = contacts.filter(
              (c) =>
                !isNull(c.deliveredAt) && !isNull(c.confirmationRequestedAt)
            );

            deliveredCount = deliveredContacts.length;
            failedCount = failedContacts.length;
            pendingCount = pendingContacts.length;
            confirmedCount = confirmedContacts.length;

            setNotConfirmed(notConfirmedContacts.length);
            setConfirmationRequested(confirmationRequestedContacts.length);
          } else if (campaignData.campaignShippingInfo) {
            const {
              delivered: dCount,
              failed: fCount,
              pending: pCount,
              confirmedCount: cCount,
              total,
            } = campaignData.campaignShippingInfo;

            deliveredCount = dCount || 0;
            failedCount = fCount || 0;
            pendingCount = pCount || 0;
            confirmedCount = cCount || 0;

            if (validContacts === 0 && total > 0) {
              setValidContacts(total);
            }
          }

          if (
            (campaignData.status === "EM_ANDAMENTO" ||
              campaignData.status === "PROCESSANDO") &&
            (deliveredCount + failedCount + pendingCount === 0 ||
              deliveredCount + failedCount + pendingCount < validContacts)
          ) {
            pendingCount = validContacts - (deliveredCount + failedCount);
          }

          setDelivered(deliveredCount);
          setFailed(failedCount);
          setPending(pendingCount);
          setConfirmed(confirmedCount);

          if (
            has(campaignData, "shipping") &&
            Array.isArray(campaignData.shipping) &&
            campaignData.shipping.length > 0
          ) {
            const contacts = get(campaignData, "shipping");
            setConfirmationRequested(
              contacts.filter((c) => !isNull(c.confirmationRequestedAt)).length
            );
          } else {
            setConfirmationRequested(0);
            setNotConfirmed(0);
          }

          if (validContacts > 0) {
            const completionPercent =
              ((deliveredCount + failedCount) / validContacts) * 100;
            setPercent(Math.min(Math.round(completionPercent), 100));
          }
        } catch (err) {
          toast.error("Erro ao processar dados da campanha");
        }
      }
    } catch (err) {
      toast.error("Erro ao buscar campanha. Por favor, tente novamente.");
    } finally {
      setLoading(false);
      setRefreshing(false);
      requestInProgressRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId, loading, refreshing, updateInterval]);

  const handleShippingUpdate = useCallback(
    (shippingData) => {
      if (
        !shippingData ||
        !shippingData.campaignId ||
        shippingData.campaignId !== +campaignId
      ) {
        return;
      }

      setCampaign((prevCampaign) => {
        if (!prevCampaign || !prevCampaign.shipping) {
          return prevCampaign;
        }

        const updatedShipping = [...prevCampaign.shipping];
        const index = updatedShipping.findIndex(
          (item) => item.id === shippingData.id
        );

        if (index >= 0) {
          updatedShipping[index] = {
            ...updatedShipping[index],
            ...shippingData,
          };
        } else if (shippingData.id) {
          updatedShipping.push(shippingData);
        }

        let delivered = 0;
        let failed = 0;
        let pending = 0;
        let confirmed = 0;

        updatedShipping.forEach((item) => {
          if (item.error) failed++;
          else if (item.deliveredAt) delivered++;
          else pending++;

          if (item.confirmedAt) confirmed++;
        });

        setDelivered(delivered);
        setFailed(failed);
        setPending(pending);
        setConfirmed(confirmed);

        if (validContacts > 0) {
          const completionPercent =
            ((delivered + failed) / validContacts) * 100;
          setPercent(Math.min(Math.round(completionPercent), 100));
        }

        setLastUpdate(new Date());
        setNewEvents((prev) => prev + 1);

        return {
          ...prevCampaign,
          shipping: updatedShipping,
        };
      });
    },
    [campaignId, validContacts]
  );

  const handleCampaignStats = useCallback(
    (data) => {
      if (data.stats) {
        const stats = data.stats;

        const updates = {};

        if (stats.totalContacts) updates.validContacts = stats.totalContacts;
        if (stats.delivered !== undefined) updates.delivered = stats.delivered;
        if (stats.failed !== undefined) updates.failed = stats.failed;
        if (stats.pending !== undefined) updates.pending = stats.pending;
        if (stats.confirmed !== undefined) updates.confirmed = stats.confirmed;
        if (stats.confirmationRequested !== undefined)
          setConfirmationRequested(stats.confirmationRequested);
        if (stats.notConfirmed !== undefined)
          setNotConfirmed(stats.notConfirmed);

        updates.lastUpdate = stats.lastUpdate
          ? new Date(stats.lastUpdate)
          : new Date();

        if (stats.totalContacts > 0) {
          const completionPercent =
            ((stats.delivered + stats.failed) / stats.totalContacts) * 100;
          updates.percent = Math.min(Math.round(completionPercent), 100);
        }

        if (updates.validContacts !== undefined)
          setValidContacts(updates.validContacts);
        if (updates.delivered !== undefined) setDelivered(updates.delivered);
        if (updates.failed !== undefined) setFailed(updates.failed);
        if (updates.pending !== undefined) setPending(updates.pending);
        if (updates.confirmed !== undefined) setConfirmed(updates.confirmed);
        if (updates.lastUpdate) setLastUpdate(updates.lastUpdate);
        if (updates.percent !== undefined) setPercent(updates.percent);

        if (data.record) {
          setCampaign((prevCampaign) => ({
            ...prevCampaign,
            ...data.record,
            status: data.record.status,
            contactList: prevCampaign.contactList || data.record.contactList,
            shipping: prevCampaign.shipping || data.record.shipping,
          }));
        }

        setNewEvents(0);
      } else {
        findCampaign();
      }
    },
    [findCampaign]
  );

  const debounceTimerRef = useRef(null);
  const debounceDelay = 300;

  const handleCampaignShippingUpdate = useCallback(
    (data) => {
      const processUpdate = () => {
        if (data.action === "update" || data.action === "create") {
          if (data.record && data.record.campaignId === +campaignId) {
            handleShippingUpdate(data.record);
          }
        } else if (data.action === "processed") {
          if (data.campaignId === +campaignId) {
            handleShippingUpdate(data);
          }
        }
      };

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(processUpdate, debounceDelay);
    },
    [campaignId, handleShippingUpdate]
  );

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const planConfigs = await getPlanCompany(undefined, companyId);
      if (!planConfigs.plan.useCampaigns) {
        toast.error(
          "Esta empresa não possui permissão para acessar essa página! Estamos lhe redirecionando."
        );
        setTimeout(() => {
          history.push(`/`);
        }, 1000);
      }
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mounted.current) {
      findCampaign();
    }

    return () => {
      mounted.current = false;
      if (updateInterval) clearInterval(updateInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (socket) {
      let lastUpdateTime = 0;
      const throttleDelay = 2000;

      const handleCampaignUpdate = (data) => {
        if (
          (data.record && data.record.id === +campaignId) ||
          data.campaignId === +campaignId ||
          data.id === +campaignId
        ) {
          setNewEvents((prev) => prev + 1);

          const now = Date.now();
          if (now - lastUpdateTime > throttleDelay) {
            lastUpdateTime = now;
            findCampaign();
          }
        }
      };

      const channels = [
        `company-${user.companyId}-campaign`,
        `company-${user.companyId}-campaign-${campaignId}`,
        `company-${user.companyId}-campaignShipping-${campaignId}`,
        `campaign-${campaignId}-shipping`,
      ];

      const handlers = {};

      channels.forEach((channel) => {
        socket.on(channel, handleCampaignUpdate);
        socket.on(channel, handleCampaignStats);
        socket.on(channel, handleCampaignShippingUpdate);

        handlers[channel] = {
          update: handleCampaignUpdate,
          stats: handleCampaignStats,
          shipping: handleCampaignShippingUpdate,
        };
      });

      const shippingChannel = `company-${user.companyId}-CampaignShipping`;
      socket.on(shippingChannel, handleCampaignShippingUpdate);
      handlers[shippingChannel] = { shipping: handleCampaignShippingUpdate };

      return () => {
        Object.entries(handlers).forEach(([channel, handlers]) => {
          Object.values(handlers).forEach((handler) => {
            socket.off(channel, handler);
          });
        });
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    socket,
    user,
    campaignId,
    findCampaign,
    handleShippingUpdate,
    handleCampaignStats,
  ]);

  const handleShowContact = (type) => {
    if (!campaign || !campaign.contactList || !campaign.contactList.contacts) {
      if (campaign.status === "FINALIZADA") {
        toast.info(
          "Os detalhes dos contatos não estão disponíveis para campanhas finalizadas"
        );
      } else {
        toast.error("Não foi possível carregar os contatos");
      }
      return;
    }

    let contactsToShow = [];
    let title = "";

    switch (type) {
      case "valid":
        contactsToShow = campaign.contactList.contacts.filter(
          (c) => c.isWhatsappValid
        );
        title = "Contatos Válidos";
        break;
      case "delivered":
        if (campaign.shipping && campaign.shipping.length > 0) {
          const deliveredContacts = campaign.shipping.filter(
            (s) => s.deliveredAt !== null
          );

          if (deliveredContacts.length > 0) {
            const possibleIdFields = [
              "contactId",
              "contactListItemId",
              "id",
              "contact",
              "contactListItem",
            ];
            let idField = null;

            for (const field of possibleIdFields) {
              if (deliveredContacts[0][field] !== undefined) {
                idField = field;
                break;
              }
            }

            if (idField) {
              contactsToShow = deliveredContacts.map((shippingItem) => {
                const contactId = shippingItem[idField];
                const contact = campaign.contactList.contacts.find(
                  (c) => c.id === contactId
                );

                return {
                  ...shippingItem,
                  contact: contact || null,
                  number:
                    shippingItem.number || (contact ? contact.number : null),
                };
              });
            } else {
              contactsToShow = campaign.contactList.contacts
                .filter((c) => c.isWhatsappValid)
                .map((contact) => ({ contact, deliveredAt: null }));
            }
          } else {
            contactsToShow = [];
          }

          if (contactsToShow.length === 0 && delivered > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, deliveredAt: null }));
          }

          title = "Mensagens Enviadas";
        } else if (campaign.status === "FINALIZADA") {
          if (
            campaign.campaignShippingInfo &&
            campaign.campaignShippingInfo.delivered > 0
          ) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, deliveredAt: null }));

            title = "Mensagens Enviadas";
          } else {
            toast.info(
              "Não há detalhes específicos de envio disponíveis para esta campanha finalizada"
            );
            return;
          }
        } else {
          if (delivered > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, deliveredAt: null }));

            title = "Mensagens Enviadas";
          } else {
            toast.info("Nenhuma mensagem enviada até o momento");
            return;
          }
        }
        break;
      case "failed":
        if (campaign.shipping && campaign.shipping.length > 0) {
          const failedContacts = campaign.shipping.filter(
            (s) => s.error === true
          );

          if (failedContacts.length > 0) {
            const possibleIdFields = [
              "contactId",
              "contactListItemId",
              "id",
              "contact",
              "contactListItem",
            ];
            let idField = null;

            for (const field of possibleIdFields) {
              if (failedContacts[0][field] !== undefined) {
                idField = field;
                break;
              }
            }

            if (idField) {
              contactsToShow = failedContacts.map((shippingItem) => {
                const contactId = shippingItem[idField];
                const contact = campaign.contactList.contacts.find(
                  (c) => c.id === contactId
                );

                return {
                  ...shippingItem,
                  contact: contact || null,
                  number:
                    shippingItem.number || (contact ? contact.number : null),
                };
              });
            } else {
              contactsToShow = campaign.contactList.contacts
                .filter((c) => c.isWhatsappValid)
                .map((contact) => ({
                  contact,
                  error: "Erro não especificado",
                }));
            }
          } else {
            contactsToShow = [];
          }

          if (contactsToShow.length === 0 && failed > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, error: "Erro não especificado" }));
          }

          title = "Falhas de Envio";
        } else if (campaign.status === "FINALIZADA") {
          if (
            campaign.campaignShippingInfo &&
            campaign.campaignShippingInfo.failed > 0
          ) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, error: "Erro não disponível" }));

            title = "Falhas de Envio";
          } else {
            toast.info(
              "Não há detalhes específicos de falhas disponíveis para esta campanha finalizada"
            );
            return;
          }
        } else {
          if (failed > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, error: "Erro não disponível" }));

            title = "Falhas de Envio";
          } else {
            toast.info("Nenhuma falha de envio registrada");
            return;
          }
        }
        break;
      case "confirmed":
        if (campaign.shipping && campaign.shipping.length > 0) {
          const confirmedContacts = campaign.shipping.filter(
            (s) => s.confirmedAt !== null
          );

          if (confirmedContacts.length > 0) {
            const possibleIdFields = [
              "contactId",
              "contactListItemId",
              "id",
              "contact",
              "contactListItem",
            ];
            let idField = null;

            for (const field of possibleIdFields) {
              if (confirmedContacts[0][field] !== undefined) {
                idField = field;
                break;
              }
            }

            if (idField) {
              contactsToShow = confirmedContacts.map((shippingItem) => {
                const contactId = shippingItem[idField];
                const contact = campaign.contactList.contacts.find(
                  (c) => c.id === contactId
                );

                return {
                  ...shippingItem,
                  contact: contact || null,
                  number:
                    shippingItem.number || (contact ? contact.number : null),
                };
              });
            } else {
              contactsToShow = campaign.contactList.contacts
                .filter((c) => c.isWhatsappValid)
                .map((contact) => ({ contact, confirmedAt: null }));
            }
          } else {
            contactsToShow = [];
          }

          if (contactsToShow.length === 0 && confirmed > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, confirmedAt: null }));
          }

          title = "Mensagens Confirmadas";
        } else if (campaign.status === "FINALIZADA") {
          if (
            campaign.campaignShippingInfo &&
            campaign.campaignShippingInfo.confirmedCount > 0
          ) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, confirmedAt: null }));

            title = "Mensagens Confirmadas";
          } else {
            toast.info(
              "Não há detalhes específicos de confirmações disponíveis para esta campanha finalizada"
            );
            return;
          }
        } else {
          if (confirmed > 0) {
            contactsToShow = campaign.contactList.contacts
              .filter((c) => c.isWhatsappValid)
              .map((contact) => ({ contact, confirmedAt: null }));

            title = "Mensagens Confirmadas";
          } else {
            toast.info("Nenhuma confirmação registrada");
            return;
          }
        }
        break;
      default:
        return;
    }

    if (contactsToShow.length === 0) {
      toast.info(`Nenhum contato encontrado na categoria ${title}`);
      return;
    }

    setSelectedStatus(type);
    setSelectedContacts(contactsToShow);
    setDetailsModalOpen(true);
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "valid":
        return "Contatos Válidos";
      case "delivered":
        return "Mensagens Enviadas";
      case "failed":
        return "Mensagens com Falha";
      case "pending":
        return "Mensagens Pendentes";
      case "confirmed":
        return "Mensagens Confirmadas";
      default:
        return "";
    }
  };

  const getTimeDiff = (updated) => {
    const now = new Date();
    const diff = Math.floor((now - updated) / 1000);

    if (diff < 60) {
      return `${diff} segundos`;
    } else if (diff < 3600) {
      return `${Math.floor(diff / 60)} minutos`;
    } else if (diff < 86400) {
      return `${Math.floor(diff / 3600)} horas`;
    } else {
      return `${Math.floor(diff / 86400)} dias`;
    }
  };

  const filteredContacts = useMemo(() => {
    if (!contactFilter) return selectedContacts;

    const searchTerm = contactFilter.toLowerCase();
    return selectedContacts.filter((item) => {
      const contact = item.contact || item;
      const name = contact.name || "";
      const number = contact.number || item.number || "";

      return (
        name.toLowerCase().includes(searchTerm) ||
        number.toLowerCase().includes(searchTerm) ||
        (item.error && item.error.toLowerCase().includes(searchTerm))
      );
    });
  }, [selectedContacts, contactFilter]);

  const renderStatsSection = useMemo(() => {
    const pieOptions = {
      chart: {
        type: "donut",
        animations: {
          enabled: true,
          easing: "easeinout",
          speed: 350,
          dynamicAnimation: {
            enabled: true,
            speed: 250,
          },
          animateGradually: {
            enabled: true,
            delay: 50,
          },
        },
        events: {
          updated: function (chartContext) {},
        },
        fontFamily: theme.typography.fontFamily,
        height: "auto",
        redrawOnWindowResize: true,
        redrawOnParentResize: true,
        background: "transparent",
      },
      colors: [
        theme.palette.primary.main,
        theme.palette.success.main,
        theme.palette.error.main,
        theme.palette.warning.main,
        theme.palette.info.dark,
      ],
      labels: ["Enviadas", "Falhas", "Pendentes"],
      legend: {
        position: isXsScreen ? "bottom" : "right",
        fontSize: isXsScreen ? "11px" : "12px",
        fontFamily: theme.typography.fontFamily,
        labels: {
          colors: theme.palette.text.primary,
        },
        markers: {
          width: 12,
          height: 12,
          radius: 12,
        },
        itemMargin: {
          horizontal: 8,
          vertical: isXsScreen ? 0 : 2,
        },
        onItemClick: {
          toggleDataSeries: false,
        },
        onItemHover: {
          highlightDataSeries: true,
        },
      },
      plotOptions: {
        pie: {
          donut: {
            size: isXsScreen ? "70%" : "60%",
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: isXsScreen ? "12px" : "14px",
                fontFamily: theme.typography.fontFamily,
                color: theme.palette.text.primary,
              },
              value: {
                show: true,
                fontSize: isXsScreen ? "14px" : "16px",
                fontFamily: theme.typography.fontFamily,
                color: theme.palette.text.primary,
                formatter: function (val) {
                  return val;
                },
              },
              total: {
                show: true,
                showAlways: true,
                label: "Total",
                fontSize: isXsScreen ? "12px" : "14px",
                fontFamily: theme.typography.fontFamily,
                fontWeight: 600,
                color: theme.palette.text.primary,
                formatter: function (w) {
                  return w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                },
              },
            },
          },
        },
      },
      dataLabels: {
        enabled: !isXsScreen,
        formatter: function (val, opts) {
          return opts.w.globals.seriesTotals[opts.seriesIndex];
        },
        style: {
          fontSize: "12px",
          fontFamily: theme.typography.fontFamily,
          fontWeight: "bold",
          colors: ["#fff"],
        },
      },
      tooltip: {
        enabled: true,
        fillSeriesColor: false,
        theme: theme.palette.type,
        style: {
          fontSize: "12px",
          fontFamily: theme.typography.fontFamily,
        },
        y: {
          formatter: function (value) {
            return value;
          },
          title: {
            formatter: function (seriesName) {
              return seriesName + ":";
            },
          },
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              height: 180,
            },
            legend: {
              position: "bottom",
              fontSize: "11px",
              horizontalAlign: "center",
              offsetY: 0,
              itemMargin: {
                horizontal: 5,
                vertical: 0,
              },
            },
            plotOptions: {
              pie: {
                donut: {
                  labels: {
                    total: {
                      fontSize: "11px",
                    },
                    value: {
                      fontSize: "12px",
                    },
                  },
                },
              },
            },
          },
        },
      ],
    };

    return pieOptions;
  }, [isXsScreen, theme]);

  const renderDetailsSection = useMemo(() => {
    const barOptions = {
      chart: {
        type: "bar",
        height: "auto",
        animations: {
          enabled: true,
          easing: "easeinout",
          speed: 350,
          animateGradually: {
            enabled: true,
            delay: 50,
          },
          dynamicAnimation: {
            enabled: true,
            speed: 250,
          },
        },
        events: {
          updated: function (chartContext) {},
        },
        fontFamily: theme.typography.fontFamily,
        toolbar: {
          show: false,
        },
        redrawOnWindowResize: true,
        redrawOnParentResize: true,
        background: "transparent",
      },
      colors: [
        theme.palette.primary.main,
        theme.palette.success.main,
        theme.palette.error.main,
        theme.palette.warning.main,
        theme.palette.info.dark,
      ],
      plotOptions: {
        bar: {
          borderRadius: 3,
          columnWidth: isXsScreen ? "70%" : "60%",
          distributed: true,
          dataLabels: {
            position: "top",
          },
          colors: {
            ranges: [
              {
                from: 0,
                to: 0,
                color: theme.palette.grey[300],
              },
            ],
          },
        },
      },
      states: {
        hover: {
          filter: {
            type: "darken",
            value: 0.1,
          },
        },
        active: {
          filter: {
            type: "darken",
            value: 0.2,
          },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: function (val) {
          return val !== null && val !== undefined ? val : 0;
        },
        style: {
          fontSize: isXsScreen ? "10px" : "12px",
          fontWeight: 600,
          fontFamily: theme.typography.fontFamily,
          colors: [theme.palette.text.primary],
        },
        background: {
          enabled: false,
        },
      },
      grid: {
        borderColor: theme.palette.divider,
        strokeDashArray: 4,
        padding: {
          left: 10,
          right: 0,
        },
      },
      xaxis: {
        categories: [
          "Válidos",
          "Enviados",
          "Falhas",
          "Pendentes",
          ...(campaign.confirmation
            ? ["Conf. Solicitadas", "Confirmados"]
            : []),
        ],
        labels: {
          style: {
            fontSize: isXsScreen ? "10px" : "12px",
            fontWeight: 500,
            fontFamily: theme.typography.fontFamily,
            colors: theme.palette.text.secondary,
          },
        },
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
      },
      yaxis: {
        title: {
          text: "Número de contatos",
          style: {
            fontSize: isXsScreen ? "10px" : "12px",
            fontWeight: 500,
            fontFamily: theme.typography.fontFamily,
            color: theme.palette.text.secondary,
          },
        },
        labels: {
          formatter: function (val) {
            return Math.round(val);
          },
          style: {
            fontSize: isXsScreen ? "10px" : "12px",
            fontFamily: theme.typography.fontFamily,
            colors: theme.palette.text.secondary,
          },
        },
      },
      legend: {
        show: true,
        position: isXsScreen ? "bottom" : "top",
        fontSize: isXsScreen ? "11px" : "12px",
        fontFamily: theme.typography.fontFamily,
        labels: {
          colors: theme.palette.text.primary,
        },
        markers: {
          width: 12,
          height: 12,
          radius: 12,
        },
        itemMargin: {
          horizontal: 8,
          vertical: isXsScreen ? 0 : 2,
        },
        onItemClick: {
          toggleDataSeries: false,
        },
        onItemHover: {
          highlightDataSeries: true,
        },
      },
      tooltip: {
        theme: theme.palette.type,
        y: {
          formatter: function (val) {
            return val;
          },
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              height: 180,
            },
            plotOptions: {
              bar: {
                columnWidth: "80%",
              },
            },
            xaxis: {
              labels: {
                style: {
                  fontSize: "10px",
                },
              },
            },
          },
        },
      ],
    };

    return barOptions;
  }, [isXsScreen, theme, campaign.confirmation]);

  const barChartSeries = useMemo(
    () => [
      {
        name: "Estatísticas",
        data: [
          validContacts,
          delivered,
          failed,
          pending,
          ...(campaign.confirmation ? [confirmationRequested, confirmed] : []),
        ].map((val) => (val === undefined ? 0 : val)),
      },
    ],
    [
      validContacts,
      delivered,
      failed,
      pending,
      confirmationRequested,
      confirmed,
      campaign.confirmation,
    ]
  );

  const donutChartSeries = useMemo(() => {
    return [delivered, failed, pending];
  }, [delivered, failed, pending]);

  return (
    <MainContainer>
      <MainHeader>
        <Title>{campaign.name || "Carregando..."}</Title>
        <MainHeaderButtonsWrapper>
          <IconButton
            onClick={() => history.push("/campaigns")}
            size="small"
            title="Voltar"
            className={classes.button}
          >
            <ArrowBackIcon />
          </IconButton>

          <IconButton
            onClick={() => {
              setRefreshing(true);
              findCampaign().finally(() => setRefreshing(false));
            }}
            size="small"
            title="Atualizar"
            className={classes.button}
            disabled={refreshing}
          >
            {refreshing ? (
              <CircularProgress size={24} thickness={2} />
            ) : (
              <Badge
                color="secondary"
                badgeContent={newEvents > 0 ? newEvents : null}
                overlap="circular"
              >
                <RefreshIcon />
              </Badge>
            )}
          </IconButton>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.mainPaper} elevation={0}>
        {loading ? (
          <Box p={2} textAlign="center">
            <CircularProgress />
            <Typography>Carregando informações...</Typography>
          </Box>
        ) : (
          <Box>
            <Box className={classes.statusText}>
              <Box display="flex" alignItems="center" flexWrap="wrap">
                <Chip
                  label={
                    campaign.status === "AGENDADA"
                      ? "Agendada"
                      : campaign.status === "CANCELADA"
                      ? "Cancelada"
                      : campaign.status === "EM_ANDAMENTO" ||
                        campaign.status === "PROCESSANDO"
                      ? "Em andamento"
                      : campaign.status === "FINALIZADA"
                      ? "Finalizada"
                      : "Inativa"
                  }
                  className={`${classes.statusChip} ${
                    campaign.status === "AGENDADA"
                      ? classes.scheduled
                      : campaign.status === "CANCELADA"
                      ? classes.cancelled
                      : campaign.status === "EM_ANDAMENTO" ||
                        campaign.status === "PROCESSANDO"
                      ? classes.inProgress
                      : campaign.status === "FINALIZADA"
                      ? classes.completed
                      : classes.inactive
                  }`}
                />

                {(campaign.status === "EM_ANDAMENTO" ||
                  campaign.status === "PROCESSANDO") && (
                  <Box ml={1} className={classes.liveIndicator}>
                    <span className={classes.notificationDot}></span>
                    Ao vivo
                  </Box>
                )}

                <Box ml={1} className={classes.updateTimer}>
                  <TimerIcon fontSize="inherit" style={{ marginRight: 4 }} />
                  Atualizado há {getTimeDiff(lastUpdate)}
                </Box>
              </Box>
            </Box>

            <Grid
              container
              spacing={isXsScreen ? 1 : 2}
              style={{ marginBottom: theme.spacing(1.5) }}
            >
              <Grid item xs={12} md={6}>
                <Box className={classes.chartContainer}>
                  <Typography className={classes.sectionTitle}>
                    Status das Mensagens
                  </Typography>
                  {validContacts > 0 ? (
                    <Chart
                      options={renderStatsSection}
                      series={donutChartSeries}
                      type="donut"
                      height={isXsScreen ? 160 : 220}
                    />
                  ) : (
                    <Box className={classes.noData}>
                      <Typography variant="body2">
                        Não há dados disponíveis para exibição
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box className={classes.chartContainer}>
                  <Typography className={classes.sectionTitle}>
                    Estatísticas Detalhadas
                  </Typography>
                  <Chart
                    options={renderDetailsSection}
                    series={barChartSeries}
                    type="bar"
                    height={isXsScreen ? 160 : 220}
                  />
                </Box>
              </Grid>
            </Grid>

            <Typography
              className={classes.sectionTitle}
              style={{ marginBottom: theme.spacing(0.5) }}
            >
              Informações da Campanha
            </Typography>
            <Grid
              container
              spacing={isXsScreen ? 1 : 2}
              style={{ marginBottom: theme.spacing(1.5) }}
            >
              <Grid item xs={6} sm={3}>
                <Box
                  className={`${classes.miniCard} ${
                    validContacts > 0 ? classes.clickableCard : ""
                  }`}
                  onClick={() =>
                    validContacts > 0 && handleShowContact("valid")
                  }
                >
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.primary.main }}
                  >
                    <Typography variant="body2">Contatos Válidos</Typography>
                    <GroupIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography className={classes.miniCardValue}>
                      {validContacts}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Total de contatos válidos
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box
                  className={`${classes.miniCard} ${classes.clickableCard}`}
                  onClick={() =>
                    delivered > 0 && handleShowContact("delivered")
                  }
                >
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.success.main }}
                  >
                    <Typography variant="body2">Enviadas</Typography>
                    <CheckCircleIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography className={classes.miniCardValue}>
                      {delivered}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {delivered > 0 && validContacts > 0
                        ? `${Math.round(
                            (delivered / validContacts) * 100
                          )}% do total`
                        : "Nenhuma mensagem enviada"}
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box
                  className={`${classes.miniCard} ${classes.clickableCard}`}
                  onClick={() => failed > 0 && handleShowContact("failed")}
                >
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.error.main }}
                  >
                    <Typography variant="body2">Falhas</Typography>
                    <ErrorOutlineIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography className={classes.miniCardValue}>
                      {failed}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {failed > 0 && validContacts > 0
                        ? `${Math.round(
                            (failed / validContacts) * 100
                          )}% do total`
                        : "Nenhuma falha registrada"}
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box className={`${classes.miniCard}`}>
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.warning.main }}
                  >
                    <Typography variant="body2">Pendentes</Typography>
                    <TimerIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography className={classes.miniCardValue}>
                      {pending}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {pending > 0 && validContacts > 0
                        ? `${Math.round(
                            (pending / validContacts) * 100
                          )}% do total`
                        : "Nenhuma pendente"}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            <Grid container spacing={isXsScreen ? 1 : 2}>
              <Grid item xs={6} sm={3}>
                <Box className={classes.miniCard}>
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.info.main }}
                  >
                    <Typography variant="body2">Progresso</Typography>
                    <DonutLargeIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography className={classes.miniCardValue}>
                      {percent}%
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Conclusão da campanha
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              {campaign.confirmation && (
                <>
                  <Grid item xs={6} sm={3}>
                    <Box className={classes.miniCard}>
                      <Box
                        className={classes.miniCardHeader}
                        style={{ backgroundColor: theme.palette.info.main }}
                      >
                        <Typography variant="body2">
                          Conf. Solicitadas
                        </Typography>
                        <DoneIcon fontSize="small" />
                      </Box>
                      <Box className={classes.miniCardContent}>
                        <Typography className={classes.miniCardValue}>
                          {confirmationRequested}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {validContacts > 0
                            ? `${Math.round(
                                (confirmationRequested / validContacts) * 100
                              )}% do total`
                            : "Sem solicitações"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid item xs={6} sm={3}>
                    <Box className={classes.miniCard}>
                      <Box
                        className={classes.miniCardHeader}
                        style={{ backgroundColor: theme.palette.warning.dark }}
                      >
                        <Typography variant="body2">Não Confirmados</Typography>
                        <ErrorOutlineIcon fontSize="small" />
                      </Box>
                      <Box className={classes.miniCardContent}>
                        <Typography className={classes.miniCardValue}>
                          {notConfirmed}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {confirmationRequested > 0
                            ? `${Math.round(
                                (notConfirmed / confirmationRequested) * 100
                              )}% das solicitadas`
                            : "Aguardando"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid item xs={6} sm={3}>
                    <Box
                      className={`${classes.miniCard} ${classes.clickableCard}`}
                      onClick={() =>
                        confirmed > 0 && handleShowContact("confirmed")
                      }
                    >
                      <Box
                        className={classes.miniCardHeader}
                        style={{ backgroundColor: theme.palette.info.dark }}
                      >
                        <Typography variant="body2">Confirmações</Typography>
                        <DoneAllIcon fontSize="small" />
                      </Box>
                      <Box className={classes.miniCardContent}>
                        <Typography className={classes.miniCardValue}>
                          {confirmed}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {confirmed > 0 && delivered > 0
                            ? `${Math.round(
                                (confirmed / delivered) * 100
                              )}% das enviadas`
                            : "Nenhuma confirmação"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>
                </>
              )}

              {!campaign.confirmation && (
                <Grid item xs={6} sm={3}>
                  <Box className={classes.miniCard}>
                    <Box
                      className={classes.miniCardHeader}
                      style={{ backgroundColor: theme.palette.primary.dark }}
                    >
                      <Typography variant="body2">WhatsApp</Typography>
                      <WhatsAppIcon fontSize="small" />
                    </Box>
                    <Box className={classes.miniCardContent}>
                      <Typography variant="body2">
                        {campaign.whatsapp?.name || "Não definido"}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              )}

              <Grid item xs={6} sm={3}>
                <Box className={classes.miniCard}>
                  <Box
                    className={classes.miniCardHeader}
                    style={{ backgroundColor: theme.palette.secondary.main }}
                  >
                    <Typography variant="body2">Lista de Contatos</Typography>
                    <ListAltIcon fontSize="small" />
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography variant="body2">
                      {campaign.contactList?.name || "Não definida"}
                    </Typography>
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box className={classes.miniCard}>
                  <Box
                    className={classes.miniCardHeader}
                    style={{
                      backgroundColor:
                        campaign.status === "CANCELADA"
                          ? theme.palette.error.dark
                          : campaign.status === "FINALIZADA"
                          ? theme.palette.success.dark
                          : campaign.status === "AGENDADA"
                          ? theme.palette.warning.dark
                          : theme.palette.info.dark,
                    }}
                  >
                    <Typography variant="body2">Status Atual</Typography>
                    {campaign.status === "FINALIZADA" ? (
                      <DoneIcon fontSize="small" />
                    ) : campaign.status === "CANCELADA" ? (
                      <ErrorOutlineIcon fontSize="small" />
                    ) : campaign.status === "AGENDADA" ? (
                      <ScheduleIcon fontSize="small" />
                    ) : (
                      <TimerIcon fontSize="small" />
                    )}
                  </Box>
                  <Box className={classes.miniCardContent}>
                    <Typography variant="body2">
                      {campaign.status === "AGENDADA"
                        ? "Agendada"
                        : campaign.status === "CANCELADA"
                        ? "Cancelada"
                        : campaign.status === "EM_ANDAMENTO" ||
                          campaign.status === "PROCESSANDO"
                        ? "Em andamento"
                        : campaign.status === "FINALIZADA"
                        ? "Finalizada"
                        : "Inativa"}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {campaign.completedAt
                        ? datetimeToClient(campaign.completedAt)
                        : campaign.scheduledAt
                        ? `Agendada para ${datetimeToClient(
                            campaign.scheduledAt
                          )}`
                        : ""}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            <StandardModal
              title={getStatusLabel(selectedStatus)}
              open={detailsModalOpen}
              onClose={() => {
                setDetailsModalOpen(false);
                setContactFilter("");
              }}
              maxWidth="md"
              fullWidth
            >
              <Box className={classes.detailsModal}>
                {selectedContacts.length === 0 ? (
                  <Typography>Nenhum contato para exibir.</Typography>
                ) : (
                  <>
                    <Box className={classes.filterControls}>
                      <TextField
                        variant="outlined"
                        size="small"
                        placeholder="Filtrar contatos..."
                        value={contactFilter}
                        onChange={(e) => setContactFilter(e.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          ),
                        }}
                        fullWidth
                      />
                    </Box>

                    <Typography
                      variant="body2"
                      className={classes.contactsCount}
                    >
                      {filteredContacts.length} contatos encontrados
                    </Typography>

                    <Box className={classes.modalContent}>
                      <Box className={classes.tableContainer}>
                        <table className={classes.detailsTable}>
                          <thead>
                            <tr>
                              <th>Nome</th>
                              <th>Número</th>
                              {selectedStatus === "failed" && <th>Erro</th>}
                              {selectedStatus !== "valid" && (
                                <th>Hora do Envio</th>
                              )}
                              {selectedStatus === "confirmed" && (
                                <th>Hora da Confirmação</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {filteredContacts.map((item, index) => {
                              const contact = item.contact || item;
                              return (
                                <tr
                                  key={index}
                                  ref={
                                    index === filteredContacts.length - 1
                                      ? lastMessageRef
                                      : null
                                  }
                                >
                                  <td>{contact.name || "-"}</td>
                                  <td>
                                    {contact.number || item.number || "-"}
                                  </td>
                                  {selectedStatus === "failed" && (
                                    <td>
                                      {item.error ? (
                                        <Tooltip
                                          title={item.error}
                                          classes={{
                                            tooltip: classes.errorTooltip,
                                          }}
                                          arrow
                                        >
                                          <span
                                            className={
                                              classes.contactStatusFailed
                                            }
                                          >
                                            <ErrorOutlineIcon fontSize="small" />
                                            {item.error.length > 30
                                              ? item.error.substr(0, 30) + "..."
                                              : item.error}
                                          </span>
                                        </Tooltip>
                                      ) : (
                                        "-"
                                      )}
                                    </td>
                                  )}
                                  {selectedStatus !== "valid" && (
                                    <td>
                                      {item.deliveredAt
                                        ? datetimeToClient(item.deliveredAt)
                                        : "-"}
                                    </td>
                                  )}
                                  {selectedStatus === "confirmed" && (
                                    <td>
                                      {item.confirmedAt
                                        ? datetimeToClient(item.confirmedAt)
                                        : "-"}
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </Box>

                      {filteredContacts.length === 0 && contactFilter && (
                        <Box className={classes.noData}>
                          <Typography variant="body2">
                            Nenhum contato encontrado para "{contactFilter}"
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </>
                )}
              </Box>
            </StandardModal>
          </Box>
        )}
      </Paper>
    </MainContainer>
  );
};

export default React.memo(CampaignReport);
