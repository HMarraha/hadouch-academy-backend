import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { sendError } from "../utils/response.js";

export const validateBody = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return sendError(res, 400, result.error.issues[0]?.message);
    }
    req.body = result.data;
    next();
  };
};
