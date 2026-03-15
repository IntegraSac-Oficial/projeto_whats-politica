import express from "express";
import isAuth from "../middleware/isAuth";

import * as TicketController from "../controllers/TicketController";

const ticketRoutes = express.Router();

ticketRoutes.get("/tickets", isAuth, TicketController.index);

ticketRoutes.get("/tickets/count", isAuth, TicketController.countByStatus);

ticketRoutes.get(
  "/tickets/contact/:contactId",
  isAuth,
  TicketController.findByContactId
);

ticketRoutes.get("/tickets/:ticketId", isAuth, TicketController.show);

ticketRoutes.get("/tickets-log/:ticketId", isAuth, TicketController.showLog);

ticketRoutes.get("/ticket/kanban", isAuth, TicketController.kanban);

ticketRoutes.get("/ticketreport/reports", isAuth, TicketController.report);

ticketRoutes.get("/tickets/u/:uuid", isAuth, TicketController.showFromUUID);

ticketRoutes.post("/tickets", isAuth, TicketController.store);

ticketRoutes.put("/tickets/:ticketId", isAuth, TicketController.update);

ticketRoutes.delete("/tickets/:ticketId", isAuth, TicketController.remove);

ticketRoutes.post("/tickets/closeAll", isAuth, TicketController.closeAll);

// Disparar fluxo para um ticket em atendimento
ticketRoutes.post("/tickets/:ticketId/dispatch-flow", isAuth, TicketController.dispatchFlow);

// Pinned tickets
ticketRoutes.get("/pinned-tickets", isAuth, TicketController.listPinned);
ticketRoutes.post("/pinned-tickets/:ticketId", isAuth, TicketController.pinTicket);
ticketRoutes.delete("/pinned-tickets/:ticketId", isAuth, TicketController.unpinTicket);

export default ticketRoutes;
