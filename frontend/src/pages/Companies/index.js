import React, { useState, useEffect, useReducer, useContext } from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { LinearProgress, Typography, Box, useTheme } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";

import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@material-ui/core";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";

import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import CompanyModal from "../../components/CompaniesModal";
import ConfirmationModal from "../../components/ConfirmationModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useDate } from "../../hooks/useDate";
import moment from "moment";

const reducer = (state, action) => {
  if (action.type === "LOAD_COMPANIES") {
    const companies = action.payload;
    const newCompanies = [];

    companies.forEach((company) => {
      const companyIndex = state.findIndex((u) => u.id === company.id);
      if (companyIndex !== -1) {
        state[companyIndex] = company;
      } else {
        newCompanies.push(company);
      }
    });

    return [...state, ...newCompanies];
  }

  if (action.type === "UPDATE_COMPANIES") {
    const company = action.payload;
    const companyIndex = state.findIndex((u) => u.id === company.id);

    if (companyIndex !== -1) {
      state[companyIndex] = company;
      return [...state];
    } else {
      return [company, ...state];
    }
  }

  if (action.type === "DELETE_COMPANIES") {
    const companyId = action.payload;

    const companyIndex = state.findIndex((u) => u.id === companyId);
    if (companyIndex !== -1) {
      state.splice(companyIndex, 1);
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
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
  },
  titleContainer: {
    margin: theme.spacing(1, 0),
  },
  tableCell: {
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(1),
      fontSize: "0.8rem",
    },
  },
  progressBarRoot: {
    height: "12px",
    borderRadius: "6px",
    backgroundColor:
      theme.palette.grey[theme.palette.type === "light" ? 300 : 700],
    flexGrow: 1,
    width: "100%",
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  colorBar: {
    borderRadius: "6px",
  },
  barSuccess: {
    backgroundColor: theme.palette.success.main,
  },
  barWarning: {
    backgroundColor: theme.palette.warning.main,
  },
  barError: {
    backgroundColor: theme.palette.error.main,
  },
  barInternal: {
    borderRadius: "6px",
  },
}));

const Companies = () => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [deletingCompany, setDeletingCompany] = useState(null);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [companies, dispatch] = useReducer(reducer, []);
  const { dateToClient, datetimeToClient } = useDate();
  const [diskUsageData, setDiskUsageData] = useState({});

  const { user } = useContext(AuthContext);
  const theme = useTheme();

  useEffect(() => {
    async function fetchData() {
      if (!user.super) {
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
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchCompanies = async () => {
        try {
          const { data } = await api.get("/companies/", {
            params: { searchParam, pageNumber },
          });
          dispatch({ type: "LOAD_COMPANIES", payload: data.companies });
          setHasMore(data.hasMore);
          setLoading(false);

          const usagePromises = data.companies.map((company) =>
            api
              .get(`/companies/${company.id}/disk-usage`)
              .then((response) => ({ [company.id]: response.data }))
              .catch((error) => {
                console.error(
                  `Erro ao buscar uso de disco para empresa ${company.id}:`,
                  error
                );
                return {
                  [company.id]: {
                    diskUsage: 0,
                    diskQuota: 0,
                    formattedDiskUsage: "Erro",
                    formattedDiskQuota: "Erro",
                  },
                };
              })
          );
          const usages = await Promise.all(usagePromises);
          const mergedUsages = usages.reduce(
            (acc, current) => ({ ...acc, ...current }),
            {}
          );
          setDiskUsageData((prevData) => ({ ...prevData, ...mergedUsages }));
        } catch (err) {
          toastError(err);
        }
      };
      fetchCompanies();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, pageNumber]);

  const handleCloseCompanyModal = () => {
    setSelectedCompany(null);
    setCompanyModalOpen(false);
  };

  const handleDeleteCompany = async (companyId) => {
    try {
      await api.delete(`/companies/${companyId}`);
      toast.success(i18n.t("compaies.toasts.deleted"));
    } catch (err) {
      toastError(err);
    }
    setDeletingCompany(null);
    setSearchParam("");
    setPageNumber(1);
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

  const renderStatus = (row) => {
    return row.status === false ? "Não" : "Sim";
  };

  const renderPlanValue = (row) => {
    return row.planId !== null
      ? row.plan.amount
        ? row.plan.amount.toLocaleString("pt-br", { minimumFractionDigits: 2 })
        : "00.00"
      : "-";
  };

  const rowStyle = (record) => {
    if (moment(record.dueDate).isValid()) {
      const now = moment();
      const dueDate = moment(record.dueDate);
      const diff = dueDate.diff(now, "days");
      if (diff >= 1 && diff <= 5) {
        return { backgroundColor: "#fffead" };
      }
      if (diff <= 0) {
        return { backgroundColor: "#fa8c8c" };
      }
    }
    return {};
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={
          deletingCompany &&
          `${i18n.t("companies.confirmationModal.deleteTitle")} ${
            deletingCompany.name
          }?`
        }
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={() => handleDeleteCompany(deletingCompany.id)}
      >
        {i18n.t("companies.confirmationModal.deleteMessage")}
      </ConfirmationModal>

      <CompanyModal
        open={companyModalOpen}
        onClose={handleCloseCompanyModal}
        aria-labelledby="form-dialog-title"
        companyId={selectedCompany && selectedCompany.id}
      />

      <MainHeader>
        <div className={classes.titleContainer}>
          <Title>
            {i18n.t("companies.title")} ({companies.length})
          </Title>
        </div>
      </MainHeader>

      <Paper
        className={classes.mainPaper}
        variant="outlined"
        onScroll={handleScroll}
      >
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.ID")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.status")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.name")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.email")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.namePlan")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.value")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.createdAt")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.dueDate")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.lastLogin")}
              </TableCell>
              <TableCell align="center" className={classes.tableCell}>
                {i18n.t("compaies.table.diskUsage")}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <>
              {companies.map((company) => (
                <TableRow style={rowStyle(company)} key={company.id}>
                  <TableCell align="center" className={classes.tableCell}>
                    {company.id}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {renderStatus(company.status)}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {company.name}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {company.email}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {company?.plan?.name}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    R$ {renderPlanValue(company)}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {dateToClient(company.createdAt)}
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {dateToClient(company.dueDate)}
                    <br />
                    <span>{company.recurrence}</span>
                  </TableCell>
                  <TableCell align="center" className={classes.tableCell}>
                    {datetimeToClient(company.lastLogin)}
                  </TableCell>
                  <TableCell
                    align="left"
                    className={classes.tableCell}
                    style={{ minWidth: 280 }}
                  >
                    {(() => {
                      const usage = diskUsageData[company.id];
                      if (!usage) {
                        return (
                          <Typography variant="caption">
                            Carregando...
                          </Typography>
                        );
                      }
                      if (usage.formattedDiskUsage === "Erro") {
                        return (
                          <Typography color="error" variant="caption">
                            Erro ao carregar
                          </Typography>
                        );
                      }

                      const quotaBytes = usage.diskQuota;
                      const usedBytes = usage.diskUsage;
                      const percentage =
                        quotaBytes > 0
                          ? Math.round((usedBytes / quotaBytes) * 100)
                          : 0;

                      let barColor = theme.palette.success.main;
                      if (percentage > 100) {
                        barColor = theme.palette.error.main;
                      } else if (percentage > 85) {
                        barColor = theme.palette.error.main;
                      } else if (percentage > 65) {
                        barColor = theme.palette.warning.main;
                      }

                      return (
                        <Box
                          sx={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <Box sx={{ minWidth: 100, mr: 3 }}>
                            <Typography
                              variant="caption"
                              color="textSecondary"
                              noWrap
                            >
                              {`${usage.formattedDiskUsage} / ${
                                quotaBytes > 0
                                  ? usage.formattedDiskQuota
                                  : "Ilimitado"
                              }`}
                            </Typography>
                          </Box>
                          <Box className={classes.progressBarRoot}>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(percentage, 100)}
                              style={{
                                height: "12px",
                                borderRadius: "6px",
                                backgroundColor:
                                  theme.palette.grey[
                                    theme.palette.type === "light" ? 300 : 700
                                  ],
                              }}
                              classes={{
                                bar: classes.colorBar,
                              }}
                            />
                            <div
                              style={{
                                position: "absolute",
                                height: "12px",
                                width: `${Math.min(percentage, 100)}%`,
                                backgroundColor: barColor,
                                borderRadius: "6px",
                              }}
                            />
                            <Typography
                              variant="caption"
                              style={{
                                position: "absolute",
                                left: "50%",
                                transform: "translateX(-50%)",
                                fontWeight: "bold",
                                color: "#fff",
                              }}
                            >
                              {`${percentage}%`}
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })()}
                  </TableCell>
                </TableRow>
              ))}
              {loading && <TableRowSkeleton columns={4} />}
            </>
          </TableBody>
        </Table>
      </Paper>
    </MainContainer>
  );
};

export default Companies;
