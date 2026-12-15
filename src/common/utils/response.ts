import { type Response } from "express";

export const sendSuccess = (res: Response, status = 200, message = "OK", data: any = null) => {
  res.status(status).json({ success: true, data, message });
};

export const sendError = (res: Response, status = 500, message = "Internal Server Error") => {
  res.status(status).json({ success: false, message });
};
