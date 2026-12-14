"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Dumbbell,
  HeartPulse,
  LayoutDashboard,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { supabase } from "../../supabase";
import { useAdminService } from "../../services/admin";
import "./admin-dashboard.css";

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, path: "/admin-dashboard", title: "Platform overview", subtitle: "A live snapshot of everything happening on PhysioTrack." },
  { id: "patients", label: "Patients", icon: Users, path: "/admin-patients", title: "Patients", subtitle: "Registered patient accounts and their activity." },
  { id: "physios", label: "Physiotherapists", icon: Stethoscope, path: "/admin-physios", title: "Physiotherapists", subtitle: "Clinical team accounts on the platform." },
  { id: "appointments", label: "Appointments", icon: CalendarDays, path: "/admin-appointments", title: "Appointments", subtitle: "Review and update every appointment request." },
  { id: "exercises", label: "Exercise library", icon: Dumbbell, path: "/admin-exercises", title: "Exercise library", subtitle: "Exercises available to patients and physiotherapists." },
  { id: "logs", label: "Audit logs", icon: ClipboardList, path: "/admin-logs", title: "Audit logs", subtitle: "Administrative actions recorded on the platform." },
  { id: "admin-accounts", label: "Admin accounts", icon: ShieldCheck, path: "/admin-accounts", title: "Admin accounts", subtitle: "Create privileged accounts and correct existing account roles." },
];

const routeToPage = Object.fromEntries(sections.map((section) => [section.path, section.id]));

const date = (value?: string | Date) =>
  value ? new Date(value).toLocaleDateString() : "—";

const statusClass = (status?: string) =>
  (status || "pending").toLowerCase().replace(/\s+/g, "-");

export function AdminDashboard() {
  const { overview, users, logs, stats, isLoading, error, refresh, setUsers } =
    useAdminService();
  const location = useLocation();
  const page = routeToPage[location.pathname] || "overview";
  const current = sections.find((section) => section.id === page) || sections[0];

  const [notice, setNotice] = useState<{ text: string; kind: "ok" | "error" } | null>(null);
  const [busy, setBusy] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [appointmentFilter, setAppointmentFilter] = useState("all");
  const [exercises, setExercises] = useState<any[]>([]);

  const show = (text: string, kind: "ok" | "error" = "ok") =>
    setNotice({ text, kind });

  const loadExercises = async () => {
    const result = await supabase.from("exercises").select("*");
    if (!result.error && Array.isArray(result.data)) {
      setExercises(result.data.slice(0, 100));
    }
  };

  useEffect(() => {
    void loadExercises();
  }, []);

  const chartData = useMemo(
    () =>
      [
        ["Appointments", "appointments"],
        ["Sessions", "exercise_sessions"],
        ["Pain logs", "pain_logs"],
        ["Plans", "treatment_plans"],
        ["Exercises", "exercises"],
        ["Messages", "therapist_messages"],
      ].map(([label, key]) => ({ name: label, count: overview.counts?.[key] || 0 })),
    [overview.counts],
  );

  const statusData = useMemo(() => {
    const grouped: Record<string, number> = {};
    overview.appointments.forEach((item) => {
      const key = String(item.status || "pending");
      grouped[key] = (grouped[key] || 0) + 1;
    });
    return Object.entries(grouped).map(([name, count]) => ({ name, count }));
  }, [overview.appointments]);

  const filteredPatients = overview.patients.filter((patient) =>
    `${patient.full_name} ${patient.email}`
      .toLowerCase()
      .includes(patientSearch.toLowerCase()),
  );

  const filteredUsers = users.filter((user) =>
    `${user.full_name} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(userSearch.toLowerCase()),
  );

  const filteredAppointments = overview.appointments.filter((item) =>
    appointmentFilter === "all"
      ? true
      : String(item.status || "pending").toLowerCase() === appointmentFilter,
  );

  const run = async (key: string, action: () => Promise<void>) => {
    setNotice(null);
    setBusy(key);
    try {
      await action();
    } finally {
      setBusy("");
    }
  };

  const createAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const role = String(values.get("role") || "admin");
    void run("create", async () => {
      const result = await supabase.admin.createUser({
        full_name: String(values.get("full_name") || ""),
        email: String(values.get("email") || ""),
        password: String(values.get("password") || ""),
        role: role === "physiotherapist" ? "physiotherapist" : "admin",
      });
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show(`${result.data.full_name} (${role}) account created. They can sign in now.`);
      form.reset();
      await refresh();
    });
  };

  const correctRole = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const role = String(values.get("account_role") || "");
    if (!["patient", "physiotherapist", "admin"].includes(role)) {
      show("Select a valid account role.", "error");
      return;
    }
    void run("role", async () => {
      const result = await supabase.admin.updateUserRole({
        email: String(values.get("account_email") || ""),
        role: role as "patient" | "physiotherapist" | "admin",
      });
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show(`${result.data.full_name} is now ${role}. They must sign in again.`);
      form.reset();
      await refresh();
    });
  };

  const changeRole = (id: string, role: string) =>
    void run(`role-${id}`, async () => {
      const result = await supabase.admin.updateUser(id, { role });
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      setUsers((current) =>
        current.map((user) => (user.id === id ? { ...user, role } : user)),
      );
      show(`${result.data.full_name} updated to ${role}.`);
      await refresh();
    });

  const removeUser = (id: string, name: string) => {
    if (!window.confirm(`Delete the account for ${name}? This cannot be undone.`)) return;
    void run(`delete-${id}`, async () => {
      const result = await supabase.admin.deleteUser(id);
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show(`${name} was removed.`);
      await refresh();
    });
  };

  const setAppointment = (id: string, status: string) =>
    void run(`appointment-${id}`, async () => {
      const result = await supabase.admin.updateAppointmentStatus(id, { status });
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show(`Appointment marked ${status}.`);
      await refresh();
    });

  const removeAppointment = (id: string) => {
    if (!window.confirm("Delete this appointment request?")) return;
    void run(`appointment-delete-${id}`, async () => {
      const result = await supabase.from("appointments").delete().eq("id", id);
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show("Appointment deleted.");
      await refresh();
    });
  };

  const createExercise = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void run("exercise", async () => {
      const result = await supabase.from("exercises").insert({
        name: String(values.get("name") || ""),
        description: String(values.get("description") || ""),
        video_url: String(values.get("video_url") || ""),
        duration: Number(values.get("duration") || 0),
        level: String(values.get("level") || "Beginner"),
      });
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show("Exercise added to the library.");
      form.reset();
      await loadExercises();
      await refresh();
    });
  };

  const removeExercise = (id: string) => {
    if (!window.confirm("Remove this exercise from the library?")) return;
    void run(`exercise-${id}`, async () => {
      const result = await supabase.from("exercises").delete().eq("id", id);
      if (result.error) {
        show(result.error.message, "error");
        return;
      }
      show("Exercise removed.");
      await loadExercises();
      await refresh();
    });
  };

  return (
    <div className="ad-dash">
      <div className="ad-head">
        <div>
          <span className="ad-eyebrow">PLATFORM CONTROL CENTER</span>
          <h1>{current.title}</h1>
          <p>{current.subtitle}</p>
        </div>
        <button className="ad-btn ad-btn-light" type="button" onClick={() => void refresh()} disabled={isLoading}>
          <RefreshCw size={16} className={isLoading ? "ad-spin" : ""} /> Refresh
        </button>
      </div>

      {notice && (
        <div className={`ad-notice ${notice.kind}`} role="status">
          {notice.kind === "ok" ? <CheckCircle2 size={17} /> : <X size={17} />}
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={15} /></button>
        </div>
      )}
      {error && <div className="ad-notice error" role="alert"><X size={17} /><span>{error}</span></div>}

      <nav className="ad-tabs" aria-label="Dashboard sections">
        {sections.map(({ id, label, icon: Icon, path }) => (
          <NavLink
            key={id}
            to={path}
            end
            className={({ isActive }) => `ad-tab${isActive || page === id ? " active" : ""}`}
          >
            <Icon size={16} /> {label}
          </NavLink>
        ))}
      </nav>

      {page === "overview" && <section className="ad-section" id="overview">
        <div className="ad-section-head">
          <div><h2>Platform overview</h2><p>A live snapshot of everything happening on PhysioTrack.</p></div>
        </div>
        <div className="ad-stat-grid">
          {[
            ["Patients", stats.totalPatients, Users, "teal"],
            ["Physiotherapists", stats.totalTherapists, Stethoscope, "indigo"],
            ["Administrators", stats.totalAdmins, ShieldCheck, "violet"],
            ["Appointments", stats.totalAppointments, CalendarDays, "green"],
            ["Pending requests", stats.pendingAppointments, Clock, "amber"],
            ["Exercise sessions", overview.counts?.exercise_sessions || 0, Activity, "pink"],
            ["Pain logs", overview.counts?.pain_logs || 0, HeartPulse, "blue"],
            ["Treatment plans", overview.counts?.treatment_plans || 0, ClipboardList, "cyan"],
          ].map(([label, value, Icon, color]) => (
            <article className={`ad-stat ${color}`} key={String(label)}>
              <span className="ad-stat-icon"><Icon size={19} /></span>
              <strong>{isLoading ? "…" : value}</strong>
              <span className="ad-stat-label">{label}</span>
            </article>
          ))}
        </div>

        <div className="ad-two-col">
          <article className="ad-panel">
            <h3>Record activity</h3>
            <div className="ad-chart">
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#7b869d" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#7b869d" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#f7f8fb" }} />
                  <Bar dataKey="count" fill="#16b8a6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
          <article className="ad-panel">
            <h3>Appointment status</h3>
            {statusData.length === 0 ? (
              <p className="ad-empty">No appointments recorded yet.</p>
            ) : (
              <div className="ad-status-list">
                {statusData.map((item) => (
                  <div className="ad-status-row" key={item.name}>
                    <span className={`ad-status ${statusClass(item.name)}`}>{item.name}</span>
                    <div className="ad-status-track">
                      <span style={{ width: `${Math.round((item.count / Math.max(stats.totalAppointments, 1)) * 100)}%` }} />
                    </div>
                    <b>{item.count}</b>
                  </div>
                ))}
              </div>
            )}
            <div className="ad-mini-head">Recent activity</div>
            <div className="ad-activity">
              {overview.recentActivity.length === 0 ? (
                <p className="ad-empty">Nothing yet.</p>
              ) : (
                overview.recentActivity.map((item) => (
                  <div className="ad-activity-row" key={item.id}>
                    <span className="ad-activity-dot" />
                    <div>
                      <strong>{String(item.record_type || "record").replaceAll("_", " ")}</strong>
                      <small>{item.actor?.full_name || "System"} · {date(item.created_at)}</small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>
        </div>
      </section>}

      {page === "patients" && <section className="ad-section" id="patients">
        <div className="ad-section-head">
          <div><h2>Patients <span className="ad-count">{stats.totalPatients}</span></h2><p>Registered patient accounts and their activity.</p></div>
          <label className="ad-search"><Search size={15} /><input value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} placeholder="Search patients" /></label>
        </div>
        <div className="ad-panel ad-table-wrap">
          {isLoading ? <p className="ad-empty">Loading patients…</p> : filteredPatients.length === 0 ? (
            <p className="ad-empty">No patients found.</p>
          ) : (
            <table className="ad-table">
              <thead><tr><th>Patient</th><th>Email</th><th>Joined</th><th>Role</th><th>Action</th></tr></thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient.id}>
                    <td><strong>{patient.full_name}</strong></td>
                    <td>{patient.email}</td>
                    <td>{date(patient.created_at)}</td>
                    <td><span className="ad-badge patient">patient</span></td>
                    <td className="ad-row-actions">
                      <button type="button" disabled={busy === `role-${patient.id}`} onClick={() => changeRole(patient.id, "physiotherapist")}>Make physio</button>
                      <button type="button" disabled={busy === `role-${patient.id}`} onClick={() => changeRole(patient.id, "admin")}>Make admin</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>}

      {page === "physios" && <section className="ad-section" id="physios">
        <div className="ad-section-head">
          <div><h2>Physiotherapists <span className="ad-count">{stats.totalTherapists}</span></h2><p>Clinical team accounts on the platform.</p></div>
          <NavLink className="ad-btn" to="/admin-accounts">Add physiotherapist</NavLink>
        </div>
        <div className="ad-panel ad-table-wrap">
          {isLoading ? <p className="ad-empty">Loading physiotherapists…</p> : overview.therapists.length === 0 ? (
            <p className="ad-empty">No physiotherapist accounts yet.</p>
          ) : (
            <table className="ad-table">
              <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th><th>Action</th></tr></thead>
              <tbody>
                {overview.therapists.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.full_name}</strong></td>
                    <td>{item.email}</td>
                    <td>{date(item.created_at)}</td>
                    <td><span className="ad-badge physiotherapist">physiotherapist</span></td>
                    <td className="ad-row-actions">
                      <button type="button" disabled={busy === `role-${item.id}`} onClick={() => changeRole(item.id, "patient")}>Make patient</button>
                      <button type="button" disabled={busy === `role-${item.id}`} onClick={() => changeRole(item.id, "admin")}>Make admin</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>}

      {page === "appointments" && <section className="ad-section" id="appointments">
        <div className="ad-section-head">
          <div><h2>Appointments <span className="ad-count">{stats.totalAppointments}</span></h2><p>Review and update every appointment request.</p></div>
          <div className="ad-filters">
            {["all", "pending", "confirmed", "completed", "cancelled"].map((value) => (
              <button key={value} type="button" className={`ad-chip${appointmentFilter === value ? " active" : ""}`} onClick={() => setAppointmentFilter(value)}>
                {value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="ad-panel ad-table-wrap">
          {isLoading ? <p className="ad-empty">Loading appointments…</p> : filteredAppointments.length === 0 ? (
            <p className="ad-empty">No appointments match this filter.</p>
          ) : (
            <table className="ad-table">
              <thead><tr><th>Patient</th><th>Date &amp; time</th><th>Service</th><th>Doctor</th><th>Contact</th><th>Status</th><th>Notes</th><th /></tr></thead>
              <tbody>
                {filteredAppointments.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.patient?.full_name || item.patient || item.name || "Unknown"}</strong><small>{item.patient?.email || item.email || "—"}</small></td>
                    <td>{date(item.date)}<small>{item.time || "—"}</small></td>
                    <td>{item.service || item.type || "—"}</td>
                    <td>{item.doctor || "—"}</td>
                    <td>{item.phone || "—"}</td>
                    <td>
                      <select
                        className={`ad-select ${statusClass(item.status)}`}
                        value={String(item.status || "pending")}
                        disabled={busy === `appointment-${item.id}`}
                        onChange={(e) => setAppointment(item.id, e.target.value)}
                      >
                        {["pending", "confirmed", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </td>
                    <td className="ad-notes">{item.notes || "—"}</td>
                    <td>
                      <button className="ad-icon-btn" type="button" title="Delete appointment" disabled={busy === `appointment-delete-${item.id}`} onClick={() => removeAppointment(item.id)}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>}

      {page === "exercises" && <section className="ad-section" id="exercises">
        <div className="ad-section-head">
          <div><h2>Exercise library <span className="ad-count">{exercises.length}</span></h2><p>Exercises available to patients and physiotherapists.</p></div>
        </div>
        <div className="ad-two-col">
          <form className="ad-panel ad-form" onSubmit={createExercise}>
            <h3>Add an exercise</h3>
            <label>Name<input className="ad-input" name="name" required placeholder="e.g. Heel slides" /></label>
            <label>Description<textarea className="ad-input" name="description" rows={3} required placeholder="Short guidance for the patient" /></label>
            <label>Video URL<input className="ad-input" name="video_url" placeholder="https://…" /></label>
            <div className="ad-form-row">
              <label>Duration (min)<input className="ad-input" type="number" min="0" name="duration" defaultValue={8} /></label>
              <label>Level<select className="ad-input" name="level"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            </div>
            <button className="ad-btn" type="submit" disabled={busy === "exercise"}>{busy === "exercise" ? "Adding…" : "Add exercise"}</button>
          </form>
          <div className="ad-panel ad-table-wrap">
            {exercises.length === 0 ? <p className="ad-empty">No exercises added yet.</p> : (
              <table className="ad-table">
                <thead><tr><th>Exercise</th><th>Level</th><th>Min</th><th /></tr></thead>
                <tbody>
                  {exercises.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.name || "Untitled"}</strong><small>{item.description || "—"}</small></td>
                      <td><span className="ad-badge physio">{item.level || "Beginner"}</span></td>
                      <td>{item.duration ?? "—"}</td>
                      <td><button className="ad-icon-btn" type="button" title="Remove exercise" disabled={busy === `exercise-${item.id}`} onClick={() => removeExercise(item.id)}><Trash2 size={15} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>}

      {page === "logs" && <section className="ad-section" id="logs">
        <div className="ad-section-head">
          <div><h2>Audit logs</h2><p>Administrative actions recorded on the platform.</p></div>
        </div>
        <div className="ad-panel ad-table-wrap">
          {logs.length === 0 ? <p className="ad-empty">No audit events recorded yet.</p> : (
            <table className="ad-table">
              <thead><tr><th>Action</th><th>Details</th><th>Performed by</th><th>When</th></tr></thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td><span className="ad-badge admin">{String(log.action || "action").replaceAll("_", " ")}</span></td>
                    <td className="ad-notes">{log.details ? JSON.stringify(log.details) : "—"}</td>
                    <td>{log.actor?.full_name || "System"}</td>
                    <td>{date(log.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>}

      {page === "admin-accounts" && <section className="ad-section" id="admin-accounts">
        <div className="ad-section-head">
          <div><h2>Admin accounts</h2><p>Create privileged accounts and correct existing account roles.</p></div>
        </div>
        <div className="ad-two-col">
          <form className="ad-panel ad-form" onSubmit={createAccount}>
            <h3>Create an account</h3>
            <p className="ad-form-hint">Admins can create administrator and physiotherapist accounts. Patients register themselves.</p>
            <label>Full name<input className="ad-input" name="full_name" required placeholder="Full name" /></label>
            <label>Email<input className="ad-input" name="email" type="email" required placeholder="name@example.com" /></label>
            <label>Password<input className="ad-input" name="password" type="password" minLength={12} required placeholder="At least 12 characters" /></label>
            <label>Role<select className="ad-input" name="role"><option value="admin">Administrator</option><option value="physiotherapist">Physiotherapist</option></select></label>
            <button className="ad-btn" type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create account"}</button>
          </form>
          <div>
            <form className="ad-panel ad-form" onSubmit={correctRole}>
              <h3>Correct an account role</h3>
              <label>Account email<input className="ad-input" name="account_email" type="email" required placeholder="name@example.com" /></label>
              <label>Correct role<select className="ad-input" name="account_role" defaultValue="patient"><option value="patient">Patient</option><option value="physiotherapist">Physiotherapist</option><option value="admin">Administrator</option></select></label>
              <button className="ad-btn ad-btn-light" type="submit" disabled={busy === "role"}>{busy === "role" ? "Updating…" : "Update role"}</button>
            </form>
            <div className="ad-panel ad-user-list">
              <div className="ad-mini-head">All accounts <span className="ad-count">{users.length}</span></div>
              <label className="ad-search"><Search size={15} /><input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search accounts" /></label>
              <div className="ad-user-rows">
                {filteredUsers.length === 0 ? <p className="ad-empty">No accounts found.</p> : filteredUsers.map((user) => (
                  <div className="ad-user-row" key={user.id}>
                    <div><strong>{user.full_name}</strong><small>{user.email}</small></div>
                    <select
                      className={`ad-select ${user.role}`}
                      value={user.role}
                      disabled={busy === `role-${user.id}`}
                      onChange={(e) => changeRole(user.id, e.target.value)}
                    >
                      {["patient", "physiotherapist", "admin"].map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                    <button className="ad-icon-btn" type="button" title="Delete account" disabled={busy === `delete-${user.id}`} onClick={() => removeUser(user.id, user.full_name)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>}
    </div>
  );
}
