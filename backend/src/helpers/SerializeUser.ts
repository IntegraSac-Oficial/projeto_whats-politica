import Queue from "../models/Queue";
import Whatsapp from "../models/Whatsapp";
import Company from "../models/Company";
import User from "../models/User";
import jwt from "jsonwebtoken";

interface SerializedUser {
  id: number;
  name: string;
  email: string;
  profile: string;
  companyId: number;
  company: Company | null;
  super: boolean;
  queues: Queue[];
  whatsapps: Whatsapp[];
  startWork: string;
  endWork: string;
  allTicket: string;
  whatsappId: number;
  profileImage: string;
  allHistoric: string;
  allUserChat?: string;
  defaultTicketsManagerWidth?: number;
  userClosePendingTicket?: string;
  showDashboard?: string;
  token?: string;
  refreshToken?: string;
  allowGroup: boolean;
  showGroupNotifications: boolean;
  allowRealTime: string;
  allowConnections: string;
  allowPipeline: string;
  farewellMessage: string;
}

export const SerializeUser = async (user: User): Promise<SerializedUser> => {
  const generateToken = (userId: number | string): string => {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
      expiresIn: "1h"
    });

    return token;
  };

  const generateRefreshToken = (userId: number | string): string => {
    const refreshToken = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: "7d"
    });
    return refreshToken;
  };

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profile: user.profile,
    companyId: user.companyId,
    company: user.company,
    super: user.super,
    queues: user.queues,
    whatsapps: user.whatsapps || [],
    startWork: user.startWork,
    endWork: user.endWork,
    allTicket: user.allTicket,
    whatsappId: user.whatsappId,
    profileImage: user.profileImage,
    allHistoric: user.allHistoric,
    allUserChat: user.allUserChat,
    defaultTicketsManagerWidth: user.defaultTicketsManagerWidth,
    userClosePendingTicket: user.userClosePendingTicket,
    showDashboard: user.showDashboard,
    token: generateToken(user.id),
    refreshToken: generateRefreshToken(user.id),
    allowGroup: user.allowGroup,
    showGroupNotifications: user.showGroupNotifications !== undefined ? user.showGroupNotifications : true, // Default true para retrocompatibilidade
    allowRealTime: user.allowRealTime,
    allowConnections: user.allowConnections,
    allowPipeline: user.allowPipeline || "disabled",
    farewellMessage: user.farewellMessage || ""
  };
};
