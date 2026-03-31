import React, { useEffect, useState } from "react";
import { BrowserRouter, Switch, Redirect, Route as RouterRoute } from "react-router-dom";
import Landing from "../pages/Landing";

import LoggedInLayout from "../layout";
import BackdropLoading from "../components/BackdropLoading";
import Dashboard from "../pages/Dashboard/";
import TicketResponsiveContainer from "../pages/TicketResponsiveContainer";
import Login from "../pages/Login/";
import Connections from "../pages/Connections/";
import SettingsCustom from "../pages/SettingsCustom/";
// import Financeiro from "../pages/Financeiro/";
import Users from "../pages/Users";
import Contacts from "../pages/Contacts/";
import ContactImportPage from "../pages/Contacts/import";
import MomentsChat from "../pages/Moments";
import Queues from "../pages/Queues/";
import Tags from "../pages/Tags/";
import MessagesAPI from "../pages/MessagesAPI/";
import Helps from "../pages/Helps/";
import ContextualHelpsManager from "../pages/Helps/ContextualHelpsManager";
import ContactLists from "../pages/ContactLists/";
import ContactListItems from "../pages/ContactListItems/";
import Companies from "../pages/Companies/";
import QuickMessages from "../pages/QuickMessages/";
import { AuthProvider, AuthContext } from "../context/Auth/AuthContext";
import { TicketsContextProvider } from "../context/Tickets/TicketsContext";
import { WhatsAppsProvider } from "../context/WhatsApp/WhatsAppsContext";
import { ToastProvider, ToastContainer } from "../components/Toast";
import { HelpProvider } from "../context/Help";
import { HelpDrawer } from "../components/Help";
import Route from "./Route";
import Schedules from "../pages/Schedules";
import Campaigns from "../pages/Campaigns";
import CampaignReport from "../pages/CampaignReport";
import Annoucements from "../pages/Annoucements";
// import Chat from "../pages/Chat"; // Página desabilitada
import Prompts from "../pages/Prompts";
import AllConnections from "../pages/AllConnections/";
import Reports from "../pages/Reports";
import QueueIntegration from "../pages/QueueIntegration";
import Files from "../pages/Files/";
import ToDoList from "../pages/ToDoList/";
import Kanban from "../pages/Kanban";
import TagsKanban from "../pages/TagsKanban";
import FlowBuilder from "../pages/FlowBuilder";
import FlowBuilderConfig from "../pages/FlowBuilderConfig";
import Catalog from "../pages/Catalog";
import Orders from "../pages/Orders";
import Pipeline from "../pages/Pipeline";
import EmbedChat from "../pages/EmbedChat";
import Chamados from "../pages/Chamados";
import VotingLocations from "../pages/VotingLocations";
const Routes = () => {
  const [showCampaigns, setShowCampaigns] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cshow = localStorage.getItem("cshow");
    if (cshow !== undefined) {
      setShowCampaigns(true);
    }
  }, []);

  useEffect(() => {
    setLoading(false);
  }, []);

  if (loading) {
    return null;
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <TicketsContextProvider>
            <Switch>
              <Route exact path="/" component={Landing} />
              <Route exact path="/login" component={Login} />
              <Route
                exact
                path="/signup"
                render={() => <Redirect to="/login" />}
              />
              <RouterRoute
                exact
                path="/embed/chat/:ticketId?"
                component={EmbedChat}
              />
              <AuthContext.Consumer>
                {({ isAuth, loading: authLoading }) =>
                  authLoading ? (
                    <BackdropLoading />
                  ) : isAuth ? (
                    <HelpProvider>
                      <WhatsAppsProvider>
                        <LoggedInLayout>
                          {/* <Route
                            exact
                            path="/financeiro"
                            component={Financeiro}
                            isPrivate
                          /> */}

                          <Route
                            exact
                            path="/companies"
                            component={Companies}
                            isPrivate
                          />
                        <Route exact path="/dashboard" component={Dashboard} isPrivate />
                        <Route
                          exact
                          path="/tickets/:ticketId?"
                          component={TicketResponsiveContainer}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/connections"
                          component={Connections}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/quick-messages"
                          component={QuickMessages}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/todolist"
                          component={ToDoList}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/schedules"
                          component={Schedules}
                          isPrivate
                        />
                        <Route exact path="/tags" component={Tags} isPrivate />
                        <Route
                          exact
                          path="/contacts"
                          component={Contacts}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/contacts/import"
                          component={ContactImportPage}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/helps"
                          component={Helps}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/helps/contextual"
                          component={ContextualHelpsManager}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/users"
                          component={Users}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/messages-api"
                          component={MessagesAPI}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/settings"
                          component={SettingsCustom}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/queues"
                          component={Queues}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/reports"
                          component={Reports}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/queue-integration"
                          component={QueueIntegration}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/announcements"
                          component={Annoucements}
                          isPrivate
                        />
                        {/**
                        <Route
                          exact
                          path="/chats/:id?"
                          component={Chat}
                          isPrivate
                        />
                        */}
                        <Route
                          exact
                          path="/files"
                          component={Files}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/moments"
                          component={MomentsChat}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/Kanban"
                          component={Kanban}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/TagsKanban"
                          component={TagsKanban}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/prompts"
                          component={Prompts}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/allConnections"
                          component={AllConnections}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/flowbuilder"
                          component={FlowBuilder}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/flowbuilder/:flowId"
                          component={FlowBuilderConfig}
                          isPrivate
                        />
                        {showCampaigns && (
                          <>
                            <Route
                              exact
                              path="/contact-lists"
                              component={ContactLists}
                              isPrivate
                            />
                            <Route
                              exact
                              path="/contact-lists/:contactListId/contacts"
                              component={ContactListItems}
                              isPrivate
                            />
                            <Route
                              exact
                              path="/campaigns"
                              component={Campaigns}
                              isPrivate
                            />
                            <Route
                              exact
                              path="/campaign/:campaignId/report"
                              component={CampaignReport}
                              isPrivate
                            />
                          </>
                        )}
                        <Route
                          exact
                          path="/catalog"
                          component={Catalog}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/orders"
                          component={Orders}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/pipeline"
                          component={Pipeline}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/chamados"
                          component={Chamados}
                          isPrivate
                        />
                        <Route
                          exact
                          path="/voting-locations"
                          component={VotingLocations}
                          isPrivate
                        />
                        </LoggedInLayout>
                        <HelpDrawer />
                      </WhatsAppsProvider>
                    </HelpProvider>
                  ) : (
                    <Redirect to="/login" />
                  )
                }
              </AuthContext.Consumer>
            </Switch>
            <ToastContainer />
          </TicketsContextProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default Routes;
