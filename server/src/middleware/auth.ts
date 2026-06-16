import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// We attach the logged-in user's id to the request so later handlers can use it.
export interface AuthRequest extends Request {
  userId?: number;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  // Expect a header like:  Authorization: Bearer <token>
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  const token = header.split(" ")[1];
  const secret = process.env.JWT_SECRET || "dev_secret";

  try {
    const payload = jwt.verify(token, secret) as { userId: number };
    req.userId = payload.userId;
    next(); // token is valid — continue to the actual route handler
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
