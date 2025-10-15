import React, {
  useState,
  useEffect,
  useReducer,
  useCallback,
  useContext,
} from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { makeStyles } from "@material-ui/core/styles";
import Paper from "@material-ui/core/Paper";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import InputAdornment from "@material-ui/core/InputAdornment";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import ScheduleModal from "../../components/ScheduleModal";
import ConfirmationModal from "../../components/ConfirmationModal";
import toastError from "../../errors/toastError";
import moment from "moment";
import { AuthContext } from "../../context/Auth/AuthContext";
import usePlans from "../../hooks/usePlans";
import { Calendar, momentLocalizer } from "react-big-calendar";
import "moment/locale/pt-br";
import "react-big-calendar/lib/css/react-big-calendar.css";
import SearchIcon from "@material-ui/icons/Search";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import ColorModeContext from "../../layout/themeContext";

import "./Schedules.css";

function getUrlParam(paramName) {
  const searchParams = new URLSearchParams(window.location.search);
  return searchParams.get(paramName);
}

const localizer = momentLocalizer(moment);
var defaultMessages = {
  date: "Data",
  time: "Hora",
  event: "Evento",
  allDay: "Dia Todo",
  week: "Semana",
  work_week: "Agendamentos",
  day: "Dia",
  month: "Mês",
  previous: "Anterior",
  next: "Próximo",
  yesterday: "Ontem",
  tomorrow: "Amanhã",
  today: "Hoje",
  agenda: "Agenda",
  noEventsInRange: "Não há agendamentos no período.",
  showMore: function showMore(total) {
    return "+" + total + " mais";
  },
};

const reducer = (state, action) => {
  if (action.type === "LOAD_SCHEDULES") {
    const schedules = action.payload;
    const newSchedules = [];

    schedules.forEach((schedule) => {
      const scheduleIndex = state.findIndex((s) => s.id === schedule.id);
      if (scheduleIndex !== -1) {
        state[scheduleIndex] = schedule;
      } else {
        newSchedules.push(schedule);
      }
    });

    return [...state, ...newSchedules];
  }

  if (action.type === "UPDATE_SCHEDULES") {
    const schedule = action.payload;
    const scheduleIndex = state.findIndex((s) => s.id === schedule.id);

    if (scheduleIndex !== -1) {
      state[scheduleIndex] = schedule;
      return [...state];
    } else {
      return [schedule, ...state];
    }
  }

  if (action.type === "DELETE_SCHEDULE") {
    const scheduleId = action.payload;

    const scheduleIndex = state.findIndex((s) => s.id === scheduleId);
    if (scheduleIndex !== -1) {
      state.splice(scheduleIndex, 1);
    }
    return [...state];
  }

  if (action.type === "RESET") {
    return [];
  }
};

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    padding: theme.spacing(0, 2),
    borderRadius: theme.borderRadius.medium,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    boxShadow: theme.palette.shadow.light,
    backgroundColor: theme.palette.background.paper,
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0, 1),
    },
  },
  button: {
    borderRadius: 10,
    padding: theme.spacing(1, 2),
    marginLeft: theme.spacing(1),
    [theme.breakpoints.down("sm")]: {
      marginLeft: theme.spacing(0.5),
      padding: theme.spacing(0.8, 1.5),
      fontSize: "0.85rem",
    },
  },
  searchField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
    [theme.breakpoints.down("sm")]: {
      width: "100%",
      marginBottom: theme.spacing(1),
    },
  },
  calendarToolbar: {
    "& .rbc-toolbar": {
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "space-between",
      padding: theme.spacing(1, 0),
      [theme.breakpoints.down("sm")]: {
        flexDirection: "column",
        alignItems: "center",
        "& .rbc-toolbar-label": {
          margin: theme.spacing(1, 0),
        },
      },
    },
    "& .rbc-toolbar-label": {
      color: theme.palette.text.primary,
      fontWeight: 500,
      fontSize: "1.1rem",
      [theme.breakpoints.down("sm")]: {
        fontSize: "1rem",
      },
    },
    "& .rbc-btn-group": {
      [theme.breakpoints.down("sm")]: {
        margin: theme.spacing(0.5, 0),
        width: "100%",
        display: "flex",
        justifyContent: "center",
        "& button": {
          flex: 1,
        },
      },
    },
    "& .rbc-btn-group button": {
      color: theme.palette.text.primary,
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.border.light}`,
      borderRadius: theme.borderRadius.small,
      padding: theme.spacing(0.5, 1),
      "&:hover": {
        backgroundColor: theme.palette.action.hover,
        color: theme.palette.primary.main,
      },
      "&:active, &.rbc-active": {
        backgroundColor: theme.palette.action.selected,
        color: theme.palette.primary.main,
        boxShadow: "none",
      },
      "&:focus": {
        outline: "none",
      },
    },
  },
  calendarContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(2, 0),
    overflowY: "auto",
    ...theme.scrollbarStyles,
    "& .rbc-calendar": {
      height: "100%",
      minHeight: "500px",
      [theme.breakpoints.down("sm")]: {
        minHeight: "400px",
      },
    },
    "& .rbc-month-view, & .rbc-time-view, & .rbc-agenda-view": {
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.border.light}`,
      borderRadius: theme.borderRadius.small,
    },
    "& .rbc-month-row, & .rbc-time-header, & .rbc-agenda-table": {
      borderColor: theme.palette.border.light,
    },
    "& .rbc-date-cell": {
      color: theme.palette.text.primary,
      padding: theme.spacing(0.5),
    },
    "& .rbc-today": {
      backgroundColor: theme.palette.action.hover,
    },
    "& .rbc-event": {
      backgroundColor: theme.palette.primary.main,
      borderRadius: theme.borderRadius.small,
      color: "#fff",
      padding: theme.spacing(0.5, 1),
      "&:focus": {
        outline: "none",
      },
    },
    "& .rbc-off-range-bg": {
      backgroundColor: theme.palette.action.hover,
    },
    "& .rbc-header": {
      padding: theme.spacing(0.8),
      fontWeight: 500,
      color: theme.palette.text.primary,
      borderBottom: `1px solid ${theme.palette.border.light}`,
    },
    "& .rbc-day-bg + .rbc-day-bg, & .rbc-header + .rbc-header": {
      borderLeft: `1px solid ${theme.palette.border.light}`,
    },
    "& .rbc-agenda-table": {
      color: theme.palette.text.primary,
      "& th, & td": {
        padding: theme.spacing(1),
        borderBottom: `1px solid ${theme.palette.border.light}`,
      },
    },
    "& .rbc-time-content": {
      borderTop: `1px solid ${theme.palette.border.light}`,
    },
    "& .rbc-time-content > * + * > *": {
      borderLeft: `1px solid ${theme.palette.border.light}`,
    },
    "& .rbc-time-header-content": {
      borderLeft: `1px solid ${theme.palette.border.light}`,
    },
    "& .rbc-time-slot": {
      color: theme.palette.text.secondary,
    },
    "& .rbc-current-time-indicator": {
      backgroundColor: theme.palette.primary.main,
    },
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    [theme.breakpoints.down("sm")]: {
      flexDirection: "column",
      alignItems: "stretch",
      width: "100%",
    },
  },
}));

const Schedules = () => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();
  const colorModeContext = useContext(ColorModeContext);
  const isDarkMode = colorModeContext.mode === "dark";

  const { user, socket } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [deletingSchedule, setDeletingSchedule] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [schedules, dispatch] = useReducer(reducer, []);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [contactId, setContactId] = useState(+getUrlParam("contactId"));
  const [viewMode, setViewMode] = useState("month");

  const { getPlanCompany } = usePlans();

  useEffect(() => {
    async function fetchData() {
      const companyId = user.companyId;
      const planConfigs = await getPlanCompany(undefined, companyId);
      if (!planConfigs.plan.useSchedules) {
        toast.error(
          "Esta empresa não possui permissão para acessar essa página! Estamos lhe redirecionando."
        );
        setTimeout(() => {
          history.push(`/`);
        }, 1000);
      }
    }
    fetchData();
  }, [user, history, getPlanCompany]);

  const fetchSchedules = useCallback(async () => {
    try {
      const { data } = await api.get("/schedules", {
        params: { searchParam, pageNumber },
      });

      dispatch({ type: "LOAD_SCHEDULES", payload: data.schedules });
      setHasMore(data.hasMore);
      setLoading(false);
    } catch (err) {
      toastError(err);
    }
  }, [searchParam, pageNumber]);

  const handleOpenScheduleModalFromContactId = useCallback(() => {
    if (contactId) {
      handleOpenScheduleModal();
    }
  }, [contactId]);

  const handleDoubleClick = (schedule) => {
    setSelectedSchedule(schedule);
    setScheduleModalOpen(true);
  };

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      fetchSchedules();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [
    searchParam,
    pageNumber,
    contactId,
    fetchSchedules,
    handleOpenScheduleModalFromContactId,
  ]);

  useEffect(() => {
    const onCompanySchedule = (data) => {
      if (data.action === "update" || data.action === "create") {
        dispatch({ type: "UPDATE_SCHEDULES", payload: data.schedule });
      }

      if (data.action === "delete") {
        dispatch({ type: "DELETE_SCHEDULE", payload: +data.scheduleId });
      }
    };

    socket.on(`company${user.companyId}-schedule`, onCompanySchedule);

    return () => {
      socket.off(`company${user.companyId}-schedule`, onCompanySchedule);
    };
  }, [socket, user.companyId]);

  const cleanContact = () => {
    setContactId("");
  };

  const handleOpenScheduleModal = () => {
    setSelectedSchedule(null);
    setScheduleModalOpen(true);
  };

  const handleCloseScheduleModal = () => {
    setSelectedSchedule(null);
    setScheduleModalOpen(false);
  };

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleDeleteSchedule = async (scheduleId) => {
    try {
      await api.delete(`/schedules/${scheduleId}`);
      toast.success(i18n.t("schedules.toasts.deleted"));
    } catch (err) {
      toastError(err);
    }
    setDeletingSchedule(null);
    setSearchParam("");
    setPageNumber(1);

    dispatch({ type: "RESET" });
    setPageNumber(1);
    await fetchSchedules();
  };

  const loadMore = () => {
    setPageNumber((prevState) => prevState + 1);
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      loadMore();
    }
  };

  const handleViewChange = (newView) => {
    setViewMode(newView);
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={
          deletingSchedule &&
          `${i18n.t("schedules.confirmationModal.deleteTitle")}`
        }
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={() => handleDeleteSchedule(deletingSchedule.id)}
      >
        {i18n.t("schedules.confirmationModal.deleteMessage")}
      </ConfirmationModal>
      {scheduleModalOpen && (
        <ScheduleModal
          open={scheduleModalOpen}
          onClose={handleCloseScheduleModal}
          reload={fetchSchedules}
          scheduleId={selectedSchedule ? selectedSchedule.id : null}
          contactId={contactId}
          cleanContact={cleanContact}
        />
      )}
      <MainHeader>
        <Title>
          {i18n.t("schedules.title")} ({schedules.length})
        </Title>
        <MainHeaderButtonsWrapper className={classes.headerActions}>
          <TextField
            placeholder={i18n.t("contacts.searchPlaceholder")}
            type="search"
            variant="outlined"
            size="small"
            value={searchParam}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: "gray" }} />
                </InputAdornment>
              ),
            }}
            className={classes.searchField}
          />
          <Button
            variant="contained"
            color="primary"
            size="small"
            className={classes.button}
            onClick={handleOpenScheduleModal}
          >
            {i18n.t("schedules.buttons.add")}
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        <div className={classes.calendarContainer} onScroll={handleScroll}>
          <Calendar
            messages={defaultMessages}
            formats={{
              agendaDateFormat: "DD/MM ddd",
              weekdayFormat: "dddd",
            }}
            localizer={localizer}
            events={schedules.map((schedule) => ({
              title: (
                <div
                  key={schedule.id}
                  className={`event-container ${isDarkMode ? "dark" : "light"}`}
                  onDoubleClick={() => handleDoubleClick(schedule)}
                >
                  <div className="event-title">{schedule?.contact?.name}</div>
                  <DeleteOutlineIcon
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeletingSchedule(schedule);
                      setConfirmModalOpen(true);
                    }}
                    className="delete-icon"
                  />
                </div>
              ),
              start: new Date(schedule.sendAt),
              end: new Date(schedule.sendAt),
              resource: schedule,
            }))}
            startAccessor="start"
            endAccessor="end"
            className={classes.calendarToolbar}
            view={viewMode}
            onView={handleViewChange}
            eventPropGetter={(event) => ({
              className: `calendar-event ${isDarkMode ? "dark" : "light"}`,
            })}
            components={{
              event: ({ event }) => (
                <div
                  className={`event-container ${isDarkMode ? "dark" : "light"}`}
                  onClick={() => handleDoubleClick(event.resource)}
                >
                  <div className="event-title">
                    {event.resource?.contact?.name}
                  </div>
                  <DeleteOutlineIcon
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeletingSchedule(event.resource);
                      setConfirmModalOpen(true);
                    }}
                    className="delete-icon"
                  />
                </div>
              ),
            }}
          />
        </div>
      </Paper>
    </MainContainer>
  );
};

export default Schedules;
