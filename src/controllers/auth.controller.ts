import { Request, Response } from 'express';
import { IUser, UserModel } from '../models/user.model.js';
import os from 'os';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export const login = async (req: Request, res: Response) => {
  if (!req.body) {
    return res.status(400).json({ message: 'Request body is missing' });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await UserModel.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    req.session.userId = user.id;
    req.session.loginTime = new Date();

    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(200).json({ message: 'Login successful', user: userResponse });
  } catch (error: any) {
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const register = async (req: Request, res: Response) => {
  if (!req.body) {
    return res.status(400).json({ message: 'Request body is missing' });
  }

  console.log(req.body)
  const { email, name, password } = req.body;

  if (!email || !name || !password) {
    return res.status(400).json({ message: 'Email, name and password are required' });
  }

  try {
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already exists' });
    }

    const user = new UserModel({ email, name, password });
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;

    return res.status(201).json({ message: 'User created', user: userResponse });
  } catch (error: any) {
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getProfile = (req: Request, res: Response) => {
  if (!req.user || !req.session.loginTime) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  res.status(200).json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
    session: {
      sessionId: req.session.id,
      loginTime: req.session.loginTime,
    },
    serverHostname: os.hostname(),
  });
};

export const logout = (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Could not log out, please try again' });
    }
    res.clearCookie('connect.sid');
    return res.status(200).json({ message: 'Logout successful' });
  });
};