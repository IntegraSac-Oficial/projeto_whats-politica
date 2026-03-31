import { Request, Response } from "express";
import AppError from "../errors/AppError";

/**
 * GET /embed/chat
 * Serves the frontend in embed mode (without navbar/sidebar).
 * Authenticates via JWT query param using embedAuth middleware.
 * Validates: Requirement 8.1
 */
export const chat = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  const token = req.query.token as string | undefined;
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    throw new AppError("FRONTEND_URL não configurada", 500);
  }

  // Redirect to the frontend embed route, passing the token along
  const redirectUrl = `${frontendUrl}/embed/chat?token=${encodeURIComponent(token || "")}`;
  return res.redirect(redirectUrl);
};
