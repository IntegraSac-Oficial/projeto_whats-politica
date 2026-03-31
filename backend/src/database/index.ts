import { Sequelize } from "sequelize-typescript";
import User from "../models/User";
import Setting from "../models/Setting";
import Contact from "../models/Contact";
import Ticket from "../models/Ticket";
import Whatsapp from "../models/Whatsapp";
import ContactCustomField from "../models/ContactCustomField";
import Message from "../models/Message";
import Queue from "../models/Queue";
import WhatsappQueue from "../models/WhatsappQueue";
import UserQueue from "../models/UserQueue";
import Company from "../models/Company";
import Plan from "../models/Plan";
import TicketNote from "../models/TicketNote";
import QuickMessage from "../models/QuickMessage";
import Help from "../models/Help";
import TicketTraking from "../models/TicketTraking";
import UserRating from "../models/UserRating";
import Schedule from "../models/Schedule";
import Tag from "../models/Tag";
import TicketTag from "../models/TicketTag";
import ContactList from "../models/ContactList";
import ContactListItem from "../models/ContactListItem";
import Campaign from "../models/Campaign";
import CampaignSetting from "../models/CampaignSetting";
import CampaignTemplate from "../models/CampaignTemplate";
import CampaignBlacklist from "../models/CampaignBlacklist";
import CampaignAuditLog from "../models/CampaignAuditLog";
import Baileys from "../models/Baileys";
import CampaignShipping from "../models/CampaignShipping";
import Announcement from "../models/Announcement";
import Chat from "../models/Chat";
import ChatUser from "../models/ChatUser";
import ChatMessage from "../models/ChatMessage";
import Chatbot from "../models/Chatbot";
import DialogChatBots from "../models/DialogChatBots";
import QueueIntegrations from "../models/QueueIntegrations";
import Invoices from "../models/Invoices";
import Subscriptions from "../models/Subscriptions";
import ApiUsages from "../models/ApiUsages";
import Files from "../models/Files";
import FilesOptions from "../models/FilesOptions";
import ContactTag from "../models/ContactTag";
import CompaniesSettings from "../models/CompaniesSettings";
import LogTicket from "../models/LogTicket";
import Prompt from "../models/Prompt";
import Partner from "../models/Partner";
import ContactWallet from "../models/ContactWallet";
import ScheduledMessages from "../models/ScheduledMessages";
import ScheduledMessagesEnvio from "../models/ScheduledMessagesEnvio";
import Versions from "../models/Versions";
import FlowBuilder from "../models/FlowBuilder";
import FlowExecution from "../models/FlowExecution";
import IAAgentMemory from "../models/IAAgentMemory";
import ProductCategory from "../models/ProductCategory";
import Product from "../models/Product";
import Order from "../models/Order";
import OrderItem from "../models/OrderItem";
import Pipeline from "../models/Pipeline";
import PipelineStage from "../models/PipelineStage";
import Opportunity from "../models/Opportunity";
import OpportunityHistory from "../models/OpportunityHistory";
import OpportunityProduct from "../models/OpportunityProduct";
import WhatsappTemplate from "../models/WhatsappTemplate";
import ContactConsent from "../models/ContactConsent";
import UserWhatsapp from "../models/UserWhatsapp";
import PinnedTicket from "../models/PinnedTicket";
import Chamado from "../models/Chamado";
import ZoneGoal from "../models/ZoneGoal";
import Visit from "../models/Visit";
import ElectoralZone from "../models/ElectoralZone";
import ElectoralResult from "../models/ElectoralResult";
import FieldTrackingRecord from "../models/FieldTrackingRecord";
import VotingLocation from "../models/VotingLocation";
import Donation from "../models/Donation";
import Expense from "../models/Expense";
import CampaignGoal from "../models/CampaignGoal";
import AttendanceCategory from "../models/AttendanceCategory";
import PoliticalEvent from "../models/PoliticalEvent";
import PoliticalEventContact from "../models/PoliticalEventContact";
import TeamTask from "../models/TeamTask";
import TeamTaskItem from "../models/TeamTaskItem";
// eslint-disable-next-line
const dbConfig = require("../config/database");

const sequelize = new Sequelize(dbConfig);

const models = [
  Company,
  User,
  Contact,
  ContactTag,
  Ticket,
  Message,
  Whatsapp,
  ContactCustomField,
  Setting,
  Queue,
  WhatsappQueue,
  UserQueue,
  Plan,
  TicketNote,
  QuickMessage,
  Help,
  TicketTraking,
  UserRating,
  Schedule,
  Tag,
  TicketTag,
  ContactList,
  ContactListItem,
  Campaign,
  CampaignSetting,
  CampaignTemplate,
  CampaignBlacklist,
  CampaignAuditLog,
  Baileys,
  CampaignShipping,
  Announcement,
  Chat,
  ChatUser,
  ChatMessage,
  Chatbot,
  DialogChatBots,
  QueueIntegrations,
  Invoices,
  Subscriptions,
  ApiUsages,
  Files,
  FilesOptions,
  CompaniesSettings,
  LogTicket,
  Prompt,
  Partner,
  ContactWallet,
  ScheduledMessages,
  ScheduledMessagesEnvio,
  Versions,
  FlowBuilder,
  FlowExecution,
  IAAgentMemory,
  ProductCategory,
  Product,
  Order,
  OrderItem,
  Pipeline,
  PipelineStage,
  Opportunity,
  OpportunityHistory,
  OpportunityProduct,
  WhatsappTemplate,
  ContactConsent,
  UserWhatsapp,
  PinnedTicket,
  Chamado,
  ZoneGoal,
  Visit,
  ElectoralZone,
  ElectoralResult,
  FieldTrackingRecord,
  VotingLocation,
  Donation,
  Expense,
  CampaignGoal,
  AttendanceCategory,
  PoliticalEvent,
  PoliticalEventContact,
  TeamTask,
  TeamTaskItem
];

sequelize.addModels(models);

export default sequelize;
