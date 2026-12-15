import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../errors/http-errors.js";
import { sendError } from "../utils/response.js";

export const errorMiddleware: ErrorRequestHandler = (
  err,
  _req,
  res,
  _next,
): void => {
  // Zod validation errors
  if (err instanceof ZodError) {
    sendError(res, 400, err.issues[0]?.message ?? "Validation failed");
    return;
  }

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      sendError(res, 409, "A record with this value already exists");
      return;
    }
    if (err.code === "P2025") {
      sendError(res, 404, "Record not found");
      return;
    }
  }

  // Operational / known app errors
  if (err instanceof AppError) {
    const message = err.status < 500 ? err.message : "Internal Server Error";
    if (err.status >= 500 && process.env.NODE_ENV === "development") {
      console.error("Unhandled AppError:", err);
    }
    sendError(res, err.status, message);
    return;
  }

  // Unknown errors — log in dev only
  if (process.env.NODE_ENV === "development") {
    console.error("Unhandled error:", err);
  }

  sendError(res, 500, "Internal Server Error");
};
