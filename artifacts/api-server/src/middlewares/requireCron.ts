import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Vercel Cron sends CRON_SECRET with each call. Without the setting, nobody gets in.
export function requireCron(req: Request, res: Response, next: NextFunction): void {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(req.headers.authorization ?? ""), digest(`Bearer ${secret}`))) {
    res.status(401).json({ error: "unauthorised" });
    return;
  }
  next();
}
