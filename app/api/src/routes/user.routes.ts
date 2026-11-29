import { Router } from 'express';
import { createUser, deleteUser, getAllUsers, getUserById, updateUser } from '../controllers/user.controller.js';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();

// User management is admin-only.
router.use(authenticate, requireAdmin);

router.post('/AddUser', createUser);
router.get('/AllUser', getAllUsers);
router.get('/GetUser/:id', getUserById);
router.put('/UpdateUser/:id', updateUser);
router.delete('/DeleteUser/:id', deleteUser);

export default router;
