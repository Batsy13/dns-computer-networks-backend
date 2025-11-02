import { Request, Response, NextFunction } from "express";
import { UserModel } from "../models/user.model.js";

export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
  if(!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized: No session found "});
  }

  try {
    const user = await UserModel.findById(req.session.userId);
    if (!user) {
      req.session.destroy((err) => {})
      return res.status(401).json({ message: "Unauthorized: User not found"});
    }

    req.user = user;
    next();
  } catch(error: any) {
    return res.status(500).json({ message: "Server error "});
  }
}