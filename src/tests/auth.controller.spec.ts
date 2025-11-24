import { describe, it, expect, beforeEach, afterEach, jest, beforeAll } from '@jest/globals';
import { Request, Response } from 'express';

const mockUserModel: any = jest.fn();
mockUserModel.findOne = jest.fn();
mockUserModel.create = jest.fn();
mockUserModel.save = jest.fn();

jest.unstable_mockModule('../models/user.model.js', () => ({
  __esModule: true,
  UserModel: mockUserModel,
}));

let authController: any;
let UserModel: any;

describe('Auth Controller', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeAll(async () => {
    const authModule = await import('../controllers/auth.controller.js');
    authController = authModule;
    const userModule = await import('../models/user.model.js');
    UserModel = userModule.UserModel;
  });

  beforeEach(() => {
    req = {
      body: {},
      session: {
        destroy: jest.fn(),
        id: 'sess_123',
        loginTime: new Date()
      } as any
    };
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    res = {
      status: statusMock as any,
      clearCookie: jest.fn() as any,
      json: jsonMock as any
    };
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return 400 if body is missing', async () => {
      req.body = null;
      await authController.login(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Request body is missing' });
    });

    it('should return 400 if email or password missing', async () => {
      req.body = { email: 'test@test.com' };
      await authController.login(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 401 if user not found', async () => {
      req.body = { email: 'test@test.com', password: '123' };
      (UserModel.findOne as jest.Mock).mockReturnValue({
        select: jest.fn<any>().mockResolvedValue(null)
      });

      await authController.login(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({ message: 'Invalid credentials' });
    });

    it('should return 401 if password does not match', async () => {
      req.body = { email: 'test@test.com', password: '123' };
      const mockUser = {
        comparePassword: jest.fn<any>().mockResolvedValue(false)
      };
      (UserModel.findOne as jest.Mock).mockReturnValue({
        select: jest.fn<any>().mockResolvedValue(mockUser)
      });

      await authController.login(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should login successfully', async () => {
      req.body = { email: 'test@test.com', password: '123' };
      const mockUser = {
        id: 'user_123',
        comparePassword: jest.fn<any>().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ email: 'test@test.com' })
      };
      (UserModel.findOne as jest.Mock).mockReturnValue({
        select: jest.fn<any>().mockResolvedValue(mockUser)
      });

      await authController.login(req as Request, res as Response);

      expect(req.session!.userId).toBe('user_123');
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ message: 'Login successful' }));
    });
  });

  describe('register', () => {
    it('should return 400 if fields missing', async () => {
      req.body = { email: 'test@test.com' };
      await authController.register(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(400);
    });

    it('should return 409 if email exists', async () => {
      req.body = { email: 'test@test.com', name: 'Test', password: '123' };
      (UserModel.findOne as jest.Mock<any>).mockResolvedValue({ _id: 'existing' });

      await authController.register(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(409);
    });

    it('should create user successfully', async () => {
      req.body = { email: 'new@test.com', name: 'Test', password: '123' };
      (UserModel.findOne as jest.Mock<any>).mockResolvedValue(null);

      const saveMock = jest.fn();
      const toObjectMock = jest.fn().mockReturnValue({ email: 'new@test.com' });

      (UserModel as unknown as jest.Mock).mockImplementation(() => ({
        save: saveMock,
        toObject: toObjectMock
      }));

      await authController.register(req as Request, res as Response);

      expect(saveMock).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(201);
    });
  });

  describe('getProfile', () => {
    it('should return 401 if not authenticated', () => {
      req.user = undefined;
      authController.getProfile(req as Request, res as Response);
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return profile if authenticated', () => {
      req.user = { id: '123', name: 'Test', email: 'test@test.com' } as any;
      req.session!.loginTime = new Date();

      authController.getProfile(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        user: expect.objectContaining({ id: '123' })
      }));
    });
  });

  describe('logout', () => {
    it('should logout successfully', () => {
      (req.session!.destroy as jest.Mock).mockImplementation((cb: any) => cb(null));

      authController.logout(req as Request, res as Response);

      expect(res.clearCookie).toHaveBeenCalledWith('connect.sid');
      expect(statusMock).toHaveBeenCalledWith(200);
    });

    it('should handle logout error', () => {
      (req.session!.destroy as jest.Mock).mockImplementation((cb: any) => cb(new Error('Error')));

      authController.logout(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
    });
  });
});