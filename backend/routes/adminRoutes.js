import { Router } from "express";
import {
  createAdminAccount,
  deleteUser,
  getAdminOverview,
  listAuditLogs,
  listUsers,
  updateAppointmentStatus,
  updateUser,
  updateUserRole,
} from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/overview", getAdminOverview);
router.get("/users", listUsers);
router.post("/users", createAdminAccount);
router.patch("/users/role", updateUserRole);
router.patch("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);
router.patch("/appointments/:id", updateAppointmentStatus);
router.get("/logs", listAuditLogs);

export default router;
