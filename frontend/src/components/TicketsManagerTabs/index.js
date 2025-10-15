import React, { useContext, useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import {
  makeStyles,
  Paper,
  InputBase,
  Tabs,
  Tab,
  Switch,
  Tooltip,
} from "@material-ui/core";

import {
  UserGroupIcon,
  ArchiveBoxArrowDownIcon,
  ChatBubbleBottomCenterTextIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  BarsArrowUpIcon,
  BarsArrowDownIcon,
  EyeIcon,
  EyeSlashIcon,
  FunnelIcon,
  CheckCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";

import NewTicketModal from "../NewTicketModal";
import TicketsListCustom from "../TicketsListCustom";
import TabPanel from "../TabPanel";
import { Can } from "../Can";
import TicketsQueueSelect from "../TicketsQueueSelect";
import { TagsFilter } from "../TagsFilter";
import { UsersFilter } from "../UsersFilter";
import { StatusFilter } from "../StatusFilter";
import { WhatsappsFilter } from "../WhatsappsFilter";

import { i18n } from "../../translate/i18n";
import { AuthContext } from "../../context/Auth/AuthContext";
import { QueueSelectedContext } from "../../context/QueuesSelected/QueuesSelectedContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import useTicketCounts from "../../hooks/useTicketCounts";

import IconButtonWithTooltip from "../ui/IconButtonWithTooltip";
import api from "../../services/api";
import CloseAllTicketsModal from "../CloseAllTicketsModal";

const useStyles = makeStyles((theme) => ({
  container: {
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(1),
    padding: theme.spacing(1),
    height: "100%",
    maxHeight: "100%",
    overflow: "hidden",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0.5),
      gap: theme.spacing(0.5),
    },
  },

  searchBar: {
    display: "flex",
    gap: theme.spacing(1),
    alignItems: "center",
    height: 40,
    padding: theme.spacing(0.5),
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0.25),
      gap: theme.spacing(0.5),
    },
  },

  actionBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(0.5),
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0.25),
    },
  },

  actionButtons: {
    display: "flex",
    gap: theme.spacing(0.5),
    alignItems: "center",
    paddingLeft: theme.spacing(0.5),
    [theme.breakpoints.down("sm")]: {
      gap: theme.spacing(0.5),
    },
  },

  queueSelect: {
    minWidth: 200,
    [theme.breakpoints.down("sm")]: {
      minWidth: 150,
    },
  },

  searchContainer: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    height: 32,
    gap: theme.spacing(1),
    backgroundColor: theme.palette.background.paper,
    borderRadius: 8,
    border: `1px solid ${theme.palette.divider}`,
    padding: theme.spacing(0.5, 1),
    "&:focus-within": {
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 2px ${theme.palette.primary.main}`,
    },
  },

  searchInput: {
    flex: 1,
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
  },

  tabsContainer: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 8,
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    overflow: "hidden",
    "& .MuiTabs-indicator": {
      display: "none",
    },
    "& .MuiTabs-flexContainer": {
      display: "flex",
      justifyContent: "space-between",
      padding: theme.spacing(0.5),
      gap: theme.spacing(0.5),
    },
  },

  tab: {
    position: "relative",
    minHeight: 40,
    textTransform: "none",
    fontSize: "0.85rem",
    padding: "6px 12px",
    minWidth: 0,
    flex: 1,
    borderRadius: 8,
    color: theme.palette.text.secondary,
    "&.Mui-selected": {
      backgroundColor: theme.palette.primary.main,
      color: "#FFF",
      "& .MuiSvgIcon-root": {
        color: "#FFF",
      },
    },
    [theme.breakpoints.down("sm")]: {
      minHeight: 36,
      fontSize: "0.75rem",
      padding: "4px 8px",
    },
  },

  tabLabel: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    whiteSpace: "nowrap",
    [theme.breakpoints.down("sm")]: {
      flexDirection: "column",
      gap: 2,
    },
  },

  customBadge: {
    position: "absolute",
    top: -0.5,
    right: -0.5,
    backgroundColor: theme.palette.error.main,
    color: "#FFF",
    fontSize: "0.75rem",
    minWidth: 20,
    height: 20,
    padding: "0 6px",
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    fontWeight: "bold",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.7rem",
      minWidth: 18,
      height: 18,
      padding: "0 4px",
    },
  },

  filterContainer: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 8,
    padding: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    gap: theme.spacing(1),
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0.5),
      gap: theme.spacing(0.5),
    },
  },

  tabPanel: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    backgroundColor: theme.palette.background.paper,
  },

  ticketsWrapper: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },

  ticketsContainer: {
    flex: 1,
    overflowY: "auto",
    ...theme.scrollbarStyles,
  },

  subtabsContainer: {
    backgroundColor: theme.palette.background.paper,
    borderBottom: `1px solid ${theme.palette.divider}`,
  },

  emptySearchState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    padding: theme.spacing(3),
    color: theme.palette.text.secondary,
  },

  emptySearchIcon: {
    fontSize: 70,
    marginBottom: theme.spacing(2),
    opacity: 0.6,
  },

  filterRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    margin: theme.spacing(0, 0, 1),
  },

  customSwitch: {
    "& .Mui-checked": {
      color: theme.palette.primary.main,
    },
    "& .Mui-checked + .MuiSwitch-track": {
      backgroundColor: theme.palette.primary.main,
    },
  },

  snackbarActions: {
    display: "flex",
    gap: theme.spacing(1),
    marginLeft: theme.spacing(1),
  },

  snackbarButton: {
    minWidth: 60,
    borderRadius: theme.shape.borderRadius,
    textTransform: "none",
    fontWeight: "bold",
    fontSize: "0.8rem",
    padding: theme.spacing(0.5, 1.5),
  },

  yesButton: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },

  noButton: {
    backgroundColor: "transparent",
    border: `1px solid ${theme.palette.divider}`,
    color: theme.palette.text.secondary,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },

  IconButtonWithTooltip: {
    height: "20px",
    width: "20px",
  },

  heroIcon: {
    width: 20,
    height: 20,
  },

  searchIcon: {
    width: 20,
    height: 20,
    color: theme.palette.text.secondary,
  },

  iconButtonHover: {
    "&:hover": {
      "& svg": {
        color: theme.palette.primary.main,
      },
      backgroundColor: theme.palette.action.hover,
    },
  },

  iconButtonSelected: {
    "& svg": {
      color: theme.palette.primary.main,
    },
    backgroundColor: theme.palette.action.selected,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },

  closeAllButton: {
    marginLeft: theme.spacing(1),
    color: theme.palette.success.main,
    "&:hover": {
      color: theme.palette.success.dark,
      backgroundColor: theme.palette.action.hover,
    },
  },

  snackbar: {
    borderRadius: 8,
    maxWidth: 350,
    margin: theme.spacing(1),
  },

  snackbarContent: {
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.primary,
    border: `1px solid ${theme.palette.primary.main}`,
    borderRadius: 8,
    boxShadow: "0 4px 8px rgba(0,0,0,0.1)",
    padding: theme.spacing(1, 2),
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    "& .MuiSnackbarContent-message": {
      fontSize: "0.9rem",
      flex: 1,
    },
  },
}));

const TicketsManagerTabs = () => {
  const classes = useStyles();
  const history = useHistory();

  const [searchParam, setSearchParam] = useState("");
  const [tab, setTab] = useState("open");
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [showAllTickets, setShowAllTickets] = useState(false);
  const [sortTickets, setSortTickets] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(0);

  const searchInputRef = useRef();
  const [searchOnMessages, setSearchOnMessages] = useState(false);

  const { user } = useContext(AuthContext);
  const { profile } = user;
  const { setSelectedQueuesMessage } = useContext(QueueSelectedContext);
  const { tabOpen, setTabOpen } = useContext(TicketsContext);

  const userQueueIds = user.queues.map((q) => q.id);
  const [selectedQueueIds, setSelectedQueueIds] = useState(userQueueIds || []);
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedWhatsapp, setSelectedWhatsapp] = useState([]);
  const [forceSearch, setForceSearch] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [filter, setFilter] = useState(false);
  const [closeAllModalOpen, setCloseAllModalOpen] = useState(false);

  const [isFilterActive, setIsFilterActive] = useState(false);
  const [hoveredButton, setHoveredButton] = useState(null);

  const { ticketCounts } = useTicketCounts({
    selectedQueueIds,
    showAll: showAllTickets,
    isRefreshing,
  });

  const openCount = ticketCounts.open;
  const pendingCount = ticketCounts.pending;
  const groupCount = ticketCounts.group;

  useEffect(() => {
    setSelectedQueuesMessage(selectedQueueIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedQueueIds]);

  useEffect(() => {
    if (
      user.profile.toUpperCase() === "ADMIN" ||
      user.allUserChat.toUpperCase() === "ENABLED"
    ) {
      setShowAllTickets(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === "search") {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
      setForceSearch((prev) => !prev);
    }
  }, [tab]);

  let searchTimeout;

  const handleSearch = (e) => {
    const searchedTerm = e.target.value.toLowerCase();
    setSearchParam(searchedTerm);

    clearTimeout(searchTimeout);

    if (searchedTerm === "") {
      handleClearSearch();
      return;
    }

    if (tab !== "search") {
      setTab("search");
    }

    searchTimeout = setTimeout(() => {
      setForceSearch(!forceSearch);
    }, 500);
  };

  const handleClearSearch = () => {
    setSearchParam("");
    setForceSearch(!forceSearch);

    if (
      selectedTags.length === 0 &&
      selectedUsers.length === 0 &&
      selectedWhatsapp.length === 0 &&
      selectedStatus.length === 0
    ) {
      setTab("open");
    }
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === "Enter") {
      clearTimeout(searchTimeout);
      if (searchParam) {
        if (tab !== "search") {
          setTab("search");
        }
        setForceSearch(!forceSearch);
      }
    }
  };

  const handleBack = () => {
    history.push("/tickets");
  };

  const handleChangeTab = (e, newValue) => {
    setTab(newValue);
  };

  const handleChangeTabOpen = (e, newValue) => {
    if (e && newValue) {
      handleBack();
      setTabOpen(newValue);
    }
  };

  const applyPanelStyle = (status) => {
    if (tabOpen !== status) {
      return { display: "none" };
    }
    return {};
  };

  const refreshCounts = () => {
    setIsRefreshing((prev) => prev + 1);
  };

  const handleCloseOrOpenTicket = (ticket) => {
    setNewTicketModalOpen(false);
    if (ticket !== undefined && ticket.uuid !== undefined) {
      history.push(`/tickets/${ticket.uuid}`);
    }
  };

  const handleSelectedTags = (selecteds) => {
    const tags = selecteds.map((t) => t.id);

    clearTimeout(searchTimeout);

    if (tags.length === 0) {
      if (
        searchParam === "" &&
        selectedUsers.length === 0 &&
        selectedWhatsapp.length === 0 &&
        selectedStatus.length === 0
      ) {
        setTab("open");
      } else {
        setForceSearch(!forceSearch);
      }
    } else if (tab !== "search") {
      setTab("search");
    }

    searchTimeout = setTimeout(() => {
      setSelectedTags(tags);
      setForceSearch(!forceSearch);
    }, 500);
  };

  const handleSelectedUsers = (selecteds) => {
    const users = selecteds.map((t) => t.id);
    const isCurrentUserSelected = users.includes(user.id);
    const hasOtherUsers =
      users.length > 0 && (!isCurrentUserSelected || users.length > 1);

    clearTimeout(searchTimeout);

    if (users.length === 0) {
      setShowAllTickets(false);

      if (
        searchParam === "" &&
        selectedTags.length === 0 &&
        selectedWhatsapp.length === 0 &&
        selectedStatus.length === 0
      ) {
        setTab("open");
      } else {
        setForceSearch(!forceSearch);
      }
    } else {
      if (hasOtherUsers) {
        setShowAllTickets(true);
      }

      if (tab !== "search") {
        setTab("search");
      }
    }

    searchTimeout = setTimeout(() => {
      setSelectedUsers(users);
      setForceSearch(!forceSearch);
    }, 500);
  };

  const handleSelectedWhatsapps = (selecteds) => {
    const whatsapp = selecteds.map((t) => t.id);

    clearTimeout(searchTimeout);

    if (whatsapp.length === 0) {
      if (
        searchParam === "" &&
        selectedTags.length === 0 &&
        selectedUsers.length === 0 &&
        selectedStatus.length === 0
      ) {
        setTab("open");
      } else {
        setForceSearch(!forceSearch);
      }
    } else if (tab !== "search") {
      setTab("search");
    }

    searchTimeout = setTimeout(() => {
      setSelectedWhatsapp(whatsapp);
      setForceSearch(!forceSearch);
    }, 500);
  };

  const handleSelectedStatus = (selecteds) => {
    const statusFilter = selecteds.map((t) => t.status);

    clearTimeout(searchTimeout);

    if (statusFilter.length === 0) {
      if (
        searchParam === "" &&
        selectedTags.length === 0 &&
        selectedUsers.length === 0 &&
        selectedWhatsapp.length === 0
      ) {
        setTab("open");
      } else {
        setForceSearch(!forceSearch);
      }
    } else if (tab !== "search") {
      setTab("search");
    }

    searchTimeout = setTimeout(() => {
      setSelectedStatus(statusFilter);
      setForceSearch(!forceSearch);
    }, 500);
  };

  const handleFilter = () => {
    setIsFilterActive((prevState) => !prevState);
    if (!filter) {
      setFilter(true);
      setTab("search");
      setTimeout(() => searchInputRef.current?.focus(), 200);
    } else {
      setFilter(false);
      resetAllFilters();
    }
  };

  const resetAllFilters = () => {
    setSelectedTags([]);
    setSelectedUsers([]);
    setSelectedWhatsapp([]);
    setSelectedStatus([]);
    setSearchParam("");
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
    setTab("open");
    setForceSearch((prev) => !prev);
  };

  const handleCloseAllTickets = () => {
    setCloseAllModalOpen(true);
  };

  const CloseAllTicket = async () => {
    try {
      await api.post("/tickets/closeAll", {
        status: tabOpen,
        selectedQueueIds,
      });
      setCloseAllModalOpen(false);
      refreshCounts();
    } catch (err) {
      console.log("Error closing tickets:", err);
    }
  };

  return (
    <div className={classes.container}>
      <NewTicketModal
        modalOpen={newTicketModalOpen}
        onClose={(ticket) => {
          handleCloseOrOpenTicket(ticket);
          refreshCounts();
        }}
      />

      <div className={classes.searchBar}>
        <div className={classes.searchContainer}>
          <MagnifyingGlassIcon className={classes.searchIcon} />
          <InputBase
            className={classes.searchInput}
            placeholder={i18n.t("tickets.search.placeholder")}
            value={searchParam}
            onChange={handleSearch}
            onKeyPress={handleSearchKeyPress}
            inputRef={searchInputRef}
          />
          {searchParam && (
            <IconButtonWithTooltip
              icon={() => <XMarkIcon className={classes.heroIcon} />}
              tooltip={i18n.t("Limpar Pesquisa")}
              onClick={handleClearSearch}
              className={classes.IconButtonWithTooltip}
            />
          )}
          <Tooltip title={i18n.t("Pesquisar no conteudo das mensagens")}>
            <Switch
              size="small"
              checked={searchOnMessages}
              onChange={(e) => setSearchOnMessages(e.target.checked)}
              className={classes.customSwitch}
            />
          </Tooltip>

          <IconButtonWithTooltip
            icon={FunnelIcon}
            tooltip={
              isFilterActive
                ? i18n.t("Fechar Filtros")
                : i18n.t("Abrir Filtros")
            }
            onClick={handleFilter}
            iconColor={isFilterActive ? "primary" : undefined}
            onMouseEnter={() => setHoveredButton("filter")}
            onMouseLeave={() => setHoveredButton(null)}
            isSelected={isFilterActive}
            isHovered={hoveredButton === "filter"}
            className={
              isFilterActive || hoveredButton === "filter"
                ? classes.iconButtonSelected
                : classes.iconButtonHover
            }
          />
        </div>
      </div>

      <div className={classes.actionBar}>
        <div className={classes.actionButtons}>
          <Can
            role={
              user.allUserChat === "enabled" && user.profile === "user"
                ? "admin"
                : user.profile
            }
            perform="tickets-manager:showall"
            yes={() => (
              <IconButtonWithTooltip
                icon={showAllTickets ? EyeIcon : EyeSlashIcon}
                tooltip={
                  showAllTickets
                    ? i18n.t("Mostrar meus tickets")
                    : i18n.t("Mostrar todos")
                }
                onClick={() => setShowAllTickets((prev) => !prev)}
                iconColor={showAllTickets ? "primary" : undefined}
                onMouseEnter={() => setHoveredButton("showAll")}
                onMouseLeave={() => setHoveredButton(null)}
                isSelected={showAllTickets}
                isHovered={hoveredButton === "showAll"}
                className={
                  showAllTickets || hoveredButton === "showAll"
                    ? classes.iconButtonSelected
                    : classes.iconButtonHover
                }
              />
            )}
          />

          <IconButtonWithTooltip
            icon={PlusIcon}
            tooltip={i18n.t("tickets.inbox.newTicket")}
            onClick={() => setNewTicketModalOpen(true)}
            onMouseEnter={() => setHoveredButton("newTicket")}
            onMouseLeave={() => setHoveredButton(null)}
            isHovered={hoveredButton === "newTicket"}
            className={
              hoveredButton === "newTicket"
                ? classes.iconButtonSelected
                : classes.iconButtonHover
            }
          />

          <IconButtonWithTooltip
            icon={ArchiveBoxArrowDownIcon}
            tooltip={
              tab === "closed"
                ? i18n.t("Voltar para Atendimentos")
                : i18n.t("Tickets Resolvidos")
            }
            onClick={() =>
              handleChangeTab(null, tab === "closed" ? "open" : "closed")
            }
            iconColor={tab === "closed" ? "primary" : undefined}
            onMouseEnter={() => setHoveredButton("resolved")}
            onMouseLeave={() => setHoveredButton(null)}
            isSelected={tab === "closed"}
            isHovered={hoveredButton === "resolved"}
            className={
              tab === "closed" || hoveredButton === "resolved"
                ? classes.iconButtonSelected
                : classes.iconButtonHover
            }
          />

          {tab !== "closed" && (
            <IconButtonWithTooltip
              icon={sortTickets ? BarsArrowUpIcon : BarsArrowDownIcon}
              tooltip={
                sortTickets
                  ? i18n.t("Mais recentes primeiro")
                  : i18n.t("Mais antigos primeiro")
              }
              onClick={() => setSortTickets((prev) => !prev)}
              iconColor={sortTickets ? "primary" : undefined}
              onMouseEnter={() => setHoveredButton("sort")}
              onMouseLeave={() => setHoveredButton(null)}
              isSelected={sortTickets}
              isHovered={hoveredButton === "sort"}
              className={
                sortTickets || hoveredButton === "sort"
                  ? classes.iconButtonSelected
                  : classes.iconButtonHover
              }
            />
          )}

          {user.profile === "admin" && tab !== "closed" && (
            <IconButtonWithTooltip
              icon={CheckCircleIcon}
              tooltip={i18n.t("Fechar todos os tickets")}
              onClick={handleCloseAllTickets}
              onMouseEnter={() => setHoveredButton("closeAll")}
              onMouseLeave={() => setHoveredButton(null)}
              isHovered={hoveredButton === "closeAll"}
              className={
                hoveredButton === "closeAll"
                  ? classes.closeAllButton
                  : classes.iconButtonHover
              }
            />
          )}
        </div>

        <div className={classes.queueSelect}>
          <TicketsQueueSelect
            selectedQueueIds={selectedQueueIds}
            userQueues={user?.queues}
            onChange={setSelectedQueueIds}
          />
        </div>
      </div>

      {isFilterActive && (
        <div className={classes.filterContainer}>
          <div className={classes.filterRow}>
            <div style={{ flex: 1 }}>
              <TagsFilter onFiltered={handleSelectedTags} />
            </div>
            <div style={{ flex: 1 }}>
              <WhatsappsFilter onFiltered={handleSelectedWhatsapps} />
            </div>
          </div>
          <div className={classes.filterRow}>
            <div style={{ flex: 1 }}>
              <StatusFilter onFiltered={handleSelectedStatus} />
            </div>
            {profile === "admin" && (
              <div style={{ flex: 1 }}>
                <UsersFilter onFiltered={handleSelectedUsers} />
              </div>
            )}
          </div>
        </div>
      )}

      <Paper elevation={0} className={classes.tabsContainer}>
        <Tabs
          value={tabOpen}
          onChange={handleChangeTabOpen}
          variant="fullWidth"
          textColor="primary"
          classes={{
            flexContainer: classes.tabsFlexContainer,
          }}
        >
          <Tab
            label={
              <div className={classes.tabLabel}>
                <ChatBubbleBottomCenterTextIcon className={classes.heroIcon} />
                <span>{i18n.t("ticketsList.assignedHeader")}</span>
                {openCount > 0 && (
                  <div className={classes.customBadge}>{openCount}</div>
                )}
              </div>
            }
            value="open"
            className={classes.tab}
          />
          <Tab
            label={
              <div className={classes.tabLabel}>
                <ClockIcon className={classes.heroIcon} />
                <span>{i18n.t("ticketsList.pendingHeader")}</span>
                {pendingCount > 0 && (
                  <div className={classes.customBadge}>{pendingCount}</div>
                )}
              </div>
            }
            value="pending"
            className={classes.tab}
          />
          {user.allowGroup && (
            <Tab
              label={
                <div className={classes.tabLabel}>
                  <UserGroupIcon className={classes.heroIcon} />
                  <span>{i18n.t("ticketsList.groupingHeader")}</span>
                  {groupCount > 0 && (
                    <div className={classes.customBadge}>{groupCount}</div>
                  )}
                </div>
              }
              value="group"
              className={classes.tab}
            />
          )}
        </Tabs>
      </Paper>

      <TabPanel value={tab} name="open" className={classes.tabPanel}>
        <div className={classes.ticketsWrapper}>
          <div className={classes.ticketsContainer}>
            <TicketsListCustom
              key={`open-${selectedQueueIds.join(
                "-"
              )}-${showAllTickets}-${sortTickets}`}
              status="open"
              showAll={showAllTickets}
              sortTickets={sortTickets ? "ASC" : "DESC"}
              selectedQueueIds={selectedQueueIds}
              style={applyPanelStyle("open")}
              setTabOpen={setTabOpen}
              onTicketStatusChange={refreshCounts}
            />
            <TicketsListCustom
              key={`pending-${selectedQueueIds.join(
                "-"
              )}-${showAllTickets}-${sortTickets}`}
              status="pending"
              selectedQueueIds={selectedQueueIds}
              sortTickets={sortTickets ? "ASC" : "DESC"}
              showAll={
                user.profile === "admin" || user.allUserChat === "enabled"
                  ? showAllTickets
                  : false
              }
              style={applyPanelStyle("pending")}
              setTabOpen={setTabOpen}
              onTicketStatusChange={refreshCounts}
            />
            {user.allowGroup && (
              <TicketsListCustom
                key={`group-${selectedQueueIds.join(
                  "-"
                )}-${showAllTickets}-${sortTickets}`}
                status="group"
                showAll={showAllTickets}
                sortTickets={sortTickets ? "ASC" : "DESC"}
                selectedQueueIds={selectedQueueIds}
                style={applyPanelStyle("group")}
                setTabOpen={setTabOpen}
                onTicketStatusChange={refreshCounts}
              />
            )}
          </div>
        </div>
      </TabPanel>

      <TabPanel value={tab} name="closed" className={classes.tabPanel}>
        <div className={classes.ticketsContainer}>
          <TicketsListCustom
            key={`closed-${selectedQueueIds.join(
              "-"
            )}-${showAllTickets}-${sortTickets}`}
            status="closed"
            showAll={showAllTickets}
            selectedQueueIds={selectedQueueIds}
            setTabOpen={setTabOpen}
          />
        </div>
      </TabPanel>

      <TabPanel value={tab} name="search" className={classes.tabPanel}>
        <div className={classes.ticketsContainer}>
          {profile === "admin" ? (
            <TicketsListCustom
              key={`search-${selectedQueueIds.join("-")}-${selectedTags.join(
                "-"
              )}-${selectedUsers.join("-")}-${selectedWhatsapp.join(
                "-"
              )}-${selectedStatus.join(
                "-"
              )}-${showAllTickets}-${sortTickets}-${searchOnMessages}-${searchParam}-${forceSearch}`}
              statusFilter={selectedStatus}
              searchParam={searchParam}
              showAll={showAllTickets}
              tags={selectedTags}
              users={selectedUsers}
              selectedQueueIds={selectedQueueIds}
              whatsappIds={selectedWhatsapp}
              forceSearch={forceSearch}
              searchOnMessages={searchOnMessages}
              status="search"
            />
          ) : (
            <TicketsListCustom
              key={`search-${selectedQueueIds.join("-")}-${selectedTags.join(
                "-"
              )}-${selectedWhatsapp.join("-")}-${selectedStatus.join(
                "-"
              )}-${sortTickets}-${searchOnMessages}-${searchParam}-${forceSearch}`}
              statusFilter={selectedStatus}
              searchParam={searchParam}
              showAll={false}
              tags={selectedTags}
              selectedQueueIds={selectedQueueIds}
              whatsappIds={selectedWhatsapp}
              forceSearch={forceSearch}
              searchOnMessages={searchOnMessages}
              status="search"
            />
          )}
        </div>
      </TabPanel>

      <CloseAllTicketsModal
        open={closeAllModalOpen}
        onClose={() => setCloseAllModalOpen(false)}
        onConfirm={CloseAllTicket}
      />
    </div>
  );
};

export default TicketsManagerTabs;
