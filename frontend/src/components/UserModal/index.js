import React, { useState, useEffect, useContext } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import TextField from "@material-ui/core/TextField";
import Select from "@material-ui/core/Select";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import {
  Grid,
  Paper,
  Tab,
  Tabs,
  Avatar,
  Box,
  IconButton,
  Tooltip,
  Typography,
} from "@material-ui/core";
import EditIcon from "@material-ui/icons/Edit";
import PersonIcon from "@material-ui/icons/Person";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import QueueSelect from "../QueueSelect";
import { AuthContext } from "../../context/Auth/AuthContext";
import useWhatsApps from "../../hooks/useWhatsApps";
import { Can } from "../Can";
import TabPanel from "../TabPanel";
import StandardModal from "../ui/StandardModal";
import AvatarModal from "./AvatarModal";
import { getBackendUrl } from "../../config";

const backendUrl = getBackendUrl();

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexWrap: "wrap",
    width: "60%",
  },
  mainPaper: {
    width: "100%",
    marginBottom: theme.spacing(1),
    borderRadius: 10,
  },
  tab: {
    borderRadius: 10,
  },
  paper: {
    padding: theme.spacing(1),
    borderRadius: 10,
    display: "flex",
    overflow: "auto",
    flexDirection: "column",
  },
  formControl: {
    margin: theme.spacing(1),
    minWidth: 120,
  },
  maxWidth: {
    width: "100%",
  },
  container: {
    display: "flex",
    flexWrap: "wrap",
  },
  avatarContainer: {
    display: "flex",
    justifyContent: "center",
    position: "relative",
    marginTop: theme.spacing(0.5),
    "&:hover $avatarOverlay": {
      opacity: 1,
    },
  },
  avatar: {
    width: 65,
    height: 65,
    boxShadow: theme.shadows[3],
    border: `2px solid ${theme.palette.background.paper}`,
    borderRadius: "50%",
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
  avatarOverlay: {
    position: "absolute",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: "50%",
    opacity: 0,
    width: 66,
    height: 66,
    margin: "auto",
  },
  editButton: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  roundedInput: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 15px) scale(1)",
    },
    "& .MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  tabContent: {
    padding: theme.spacing(0),
  },
  sectionTitle: {
    fontWeight: 500,
    marginBottom: theme.spacing(1),
    color: theme.palette.text.primary,
  },
  sectionDivider: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  roundedSelect: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  profileSection: {
    background: theme.palette.background.default,
    borderRadius: 10,
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  headerContainer: {
    display: "flex",
    alignItems: "flex-start",
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  userInfoContainer: {
    marginLeft: theme.spacing(2),
    marginBottom: theme.spacing(1),
    flex: 1,
  },
  userInfo: {
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
  },
  userInfoText: {
    fontSize: "0.9rem",
    color: theme.palette.text.secondary,
    "& span": {
      fontWeight: 500,
      color: theme.palette.text.primary,
    },
  },
}));

const UserSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(50, "Too Long!")
    .required("Required"),
  password: Yup.string().min(5, "Too Short!").max(50, "Too Long!"),
  email: Yup.string().email("Invalid email").required("Required"),
  allHistoric: Yup.string().nullable(),
});

const UserModal = ({ open, onClose, userId, onImageUpdate }) => {
  const classes = useStyles();

  const toast = useToast();
  const initialState = {
    name: "",
    email: "",
    password: "",
    profile: "user",
    startWork: "00:00",
    endWork: "23:59",
    farewellMessage: "",
    allTicket: "disabled",
    allowGroup: false,
    showGroupNotifications: true,
    allHistoric: "disabled",
    allUserChat: "disabled",
    userClosePendingTicket: "enabled",
    showDashboard: "disabled",
    allowRealTime: "disabled",
    allowConnections: "disabled",
    allowPipeline: "disabled",
    profileImage: null,
  };

  const { user: loggedInUser } = useContext(AuthContext);

  const [user, setUser] = useState(initialState);
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [whatsappId, setWhatsappId] = useState("");
  const { loading: whatsAppsLoading, whatsApps } = useWhatsApps();
  const [tab, setTab] = useState("general");
  const [avatar, setAvatar] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [originalEmail, setOriginalEmail] = useState("");

  useEffect(() => {
    if (!userId) {
      setUser(initialState);
      setOriginalEmail("");
      setAvatar(null);
      setSelectedQueueIds([]);
      setWhatsappId("");
      return;
    }

    const fetchUser = async () => {
      try {
        const { data } = await api.get(`/users/${userId}`);

        setOriginalEmail(data.email);

        setUser((prevState) => {
          const userData = { ...prevState, ...data };
          if (userData.farewellMessage === null) {
            userData.farewellMessage = "";
          }
          return userData;
        });

        if (data.profileImage) {
          setAvatar(`company${data.companyId}/user/${data.profileImage}`);
        }

        const userQueueIds = data.queues?.map((queue) => queue.id);
        setSelectedQueueIds(userQueueIds);
        setWhatsappId(data.whatsappId ? data.whatsappId : "");
      } catch (err) {
        toastError(err);
      }
    };

    fetchUser();
  }, [userId, open]);

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
  };

  const handleSaveUser = async (values) => {
    setIsSubmitting(true);
    try {
      const userData = {
        ...values,
        whatsappId,
        queueIds: selectedQueueIds,
      };

      if (userId && values.email === originalEmail) {
        delete userData.email;
      }

      if (!userData.password) {
        delete userData.password;
      }

      let savedUser;
      if (userId) {
        const { data } = await api.put(`/users/${userId}`, userData);
        savedUser = data;
      } else {
        const { data } = await api.post("/users", userData);
        savedUser = data;
      }

      if (avatar && typeof avatar === "object") {
        const formData = new FormData();
        formData.append("userId", savedUser.id);
        formData.append("typeArch", "user");
        formData.append("profileImage", avatar);

        await api.post(`/users/${savedUser.id}/media-upload`, formData);

        if (userId === loggedInUser.id) {
          localStorage.setItem("profileImage", savedUser.profileImage);
        }
      }

      toast.success(i18n.t("userModal.success"));

      if (userId === loggedInUser.id) {
        setTimeout(() => window.location.reload(), 1000);
      }

      onClose();
    } catch (err) {
      toastError(err);
    }
    setIsSubmitting(false);
  };

  const handleDropAvatar = async (acceptedFile) => {
    try {
      const formData = new FormData();
      formData.append("userId", userId);
      formData.append("typeArch", "user");
      formData.append("profileImage", acceptedFile);

      const { data } = await api.post(
        `/users/${userId}/media-upload`,
        formData
      );

      const imageUrl = `${backendUrl}/public/company${user.companyId}/user/${data.profileImage}`;

      setAvatar(acceptedFile);

      const socket = window.socket;
      if (socket) {
        socket.emit("user-profile-update", {
          userId,
          profileImage: data.profileImage,
          companyId: user.companyId,
        });
      }

      if (onImageUpdate) {
        onImageUpdate(imageUrl);
      }

      if (userId === loggedInUser.id) {
        localStorage.setItem("profileImage", data.profileImage);
        toast.success(i18n.t("userModal.success"));
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }

      setAvatarModalOpen(false);
      onClose();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      if (userId && user.profileImage) {
        await api.delete(`/users/${userId}/media-upload`);
        if (userId === loggedInUser.id) {
          localStorage.removeItem("profileImage");
        }
        setAvatar(null);
        setUser((prev) => ({ ...prev, profileImage: null }));
        toast.success(i18n.t("userModal.avatarModal.imageDeleted"));
      } else {
        setAvatar(null);
      }
    } catch (err) {
      toastError(err);
    }
  };

  const getAvatarUrl = () => {
    if (avatar && typeof avatar === "object") {
      return URL.createObjectURL(avatar);
    } else if (user.profileImage) {
      return `${backendUrl}/public/company${user.companyId}/user/${user.profileImage}`;
    }
    return null;
  };

  const renderUserInfo = () => (
    <div className={classes.headerContainer}>
      <div className={classes.avatarContainer}>
        {" "}
        <Avatar className={classes.avatar} src={getAvatarUrl()}>
          {!avatar && !user.profileImage && <PersonIcon />}
        </Avatar>
        <div className={classes.avatarOverlay}>
          <Tooltip title={i18n.t("userModal.title.editImage")} arrow>
            <IconButton
              size="small"
              className={classes.editButton}
              onClick={() => setAvatarModalOpen(true)}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>
      </div>
      <div className={classes.userInfoContainer}>
        <div className={classes.userInfo}>
          <Typography className={classes.userInfoText}>
            Nome: <span>{user.name || "Sem Nome"}</span>
          </Typography>
          <Typography className={classes.userInfoText}>
            Email: <span>{user.email || "Sem Email"}</span>
          </Typography>
          <Typography className={classes.userInfoText}>
            Perfil:{" "}
            <span>
              {user.profile
                ? user.profile === "admin"
                  ? "Administrador"
                  : "Usuário"
                : "Sem Perfil"}
            </span>
          </Typography>
        </div>
      </div>
    </div>
  );

  const renderTabsContent = ({ touched, errors }) => {
    return (
      <>
        {renderUserInfo()}

        <Paper className={classes.mainPaper} elevation={0} variant="outlined">
          <Tabs
            value={tab}
            indicatorColor="primary"
            textColor="primary"
            scrollButtons="auto"
            variant="fullWidth"
            onChange={handleTabChange}
            className={classes.tab}
          >
            <Tab label={i18n.t("userModal.tabs.general")} value={"general"} />
            <Tab
              label={i18n.t("userModal.tabs.permissions")}
              value={"permissions"}
            />
          </Tabs>
        </Paper>

        <Box className={classes.tabContent}>
          <TabPanel value={tab} name={"general"}>
            <Paper variant="outlined" className={classes.profileSection}>
              <Typography variant="subtitle2" style={{ margin: "4px 8px" }}>
                {i18n.t("userModal.settings.personal")}
              </Typography>
              <Box>
                <Grid container spacing={1}>
                  <Grid item xs={12} md={6}>
                    <Field
                      as={TextField}
                      label={i18n.t("userModal.form.name")}
                      name="name"
                      error={touched.name && Boolean(errors.name)}
                      helperText={touched.name && errors.name}
                      variant="outlined"
                      margin="normal"
                      fullWidth
                      size="small"
                      className={classes.roundedInput}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Field
                      as={TextField}
                      label={i18n.t("userModal.form.password")}
                      type="password"
                      name="password"
                      error={touched.password && Boolean(errors.password)}
                      helperText={touched.password && errors.password}
                      variant="outlined"
                      margin="normal"
                      fullWidth
                      size="small"
                      className={classes.roundedInput}
                    />
                  </Grid>
                </Grid>
              </Box>

              <Box>
                <Grid container spacing={1}>
                  <Grid item xs={12} md={8}>
                    <Field
                      as={TextField}
                      label={i18n.t("userModal.form.email")}
                      name="email"
                      error={touched.email && Boolean(errors.email)}
                      helperText={touched.email && errors.email}
                      variant="outlined"
                      margin="normal"
                      fullWidth
                      size="small"
                      className={classes.roundedInput}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editProfile"
                      yes={() => (
                        <Tooltip
                          title="Define o nível de acesso do usuário. Administradores têm acesso completo ao sistema."
                          arrow
                          placement="top"
                        >
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel id="profile-selection-input-label">
                              {i18n.t("userModal.form.profile")}
                            </InputLabel>
                            <Field
                              as={Select}
                              label={i18n.t("userModal.form.profile")}
                              name="profile"
                              labelId="profile-selection-label"
                              id="profile-selection"
                              required
                            >
                              <MenuItem value="admin">Admin</MenuItem>
                              <MenuItem value="user">User</MenuItem>
                            </Field>
                          </FormControl>
                        </Tooltip>
                      )}
                    />
                  </Grid>
                </Grid>
              </Box>
            </Paper>

            <Paper variant="outlined" className={classes.profileSection}>
              <Typography variant="subtitle2" style={{ margin: "4px 8px" }}>
                {i18n.t("userModal.settings.general")}
              </Typography>
              <Box>
                <Grid container spacing={1}>
                  <Grid item xs={12}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editQueues"
                      yes={() => (
                        <Tooltip
                          title="Define as filas/departamentos que o usuário pode atender. Os tickets destas filas aparecerão para o atendente."
                          arrow
                          placement="top"
                        >
                          <div>
                            <QueueSelect
                              selectedQueueIds={selectedQueueIds}
                              onChange={(values) => setSelectedQueueIds(values)}
                              fullWidth
                            />
                          </div>
                        </Tooltip>
                      )}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editProfile"
                      yes={() => (
                        <FormControl
                          variant="outlined"
                          margin="normal"
                          fullWidth
                          size="small"
                          disabled={whatsAppsLoading}
                          className={classes.roundedSelect}
                        >
                          <InputLabel>
                            {i18n.t("userModal.form.whatsapp")}
                          </InputLabel>
                          <Select
                            value={whatsappId}
                            onChange={(e) => setWhatsappId(e.target.value)}
                            label={i18n.t("userModal.form.whatsapp")}
                          >
                            <MenuItem value={""}>&nbsp;</MenuItem>
                            {whatsApps.map((whatsapp) => (
                              <MenuItem key={whatsapp.id} value={whatsapp.id}>
                                {whatsapp.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editProfile"
                      yes={() => (
                        <Field
                          as={TextField}
                          label={i18n.t("userModal.form.startWork")}
                          type="time"
                          ampm={"false"}
                          InputLabelProps={{
                            shrink: true,
                          }}
                          inputProps={{
                            step: 600,
                          }}
                          name="startWork"
                          error={touched.startWork && Boolean(errors.startWork)}
                          helperText={touched.startWork && errors.startWork}
                          variant="outlined"
                          margin="normal"
                          fullWidth
                          size="small"
                          className={classes.roundedInput}
                        />
                      )}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editProfile"
                      yes={() => (
                        <Field
                          as={TextField}
                          label={i18n.t("userModal.form.endWork")}
                          type="time"
                          ampm={"false"}
                          InputLabelProps={{
                            shrink: true,
                          }}
                          inputProps={{
                            step: 600,
                          }}
                          name="endWork"
                          error={touched.endWork && Boolean(errors.endWork)}
                          helperText={touched.endWork && errors.endWork}
                          variant="outlined"
                          margin="normal"
                          fullWidth
                          size="small"
                          className={classes.roundedInput}
                        />
                      )}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Can
                      role={loggedInUser.profile}
                      perform="user-modal:editProfile"
                      yes={() => (
                        <Field
                          as={TextField}
                          label={i18n.t("userModal.form.farewellMessage")}
                          type="farewellMessage"
                          multiline
                          rows={2}
                          fullWidth
                          name="farewellMessage"
                          error={
                            touched.farewellMessage &&
                            Boolean(errors.farewellMessage)
                          }
                          helperText={
                            touched.farewellMessage && errors.farewellMessage
                          }
                          variant="outlined"
                          margin="normal"
                          size="small"
                          className={classes.roundedInput}
                        />
                      )}
                    />
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          </TabPanel>

          <TabPanel value={tab} name={"permissions"}>
            <Can
              role={loggedInUser.profile}
              perform="user-modal:editProfile"
              yes={() => (
                <>
                  <Paper variant="outlined" className={classes.profileSection}>
                    <Box>
                      <Grid container spacing={1}>
                        <Grid item xs={12} md={6}>
                          <Tooltip
                            title="Quando ativado, permite visualizar tickets sem fila atribuída. Caso contrário, o usuário só verá tickets de suas filas."
                            arrow
                            placement="top"
                          >
                            <FormControl
                              variant="outlined"
                              margin="normal"
                              fullWidth
                              size="small"
                              className={classes.roundedSelect}
                            >
                              <InputLabel>
                                {i18n.t("userModal.form.allTicket")}
                              </InputLabel>
                              <Field
                                as={Select}
                                label={i18n.t("userModal.form.allTicket")}
                                name="allTicket"
                                required
                              >
                                <MenuItem value="enabled">
                                  {i18n.t("userModal.form.allTicketEnable")}
                                </MenuItem>
                                <MenuItem value="disabled">
                                  {i18n.t("userModal.form.allTicketDisable")}
                                </MenuItem>
                              </Field>
                            </FormControl>
                          </Tooltip>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Tooltip
                            title="Quando ativado, permite acessar e responder a conversas em grupo. Se desativado, mensagens de grupo não serão exibidas."
                            arrow
                            placement="top"
                          >
                            <FormControl
                              variant="outlined"
                              margin="normal"
                              fullWidth
                              size="small"
                              className={classes.roundedSelect}
                            >
                              <InputLabel>
                                {i18n.t("userModal.form.allowGroup")}
                              </InputLabel>
                              <Field
                                as={Select}
                                label={i18n.t("userModal.form.allowGroup")}
                                name="allowGroup"
                                required
                              >
                                <MenuItem value={true}>
                                  {i18n.t("userModal.form.allTicketEnable")}
                                </MenuItem>
                                <MenuItem value={false}>
                                  {i18n.t("userModal.form.allTicketDisable")}
                                </MenuItem>
                              </Field>
                            </FormControl>
                          </Tooltip>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Tooltip
                            title="Quando desativado, o usuário não receberá notificações sonoras e alertas de mensagens recebidas em grupos do WhatsApp. Os grupos ainda poderão ser visualizados se a permissão 'Permitir Grupos' estiver habilitada."
                            arrow
                            placement="top"
                          >
                            <FormControl
                              variant="outlined"
                              margin="normal"
                              fullWidth
                              size="small"
                              className={classes.roundedSelect}
                            >
                              <InputLabel>
                                {i18n.t("userModal.form.showGroupNotifications")}
                              </InputLabel>
                              <Field
                                as={Select}
                                label={i18n.t("userModal.form.showGroupNotifications")}
                                name="showGroupNotifications"
                                required
                              >
                                <MenuItem value={true}>
                                  {i18n.t("userModal.form.allTicketEnable")}
                                </MenuItem>
                                <MenuItem value={false}>
                                  {i18n.t("userModal.form.allTicketDisable")}
                                </MenuItem>
                              </Field>
                            </FormControl>
                          </Tooltip>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Tooltip
                            title="Quando ativado, permite ver todo o histórico de tickets, incluindo tickets de outros atendentes e de todas as filas, independente das suas filas atribuídas."
                            arrow
                            placement="top"
                          >
                            <FormControl
                              variant="outlined"
                              margin="normal"
                              fullWidth
                              size="small"
                              className={classes.roundedSelect}
                            >
                              <InputLabel>
                                {i18n.t("userModal.form.allHistoric")}
                              </InputLabel>
                              <Field
                                as={Select}
                                label={i18n.t("userModal.form.allHistoric")}
                                name="allHistoric"
                                required
                              >
                                <MenuItem value="disabled">
                                  {i18n.t("userModal.form.allHistoricDisabled")}
                                </MenuItem>
                                <MenuItem value="enabled">
                                  {i18n.t("userModal.form.allHistoricEnabled")}
                                </MenuItem>
                              </Field>
                            </FormControl>
                          </Tooltip>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Tooltip
                            title="Quando ativado, permite ver e responder a conversas de outros atendentes, mas apenas nas filas a que o usuário tem acesso."
                            arrow
                            placement="top"
                          >
                            <FormControl
                              variant="outlined"
                              margin="normal"
                              fullWidth
                              size="small"
                              className={classes.roundedSelect}
                            >
                              <InputLabel>
                                {i18n.t("userModal.form.allUserChat")}
                              </InputLabel>
                              <Field
                                as={Select}
                                label={i18n.t("userModal.form.allUserChat")}
                                name="allUserChat"
                                required
                              >
                                <MenuItem value="disabled">
                                  {i18n.t("userModal.form.allHistoricDisabled")}
                                </MenuItem>
                                <MenuItem value="enabled">
                                  {i18n.t("userModal.form.allHistoricEnabled")}
                                </MenuItem>
                              </Field>
                            </FormControl>
                          </Tooltip>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel>
                              {i18n.t("userModal.form.userClosePendingTicket")}
                            </InputLabel>
                            <Field
                              as={Select}
                              label={i18n.t(
                                "userModal.form.userClosePendingTicket"
                              )}
                              name="userClosePendingTicket"
                              required
                            >
                              <MenuItem value="disabled">
                                {i18n.t("userModal.form.allHistoricDisabled")}
                              </MenuItem>
                              <MenuItem value="enabled">
                                {i18n.t("userModal.form.allHistoricEnabled")}
                              </MenuItem>
                            </Field>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel>
                              {i18n.t("userModal.form.allowConnections")}
                            </InputLabel>
                            <Field
                              as={Select}
                              label={i18n.t("userModal.form.allowConnections")}
                              name="allowConnections"
                              required
                            >
                              <MenuItem value="disabled">
                                {i18n.t("userModal.form.allHistoricDisabled")}
                              </MenuItem>
                              <MenuItem value="enabled">
                                {i18n.t("userModal.form.allHistoricEnabled")}
                              </MenuItem>
                            </Field>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel>
                              {i18n.t("userModal.form.showDashboard")}
                            </InputLabel>
                            <Field
                              as={Select}
                              label={i18n.t("userModal.form.showDashboard")}
                              name="showDashboard"
                              required
                            >
                              <MenuItem value="disabled">
                                {i18n.t("userModal.form.allHistoricDisabled")}
                              </MenuItem>
                              <MenuItem value="enabled">
                                {i18n.t("userModal.form.allHistoricEnabled")}
                              </MenuItem>
                            </Field>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel>
                              {i18n.t("userModal.form.allowRealTime")}
                            </InputLabel>
                            <Field
                              as={Select}
                              label={i18n.t("userModal.form.allowRealTime")}
                              name="allowRealTime"
                              required
                            >
                              <MenuItem value="disabled">
                                {i18n.t("userModal.form.allHistoricDisabled")}
                              </MenuItem>
                              <MenuItem value="enabled">
                                {i18n.t("userModal.form.allHistoricEnabled")}
                              </MenuItem>
                            </Field>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <FormControl
                            variant="outlined"
                            margin="normal"
                            fullWidth
                            size="small"
                            className={classes.roundedSelect}
                          >
                            <InputLabel>
                              Pipeline
                            </InputLabel>
                            <Field
                              as={Select}
                              label="Pipeline"
                              name="allowPipeline"
                              required
                            >
                              <MenuItem value="disabled">
                                {i18n.t("userModal.form.allHistoricDisabled")}
                              </MenuItem>
                              <MenuItem value="enabled">
                                {i18n.t("userModal.form.allHistoricEnabled")}
                              </MenuItem>
                            </Field>
                          </FormControl>
                        </Grid>
                      </Grid>
                    </Box>
                  </Paper>
                </>
              )}
            />
          </TabPanel>
        </Box>
      </>
    );
  };

  return (
    <div className={classes.root}>
      <Formik
        key={userId || "new"}
        initialValues={user}
        enableReinitialize={true}
        validationSchema={UserSchema}
        onSubmit={handleSaveUser}
      >
        {({ touched, errors, isValid }) => (
          <>
            <AvatarModal
              open={avatarModalOpen}
              onClose={() => setAvatarModalOpen(false)}
              onSave={handleDropAvatar}
              currentAvatar={getAvatarUrl()}
              onDelete={handleDeleteAvatar}
            />

            <StandardModal
              open={open}
              onClose={onClose}
              onConfirm={() => {
                if (isValid) {
                  document
                    .getElementById("userModalForm")
                    .dispatchEvent(
                      new Event("submit", { cancelable: true, bubbles: true })
                    );
                }
              }}
              title={
                userId
                  ? `${i18n.t("userModal.title.edit")}`
                  : `${i18n.t("userModal.title.add")}`
              }
              maxWidth="sm"
              primaryButton={{
                text: userId
                  ? `${i18n.t("userModal.buttons.okEdit")}`
                  : `${i18n.t("userModal.buttons.okAdd")}`,
                color: "primary",
                disabled: isSubmitting,
                loading: isSubmitting,
              }}
              secondaryButton={{
                text: i18n.t("userModal.buttons.cancel"),
                color: "secondary",
                disabled: isSubmitting,
              }}
            >
              <Form id="userModalForm">
                {renderTabsContent({ touched, errors })}
              </Form>
            </StandardModal>
          </>
        )}
      </Formik>
    </div>
  );
};

export default UserModal;
