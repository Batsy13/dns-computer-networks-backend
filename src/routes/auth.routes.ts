import { Router } from "express";
import { getProfile, login, logout, register } from "../controllers/auth.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = Router();

router.post('/login', login);
router.post('/register', register);
router.post('/logout', isAuthenticated, logout);
router.get('/me', isAuthenticated, getProfile);

export default router;