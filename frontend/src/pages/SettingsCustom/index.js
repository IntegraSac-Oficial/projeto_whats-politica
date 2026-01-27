import React, { useState, useEffect, useContext } from "react";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import { makeStyles, Paper } from "@material-ui/core";

import TabPanel from "../../components/TabPanel";
import SettingsNavbar from "../../components/SettingsNavbar";
import useSettingsStyles from "../../components/Settings/useSettingsStyles";

import SchedulesForm from "../../components/SchedulesForm";
import CompaniesManager from "../../components/CompaniesManager";
import PlansManager from "../../components/PlansManager";
import { ContextualHelpsManagerContent } from "../Helps/ContextualHelpsManager";
import Options from "../../components/Settings/Options";
import Whitelabel from "../../components/Settings/Whitelabel";
import TTSSettings from "../../components/Settings/TTSSettings";

import { i18n } from "../../translate/i18n.js";
import { useToast } from "../../hooks/useToast";

import useCompanies from "../../hooks/useCompanies";
import { AuthContext } from "../../context/Auth/AuthContext";

import OnlyForSuperUser from "../../components/OnlyForSuperUser";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import useSettings from "../../hooks/useSettings";
import ForbiddenPage from "../../components/ForbiddenPage/index.js";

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
  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(1),
    flexWrap: "nowrap",
  },
  headerNavWrap: {
    margin: theme.spacing(0.5, 0),
    paddingBottom: theme.spacing(1),
    overflowX: "auto",
  },
  paper: {
    ...theme.scrollbarStyles,
    overflowY: "hidden",
    padding: theme.spacing(2),
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  container: {
    width: "100%",
    maxHeight: "100%",
  },
  control: {
    padding: theme.spacing(1),
  },
  textfield: {
    width: "100%",
  },
}));

const SettingsCustom = () => {
  const classes = useStyles();
  const sClasses = useSettingsStyles();

  const toast = useToast();
  const [tab, setTab] = useState("options");
  const [schedules, setSchedules] = useState([]);
  const [company, setCompany] = useState({});
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState({});
  const [settings, setSettings] = useState({});
  const [oldSettings, setOldSettings] = useState({});
  const [schedulesEnabled, setSchedulesEnabled] = useState(false);

  const { find, updateSchedules } = useCompanies();

  //novo hook
  const { getAll: getAllSettings } = useCompanySettings();
  const { getAll: getAllSettingsOld } = useSettings();
  const { user } = useContext(AuthContext);

  useEffect(() => {
    async function findData() {
      setLoading(true);
      try {
        const companyId = user.companyId;
        const company = await find(companyId);

        const settingList = await getAllSettings(companyId);

        const settingListOld = await getAllSettingsOld();

        setCompany(company);
        setSchedules(company.schedules);
        setSettings(settingList);
        setOldSettings(settingListOld);

        /*  if (Array.isArray(settingList)) {
           const scheduleType = settingList.find(
             (d) => d.key === "scheduleType"
           );
           if (scheduleType) {
             setSchedulesEnabled(scheduleType.value === "company");
           }
         } */
        setSchedulesEnabled(settingList.scheduleType === "company");
        setCurrentUser(user);
      } catch (e) {
        toast.error(e);
      }
      setLoading(false);
    }
    findData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitSchedules = async (data) => {
    setLoading(true);
    try {
      setSchedules(data);
      await updateSchedules({ id: company.id, schedules: data });
      toast.success("Horários atualizados com sucesso.");
    } catch (e) {
      toast.error(e);
    }
    setLoading(false);
  };

  const isSuper = () => {
    return currentUser.super;
  };

  return (
    <MainContainer>
      {user.profile === "user" ? (
        <ForbiddenPage />
      ) : (
        <>
          <MainHeader>
            <div className={classes.headerRow}>
              <div className={classes.titleContainer}>
                <Title>{i18n.t("settings.title")}</Title>
              </div>
              <div className={classes.headerNavWrap}>
                <SettingsNavbar
                  value={tab}
                  onChange={(key) => setTab(key)}
                  schedulesEnabled={schedulesEnabled}
                  isSuper={isSuper()}
                />
              </div>
            </div>
          </MainHeader>
          <div className={sClasses.rootLayout}>
            <div className={sClasses.contentArea}>
              <Paper className={sClasses.contentPaper}>
                <TabPanel
                  className={`${classes.container} ${sClasses.tabScroll}`}
                  value={tab}
                  name={"options"}
                >
                  <Options
                    settings={settings}
                    oldSettings={oldSettings}
                    user={currentUser}
                    scheduleTypeChanged={(value) => {
                      setSchedulesEnabled(value === "company");
                      setSettings((prev) => ({ ...prev, scheduleType: value }));
                    }}
                  />
                </TabPanel>

                <TabPanel
                  className={`${classes.container} ${sClasses.tabScroll}`}
                  value={tab}
                  name={"schedules"}
                >
                  <SchedulesForm
                    loading={loading}
                    onSubmit={handleSubmitSchedules}
                    initialValues={schedules}
                  />
                </TabPanel>

                <TabPanel
                  className={`${classes.container} ${sClasses.tabScroll}`}
                  value={tab}
                  name={"tts"}
                >
                  <TTSSettings companyId={user.companyId} />
                </TabPanel>

                <OnlyForSuperUser
                  user={currentUser}
                  yes={() => (
                    <>
                      <TabPanel
                        className={`${classes.container} ${sClasses.tabScroll}`}
                        value={tab}
                        name={"companies"}
                      >
                        <CompaniesManager />
                      </TabPanel>
                      <TabPanel
                        className={`${classes.container} ${sClasses.tabScroll}`}
                        value={tab}
                        name={"plans"}
                      >
                        <PlansManager />
                      </TabPanel>
                      <TabPanel
                        className={`${classes.container} ${sClasses.tabScroll}`}
                        value={tab}
                        name={"helps"}
                      >
                        <ContextualHelpsManagerContent />
                      </TabPanel>
                      <TabPanel
                        className={`${classes.container} ${sClasses.tabScroll}`}
                        value={tab}
                        name={"whitelabel"}
                      >
                        <Whitelabel settings={oldSettings} />
                      </TabPanel>
                    </>
                  )}
                />
              </Paper>
            </div>
          </div>
        </>
      )}
    </MainContainer>
  );
};

export default SettingsCustom;
