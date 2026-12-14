import mongoose from "mongoose";
import Record from "../model/Record.js";
import User from "../model/User.js";
import { hashPassword } from "./authController.js";

const ROLES = ["patient", "physiotherapist", "admin"];
const COLLECTIONS = [
  "appointments",
  "exercises",
  "exercise_sessions",
  "pain_logs",
  "treatment_plans",
  "therapist_patient_assignments",
  "therapist_messages",
  "audit_logs",
];

const publicUser = (user) => ({
  id: String(user._id),
  full_name: user.full_name,
  email: user.email,
  role: user.role,
  created_at: user.createdAt,
});

const audit = async (req, action, details = {}) => {
  try {
    await Record.create({
      record_type: "audit_logs",
      created_by: req.user._id,
      action,
      details,
      created_at: new Date(),
    });
  } catch (error) {
    console.error("Unable to write audit log:", error.message);
  }
};

export const createAdminAccount = async (req, res, next) => {
  try {
    const { email, password, full_name, role = "admin" } = req.body;
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: "A valid email is required" });
    }
    if (typeof password !== "string" || password.length < 12) {
      return res.status(400).json({ success: false, message: "Password must contain at least 12 characters" });
    }
    if (typeof full_name !== "string" || !full_name.trim()) {
      return res.status(400).json({ success: false, message: "Full name is required" });
    }
    if (!["admin", "physiotherapist"].includes(role)) {
      return res.status(400).json({ success: false, message: "Admins can only create admin or physiotherapist accounts" });
    }

    const user = await User.create({
      email: email.trim().toLowerCase(),
      full_name: full_name.trim(),
      role,
      passwordHash: await hashPassword(password),
    });

    await audit(req, "user_created", { email: user.email, role: user.role });
    res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Email is already registered" });
    }
    next(error);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    const query = {};
    if (ROLES.includes(req.query.role)) query.role = req.query.role;
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const term = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { full_name: { $regex: term, $options: "i" } },
        { email: { $regex: term, $options: "i" } },
      ];
    }
    const users = await User.find(query)
      .select("full_name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    res.json({ success: true, data: users.map(publicUser) });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid account id" });
    }
    const { role, full_name } = req.body;
    if (role !== undefined && !ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid account role" });
    }
    if (full_name !== undefined && (typeof full_name !== "string" || !full_name.trim())) {
      return res.status(400).json({ success: false, message: "A valid full name is required" });
    }
    if (Object.keys(req.body).some((key) => !["role", "full_name"].includes(key))) {
      return res.status(400).json({ success: false, message: "Only role and full name can be updated" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found" });

    if (String(user._id) === String(req.user._id) && role && role !== user.role) {
      return res.status(403).json({ success: false, message: "You cannot change your own role" });
    }
    if (user.role === "admin" && role && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(409).json({
          success: false,
          message: "Create or promote another administrator before changing the last admin account",
        });
      }
    }

    const previous = { role: user.role, full_name: user.full_name };
    if (role) user.role = role;
    if (full_name !== undefined) user.full_name = full_name.trim();
    await user.save();

    await audit(req, "user_updated", { email: user.email, from: previous, to: { role: user.role, full_name: user.full_name } });
    res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid account id" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Account not found" });
    if (String(user._id) === String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You cannot delete your own account" });
    }
    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(409).json({ success: false, message: "The last administrator account cannot be deleted" });
      }
    }

    await User.deleteOne({ _id: user._id });
    await audit(req, "user_deleted", { email: user.email, role: user.role });
    res.json({ success: true, data: { id: String(user._id) } });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { email, role } = req.body;
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ success: false, message: "An account email is required" });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid account role" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: "No account was found for that email" });
    if (String(user._id) === String(req.user._id) && role !== user.role) {
      return res.status(403).json({ success: false, message: "You cannot change your own role" });
    }
    if (user.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(409).json({
          success: false,
          message: "Create or promote another administrator before changing the last admin account",
        });
      }
    }

    const previousRole = user.role;
    user.role = role;
    await user.save();
    await audit(req, "role_changed", { email: user.email, from: previousRole, to: role });
    res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const updateAppointmentStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment id" });
    }
    const allowed = ["pending", "confirmed", "completed", "cancelled"];
    const { status, notes } = req.body;
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: "Choose a valid appointment status" });
    }
    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({ success: false, message: "Notes must be text" });
    }

    const changes = { status };
    if (notes !== undefined) changes.notes = notes;
    const appointment = await Record.findOneAndUpdate(
      { _id: req.params.id, record_type: "appointments" },
      { $set: changes },
      { new: true, runValidators: true },
    ).lean();
    if (!appointment) return res.status(404).json({ success: false, message: "Appointment not found" });

    await audit(req, "appointment_updated", { id: String(appointment._id), status });
    res.json({
      success: true,
      data: { ...appointment, id: String(appointment._id), _id: undefined },
    });
  } catch (error) {
    next(error);
  }
};

export const listAuditLogs = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 300);
    const logs = await Record.find({ record_type: "audit_logs" })
      .sort({ created_at: -1 })
      .limit(limit)
      .lean();
    const actorIds = [...new Set(logs.map((log) => String(log.created_by)).filter(Boolean))];
    const actors = await User.find({ _id: { $in: actorIds } }).select("full_name email role").lean();
    const actorsById = new Map(actors.map((actor) => [String(actor._id), actor]));

    res.json({
      success: true,
      data: logs.map(({ _id, record_type, __v, created_by, ...log }) => ({
        ...log,
        id: String(_id),
        actor: actorsById.get(String(created_by)) || null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminOverview = async (req, res, next) => {
  try {
    const [patients, therapists, admins, appointmentRecords, groupedCounts] = await Promise.all([
      User.find({ role: "patient" }).select("full_name email createdAt").sort({ createdAt: -1 }).lean(),
      User.find({ role: "physiotherapist" }).select("full_name email createdAt").sort({ createdAt: -1 }).lean(),
      User.find({ role: "admin" }).select("full_name email createdAt").sort({ createdAt: -1 }).lean(),
      Record.find({ record_type: "appointments" }).sort({ date: 1, created_at: -1 }).lean(),
      Record.aggregate([{ $group: { _id: "$record_type", count: { $sum: 1 } } }]),
    ]);

    // A few legacy records may still carry non-Mongo (for example Supabase
    // UUID) patient ids. Do not pass those values to an ObjectId query: that
    // causes Mongoose to throw a CastError and turns the dashboard into a 500.
    const patientIds = [
      ...new Set(
        appointmentRecords
          .map((item) => item.patient_id)
          .filter((id) => typeof id === "string" && mongoose.isValidObjectId(id)),
      ),
    ];
    const appointmentPatients = await User.find({ _id: { $in: patientIds }, role: "patient" })
      .select("full_name email")
      .lean();
    const patientsById = new Map(appointmentPatients.map((patient) => [String(patient._id), patient]));

    const recentRecords = await Record.find({ record_type: { $nin: ["audit_logs"] } })
      .sort({ created_at: -1 })
      .limit(8)
      .lean();
    const actorIds = [...new Set(recentRecords.map((item) => String(item.created_by)).filter(Boolean))];
    const actors = await User.find({ _id: { $in: actorIds } }).select("full_name email role").lean();
    const actorsById = new Map(actors.map((actor) => [String(actor._id), actor]));

    const counts = Object.fromEntries(COLLECTIONS.map((name) => [name, 0]));
    for (const entry of groupedCounts) counts[entry._id] = entry.count;

    const serializePatient = (patient) => ({
      id: String(patient._id),
      full_name: patient.full_name,
      email: patient.email,
      created_at: patient.createdAt,
    });

    res.json({
      success: true,
      data: {
        patients: patients.map(serializePatient),
        therapists: therapists.map(serializePatient),
        admins: admins.map(serializePatient),
        totalTherapists: therapists.length,
        counts,
        pendingAppointments: appointmentRecords.filter((item) => !item.status || item.status === "pending").length,
        appointments: appointmentRecords.map(({ _id, record_type, created_by, __v, ...appointment }) => {
          const patient = patientsById.get(String(appointment.patient_id));
          return {
            ...appointment,
            id: String(_id),
            patient: patient ? { full_name: patient.full_name, email: patient.email } : null,
          };
        }),
        recentActivity: recentRecords.map(({ _id, record_type, created_by, __v, ...item }) => ({
          ...item,
          id: String(_id),
          record_type,
          actor: actorsById.get(String(created_by)) || null,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};
