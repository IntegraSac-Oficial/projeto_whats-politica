import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import { isEmpty, isNil } from "lodash";
import CheckSettingsHelper from "../helpers/CheckSettings";
import AppError from "../errors/AppError";
import CreateUserService from "../services/UserServices/CreateUserService";
import ListUsersService from "../services/UserServices/ListUsersService";
import UpdateUserService from "../services/UserServices/UpdateUserService";
import ShowUserService from "../services/UserServices/ShowUserService";
import DeleteUserService from "../services/UserServices/DeleteUserService";
import SimpleListService from "../services/UserServices/SimpleListService";
import CreateCompanyService from "../services/CompanyService/CreateCompanyService";
import { SendMail } from "../helpers/SendMail";
import { useDate } from "../utils/useDate";
import ShowCompanyService from "../services/CompanyService/ShowCompanyService";
import { getWbot } from "../libs/wbot";
import FindCompaniesWhatsappService from "../services/CompanyService/FindCompaniesWhatsappService";
import User from "../models/User";
import { head } from "lodash";
import ToggleChangeWidthService from "../services/UserServices/ToggleChangeWidthService";
import APIShowEmailUserService from "../services/UserServices/APIShowEmailUserService";
import uploadConfig from "../config/upload";
import path from "path";
import fs from "fs";
import ValidateSignupWhatsAppNumber from "../services/WbotServices/ValidateSignupWhatsAppNumber";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;
  const { companyId, profile } = req.user;

  const { users, count, hasMore } = await ListUsersService({
    searchParam,
    pageNumber,
    companyId,
    profile
  });

  return res.json({ users, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const {
    email,
    password,
    name,
    phone,
    profile,
    companyId: bodyCompanyId,
    queueIds,
    companyName,
    planId,
    startWork,
    endWork,
    whatsappId,
    whatsappIds,
    allTicket,
    allowGroup,
    allHistoric,
    allUserChat,
    userClosePendingTicket,
    showDashboard,
    defaultTicketsManagerWidth = 550,
    allowRealTime,
    allowConnections,
    allowPipeline
  } = req.body;
  let userCompanyId: number | null = null;

  const { dateToClient } = useDate();

  if (req.user !== undefined) {
    const { companyId: cId } = req.user;
    userCompanyId = cId;
  }

  const isSignupRequest =
    req.url.includes("/signup") || req.url.includes("/auth/signup");

  if (
    isSignupRequest &&
    (await CheckSettingsHelper("userCreation")) === "disabled"
  ) {
    throw new AppError("ERR_USER_CREATION_DISABLED", 403);
  } else if (!isSignupRequest && (!req.user || req.user.profile !== "admin")) {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  if (process.env.DEMO === "ON") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  const companyUser = bodyCompanyId || userCompanyId;

  if (!companyUser) {
    const dataNowMoreTwoDays = new Date();
    dataNowMoreTwoDays.setDate(dataNowMoreTwoDays.getDate() + 3);

    const date = dataNowMoreTwoDays.toISOString().split("T")[0];

    const companyData = {
      name: companyName,
      email: email,
      phone: phone,
      planId: planId,
      status: true,
      dueDate: date,
      recurrence: "",
      document: "",
      paymentMethod: "",
      password: password,
      companyUserName: name,
      startWork: startWork,
      endWork: endWork,
      allowGroup: false,
      allHistoric: false,
      userClosePendingTicket: "enabled",
      showDashboard: "disabled",
      defaultTicketsManagerWidth: 550,
      allowRealTime: "disabled",
      allowConnections: "disabled"
    };

    let phoneValidatedOk = false;
    if (phone && !isNil(phone) && !isEmpty(phone)) {
      const result = await ValidateSignupWhatsAppNumber(phone);
      if (result.status === "ok" && result.normalized) {
        companyData.phone = result.normalized;
        phoneValidatedOk = true;
      } else if (result.status === "invalid") {
        throw new AppError(
          "Telefone inválido. Informe um WhatsApp válido (DDD + número, com ou sem 9).",
          400
        );
      } else {
        throw new AppError(
          "Não foi possível validar o WhatsApp informado. Tente novamente em alguns minutos.",
          400
        );
      }
    } else {
      throw new AppError(
        "Telefone obrigatório. Informe um WhatsApp válido (DDD + número).",
        400
      );
    }

    const user = await CreateCompanyService(companyData);

    try {
      const _email = {
        companyId: user.id,
        to: email,
        subject: `Login e senha da Empresa ${companyName}`,
        html: `Olá ${name}, este é um email sobre o cadastro da ${companyName}!<br><br>
        Segue os dados da sua empresa:<br><br>Nome: ${companyName}<br>Email: ${email}<br>Senha: ${password}<br>Data Vencimento Trial: ${dateToClient(
          date
        )}`
      };

      await SendMail(_email);
    } catch (error) {
      console.log("Não consegui enviar o email");
    }

    try {
      const company = await ShowCompanyService(1);
      const whatsappCompany = await FindCompaniesWhatsappService(company.id);

      if (
        whatsappCompany.whatsapps[0].status === "CONNECTED" &&
        phoneValidatedOk
      ) {
        const whatsappId = whatsappCompany.whatsapps[0].id;
        let wbot;
        try {
          wbot = getWbot(whatsappId);
        } catch (err) {
          if (err?.message === "ERR_WAPP_PAUSED") {
            console.log(
              "WhatsApp pausado, não enviando mensagem de boas-vindas"
            );
            wbot = null as any;
          } else {
            throw err;
          }
        }

        const body = `Olá ${name}, este é uma mensagem sobre o cadastro da ${companyName}!\n\nSegue os dados da sua empresa:\n\nNome: ${companyName}\nEmail: ${email}\nSenha: ${password}\nData Vencimento Trial: ${dateToClient(
          date
        )}`;

        if (wbot) {
          const digits = (companyData.phone || "").replace(/\D/g, "");
          const toCheck =
            digits.length === 10 || digits.length === 11 ? digits : null;
          if (!toCheck) {
            throw new Error("phone not normalized for onboarding");
          }
          try {
            const { ValidateSignupWhatsAppNumber: VS } = await import(
              "../services/WbotServices/ValidateSignupWhatsAppNumber"
            );
            const check = await VS(toCheck);
            if (check.status !== "ok" || !check.normalized) {
              throw new Error("onboarding target invalid");
            }
            const target = `55${check.normalized}`;
            await wbot.sendMessage(`${target}@s.whatsapp.net`, { text: body });
          } catch (e) {
            console.log("Skipping onboarding message due to invalid target");
          }
        }
      }
    } catch (error) {
      console.log("Não consegui enviar a mensagem");
    }

    return res.status(200).json(user);
  }

  if (companyUser) {
    const user = await CreateUserService({
      email,
      password,
      name,
      profile,
      companyId: companyUser,
      queueIds,
      startWork,
      endWork,
      whatsappId,
      whatsappIds,
      allTicket,
      allowGroup,
      allHistoric,
      allUserChat,
      userClosePendingTicket,
      showDashboard,
      defaultTicketsManagerWidth,
      allowRealTime,
      allowConnections,
      allowPipeline
    });

    const io = getIO();
    io.of(userCompanyId.toString()).emit(`company-${userCompanyId}-user`, {
      action: "create",
      user
    });

    return res.status(200).json(user);
  }
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { userId } = req.params;
  const { companyId } = req.user;

  const user = await ShowUserService(userId, companyId);

  return res.status(200).json(user);
};

export const showEmail = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { email } = req.params;

  const user = await APIShowEmailUserService(email);

  return res.status(200).json(user);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  if (process.env.DEMO === "ON") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  const { id: requestUserId, companyId } = req.user;
  const { userId } = req.params;
  const userData = req.body;

  const user = await UpdateUserService({
    userData,
    userId,
    companyId,
    requestUserId: +requestUserId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-user`, {
    action: "update",
    user,
    permissionsChanged: true
  });

  return res.status(200).json(user);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { userId } = req.params;
  const { companyId, id, profile } = req.user;

  if (profile !== "admin") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  if (process.env.DEMO === "ON") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  const user = await User.findOne({
    where: { id: userId }
  });

  if (companyId !== user.companyId) {
    return res
      .status(400)
      .json({ error: "Você não possui permissão para acessar este recurso!" });
  } else {
    await DeleteUserService(userId, companyId);

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-user`, {
      action: "delete",
      userId
    });

    return res.status(200).json({ message: "User deleted" });
  }
};

export const list = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.query;
  const { companyId: userCompanyId } = req.user;

  const users = await SimpleListService({
    companyId: companyId ? +companyId : userCompanyId
  });

  return res.status(200).json(users);
};

export const mediaUpload = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { userId } = req.params;
  const { companyId } = req.user;
  const files = req.files as Express.Multer.File[];
  const file = head(files);

  try {
    let user = await User.findByPk(userId);
    user.profileImage = file.filename.replace("/", "-");

    await user.save();

    user = await ShowUserService(userId, companyId);

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-user`, {
      action: "update",
      user
    });

    return res.status(200).json({ user, message: "Imagem atualizada" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const deleteMedia = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { userId } = req.params;
    const { companyId } = req.user;

    const user = await User.findByPk(userId);
    if (!user) {
      throw new AppError("ERR_USER_NOT_FOUND", 404);
    }

    if (!user.profileImage) {
      return res.status(400).json({ error: "User has no profile image" });
    }

    const imagePath = path.join(
      uploadConfig.directory,
      `company${user.companyId}`,
      "user",
      user.profileImage
    );

    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    user.profileImage = null;
    await user.save();

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-user`, {
      action: "update",
      user
    });

    return res
      .status(200)
      .json({ user, message: "Profile image deleted successfully" });
  } catch (err: any) {
    throw new AppError(err.message, err.statusCode || 500);
  }
};

export const coverUpload = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { userId } = req.params;
  const { companyId } = req.user;
  const files = req.files as Express.Multer.File[];
  const file = head(files);

  try {
    let user = await User.findByPk(userId);
    user.coverImage = file.filename.replace("/", "-");

    await user.save();

    user = await ShowUserService(userId, companyId);

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-user`, {
      action: "update",
      user
    });

    return res.status(200).json({ user, message: "Capa atualizada" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const deleteCover = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { userId } = req.params;
    const { companyId } = req.user;

    const user = await User.findByPk(userId);
    if (!user) {
      throw new AppError("ERR_USER_NOT_FOUND", 404);
    }

    if (!user.coverImage) {
      return res.status(400).json({ error: "User has no cover image" });
    }

    const imagePath = path.join(
      uploadConfig.directory,
      `company${user.companyId}`,
      "user",
      user.coverImage
    );

    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    user.coverImage = null;
    await user.save();

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-user`, {
      action: "update",
      user
    });

    return res.status(200).json({ message: "Capa removida" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const toggleChangeWidht = async (
  req: Request,
  res: Response
): Promise<Response> => {
  var { userId } = req.params;
  const { defaultTicketsManagerWidth } = req.body;

  const { companyId } = req.user;
  const user = await ToggleChangeWidthService({
    userId,
    defaultTicketsManagerWidth
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-user`, {
    action: "update",
    user
  });

  return res.status(200).json(user);
};
