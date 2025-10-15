import React, { useState, useCallback, useContext, useEffect } from "react";
import { useToast } from "../../hooks/useToast";

import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import PopupState, { bindMenu } from "material-ui-popup-state";
import { makeStyles } from "@material-ui/core/styles";
import { useHistory } from "react-router-dom";
import { green } from "@material-ui/core/colors";
import {
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Table,
  TableHead,
  Paper,
} from "@material-ui/core";
import { Edit, Facebook, Instagram, WhatsApp } from "@material-ui/icons";

import FacebookLogin from "../../components/FacebookLoginWrapper";
import { getFacebookAppId } from "../../config";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import { AuthContext } from "../../context/Auth/AuthContext";
import useCompanies from "../../hooks/useCompanies";
import api from "../../services/api";
import WhatsAppModalCompany from "../../components/CompanyWhatsapps";
import ConfirmationModal from "../../components/ConfirmationModal";
import QrcodeModal from "../../components/QrcodeModal";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import ForbiddenPage from "../../components/ForbiddenPage";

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
  customTableCell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  tooltip: {
    backgroundColor: "#f5f5f9",
    color: "rgba(0, 0, 0, 0.87)",
    fontSize: theme.typography.pxToRem(14),
    border: "1px solid #dadde9",
    maxWidth: 450,
  },
  tooltipPopper: {
    textAlign: "center",
  },
  buttonProgress: {
    color: green[500],
  },
}));

const AllConnections = () => {
  const classes = useStyles();

  const toast = useToast();
  const { user } = useContext(AuthContext);
  const { list } = useCompanies();
  const [loadingWhatsapp, setLoadingWhatsapp] = useState(true);
  const [whats, setWhats] = useState([]);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedWhatsApp, setSelectedWhatsApp] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [filterConnections, setFilterConnections] = useState([]);
  const [companyWhatsApps, setCompanyWhatsApps] = useState(null);
  const confirmationModalInitialState = {
    action: "",
    title: "",
    message: "",
    whatsAppId: "",
    open: false,
  };
  const [confirmModalInfo, setConfirmModalInfo] = useState(
    confirmationModalInitialState
  );

  const history = useHistory();
  if (!user.super) {
    history.push("/tickets");
  }

  useEffect(() => {
    setLoadingWhatsapp(true);
    const fetchSession = async () => {
      try {
        const { data } = await api.get("/whatsapp/all/?session=0");
        setWhats(data);
        setLoadingWhatsapp(false);
      } catch (err) {
        setLoadingWhatsapp(false);
        toastError(err);
      }
    };
    fetchSession();
  }, []);

  const responseFacebook = (response) => {
    if (response.status !== "unknown") {
      const { accessToken, id } = response;

      api
        .post("/facebook", {
          facebookUserId: id,
          facebookUserToken: accessToken,
        })
        .then((response) => {
          toast.success(i18n.t("connections.facebook.success"));
        })
        .catch((error) => {
          toastError(error);
        });
    }
  };
  const loadCompanies = useCallback(async () => {
    try {
      const companyList = await list();
      setCompanies(companyList);
    } catch (e) {
      toast.error("Não foi possível carregar a lista de registros");
    }
  }, [list]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const responseInstagram = (response) => {
    if (response.status !== "unknown") {
      const { accessToken, id } = response;

      api
        .post("/facebook", {
          addInstagram: true,
          facebookUserId: id,
          facebookUserToken: accessToken,
        })
        .then((response) => {
          toast.success(i18n.t("connections.facebook.success"));
        })
        .catch((error) => {
          toastError(error);
        });
    }
  };

  const handleOpenWhatsAppModal = (whatsappsFilter, comp) => {
    setSelectedWhatsApp(null);
    setWhatsAppModalOpen(true);
    if (whatsappsFilter?.length > 0) {
      setFilterConnections(whatsappsFilter);
      setCompanyWhatsApps(comp);
    }
  };

  const handleCloseWhatsAppModal = useCallback(() => {
    setWhatsAppModalOpen(false);
    setSelectedWhatsApp(null);
    setFilterConnections([]);
    setCompanyWhatsApps(null);
  }, [setSelectedWhatsApp, setWhatsAppModalOpen]);

  const handleCloseQrModal = useCallback(() => {
    setSelectedWhatsApp(null);
    setQrModalOpen(false);
  }, [setQrModalOpen, setSelectedWhatsApp]);

  const handleSubmitConfirmationModal = async () => {
    if (confirmModalInfo.action === "disconnect") {
      try {
        await api.delete(`/whatsappsession/${confirmModalInfo.whatsAppId}`);
      } catch (err) {
        toastError(err);
      }
    }

    if (confirmModalInfo.action === "delete") {
      try {
        await api.delete(`/whatsapp/${confirmModalInfo.whatsAppId}`);
        toast.success(i18n.t("connections.toasts.deleted"));
      } catch (err) {
        toastError(err);
      }
    }

    setConfirmModalInfo(confirmationModalInitialState);
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={confirmModalInfo.title}
        open={confirmModalOpen}
        onClose={setConfirmModalOpen}
        onConfirm={handleSubmitConfirmationModal}
      >
        {confirmModalInfo.message}
      </ConfirmationModal>
      <QrcodeModal
        open={qrModalOpen}
        onClose={handleCloseQrModal}
        whatsAppId={!whatsAppModalOpen && selectedWhatsApp?.id}
      />
      <WhatsAppModalCompany
        open={whatsAppModalOpen}
        onClose={handleCloseWhatsAppModal}
        filteredWhatsapps={filterConnections}
        companyInfos={companyWhatsApps}
        whatsAppId={!qrModalOpen && selectedWhatsApp?.id}
      />

      {user.profile === "user" ? (
        <ForbiddenPage />
      ) : (
        <>
          <MainHeader>
            <div className={classes.titleContainer}>
              <Title>{i18n.t("mainDrawer.listItems.allConnections")}</Title>
            </div>
            <MainHeaderButtonsWrapper>
              <PopupState variant="popover" popupId="demo-popup-menu">
                {(popupState) => (
                  <React.Fragment>
                    <Menu {...bindMenu(popupState)}>
                      <MenuItem
                        onClick={() => {
                          handleOpenWhatsAppModal();
                          popupState.close();
                        }}
                      >
                        <WhatsApp
                          fontSize="small"
                          style={{
                            marginRight: "10px",
                          }}
                        />
                        WhatsApp
                      </MenuItem>
                      <FacebookLogin
                        appId={getFacebookAppId()}
                        autoLoad={false}
                        fields="name,email,picture"
                        version="13.0"
                        scope="public_profile,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement"
                        callback={responseFacebook}
                        render={(renderProps) => (
                          <MenuItem onClick={renderProps.onClick}>
                            <Facebook
                              fontSize="small"
                              style={{
                                marginRight: "10px",
                              }}
                            />
                            Facebook
                          </MenuItem>
                        )}
                      />

                      <FacebookLogin
                        appId={getFacebookAppId()}
                        autoLoad={false}
                        fields="name,email,picture"
                        version="13.0"
                        scope="public_profile,instagram_basic,instagram_manage_messages,pages_messaging,pages_show_list,pages_manage_metadata,pages_read_engagement,business_management"
                        callback={responseInstagram}
                        render={(renderProps) => (
                          <MenuItem onClick={renderProps.onClick}>
                            <Instagram
                              fontSize="small"
                              style={{
                                marginRight: "10px",
                              }}
                            />
                            Instagram
                          </MenuItem>
                        )}
                      />
                    </Menu>
                  </React.Fragment>
                )}
              </PopupState>
            </MainHeaderButtonsWrapper>
          </MainHeader>
          <Paper className={classes.mainPaper} variant="outlined">
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell align="center">{i18n.t("Cliente")}</TableCell>
                  <TableCell align="center">
                    {i18n.t("Conexões conectadas")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("Conexões desconectadas")}
                  </TableCell>
                  <TableCell align="center">
                    {i18n.t("Total de Conexões")}
                  </TableCell>
                  {user.profile === "admin" && (
                    <TableCell align="center">
                      {i18n.t("connections.table.actions")}
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingWhatsapp ? (
                  <TableRowSkeleton />
                ) : (
                  <>
                    {companies?.length > 0 &&
                      companies.map((company) => (
                        <TableRow key={company.id}>
                          <TableCell align="center">{company?.name}</TableCell>
                          <TableCell align="center">
                            {whats?.length &&
                              whats.filter(
                                (item) =>
                                  item?.companyId === company?.id &&
                                  item?.status === "CONNECTED"
                              ).length}
                          </TableCell>
                          <TableCell align="center">
                            {whats?.length &&
                              whats.filter(
                                (item) =>
                                  item?.companyId === company?.id &&
                                  item?.status !== "CONNECTED"
                              ).length}
                          </TableCell>
                          <TableCell align="center">
                            {whats?.length &&
                              whats.filter(
                                (item) => item?.companyId === company?.id
                              ).length}
                          </TableCell>
                          {user.profile === "admin" && (
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  handleOpenWhatsAppModal(
                                    whats.filter(
                                      (item) => item?.companyId === company?.id
                                    ),
                                    company
                                  )
                                }
                              >
                                <Edit />
                              </IconButton>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    <TableRow>
                      <TableCell align="center">{i18n.t("Total")}</TableCell>
                      <TableCell align="center">
                        {whats?.length &&
                          whats.filter((item) => item?.status === "CONNECTED")
                            .length}
                      </TableCell>
                      <TableCell align="center">
                        {whats?.length &&
                          whats.filter((item) => item?.status !== "CONNECTED")
                            .length}
                      </TableCell>
                      <TableCell align="center">
                        {whats?.length && whats.length}
                      </TableCell>
                      {user.profile === "admin" && (
                        <TableCell align="center"></TableCell>
                      )}
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
    </MainContainer>
  );
};

export default AllConnections;
