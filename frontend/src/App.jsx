import { useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  Activity,
  Bell,
  Calendar,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Dumbbell,
  Ellipsis,
  FileChartColumn,
  FileText,
  Clipboard,
  Flame,
  HeartPulse,
  Home,
  Menu,
  Pause,
  Play,
  Search,
  Settings,
  TrendingUp,
  Phone,
  MapPin,
  Star,
  ArrowUp,
  Send,
  ArrowRight,
  Quote,
  Stethoscope,
  MessageCircle,
  Mail,
  LayoutDashboard,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import "./App.css";
import "./components/PhysioSidebar.css";
import "./pages/landing/landing-sections.css";
import { supabase } from "./supabase";
import { AdminDashboard } from "./pages/admin/Dashboard";
import { AdminSetupPage } from "./pages/auth/AdminSetup";

// First-run content keeps the portal helpful while a new account has no
// saved records. Saved account data replaces these examples automatically.
const initial = [
  { id: "demo-heel-slides", name: "Heel slides", note: "Gently improve knee bend while keeping your heel supported.", mins: 8, reps: "2 sets × 10 reps", level: "Beginner", c: "mint", done: true },
  { id: "demo-leg-raise", name: "Straight leg raises", note: "Build controlled strength through your thigh and hip.", mins: 10, reps: "3 sets × 8 reps", level: "Beginner", c: "blue", done: false },
  { id: "demo-bridge", name: "Glute bridge", note: "A steady, low-impact exercise for hip and core support.", mins: 12, reps: "2 sets × 12 reps", level: "Intermediate", c: "violet", done: false },
  { id: "demo-stretch", name: "Hamstring stretch", note: "Ease into a comfortable stretch—never force the range.", mins: 6, reps: "3 × 30 seconds", level: "Beginner", c: "orange", done: false },
];
const week = [{ d: "Mon", value: 60 }, { d: "Tue", value: 82 }, { d: "Wed", value: 72 }, { d: "Thu", value: 90 }, { d: "Fri", value: 78 }, { d: "Sat", value: 88 }, { d: "Sun", value: 70 }];
const pain = [{ d: "Mon", value: 5 }, { d: "Tue", value: 4 }, { d: "Wed", value: 4 }, { d: "Thu", value: 3 }, { d: "Fri", value: 3 }, { d: "Sat", value: 2 }, { d: "Sun", value: 2 }];
const starterJournal = [
  { id: "demo-journal-1", area: "Right knee", pain: 3, note: "Felt comfortable after the morning routine.", date: "Today" },
  { id: "demo-journal-2", area: "Right knee", pain: 4, note: "A little stiff after sitting for a long time.", date: "Yesterday" },
];
const starterAppointments = [{ id: "demo-appointment-1", service: "Progress check-in", date: "2026-12-17", time: "10:30", doctor: "Dr. Olivia Parker", status: "confirmed" }];
const get = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || d;
  } catch {
    return d;
  }
};
function App() {
  const [ex, setEx] = useState(initial);
  const [journal, setJournal] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [toast, setToast] = useState("");
  const [loggedIn, setLoggedIn] = useState(
    false,
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [dataOwner, setDataOwner] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem("pt-auth");
    localStorage.removeItem("pt-user");
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error("Unable to restore login session:", error.message);
      setLoggedIn(Boolean(data.session));
      setCurrentUser(data.session?.user || null);
      setAuthLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    let cancelled = false;
    const appointmentRequest =
      currentUser.user_metadata?.role === "patient"
        ? supabase.from("appointments").select("*").order("date", { ascending: true })
        : Promise.resolve({ data: [], error: null });
    Promise.all([
      supabase.from("exercises").select("*").order("created_at", { ascending: true }),
      supabase.from("pain_logs").select("*").order("created_at", { ascending: false }),
      appointmentRequest,
    ]).then(([exerciseResult, painResult, appointmentResult]) => {
      if (cancelled) return;
      if (exerciseResult.error) {
        console.error("Unable to load exercises:", exerciseResult.error.message);
        setEx(initial);
      } else {
        const savedExercises = (exerciseResult.data || []).map((exercise) => ({
          ...exercise,
          done: Boolean(exercise.completed ?? exercise.done),
        }));
        setEx(savedExercises.length ? savedExercises : initial);
      }
      if (painResult.error) {
        console.error("Unable to load pain history:", painResult.error.message);
        setJournal(starterJournal);
      } else {
        const savedJournal = (painResult.data || []).map((entry) => ({
          ...entry,
          date: entry.created_at
            ? new Date(entry.created_at).toISOString().slice(0, 10)
            : "",
        }));
        setJournal(savedJournal.length ? savedJournal : starterJournal);
      }
      if (appointmentResult.error) {
        console.error("Unable to load appointments:", appointmentResult.error.message);
        setAppointments(starterAppointments);
      } else {
        setAppointments(appointmentResult.data?.length ? appointmentResult.data : starterAppointments);
      }
      setDataOwner(currentUser.id);
    });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);
  const notify = (x) => {
    setToast(x);
    setTimeout(() => setToast(""), 2500);
  };
  const toggle = async (id) => {
    const exercise = ex.find((item) => item.id === id);
    if (!exercise) return;
    const completed = !exercise.done;
    if (String(id).startsWith("demo-")) {
      setEx((items) => items.map((item) => item.id === id ? { ...item, done: completed } : item));
      notify(completed ? "Exercise marked complete" : "Exercise moved back to your plan");
      return;
    }
    const { error } = await supabase
      .from("exercises")
      .update({ completed })
      .eq("id", id);
    if (error) return notify(error.message);
    setEx((a) => a.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
    notify("Exercise progress updated");
  };
  const data = { ex, journal, appointments, setJournal, toggle, notify };
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingV2 page="home" currentUser={currentUser} />} />
        <Route path="/about" element={<LandingV2 page="about" currentUser={currentUser} />} />
        <Route path="/services" element={<LandingV2 page="services" currentUser={currentUser} />} />
        <Route path="/doctors" element={<LandingV2 page="doctors" currentUser={currentUser} />} />
        <Route path="/gallery" element={<LandingV2 page="gallery" currentUser={currentUser} />} />
        <Route path="/blog" element={<LandingV2 page="blog" currentUser={currentUser} />} />
        <Route path="/contact" element={<LandingV2 page="contact" currentUser={currentUser} />} />
        <Route path="/login" element={<Auth setLoggedIn={setLoggedIn} setUser={setCurrentUser} setDataOwner={setDataOwner} />} />
        <Route path="/admin-login" element={<Auth setLoggedIn={setLoggedIn} setUser={setCurrentUser} setDataOwner={setDataOwner} />} />
        <Route path="/admin-setup" element={<AdminSetupPage setLoggedIn={setLoggedIn} setUser={setCurrentUser} setDataOwner={setDataOwner} />} />
        <Route path="/register" element={<Auth setLoggedIn={setLoggedIn} setUser={setCurrentUser} setDataOwner={setDataOwner} />} />
        <Route
          path="/*"
          element={
            authLoading ? (
              <div role="status">Loading account...</div>
            ) : loggedIn && currentUser && dataOwner === currentUser.id ? (
              <Layout {...data} currentUser={currentUser} setLoggedIn={setLoggedIn} setUser={setCurrentUser} />
            ) : (
              loggedIn ? <div role="status">Loading account data...</div> : <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </BrowserRouter>
  );
}
const patientSidebarLinks = [
  { label: "Overview", icon: LayoutDashboard, to: "/dashboard" },
  { label: "My exercises", icon: Dumbbell, to: "/exercises" },
  { label: "My sessions", icon: Play, to: "/sessions" },
  { label: "My schedule", icon: CalendarDays, to: "/schedule" },
  { label: "My progress", icon: TrendingUp, to: "/analytics" },
  { label: "Pain tracker", icon: HeartPulse, to: "/pain" },
  { label: "My reports", icon: FileChartColumn, to: "/reports" },
  { label: "Settings", icon: Settings, to: "/settings" },
  { label: "Help & support", icon: CircleHelp, to: "/support" },
];

const adminSidebarLinks = [
  { label: "Admin overview", icon: LayoutDashboard, to: "/admin-dashboard" },
  { label: "All patients", icon: Users, to: "/admin-patients" },
  { label: "Physiotherapists", icon: Stethoscope, to: "/admin-physios" },
  { label: "All appointments", icon: CalendarDays, to: "/admin-appointments" },
  { label: "Exercise library", icon: Dumbbell, to: "/admin-exercises" },
  { label: "Audit logs", icon: ClipboardList, to: "/admin-logs" },
  { label: "Admin accounts", icon: UserRound, to: "/admin-accounts" },
];

function SidebarLinks({ links, onNavigate }) {
  const location = useLocation();
  return links.map(({ label, icon: Icon, to }) => {
    const [path, hash] = to.split("#");
    const isActive = location.pathname === path &&
      (hash ? location.hash === `#${hash}` : !location.hash);
    return (
      <NavLink
        end={!hash}
        key={to}
        to={to}
        className={`clinic-nav-link${isActive ? " is-active" : ""}`}
        onClick={onNavigate}
        aria-current={isActive ? "page" : false}
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </NavLink>
    );
  });
}

function DashboardSidebarFrame({
  role,
  mobile,
  currentUser,
  profileMenuOpen,
  onToggleProfileMenu,
  onClose,
  onSignOut,
  children,
}) {
  const isAdmin = role === "admin";
  const dashboardPath = isAdmin ? "/admin-dashboard" : "/dashboard";
  const name = currentUser?.user_metadata?.full_name || currentUser?.email || "User";
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <aside
      className={`clinic-sidebar clinic-sidebar--${role}${mobile ? " is-mobile-open" : ""}`}
      id="clinic-sidebar"
      aria-label={`${isAdmin ? "Admin" : "Patient"} navigation`}
      role={mobile ? "dialog" : undefined}
      aria-modal={mobile ? true : undefined}
    >
      <div className="clinic-brand">
        <NavLink to={dashboardPath} onClick={onClose} aria-label={`PhysioCare ${role} dashboard`}>
          <span className="clinic-brand-mark"><HeartPulse aria-hidden="true" /></span>
          <span className="clinic-brand-copy">
            <strong>PhysioCare</strong>
            <small>{isAdmin ? "Admin Portal" : "Patient Portal"}</small>
          </span>
        </NavLink>
        <button className="clinic-sidebar-close" type="button" aria-label="Close sidebar" onClick={onClose}>
          <X />
        </button>
      </div>
      <nav className="clinic-main-nav" aria-label={`${isAdmin ? "Admin" : "Patient"} menu`}>
        <span className="clinic-section-label">{isAdmin ? "ADMINISTRATION" : "YOUR RECOVERY"}</span>
        {children}
      </nav>
      <div className="clinic-sidebar-footer">
        <div className="clinic-profile">
          <div className="clinic-profile-avatar" aria-hidden="true">{initials}</div>
          <div className="clinic-profile-copy">
            <strong>{name}</strong>
            <span>{isAdmin ? "Administrator" : "Patient"}</span>
          </div>
          <button
            type="button"
            className="clinic-profile-menu-trigger"
            aria-label="Open profile actions"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            onClick={onToggleProfileMenu}
          >
            <Ellipsis aria-hidden="true" />
          </button>
          {profileMenuOpen && (
            <div className="clinic-profile-menu" role="menu">
              <NavLink
                to={isAdmin ? "/admin-dashboard#admin-accounts" : "/settings"}
                role="menuitem"
                onClick={onClose}
              >
                {isAdmin ? "Admin accounts" : "Profile settings"}
              </NavLink>
              <button type="button" role="menuitem" onClick={onSignOut}>Sign out</button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

function PatientSidebar(props) {
  return (
    <DashboardSidebarFrame {...props} role="patient">
      <SidebarLinks links={patientSidebarLinks} onNavigate={props.onClose} />
    </DashboardSidebarFrame>
  );
}

function AdminSidebar(props) {
  return (
    <DashboardSidebarFrame {...props} role="admin">
      <SidebarLinks links={adminSidebarLinks} onNavigate={props.onClose} />
    </DashboardSidebarFrame>
  );
}

function Layout(p) {
  const [mobile, setMobile] = useState(false);
  const [notes, setNotes] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const isAdmin = p.currentUser?.user_metadata?.role === "admin";
  useEffect(() => {
    if (!mobile) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobile(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobile]);

  const closeMobile = () => setMobile(false);
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Sign out failed:", error.message);
    p.setLoggedIn(false);
    setDataOwner(null);
    p.setUser(null);
  };
  return (
    <div className="shell">
      {mobile && (
        <button
          className="clinic-sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={closeMobile}
        />
      )}
      {isAdmin ? (
        <AdminSidebar
          mobile={mobile}
          currentUser={p.currentUser}
          profileMenuOpen={profileMenuOpen}
          onToggleProfileMenu={() => setProfileMenuOpen((open) => !open)}
          onClose={() => {
            setProfileMenuOpen(false);
            closeMobile();
          }}
          onSignOut={handleSignOut}
        />
      ) : (
        <PatientSidebar
          mobile={mobile}
          currentUser={p.currentUser}
          profileMenuOpen={profileMenuOpen}
          onToggleProfileMenu={() => setProfileMenuOpen((open) => !open)}
          onClose={() => {
            setProfileMenuOpen(false);
            closeMobile();
          }}
          onSignOut={handleSignOut}
        />
      )}
      <main className="clinic-main">
        <header>
          <button
            className="menub"
            type="button"
            aria-label="Open dashboard navigation"
            aria-expanded={mobile}
            aria-controls="clinic-sidebar"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <div>
            <small>{isAdmin ? "Administrator portal" : "Patient portal"}</small>
            <h1>Welcome back, {p.currentUser?.user_metadata?.full_name || "there"}</h1>
          </div>
          <div className="top">
            <label>
              <Search size={17} />
              <input placeholder="Search anything" />
            </label>
            <button className="bell" onClick={() => setNotes(!notes)}>
              <Bell size={19} />
              <i />
            </button>
            <b>
              {(p.currentUser?.user_metadata?.full_name || "U")
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </b>
          </div>
          {notes && (
            <div className="notices">
              <strong>Notifications</strong>
              <p>No notifications yet.</p>
            </div>
          )}
        </header>
        <Routes>
          {isAdmin ? (
            <>
              <Route path="/admin-dashboard" element={<AdminDashboard />} />
              <Route path="/admin-patients" element={<AdminDashboard />} />
              <Route path="/admin-physios" element={<AdminDashboard />} />
              <Route path="/admin-appointments" element={<AdminDashboard />} />
              <Route path="/admin-exercises" element={<AdminDashboard />} />
              <Route path="/admin-logs" element={<AdminDashboard />} />
              <Route path="/admin-accounts" element={<AdminDashboard />} />
              <Route path="*" element={<Navigate to="/admin-dashboard" replace />} />
            </>
          ) : (
            <>
              <Route path="/dashboard" element={<Overview {...p} />} />
              <Route path="/exercises" element={<Exercises {...p} />} />
              <Route path="/sessions" element={<Sessions {...p} />} />
              <Route path="/schedule" element={<Sessions {...p} />} />
              <Route path="/analytics" element={<Analytics {...p} />} />
              <Route path="/pain" element={<Pain {...p} />} />
              <Route path="/reports" element={<Reports {...p} />} />
              <Route path="/support" element={<Support />} />
              <Route path="/settings" element={<SettingsPage {...p} />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </>
          )}
        </Routes>
      </main>
    </div>
  );
}
function Landing() {
  return (
    <div className="landing">
      <header className="landnav">
        <NavLink to="/" className="brand">
          <i>
            <Activity />
          </i>
          Physio<span>Track</span>
        </NavLink>
        <nav>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <NavLink to="/login">Login</NavLink>
          <NavLink className="primary" to="/register">
            Get started
          </NavLink>
        </nav>
      </header>
      <section className="landhero">
        <div>
          <span className="eyebrow">YOUR RECOVERY, YOUR RHYTHM</span>
          <h1>
            Feel stronger with <em>every small step.</em>
          </h1>
          <p>
            PhysioTrack makes it simple to follow your home exercise plan, track
            your progress, and stay connected to your recovery goals.
          </p>
          <div>
            <NavLink className="primary" to="/register">
              Create your account <ChevronRight size={16} />
            </NavLink>
            <NavLink className="landlink" to="/login">
              I already have an account
            </NavLink>
          </div>
        </div>
        <div className="heroart">
          <div className="heroicon">
            <Activity size={62} />
          </div>
          <div className="floatcard">
            <Check /> Today’s plan
            <br />
            <small>4 exercises ready</small>
          </div>
          <div className="floatcard two">
            <Flame /> 6 day streak
            <br />
            <small>You’re doing great</small>
          </div>
        </div>
      </section>
      <section className="feature-section" id="features">
        <p className="eyebrow">DESIGNED FOR YOUR HOME ROUTINE</p>
        <h2>Recovery support that fits into real life.</h2>
        <div className="featuregrid">
          <article>
            <Dumbbell />
            <h3>Clear guided exercises</h3>
            <p>
              Simple instructions and session controls help you move with
              confidence.
            </p>
          </article>
          <article>
            <TrendingUp />
            <h3>Meaningful progress</h3>
            <p>
              See adherence, exercise time, and recovery patterns in one calm
              view.
            </p>
          </article>
          <article>
            <HeartPulse />
            <h3>Symptom journal</h3>
            <p>
              Log how you feel and bring a clear history to care conversations.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
function LandingV2({ page = "home", currentUser }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const [testimonial, setTestimonial] = useState(0);
  const [doctorFilter, setDoctorFilter] = useState("All specialists");
  const [serviceFilter, setServiceFilter] = useState("All treatments");
  const doctors = [
    ["Dr. Olivia Parker", "Physiotherapist", "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=700&q=85", "12 years experience", "Orthopaedic & mobility care", "Olivia helps people build strength and confidence after joint injuries, with a calm, goal-led approach."],
    ["Dr. James Wilson", "Sports injury specialist", "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=700&q=85", "10 years experience", "Sports & return-to-play", "James works with active people to recover from sports injuries and return to movement safely."],
    ["Dr. Amelia Ross", "Rehabilitation consultant", "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=700&q=85", "14 years experience", "Post-surgery rehabilitation", "Amelia creates practical recovery plans that support steady progress after surgery and complex injuries."],
    ["Dr. Noah Bennett", "Orthopaedic physiotherapist", "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=700&q=85", "9 years experience", "Orthopaedic & joint care", "Noah helps people rebuild strength and stability after joint injuries with clear, steady guidance."],
    ["Dr. Priya Shah", "Rehabilitation consultant", "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=700&q=85", "11 years experience", "Rehabilitation & mobility", "Priya creates calm, realistic plans that help people rebuild independence at their own pace."],
    ["Dr. Ethan Carter", "Sports physiotherapist", "https://images.unsplash.com/photo-1651008376811-b90baee60c1f?auto=format&fit=crop&w=700&q=85", "8 years experience", "Sports injury & performance", "Ethan works with runners and teams to treat injuries and build resilient, confident movement."],
  ];
  const gallery = [
    "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1576765608866-5b51046452be?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=85",
  ];
  const galleryNotes = [
    ["A welcoming first visit", "Our team takes time to understand what matters to you."],
    ["Room to move", "Open, comfortable spaces for guided movement and exercise."],
    ["Support at every step", "One-to-one conversations help make each plan feel personal."],
    ["A calm place to recover", "Thoughtful details help you feel at ease during your visit."],
    ["Movement with confidence", "Practical sessions focus on the everyday goals that matter."],
    ["Care that feels connected", "A friendly team makes your recovery a shared journey."],
    ["Hands-on support", "Gentle techniques help ease tension and support easier movement."],
    ["Building strength", "Simple, guided exercises help you feel steadier day by day."],
    ["A team beside you", "We celebrate each small win along the way to recovery."],
  ];
  const testimonials = [
    ["The team made every part of my recovery feel achievable. I am back to walking pain-free and feel stronger every week.", "Sophia Martin", "Knee rehabilitation"],
    ["Such a calm, professional clinic. My treatment plan was clear and the support never felt rushed.", "Daniel Reed", "Sports recovery"],
    ["I finally found care that listens. The progress tracking gave me confidence between appointments.", "Ava Williams", "Back pain treatment"],
  ];
  const services = [
    ["Physiotherapy", "Evidence-led treatment to restore movement, confidence, and everyday comfort.", Dumbbell, "#fff0f5"],
    ["Sports recovery", "A focused return-to-play plan for injuries, strength, and lasting performance.", TrendingUp, "#eef0ff"],
    ["Pain management", "Gentle, progressive support that addresses pain and its root causes.", HeartPulse, "#fff6e5"],
    ["Post-surgery rehab", "Build mobility safely after surgery with specialist guidance at every stage.", Activity, "#edfaf7"],
    ["Manual therapy", "Hands-on techniques that help your body move with greater ease.", Stethoscope, "#f4edff"],
    ["Home programmes", "Clear exercise plans and progress check-ins that fit your real life.", Calendar, "#eaf7ff"],
    ["Balance & falls prevention", "Build steadiness and confidence to move through daily life with less worry.", Activity, "#f0fbf7"],
    ["Workplace wellness", "Practical movement advice and posture support for a more comfortable working day.", ClipboardList, "#f7f0ff"],
  ];
  const doctorFilters = ["All specialists", "Orthopaedics", "Sports recovery", "Rehabilitation"];
  const visibleDoctors = doctors.filter(([, , , , specialty]) => {
    if (doctorFilter === "All specialists") return true;
    if (doctorFilter === "Orthopaedics") return specialty.toLowerCase().includes("orthopaedic");
    if (doctorFilter === "Sports recovery") return specialty.toLowerCase().includes("sports");
    return specialty.toLowerCase().includes("rehabilitation");
  });
  const serviceFilters = ["All treatments", "Pain relief", "Recovery", "Movement & strength"];
  const serviceCategories = [
    "Movement & strength", "Recovery", "Pain relief", "Recovery",
    "Pain relief", "Movement & strength", "Movement & strength", "Pain relief",
  ];
  const visibleServices = services
    .map((service, index) => ({ service, index, category: serviceCategories[index] }))
    .filter(({ category }) => serviceFilter === "All treatments" || category === serviceFilter);
  const articles = [
    ["https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=700&q=85", "15 Oct 2026", "Three ways to ease back pain at your desk", "Everyday movement", "Small, comfortable changes to your sitting routine can make the workday feel easier. Learn how gentle movement breaks and a better setup can support your back.", "4 min read"],
    ["https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=700&q=85", "08 Oct 2026", "How physiotherapy supports your recovery", "Your care journey", "Physiotherapy is more than exercises. Discover how clear goals, tailored movement, and regular check-ins can help you build confidence over time.", "6 min read"],
    ["https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=700&q=85", "28 Sep 2026", "A guide to your first clinic appointment", "Getting started", "Knowing what to expect can help your first visit feel less daunting. Here is how to prepare and the questions you may want to bring.", "5 min read"],
    ["https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=700&q=85", "18 Sep 2026", "Building strength after a knee injury", "Recovery guide", "A gradual, safe approach to rebuilding confidence in your knee, with practical exercises you can do at home.", "5 min read"],
    ["https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=700&q=85", "09 Sep 2026", "Why movement breaks matter during the day", "Everyday movement", "Short, regular movement breaks can ease stiffness and help you feel better through a long day.", "4 min read"],
    ["https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=700&q=85", "01 Sep 2026", "Getting back to sport safely", "Sports recovery", "A thoughtful return-to-play plan helps you rebuild strength and lower the chance of a repeat injury.", "7 min read"],
  ];
  const homeFaqs = [
    ["Do I need a referral to book an appointment?", "Not always. Many people start with a direct appointment. If you have a referral or scan result, bring it along and we will take it into account."],
    ["What happens in the first session?", "We start by listening. Your therapist will ask about your history and goals, explore how you move, and agree a simple first plan with you."],
    ["Can I continue my exercises at home?", "Yes. You will receive clear home exercises and progress check-ins so you can keep moving between visits at a pace that suits you."],
    ["How do I know which service to choose?", "Tell us what you would like help with. Our team will guide you towards the right first conversation, and adjust the plan as you progress."],
  ];
  const aboutFaqs = [
    ["What makes PhysioMed different?", "We combine hands-on expertise with the time to really listen. Every plan is built around your goals and adapted as you progress, so your care always fits real life."],
    ["Do I need a referral to get started?", "Not always. Many people book directly. If you already have a referral or scan results, bring them along and we will factor them into your plan."],
    ["Will I see the same therapist each visit?", "Wherever possible, yes. Keeping one therapist across your care helps us understand your progress and build a trusting relationship."],
    ["Can I ask questions between appointments?", "Of course. Our team is happy to answer questions and adjust your home programme as things change. Just get in touch and we will help."],
  ];
  const serviceFaqs = [
    ["Which treatment is right for me?", "Start with the concern that matters most to you. Our team will guide you towards the right first conversation and tailor the plan as we learn more about your goals."],
    ["How long does each session last?", "A standard appointment is around 45 minutes. Your therapist will explain what happens in each session and agree a pace that feels comfortable for you."],
    ["How many sessions will I need?", "It depends on your goal and how your body responds. We review progress regularly, so the plan can grow or change with you rather than following a fixed schedule."],
    ["Can I combine treatments?", "Yes. Many people benefit from a mix of hands-on therapy, guided exercise, and home programmes. Your therapist will recommend a sensible combination for you."],
  ];
  const testimonialAvatars = [
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=85&crop=faces",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=85&crop=faces",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=85&crop=faces",
  ];
  const conditions = [
    ["Back & neck pain", HeartPulse, "#fff0f5"],
    ["Knee & joint care", Activity, "#eef0ff"],
    ["Sports injuries", Dumbbell, "#fff6e5"],
    ["Post-surgery rehab", Stethoscope, "#edfaf7"],
    ["Balance & mobility", TrendingUp, "#f4edff"],
    ["Headache & posture", Clipboard, "#eaf7ff"],
    ["Muscle weakness", Flame, "#fff1e8"],
    ["Everyday movement", Check, "#f0fdf8"],
  ];
  const [statsSeen, setStatsSeen] = useState(false);
  const [statProgress, setStatProgress] = useState(0);
  const book = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) return form.reportValidity();
    if (currentUser?.user_metadata?.role !== "patient") {
      setNotice(
        currentUser
          ? "Please use a patient account to request an appointment."
          : "Please log in with your patient account before requesting an appointment.",
      );
      return;
    }

    const fields = new FormData(form);
    const { error } = await supabase.from("appointments").insert({
      patient: fields.get("name"),
      email: fields.get("email"),
      phone: fields.get("phone"),
      doctor: fields.get("doctor"),
      service: fields.get("service"),
      date: fields.get("date"),
      time: fields.get("time"),
      notes: fields.get("message"),
      status: "pending",
      type: "appointment",
    });
    if (error) {
      setNotice(`Unable to save appointment: ${error.message}`);
      return;
    }

    setNotice("Your appointment request has been sent to the care team.");
    form.reset();
    document.querySelector("#appointment")?.scrollIntoView({ behavior: "smooth" });
  };
  const goToBooking = () => navigate("/contact");
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);
  useEffect(() => {
    const nodes = document.querySelectorAll(".landing-v2 .reveal");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    nodes.forEach((node) => observer.observe(node));
    const fallback = setTimeout(() => {
      nodes.forEach((node) => node.classList.add("visible"));
    }, 1500);
    return () => {
      clearTimeout(fallback);
      observer.disconnect();
    };
  }, [page]);
  useEffect(() => {
    if (page !== "home") return;
    const bar = document.querySelector(".trustbar");
    if (!bar) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(bar);
    const fallback = setTimeout(() => setStatsSeen(true), 1500);
    return () => {
      clearTimeout(fallback);
      observer.disconnect();
    };
  }, [page]);
  useEffect(() => {
    if (!statsSeen) return;
    let value = 0;
    const timer = setInterval(() => {
      value = Math.min(value + 5, 100);
      setStatProgress(value);
      if (value === 100) clearInterval(timer);
    }, 18);
    return () => clearInterval(timer);
  }, [statsSeen]);
  return (
    <div className="landing landing-v2">
      <header className="landnav">
        <NavLink to="/" className="brand"><i><Activity /></i>Physio<span>Med</span></NavLink>
        <button
          className="land-menu"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav className={menuOpen ? "open" : ""}>
          <NavLink to="/" onClick={() => setMenuOpen(false)}>Home</NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          <NavLink to="/services" onClick={() => setMenuOpen(false)}>Services</NavLink>
          <NavLink to="/doctors" onClick={() => setMenuOpen(false)}>Doctors</NavLink>
          <NavLink to="/gallery" onClick={() => setMenuOpen(false)}>Gallery</NavLink>
          <NavLink to="/blog" onClick={() => setMenuOpen(false)}>Blog</NavLink>
          <NavLink to="/contact" onClick={() => setMenuOpen(false)}>Contact</NavLink>
          <NavLink className="auth-nav" to="/login" onClick={() => setMenuOpen(false)}>Patient login</NavLink>
          <NavLink className="auth-nav" to="/admin-login" onClick={() => setMenuOpen(false)}>Admin login</NavLink>
          <button className="primary" onClick={goToBooking}>Book appointment</button>
        </nav>
      </header>
      {page === "home" && <><div className="topbar"><span>Thoughtful care, close to home</span><a href="tel:+18005550188"><Phone size={13} /> +1 800 555 0188</a></div>
      <section className="landhero" id="home">
        <div className="hero-copy">
          <span className="eyebrow"><i className="eyebrow-dot" /> YOUR HEALTH IS OUR PRIORITY</span>
          <h1>We take care of <em>your healthy life.</em></h1>
          <p>Experience thoughtful physiotherapy and personalised rehabilitation that helps you move freely, live fully, and feel like yourself again.</p>
          <div className="hero-actions"><button className="primary" onClick={goToBooking}>Book appointment <ChevronRight size={16} /></button><NavLink className="landlink" to="/services">Our services</NavLink></div>
          <div className="hero-proof"><div className="faces"><b>JM</b><b>AS</b><b>RK</b></div><div><strong>4.9/5 from our patients</strong><small>Trusted care from experienced specialists</small></div></div>
        </div>
        <div className="heroart">
          <div className="hero-orb" />
          <div className="hero-glow" />
          <div className="hero-badge"><span /> Accepting new patients</div>
          <img className="hero-doctor" src={doctors[0][2]} alt="Female physiotherapist in a medical coat" />
          <div className="floatcard appointment-card"><i><Calendar size={18} /></i><div><b>Book an appointment</b><small>Choose a time that works for you</small></div></div>
          <div className="floatcard care-card"><i><Check size={18} /></i><div><b>Care that feels personal</b><small>Here with you at every step</small></div></div>
          <div className="floatcard progress-card"><div className="progress-top"><span>Mobility this month</span><b>+32%</b></div><div className="progress-bars">{[38, 52, 45, 70, 62, 84, 92].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}</div></div>
        </div>
      </section>
      <section className="trustbar">
        {[
          [24, "/7", "Care support"],
          [10, "k+", "Happy patients"],
          [30, "+", "Expert therapists"],
          [98, "%", "Patient satisfaction"],
        ].map(([target, suffix, label]) => <div key={label}><b>{Math.round((target * statProgress) / 100)}{suffix}</b><span>{label}</span></div>)}
      </section>
      <section className="feature-section"><p className="eyebrow">COMPLETE CARE FOR BETTER MOVEMENT</p><h2>Everything you need for a stronger recovery.</h2><div className="featuregrid"><article><Dumbbell /><h3>Targeted therapy</h3><p>Personalised treatment plans built around your body, goals, and daily life.</p></article><article><TrendingUp /><h3>Progress you can see</h3><p>Follow your progress clearly and celebrate every important step forward.</p></article><article><HeartPulse /><h3>Compassionate specialists</h3><p>Feel heard and supported by a team that puts your comfort first.</p></article></div></section>
      <section className="conditions-section">
        <div className="conditions-head">
          <span className="eyebrow reveal">WHAT WE HELP WITH</span>
          <h2 className="reveal">Real care for the things that slow you down.</h2>
          <p className="reveal">From everyday aches to returning to sport, we shape a plan around where you are today.</p>
        </div>
        <div className="conditions-grid">
          {conditions.map(([title, Icon, color]) => <article key={title} className="reveal"><i style={{ background: color }}><Icon /></i><h3>{title}</h3><ArrowRight size={14} /></article>)}
        </div>
      </section>
      <section className="home-services">
        <div className="home-section-heading">
          <div><span className="eyebrow">CARE THAT FITS YOUR NEEDS</span><h2>Support for every stage of recovery.</h2><p>Start with the kind of care you need today. We will help you shape the next step.</p></div>
          <NavLink to="/services">Explore all services <ArrowRight size={15} /></NavLink>
        </div>
        <div className="home-service-grid">
          {services.slice(0, 3).map(([title, text, Icon, color]) => <article key={title}>
            <i style={{ background: color }}><Icon /></i><h3>{title}</h3><p>{text}</p>
            <NavLink to="/services">Learn about this service <ArrowRight size={14} /></NavLink>
          </article>)}
        </div>
      </section>
      <section className="steps-section home-steps">
        <p className="eyebrow">A CLEAR PATH FORWARD</p><h2>Care that starts with listening.</h2>
        <div className="steps">
          <article><b>01</b><MessageCircle /><h3>Tell us your goals</h3><p>Share what has changed and what you would like to get back to doing.</p></article>
          <article><b>02</b><Stethoscope /><h3>Meet your specialist</h3><p>Talk through your options and build a plan at a pace that feels right.</p></article>
          <article><b>03</b><TrendingUp /><h3>Make progress together</h3><p>Review your progress and adapt the plan as your confidence grows.</p></article>
        </div>
      </section>
      <section className="why-section">
        <div className="why-grid">
          <div className="why-media reveal">
            <img src="https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=900&q=85" alt="Physiotherapist guiding a patient through an exercise" />
            <div className="why-media-card"><i><HeartPulse /></i><div><b>Personal plans</b><small>Built around your goals</small></div></div>
            <span className="why-years">12+<small>years of care</small></span>
          </div>
          <div className="why-copy reveal">
            <span className="eyebrow">WHY PATIENTS CHOOSE US</span>
            <h2>Care that feels personal, progress you can feel.</h2>
            <p>We combine hands-on expertise with clear guidance you can use every day. No jargon, no rushing—just a plan that fits your life and a team that checks in as you grow stronger.</p>
            <div className="why-points">
              <div className="why-point"><i><Check /></i><div><b>Time to really listen</b><small>We start with your story and your goals.</small></div></div>
              <div className="why-point"><i><Check /></i><div><b>Plans that fit real life</b><small>Simple steps you can follow at home.</small></div></div>
              <div className="why-point"><i><Check /></i><div><b>Progress you can see</b><small>Regular reviews that keep you moving forward.</small></div></div>
            </div>
            <NavLink className="landlink" to="/about">More about our approach <ArrowRight size={14} /></NavLink>
          </div>
        </div>
      </section>
      <section className="doctors-section home-doctors">
        <p className="eyebrow reveal">THE PEOPLE BEHIND YOUR CARE</p><h2 className="reveal">Meet our specialists.</h2>
        <p className="section-lead reveal">Experienced, approachable therapists who take the time to understand what matters to you.</p>
        <div className="doctor-grid">
          {doctors.slice(0, 3).map((doctor) => <article key={doctor[0]} className="reveal">
            <img src={doctor[2]} alt={doctor[0]} />
            <div><span>{doctor[1]}</span><h3>{doctor[0]}</h3>
              <small className="doctor-experience">{doctor[3]} · {doctor[4]}</small>
              <p>{doctor[5]}</p>
              <button onClick={goToBooking}>Book with {doctor[0].split(" ")[1]} <ArrowRight size={15} /></button>
            </div>
          </article>)}
        </div>
        <NavLink className="section-link" to="/doctors">See all specialists <ArrowRight size={15} /></NavLink>
      </section>
      <section className="gallery-section home-gallery">
        <p className="eyebrow reveal">A LOOK INSIDE PHYSIOMED</p><h2 className="reveal">A calm space to get better.</h2>
        <p className="section-lead reveal">Friendly faces, comfortable spaces, and movement at your own pace.</p>
        <div className="gallery-grid">
          {gallery.slice(0, 4).map((image, index) => <button className="gallery-item reveal" key={image} onClick={() => setLightbox(image)} aria-label={`Open gallery image: ${galleryNotes[index][0]}`}>
            <img src={image} alt={galleryNotes[index][0]} />
            <span><strong>{galleryNotes[index][0]}</strong><small>{galleryNotes[index][1]}</small></span>
          </button>)}
        </div>
        <NavLink className="section-link" to="/gallery">Explore the gallery <ArrowRight size={15} /></NavLink>
      </section>
      <section className="stories-section">
        <div className="stories-head reveal"><span className="eyebrow">STORIES FROM OUR PATIENTS</span><h2>Progress feels better when it is shared.</h2></div>
        <div className="story-cards">
          {testimonials.map(([text, name, tag], index) => <button key={name} className={`story-card reveal ${index === testimonial ? "active" : ""}`} onClick={() => setTestimonial(index)}>
            <div className="story-stars">{[1, 2, 3, 4, 5].map((x) => <Star key={x} fill="currentColor" />)}</div>
            <Quote />
            <p>“{text}”</p>
            <div className="story-person"><img src={testimonialAvatars[index]} alt={name} /><span><b>{name}</b><small>{tag}</small></span></div>
          </button>)}
        </div>
      </section>
      <section className="contact-faq home-faq">
        <p className="eyebrow reveal">GOOD TO KNOW</p><h2 className="reveal">Questions, answered.</h2>
        <div>
          {homeFaqs.map(([question, answer]) => <details key={question} className="reveal"><summary>{question}</summary><p>{answer}</p></details>)}
        </div>
      </section>
      <section className="home-cta">
        <div className="cta-card reveal">
          <div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Let’s find a plan that works for you.</h2><p>Our friendly team is here to answer questions and help you choose a first appointment.</p></div>
          <div className="cta-actions"><button className="primary" onClick={goToBooking}>Talk to our team <ArrowRight size={16} /></button><a href="tel:+18005550188" className="cta-phone"><Phone size={15} /> +1 800 555 0188</a></div>
        </div>
      </section>
      </>}
      {page === "about" && (
        <>
          <section className="page-intro about-intro hero-image hero-about">
            <span className="eyebrow">A LITTLE ABOUT US</span>
            <h1>Care that sees the person, not just the injury.</h1>
            <p>
              We bring skilled physiotherapists and thoughtful, individual care
              together to help people move with confidence at every stage of
              recovery.
            </p>
            <div className="intro-proof">
              <span><strong>10k+</strong> people supported</span>
              <span><strong>30+</strong> expert therapists</span>
              <span><strong>98%</strong> would recommend us</span>
            </div>
          </section>
          <section className="consult about-story">
            <div className="care-story-media">
              <img
                src="https://images.unsplash.com/photo-1579684453423-f84349ef60b0?auto=format&fit=crop&w=1000&q=85"
                alt="Physiotherapist listening to a patient during a consultation"
              />
              <div className="care-story-note">
                <i><HeartPulse /></i>
                <span><strong>Care, together</strong><small>One step at a time</small></span>
              </div>
            </div>
            <div>
              <span className="eyebrow">OUR APPROACH</span>
              <h2>Recovery works better when it feels like a partnership.</h2>
              <p>
                Every person arrives with a different story. We take time to
                understand what matters to you, explain your options clearly,
                and shape a practical plan around your everyday life.
              </p>
              <ul>
                <li><Check /> Time to listen and understand your goals</li>
                <li><Check /> Clear plans with meaningful milestones</li>
                <li><Check /> Support that adapts as you make progress</li>
              </ul>
              <button className="primary" onClick={goToBooking}>Meet your care team</button>
            </div>
          </section>
          <section className="steps-section about-values">
            <p className="eyebrow">WHAT GUIDES US</p>
            <h2>Good care is built on trust.</h2>
            <div className="steps">
              <article><b>01</b><HeartPulse /><h3>People first</h3><p>Your comfort, priorities, and pace shape every conversation and care plan.</p></article>
              <article><b>02</b><Stethoscope /><h3>Expert guidance</h3><p>Practical, evidence-informed care helps make the next step feel clear.</p></article>
              <article><b>03</b><TrendingUp /><h3>Progress together</h3><p>We celebrate the small wins and keep adjusting as your confidence grows.</p></article>
            </div>
          </section>
          <section className="about-stats" aria-label="PhysioMed in numbers">
            <article className="reveal"><i><Home /></i><div><strong>12+</strong><span>Years of care</span></div></article>
            <article className="reveal"><i><HeartPulse /></i><div><strong>10k+</strong><span>People supported</span></div></article>
            <article className="reveal"><i><Stethoscope /></i><div><strong>30+</strong><span>Expert therapists</span></div></article>
            <article className="reveal"><i><Star /></i><div><strong>98%</strong><span>Would recommend us</span></div></article>
          </section>
          <section className="about-journey">
            <p className="eyebrow reveal">OUR JOURNEY</p>
            <h2 className="reveal">A story built around getting people moving.</h2>
            <p className="section-lead reveal">What began as one clinic and a simple idea has grown into a team dedicated to personal, practical care.</p>
            <div className="journey-line">
              <article className="reveal"><span className="journey-dot"><Home /></span><time>2012</time><h3>We opened our doors</h3><p>One clinic, a small team, and a belief that care should start with listening.</p></article>
              <article className="reveal"><span className="journey-dot"><Users /></span><time>2016</time><h3>The team grew</h3><p>Specialists in movement, sport, and rehabilitation joined to widen our support.</p></article>
              <article className="reveal"><span className="journey-dot"><HeartPulse /></span><time>2020</time><h3>New spaces for care</h3><p>We expanded our clinic so more people could recover in a calm, comfortable setting.</p></article>
              <article className="reveal"><span className="journey-dot"><TrendingUp /></span><time>Today</time><h3>10,000+ stories</h3><p>We keep learning and improving, one personal recovery plan at a time.</p></article>
            </div>
          </section>
          <section className="doctors-section about-team" id="about-team">
            <p className="eyebrow reveal">THE PEOPLE BEHIND THE CARE</p>
            <h2 className="reveal">Meet a few of our specialists.</h2>
            <p className="section-lead reveal">Experienced, approachable therapists who take the time to understand what matters to you.</p>
            <div className="doctor-grid">
              {doctors.slice(0, 3).map((doctor) => <article key={doctor[0]} className="reveal">
                <img src={doctor[2]} alt={doctor[0]} />
                <div><span>{doctor[1]}</span><h3>{doctor[0]}</h3>
                  <small className="doctor-experience">{doctor[3]} · {doctor[4]}</small>
                  <p>{doctor[5]}</p>
                  <button onClick={goToBooking}>Book with {doctor[0].split(" ")[1]} <ArrowRight size={15} /></button>
                </div>
              </article>)}
            </div>
            <NavLink className="section-link" to="/doctors">See the whole team <ArrowRight size={15} /></NavLink>
          </section>
          <section className="about-testimonials">
            <p className="eyebrow reveal">IN THEIR OWN WORDS</p>
            <h2 className="reveal">Stories from people we&apos;ve helped.</h2>
            <p className="section-lead reveal">Every recovery is different. Here is what a few of our patients shared about their care.</p>
            <div className="testimonial-grid">
              {testimonials.map(([quote, name, treatment]) => <article key={name} className="reveal">
                <Quote />
                <div className="stars">{[1, 2, 3, 4, 5].map((x) => <Star key={x} fill="currentColor" />)}</div>
                <p>“{quote}”</p>
                <div className="testimonial-person"><strong>{name}</strong><small>{treatment}</small></div>
              </article>)}
            </div>
          </section>
          <section className="about-faq">
            <p className="eyebrow reveal">GOOD TO KNOW</p>
            <h2 className="reveal">Questions people ask us.</h2>
            <div>
              {aboutFaqs.map(([question, answer]) => <details key={question} className="reveal"><summary>{question}</summary><p>{answer}</p></details>)}
            </div>
          </section>
          <section className="emergency about-emergency">
            <div><Phone /><div><span>READY WHEN YOU ARE</span><h2>We&apos;d love to help you take the next step.</h2><p>Talk to our friendly team about your goals and find an appointment that fits your schedule.</p></div></div>
            <button className="primary" onClick={goToBooking}>Book an appointment <ArrowRight size={16} /></button>
          </section>
        </>
      )}
      {page === "services" && (
        <>
          <section className="page-intro services-intro hero-image hero-services">
            <span className="eyebrow">PERSONALISED PHYSIOTHERAPY</span>
            <h1>Find the right support for your next step.</h1>
            <p>
              From easing everyday pain to rebuilding strength after surgery,
              explore care designed around how you want to move and live.
            </p>
            <button className="primary" onClick={goToBooking}>
              Talk to our team <ArrowRight size={16} />
            </button>
          </section>
          <section className="service-showcase care-service-showcase">
            <div className="service-intro">
              <span className="eyebrow">OUR TREATMENTS</span>
              <h2>Specialist care for every way you move.</h2>
              <p>
                Choose a starting point. Your therapist will tailor each session
                to your goals, comfort, and progress.
              </p>
              <button className="primary" onClick={goToBooking}>
                Find your treatment <ArrowRight size={16} />
              </button>
            </div>
            <div className="services-list">
            <div className="service-filters" aria-label="Filter treatments by goal">
              {serviceFilters.map((filter) => (
                <button
                  type="button"
                  className={serviceFilter === filter ? "active" : ""}
                  aria-pressed={serviceFilter === filter}
                  key={filter}
                  onClick={() => setServiceFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
            <div className="service-grid">
              {visibleServices.map(({ service, index, category }) => {
                const [title, text, Icon, color] = service;
                return (
                  <article
                    style={{ "--service-color": color, "--delay": `${index * 80}ms` }}
                    key={title}
                  >
                    <i><Icon /></i>
                    <span className="service-tag">{category}</span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                    <button onClick={goToBooking}>Explore service <ArrowRight size={15} /></button>
                  </article>
                );
              })}
            </div>
            </div>
          </section>
          <section className="steps-section service-steps">
            <p className="eyebrow">YOUR CARE, MADE SIMPLE</p>
            <h2>Three thoughtful steps, one clear plan.</h2>
            <div className="steps">
              <article><b>01</b><Calendar /><h3>Tell us what you need</h3><p>Share your goals and choose an appointment that works for you.</p></article>
              <article><b>02</b><Stethoscope /><h3>Meet your specialist</h3><p>Get to know your therapist and talk through the best way forward.</p></article>
              <article><b>03</b><TrendingUp /><h3>Move forward with support</h3><p>Build confidence with a plan that grows with your recovery.</p></article>
            </div>
          </section>
          <section className="conditions-section services-conditions">
            <div className="conditions-head">
              <span className="eyebrow reveal">WHAT WE HELP WITH</span>
              <h2 className="reveal">Care for the everyday things that hold you back.</h2>
              <p className="reveal">From persistent aches to returning to the activities you love, we build a plan around where you are today.</p>
            </div>
            <div className="conditions-grid">
              {conditions.map(([title, Icon, color]) => <article key={title} className="reveal"><i style={{ background: color }}><Icon /></i><h3>{title}</h3><ArrowRight size={14} /></article>)}
            </div>
          </section>
          <section className="about-testimonials services-stories">
            <p className="eyebrow reveal">PATIENT STORIES</p>
            <h2 className="reveal">Progress that feels real.</h2>
            <p className="section-lead reveal">The outcomes that matter most are the ones that make everyday life feel easier.</p>
            <div className="testimonial-grid">
              {testimonials.slice(0, 3).map(([quote, name, treatment]) => <article key={name} className="reveal">
                <Quote />
                <div className="stars">{[1, 2, 3, 4, 5].map((x) => <Star key={x} fill="currentColor" />)}</div>
                <p>“{quote}”</p>
                <div className="testimonial-person"><strong>{name}</strong><small>{treatment}</small></div>
              </article>)}
            </div>
          </section>
          <section className="about-faq services-faq">
            <p className="eyebrow reveal">TREATMENT QUESTIONS</p>
            <h2 className="reveal">Good to know before you begin.</h2>
            <div>
              {serviceFaqs.map(([question, answer]) => <details key={question} className="reveal"><summary>{question}</summary><p>{answer}</p></details>)}
            </div>
          </section>
          <section className="emergency services-emergency">
            <div><Phone /><div><span>NOT SURE WHERE TO START?</span><h2>We’ll help you find the right care.</h2><p>Talk to our friendly team about your goals and available appointments.</p></div></div>
            <button className="primary" onClick={goToBooking}>Book a consultation <ArrowRight size={16} /></button>
          </section>
        </>
      )}
      {page === "doctors" && (
        <>
          <section className="page-intro directory-intro hero-image hero-doctors">
            <span className="eyebrow">MEET YOUR CARE TEAM</span>
            <h1>Experienced specialists. A genuinely personal approach.</h1>
            <p>Get to know the people who will listen to your goals, explain your options, and support your progress at every visit.</p>
            <div className="intro-proof"><span><strong>30+</strong> experienced therapists</span><span><strong>1:1</strong> personalised sessions</span><span><strong>Here</strong> for your next step</span></div>
          </section>
          <section className="doctors-section care-doctors-section" id="doctors">
            <p className="eyebrow">OUR CLINICAL TEAM</p><h2>Find a specialist who understands your goals.</h2>
            <p className="section-lead">Our therapists work across movement, sports recovery, and rehabilitation. Your first appointment is a conversation about you.</p>
            <div className="doctor-filters" aria-label="Filter doctors by specialty">
              {doctorFilters.map((filter) => (
                <button
                  type="button"
                  className={doctorFilter === filter ? "active" : ""}
                  aria-pressed={doctorFilter === filter}
                  key={filter}
                  onClick={() => setDoctorFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
            <div className="doctor-grid">
              {visibleDoctors.map((doctor) => <article key={doctor[0]}>
                <img src={doctor[2]} alt={doctor[0]} />
                <div><span>{doctor[1]}</span><h3>{doctor[0]}</h3>
                  <small className="doctor-experience">{doctor[3]} · {doctor[4]}</small>
                  <p>{doctor[5]}</p>
                  <button onClick={goToBooking}>Book with {doctor[0].split(" ")[1]} <ArrowRight size={15} /></button>
                </div>
              </article>)}
            </div>
          </section>
          <section className="steps-section doctor-approach">
            <p className="eyebrow">WHAT TO EXPECT</p><h2>Your first visit is about understanding you.</h2>
            <div className="steps">
              <article><b>01</b><MessageCircle /><h3>We listen first</h3><p>Talk through your history, questions, and the things you want to get back to doing.</p></article>
              <article><b>02</b><Activity /><h3>We explore movement</h3><p>Your therapist discusses comfortable next steps based on your needs and goals.</p></article>
              <article><b>03</b><Clipboard /><h3>You leave with a plan</h3><p>Understand what happens next, what to practise, and how progress is reviewed.</p></article>
            </div>
          </section>
          <section className="emergency"><div><Phone /><div><span>HAVE A QUESTION?</span><h2>We can help you choose a specialist.</h2><p>Tell us a little about what you need and we will guide you to a good next step.</p></div></div><button className="primary" onClick={goToBooking}>Contact our team <ArrowRight size={16} /></button></section>
        </>
      )}
      {page === "gallery" && (
        <>
          <section className="page-intro directory-intro hero-image hero-gallery">
            <span className="eyebrow">WELCOME TO PHYSIOMED</span>
            <h1>A closer look at a calmer kind of care.</h1>
            <p>Explore the people and spaces that make up your PhysioMed experience—from your first welcome to the work you do together.</p>
            <div className="intro-proof"><span><strong>Friendly</strong> from the first hello</span><span><strong>Thoughtful</strong> spaces to move</span><span><strong>Personal</strong> care, every visit</span></div>
          </section>
          <section className="gallery-section" id="gallery">
            <p className="eyebrow">A LOOK INSIDE PHYSIOMED</p><h2>Care spaces made for healing.</h2>
            <p className="section-lead">Every image tells part of the story: a welcoming place, a supportive team, and movement at your own pace.</p>
            <div className="gallery-grid">
              {gallery.map((image, index) => <button className="gallery-item" key={image} onClick={() => setLightbox(image)} aria-label={`Open gallery image: ${galleryNotes[index][0]}`}>
                <img src={image} alt={galleryNotes[index][0]} />
                <span><strong>{galleryNotes[index][0]}</strong><small>{galleryNotes[index][1]}</small></span>
              </button>)}
            </div>
          </section>
          <section className="gallery-note"><HeartPulse /><div><span className="eyebrow">YOUR VISIT, YOUR PACE</span><h2>A supportive space to ask questions and take the next step.</h2><p>Whether you are visiting for the first time or returning to build on your progress, our team is ready to welcome you.</p></div><button className="primary" onClick={goToBooking}>Plan your visit <ArrowRight size={16} /></button></section>
        </>
      )}
      {page === "blog" && (
        <>
          <section className="page-intro directory-intro hero-image hero-blog">
            <span className="eyebrow">THE PHYSIOMED JOURNAL</span>
            <h1>Practical ideas for moving well and feeling confident.</h1>
            <p>Clear, approachable notes from our care team about recovery, everyday movement, and what to expect from physiotherapy.</p>
            <div className="intro-proof"><span><strong>Movement</strong> everyday tips</span><span><strong>Recovery</strong> expert perspectives</span><span><strong>Wellbeing</strong> thoughtful guidance</span></div>
          </section>
          <section className="testimonial-section">
            <Quote /><p>“{testimonials[testimonial][0]}”</p><div className="stars">{[1,2,3,4,5].map((x) => <Star key={x} fill="currentColor" />)}</div><strong>{testimonials[testimonial][1]}</strong><small>{testimonials[testimonial][2]}</small>
            <div className="slider-controls"><button onClick={() => setTestimonial((testimonial + testimonials.length - 1) % testimonials.length)} aria-label="Previous review">←</button><button onClick={() => setTestimonial((testimonial + 1) % testimonials.length)} aria-label="Next review">→</button></div>
          </section>
          <section className="blog-section" id="blog">
            <p className="eyebrow">FROM OUR JOURNAL</p><h2>Ideas and guidance for your recovery.</h2>
            <p className="section-lead">Small, helpful reads to make your next step feel more informed and less overwhelming.</p>
            <div className="blog-grid">
              {articles.map(([img, date, title, category, description, length]) => <article key={title}>
                <img src={img} alt={title} />
                <div><div className="article-meta"><small>{category}</small><small>{length}</small></div><time>{date}</time><h3>{title}</h3><p>{description}</p><NavLink to="/contact">Ask our team about this <ArrowRight size={14} /></NavLink></div>
              </article>)}
            </div>
          </section>
          <section className="home-cta"><div><span className="eyebrow">A QUESTION AFTER READING?</span><h2>Get advice that is personal to you.</h2><p>Our team can help you talk through your options and find the right appointment.</p></div><button className="primary" onClick={goToBooking}>Get in touch <ArrowRight size={16} /></button></section>
        </>
      )}
      {page === "contact" && (
        <>
          <section className="page-intro directory-intro contact-intro">
            <span className="eyebrow">WE’RE HERE TO HELP</span>
            <h1>Your next step starts with a conversation.</h1>
            <p>Ask a question, tell us what you are looking for, or request an appointment. Our friendly team will help you work out what comes next.</p>
          </section>
          <section className="contact-quick">
            <a href="tel:+18005550188"><i><Phone /></i><span><small>CALL OUR TEAM</small><strong>+1 800 555 0188</strong><em>Mon–Fri, 8 AM–7 PM</em></span><ArrowRight /></a>
            <a href="mailto:hello@physiomed.example"><i><Mail /></i><span><small>SEND US A NOTE</small><strong>hello@physiomed.example</strong><em>We’ll reply within one working day</em></span><ArrowRight /></a>
            <div><i><MapPin /></i><span><small>VISIT THE CLINIC</small><strong>24 Wellness Avenue</strong><em>New York · By appointment</em></span><MapPin /></div>
          </section>
          <section className="appointment-section" id="appointment">
            <div>
              <span className="eyebrow">REQUEST AN APPOINTMENT</span><h2>Let’s find a time that works for you.</h2>
              <p>Share a few details and your preferred time. Our team will follow up to confirm availability. This demo form stores no medical information.</p>
              <div className="appointment-detail"><Clock /> Mon–Fri: 8:00 AM – 7:00 PM</div>
              <div className="appointment-detail"><Calendar /> Saturday: 9:00 AM – 4:00 PM</div>
              <div className="appointment-detail"><HeartPulse /> First visit? We’ll explain what to expect.</div>
            </div>
            <form onSubmit={book}>
              <label>Full name<input required name="name" placeholder="Your full name" /></label>
              <label>Email address<input required type="email" name="email" placeholder="you@email.com" /></label>
              <label>Phone number<input required type="tel" name="phone" placeholder="(000) 000-0000" /></label>
              <label>Choose doctor<select required name="doctor" defaultValue=""><option value="" disabled>Select a doctor</option>{doctors.map((d) => <option key={d[0]}>{d[0]}</option>)}</select></label>
              <label>Service<select required name="service" defaultValue=""><option value="" disabled>Select a service</option>{services.map(([title]) => <option key={title}>{title}</option>)}</select></label>
              <label>Appointment date<input required type="date" name="date" /></label>
              <label>Preferred time<select required name="time" defaultValue=""><option value="" disabled>Select a time</option><option>09:00 AM</option><option>11:00 AM</option><option>02:00 PM</option><option>04:00 PM</option></select></label>
              <label className="form-message">Message<textarea name="message" placeholder="What would you like help with?" /></label>
              <button className="primary">Request appointment <ArrowRight size={16} /></button>
              {notice && <p className="form-notice" role="status">{notice}</p>}
            </form>
          </section>
          <section className="contact-faq">
            <p className="eyebrow">A FEW HELPFUL ANSWERS</p><h2>Before you get in touch.</h2>
            <div>
              <details><summary>What should I bring to my first appointment?</summary><p>Bring any relevant referral or scan information you have, a list of questions, and comfortable clothing that lets you move easily. Our team can let you know if anything specific is needed.</p></details>
              <details><summary>How long does it take to hear back?</summary><p>Appointment requests are reviewed by our team. We aim to reply within one working day to confirm a suitable time or discuss alternatives.</p></details>
              <details><summary>Can you help me choose a service?</summary><p>Absolutely. Tell us what you would like help with and we can guide you to an appropriate first conversation with a member of our care team.</p></details>
              <details><summary>What if I need to change my appointment?</summary><p>Call or email us as soon as you can. We will help you find another time that works with your schedule.</p></details>
            </div>
          </section>
        </>
      )}
      <footer id="contact">
        <div className="footer-grid">
          <div className="footer-brand">
            <NavLink to="/" className="brand"><i><Activity /></i>Physio<span>Med</span></NavLink>
            <p>Thoughtful physiotherapy and rehabilitation for every stage of your recovery — helping you move freely and live fully.</p>
            <div className="footer-socials">
              <a href="https://facebook.com" aria-label="Facebook">f</a>
              <a href="https://instagram.com" aria-label="Instagram">◎</a>
              <a href="https://linkedin.com" aria-label="LinkedIn">in</a>
            </div>
          </div>
          <div>
            <h3>Quick links</h3>
            <NavLink to="/about">About us</NavLink>
            <NavLink to="/services">Our services</NavLink>
            <NavLink to="/doctors">Our doctors</NavLink>
            <NavLink to="/gallery">Gallery</NavLink>
            <NavLink to="/blog">News & articles</NavLink>
          </div>
          <div>
            <h3>Services</h3>
            <NavLink to="/services">Physiotherapy</NavLink>
            <NavLink to="/services">Sports recovery</NavLink>
            <NavLink to="/services">Pain management</NavLink>
            <NavLink to="/services">Rehabilitation</NavLink>
          </div>
          <div className="footer-contact">
            <h3>Contact us</h3>
            <div><Phone /><span>+1 800 555 0188</span></div>
            <div><Mail /><span>hello@physiomed.example</span></div>
            <div><MapPin /><span>24 Wellness Avenue, New York</span></div>
            <div><Clock /><span>Mon–Fri 8 AM – 7 PM · Sat 9 AM – 4 PM</span></div>
          </div>
          <div className="footer-newsletter">
            <h3>Stay in touch</h3>
            <p>Get gentle recovery tips and clinic updates straight to your inbox.</p>
            <form onSubmit={(e) => { e.preventDefault(); }}>
              <input type="email" placeholder="you@email.com" required />
              <button type="submit">Subscribe <Send size={14} /></button>
            </form>
          </div>
        </div>
        <hr className="footer-divider" />
        <div className="footer-bottom">
          <span className="copyright">© 2026 Physio Med. Frontend demonstration only.</span>
          <div className="footer-socials">
            <a href="https://facebook.com" aria-label="Facebook">f</a>
            <a href="https://instagram.com" aria-label="Instagram">◎</a>
            <a href="https://linkedin.com" aria-label="LinkedIn">in</a>
          </div>
          <button className="footer-backtop" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"><ArrowUp size={16} /></button>
        </div>
      </footer>
      {lightbox && <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}><button aria-label="Close image" onClick={() => setLightbox(null)}><X /></button><img src={lightbox} alt="Expanded clinic gallery" onClick={(e) => e.stopPropagation()} /></div>}
    </div>
  );
}
function Auth({ setLoggedIn, setUser, setDataOwner }) {
  const nav = useNavigate();
  const location = useLocation();
  const mode = location.pathname === "/register" ? "register" : "login";
  const isAdminLogin = location.pathname === "/admin-login";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const notice = location.state?.registered
    ? "Your account is ready. Log in to continue."
    : "";
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const result =
        mode === "register"
          ? await supabase.auth.signUp({
              email: form.email,
              password: form.password,
              options: {
                data: { role: "patient", full_name: form.name },
              },
            })
          : await supabase.auth.signInWithPassword({
              email: form.email,
              password: form.password,
            });
      if (result.error) throw new Error(result.error.message);
      const user = result.data.user;
      const userRole = user?.user_metadata?.role;
      const expectedRole = isAdminLogin ? "admin" : "patient";
      if (mode === "login" && userRole !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(
          isAdminLogin
            ? "This account is not marked as an administrator. Correct its role from an administrator account, then try again."
            : "This account is not marked as a patient. Use the matching portal for its role.",
        );
      }
      setDataOwner(null);
      setUser(user);
      setLoggedIn(true);
      nav(
        userRole === "admin"
          ? "/admin-dashboard"
          : "/dashboard",
        { replace: true },
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to authenticate. Please try again.",
      );
    }
  };
  return (
    <div className="auth auth-v2">
      <header className="auth-top">
        <NavLink to="/" className="brand">
          <i><Activity /></i>
          Physio<span>Med</span>
        </NavLink>
        <NavLink to="/" className="auth-back"><ArrowRight size={15} /> Back to website</NavLink>
      </header>
      <main className="auth-layout">
        <div className="auth-promo">
          <span className="eyebrow">YOUR RECOVERY, YOUR RHYTHM</span>
          <h1>A little stronger, one step at a time.</h1>
          <p>
            Keep your recovery plan close, celebrate the progress you make, and
            stay connected to care that fits your life.
          </p>
          <div className="auth-promo-card">
            <span><HeartPulse /></span>
            <div><strong>Care that moves with you</strong><small>Personalised support for every milestone.</small></div>
            <TrendingUp />
          </div>
          <div className="auth-promo-points">
            <span><Check /> Your plan, all in one place</span>
            <span><Check /> Progress you can feel good about</span>
          </div>
        </div>
        <section className="auth-card">
          <span className="eyebrow">
            {isAdminLogin ? "ADMINISTRATOR ACCESS" : "WELCOME TO PHYSIOMED"}
          </span>
          <h2>
            {mode === "register"
              ? "Create your account"
              : isAdminLogin
                ? "Admin login"
                : "Patient login"}
          </h2>
          <p>
            {mode === "register"
              ? "Start your recovery journey in just a few steps."
              : isAdminLogin
                ? "Sign in with your administrator account to manage the platform."
                : "Log in to pick up right where you left off."}
          </p>
          {notice && <p className="authnotice" role="status">{notice}</p>}
          {mode === "register" && (
            <p className="authnotice" role="note">
              This form creates patient accounts. Admin accounts must be
              provisioned by your system administrator.
            </p>
          )}
          <form onSubmit={submit}>
            {mode === "register" && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Morgan"
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={mode === "register" ? 8 : undefined}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
              />
            </label>
            {error && <p className="autherror" role="alert">{error}</p>}
            <button type="submit" className="primary full">
              {mode === "register"
                ? "Create my account"
                : isAdminLogin
                  ? "Sign in as administrator"
                  : "Log in to my account"}
              <ArrowRight size={16} />
            </button>
          </form>
          <p className="auth-switch">
            {mode === "register" ? "Already have an account?" : "Don’t have an account yet?"}{" "}
            <NavLink to={mode === "register" ? "/login" : "/register"}>
              {mode === "register" ? "Log in" : "Create an account"}
            </NavLink>
          </p>
          {mode === "login" && (
            <p className="auth-switch">
              {isAdminLogin ? "Patient?" : "Administrator?"}{" "}
              <NavLink to={isAdminLogin ? "/login" : "/admin-login"}>
                {isAdminLogin ? "Patient login" : "Admin login"}
              </NavLink>
            </p>
          )}
          {isAdminLogin && (
            <p className="auth-switch">
              Setting up the first administrator?{" "}
              <NavLink to="/admin-setup">Create the first admin account</NavLink>
            </p>
          )}
          <div className="auth-secure"><Check size={14} /> Your recovery journey stays personal and secure.</div>
        </section>
      </main>
    </div>
  );
}
const Page = ({ children }) => (
  <div className="page">
    {children}
    <aside className="care-strip" aria-label="Recovery support">
      <div className="care-strip-icon"><HeartPulse size={19} /></div>
      <div>
        <strong>Your recovery, one step at a time</strong>
        <p>Move within the plan set by your therapist. Stop and seek clinical advice if a movement causes sharp or unusual pain.</p>
      </div>
      <div className="care-strip-links">
        <span><Check size={14} /> Private activity log</span>
        <span><CircleHelp size={14} /> Help is always nearby</span>
      </div>
    </aside>
  </div>
);
function Stat({ icon, label, value, sub, c }) {
  return (
    <div className="stat">
      <i className={c}>{icon}</i>
      <div>
        <small>{label}</small>
        <h3>{value}</h3>
        <p>{sub}</p>
      </div>
    </div>
  );
}
function Title({ title, sub, children }) {
  return (
    <div className="title">
      <div>
        <h3>{title}</h3>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
function Row({ x, toggle }) {
  return (
    <div className="row">
      <i className={"art " + x.c}>
        <Dumbbell size={20} />
      </i>
      <div>
        <b>{x.name}</b>
        <small>
          <Clock size={13} />
          {x.mins} min · {x.reps}
        </small>
      </div>
      <span>{x.level}</span>
      <button
        className={x.done ? "check" : "start"}
        onClick={() => toggle(x.id)}
      >
        {x.done ? <Check size={16} /> : <Play size={14} />}
      </button>
    </div>
  );
}
function Overview({ ex, appointments, toggle, notify, currentUser }) {
  let done = ex.filter((x) => x.done).length;
  const completion = ex.length ? Math.round((done / ex.length) * 100) : 0;
  return (
    <Page>
      <section className="hero">
        <div>
          <small>
            <Calendar size={14} /> {new Date().toLocaleDateString()}
          </small>
          <h2>Welcome, {currentUser?.user_metadata?.full_name || "there"} 👋</h2>
          <p>Small steps every day lead to stronger recovery.</p>
        </div>
        <button
          className="primary"
          onClick={() => notify("Your guided session is ready")}
        >
          <Play size={15} />
          Start today’s session
        </button>
      </section>
      <div className="stats">
        <Stat
          c="teal"
          icon={<Check />}
          label="Today’s completion"
          value={`${completion}%`}
          sub={ex.length ? "Based on your assigned exercises" : "No assigned exercises yet"}
        />
        <Stat
          c="violet"
          icon={<TrendingUp />}
          label="Weekly adherence"
          value="0%"
          sub="No weekly activity recorded yet"
        />
        <Stat
          c="orange"
          icon={<Dumbbell />}
          label="Exercises completed"
          value={`${done}/${ex.length}`}
          sub="Assigned exercises completed"
        />
        <Stat
          c="pink"
          icon={<Flame />}
          label="Current streak"
          value="0 days"
          sub="Complete a session to begin a streak"
        />
      </div>
      <div className="twocol">
        <section className="card">
          <Title title="Today’s therapy plan" sub={`${ex.length} assigned exercises`}>
            <button className="link">
              View all <ChevronRight size={15} />
            </button>
          </Title>
          <div className="chips">
            <b>All</b>
            <span>Pending</span>
            <span>Completed</span>
          </div>
          {ex.slice(0, 4).map((x) => (
            <Row x={x} toggle={toggle} key={x.id} />
          ))}
          {ex.length === 0 && <p>No exercises have been assigned yet.</p>}
        </section>
        <section className="card milestone">
          <i>
            <TrendingUp />
          </i>
          <h3>Your recovery progress</h3>
          <p>Your progress summary will appear here as you record activity.</p>
          <div className="label">
            <span>Weekly goal</span>
            <b>{done} of {ex.length}</b>
          </div>
          <div className="progress">
            <i style={{ width: `${completion}%` }} />
          </div>
          <small>{ex.length ? `${ex.length - done} exercises remaining` : "No weekly goal is set yet"}</small>
        </section>
      </div>
      <section className="card charts">
        <Title title="Your appointments" sub={`${appointments.length} appointment${appointments.length === 1 ? "" : "s"}`} />
        {appointments.length ? appointments.map((appointment) => (
          <div className="row" key={appointment.id}>
            <i className="art teal"><Calendar size={18} /></i>
            <div>
              <b>{appointment.service || appointment.type || "Appointment"}</b>
              <small>
                {appointment.date ? new Date(`${appointment.date}T00:00:00`).toLocaleDateString() : "Date pending"}
                {appointment.time ? ` · ${appointment.time}` : ""}
                {appointment.doctor ? ` · ${appointment.doctor}` : ""}
              </small>
            </div>
            <span>{appointment.status || "pending"}</span>
          </div>
        )) : <p>No appointments have been requested for your account.</p>}
      </section>
      <div className="twocol charts">
        <section className="card">
          <Title
            title="Weekly recovery activity"
            sub="Your completion rate this week"
          >
            <select>
              <option>This week</option>
              <option>This month</option>
            </select>
          </Title>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={week}>
              <CartesianGrid vertical={false} stroke="#edf1f3" />
              <XAxis dataKey="d" axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip />
              <Bar dataKey="value" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <Title
            title="Pain progress"
            sub="Patient-reported entries · 0–10 scale"
          />
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={pain}>
              <CartesianGrid vertical={false} stroke="#edf1f3" />
              <XAxis dataKey="d" axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} />
              <Tooltip />
              <Line dataKey="value" stroke="#7c83fd" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </section>
      </div>
    </Page>
  );
}
function Exercises({ ex, toggle, notify }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [active, setActive] = useState(null);
  let visible = ex.filter(
    (x) =>
      (filter === "All" || (filter === "Completed") === x.done) &&
      x.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Page>
      <Head
        title="My exercises"
        text="Your therapist-prescribed home exercise plan."
        action="Today’s plan"
      />
      <div className="tools">
        <label>
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search exercises"
          />
        </label>
        <div className="chips">
          {["All", "Pending", "Completed"].map((x) => (
            <button
              onClick={() => setFilter(x)}
              className={x === filter ? "on" : ""}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        {visible.map((x) => (
          <article className="exercise" key={x.id}>
            <div className={"cover " + x.c}>
              <Dumbbell size={37} />
              {x.done && (
                <span>
                  <Check size={13} />
                  Completed
                </span>
              )}
            </div>
            <div className="body">
              <div>
                <span>{x.level}</span>
                <button
                  className={x.done ? "check" : "circle"}
                  onClick={() => toggle(x.id)}
                >
                  {x.done && <Check size={15} />}
                </button>
              </div>
              <h3>{x.name}</h3>
              <p>{x.note}</p>
              <small>
                <Clock size={13} />
                {x.mins} min · {x.reps}
              </small>
              <footer>
                <button className="link" onClick={() => setActive(x)}>
                  View details
                </button>
                <button
                  className="primary mini"
                  onClick={() => {
                    setActive(x);
                    notify(x.name + " ready to begin");
                  }}
                >
                  <Play size={13} />
                  Start
                </button>
              </footer>
            </div>
          </article>
        ))}
      </div>
      {!visible.length && (
        <div className="empty">No exercises match this search.</div>
      )}
      {active && (
        <Modal x={active} close={() => setActive(null)} toggle={toggle} />
      )}
    </Page>
  );
}
function Modal({ x, close, toggle }) {
  return (
    <div className="modalbg" onMouseDown={close}>
      <section className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button className="x" onClick={close}>
          <X />
        </button>
        <div className={"video " + x.c}>
          <Play size={29} />
          <span>Guided demonstration</span>
        </div>
        <span>{x.level}</span>
        <h2>{x.name}</h2>
        <p>{x.note}</p>
        <div className="modalmeta">
          <span>
            <Clock /> {x.mins} minutes
          </span>
          <span>
            <Activity /> {x.reps}
          </span>
        </div>
        <h3>How to perform</h3>
        <ol>
          <li>Set up in a comfortable position.</li>
          <li>Move slowly with a controlled range of motion.</li>
          <li>Stop if you feel pain beyond your usual level.</li>
        </ol>
        <div className="warning">
          Follow your therapist-prescribed instructions. This demo does not
          replace professional medical advice.
        </div>
        <button className="primary full" onClick={() => toggle(x.id)}>
          <Check />
          Mark exercise complete
        </button>
      </section>
    </div>
  );
}
function Head({ title, text, action }) {
  return (
    <div className="head">
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {action && (
        <button className="primary">
          <Calendar size={15} />
          {action}
        </button>
      )}
    </div>
  );
}
function Sessions({ ex, toggle, notify }) {
  const [i, setI] = useState(0),
    [run, setRun] = useState(false),
    [sec, setSec] = useState(0),
    [reps, setReps] = useState(0);
  useEffect(() => {
    if (!run) return;
    let t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [run]);
  let x = ex[i];
  if (!x) {
    return (
      <Page>
        <Head title="Guided session" text="Follow along at your own pace." />
        <section className="card">No exercises have been assigned yet.</section>
      </Page>
    );
  }
  return (
    <Page>
      <Head title="Guided session" text="Follow along at your own pace." />
      <div className="session">
        <section className="sessionvideo">
          <div className={"stage " + x.c}>
            <span>
              Exercise {i + 1} of {ex.length}
            </span>
            <Dumbbell size={68} />
          </div>
          <footer>
            <button onClick={() => setI(Math.max(0, i - 1))}>‹ Previous</button>
            <button className="timer" onClick={() => setRun(!run)}>
              {run ? <Pause /> : <Play />}
              {String((sec / 60) | 0).padStart(2, "0")}:
              {String(sec % 60).padStart(2, "0")}
            </button>
            <button onClick={() => setI(Math.min(ex.length - 1, i + 1))}>
              Next ›
            </button>
          </footer>
        </section>
        <section className="sessioncard">
          <span>{x.level}</span>
          <h2>{x.name}</h2>
          <p>{x.note}</p>
          <div className="label">
            <span>Session progress</span>
            <b>
              {i + 1}/{ex.length}
            </b>
          </div>
          <div className="progress">
            <i style={{ width: ((i + 1) / ex.length) * 100 + "%" }} />
          </div>
          <div className="reps">
            <span>Repetitions completed</span>
            <div>
              <button onClick={() => setReps(Math.max(0, reps - 1))}>−</button>
              <b>{reps}</b>
              <button onClick={() => setReps(reps + 1)}>+</button>
            </div>
            <small>Suggested: {x.reps}</small>
          </div>
          <button
            className="primary full"
            onClick={() => {
              toggle(x.id);
              notify("Exercise recorded");
            }}
          >
            <Check />
            Complete exercise
          </button>
          <button
            className="secondary full"
            onClick={() => {
              setRun(false);
              setSec(0);
              setReps(0);
            }}
          >
            Reset timer
          </button>
        </section>
      </div>
    </Page>
  );
}
function Analytics() {
  return (
    <Page>
      <Head
        title="Progress & analytics"
        text="A clear view of your recorded recovery activity."
      />
      <div className="stats">
        <Stat
          c="teal"
          icon={<TrendingUp />}
          label="Plan adherence"
          value="0%"
          sub="No activity recorded yet"
        />
        <Stat
          c="violet"
          icon={<Clock />}
          label="Exercise minutes"
          value="0"
          sub="Recorded minutes"
        />
        <Stat
          c="orange"
          icon={<Check />}
          label="Completed sessions"
          value="0"
          sub="No sessions recorded yet"
        />
        <Stat
          c="pink"
          icon={<Flame />}
          label="Longest streak"
          value="0 days"
          sub="No streak recorded yet"
        />
      </div>
      <div className="twocol charts">
        <section className="card">
          <Title title="Adherence over time" sub="Daily completion rate" />
          <ResponsiveContainer width="100%" height={270}>
            <AreaChart data={week}>
              <XAxis dataKey="d" />
              <YAxis />
              <Tooltip />
              <Area dataKey="value" stroke="#0f766e" fill="#d1fae5" />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="card">
          <Title title="Pain trend" sub="Patient-reported entries" />
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={pain}>
              <XAxis dataKey="d" />
              <YAxis domain={[0, 10]} />
              <Tooltip />
              <Line dataKey="value" stroke="#7c83fd" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </section>
      </div>
    </Page>
  );
}
function Pain({ journal, setJournal, notify }) {
  const [f, setF] = useState({
    date: new Date().toISOString().slice(0, 10),
    area: "",
    pain: 0,
    note: "",
  });
  const save = async () => {
    if (!f.area) return notify("Choose a body area before saving");
    if (!f.note.trim()) return notify("Add a short note before saving");
    const { data, error } = await supabase.from("pain_logs").insert({
      area: f.area,
      pain: f.pain,
      note: f.note.trim(),
      created_at: new Date(`${f.date}T12:00:00`).toISOString(),
    });
    if (error) return notify(error.message);
    const entry = data?.[0];
    if (entry) {
      setJournal((previous) => [
        { ...entry, date: f.date },
        ...previous,
      ]);
    }
    setF({
      date: new Date().toISOString().slice(0, 10),
      area: "",
      pain: 0,
      note: "",
    });
    notify("Pain entry saved");
  };
  return (
    <Page>
      <Head
        title="Pain journal"
        text="Record your symptoms to help guide your next conversation with your care team."
      />
      <div className="pain">
        <section className="card form">
          <Title title="Log how you’re feeling" />
          <label>
            Date
            <input
              type="date"
              value={f.date}
              onChange={(e) => setF({ ...f, date: e.target.value })}
            />
          </label>
          <label>
            Body area
            <select
              value={f.area}
              onChange={(e) => setF({ ...f, area: e.target.value })}
            >
              <option value="">Select area</option>
              <option>Right knee</option>
              <option>Left knee</option>
              <option>Lower back</option>
              <option>Hip</option>
            </select>
          </label>
          <label>
            Pain intensity{" "}
            <b>
              {f.pain}
              <small>/10</small>
            </b>
            <input
              type="range"
              min="0"
              max="10"
              value={f.pain}
              onChange={(e) => setF({ ...f, pain: +e.target.value })}
            />
          </label>
          <label>
            Notes
            <textarea
              value={f.note}
              onChange={(e) => setF({ ...f, note: e.target.value })}
              placeholder="What did you notice today?"
            />
          </label>
          <button className="primary full" onClick={save}>
            Save journal entry
          </button>
          <p className="fine">
            This records patient-reported symptoms and does not replace
            professional medical advice.
          </p>
        </section>
        <section className="card history">
          <Title title="Recent entries" sub="Your saved pain history" />
          {journal.map((x) => (
            <div className="journal" key={x.id}>
              <b>{x.pain}</b>
              <div>
                <strong>{x.area}</strong>
                <p>{x.note}</p>
                <small>{x.date}</small>
              </div>
              <button
                onClick={() => {
                  if (confirm("Delete this entry?")) {
                    supabase
                      .from("pain_logs")
                      .delete()
                      .eq("id", x.id)
                      .then(({ error }) => {
                        if (error) return notify(error.message);
                        setJournal(journal.filter((j) => j.id !== x.id));
                        notify("Entry deleted");
                      });
                  }
                }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </section>
      </div>
    </Page>
  );
}
function Reports({ ex, journal, notify, currentUser }) {
  const csv = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "Date,Body area,Pain,Notes\n" +
            journal
              .map((x) => `${x.date},${x.area},${x.pain},${x.note}`)
              .join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "physiotrack-report.csv";
    a.click();
    notify("CSV report downloaded");
  };
  return (
    <Page>
      <Head
        title="Therapist reports"
        text="Create a local progress summary. Nothing is sent automatically."
      />
      <section className="card report">
        <div className="reporttop">
          <b className="brand">
            <i>
              <Activity />
            </i>
            Physio<span>Track</span>
          </b>
          <span>Account activity</span>
        </div>
        <h2>Recovery progress summary</h2>
        <p>{currentUser?.user_metadata?.full_name || currentUser?.email} · Saved activity summary</p>
        <div className="reportstats">
          <b>
            <small>Weekly adherence</small>0%
          </b>
          <b>
            <small>Completed exercises</small>
            {ex.filter((x) => x.done).length}/{ex.length}
          </b>
          <b>
            <small>Exercise minutes</small>
            {ex.reduce((sum, item) => sum + Number(item.duration || item.mins || 0), 0)} min
          </b>
          <b>
            <small>Average pain entry</small>
            {journal.length
              ? (
                  journal.reduce((a, x) => a + x.pain, 0) / journal.length
                ).toFixed(1)
              : "—"}
            /10
          </b>
        </div>
        {ex.map((x) => (
          <div className="reportrow" key={x.id}>
            {x.name}
            <b>{x.done ? "Completed" : "Planned"}</b>
          </div>
        ))}
        <div className="warning">
          This report contains only activity saved to your account. Review the
          information with your healthcare professional.
        </div>
        <button className="primary" onClick={csv}>
          <Download size={15} />
          Export CSV
        </button>
        <button className="secondary" onClick={() => print()}>
          Print report
        </button>
      </section>
    </Page>
  );
}
function Support() {
  const [open, setOpen] = useState(0);
  const questions = [
    ["How do I complete an exercise?", "Open My exercises, select an exercise and use Start. You can mark it complete after following the instructions."],
    ["What should I do if pain increases?", "Pause the activity and record what you felt in the pain journal. Contact your therapist for personalised guidance if the pain is sharp, new or concerning."],
    ["Can I change my reminder time?", "Yes. Open Settings to choose your preferred reminder time and notification preferences."],
  ];
  return (
    <Page>
      <Head title="Help & support" text="Quick answers and safe guidance for your home recovery routine." />
      <div className="support-grid">
        <section className="card support-card support-main">
          <i><MessageCircle size={23} /></i>
          <span className="eyebrow">CARE TEAM SUPPORT</span>
          <h2>Need help with your plan?</h2>
          <p>Keep a note of the exercise, the time it happened and how you felt. It gives your care team a clearer picture at your next check-in.</p>
          <button className="primary" onClick={() => window.location.href = "mailto:support@physiotrack.app?subject=PhysioTrack%20support%20request"}><Mail size={15} /> Contact support</button>
        </section>
        <section className="card support-card">
          <i className="orange"><CalendarClock size={21} /></i>
          <h3>Before your appointment</h3>
          <ul><li>Complete only comfortable movements.</li><li>Bring your pain journal notes.</li><li>Share any changes in daily activity.</li></ul>
        </section>
      </div>
      <section className="card faq-card">
        <Title title="Frequently asked questions" sub="The most useful answers for getting started" />
        {questions.map(([question, answer], index) => <button className="faq-row" key={question} onClick={() => setOpen(open === index ? -1 : index)}><span><b>{question}</b>{open === index && <small>{answer}</small>}</span><ChevronDown className={open === index ? "faq-open" : ""} size={18} /></button>)}
      </section>
    </Page>
  );
}
function SettingsPage({ notify, currentUser }) {
  const [s, setS] = useState(() =>
    get("pt-settings", {
      reminders: true,
      weekly: true,
      large: false,
      theme: "System",
    }),
  );
  const tog = (k) => setS({ ...s, [k]: !s[k] });
  const Toggle = ({ k, title, text }) => (
    <div className="toggle">
      <div>
        <b>{title}</b>
        <p>{text}</p>
      </div>
      <button onClick={() => tog(k)} className={s[k] ? "on" : ""}>
        <i />
      </button>
    </div>
  );
  return (
    <Page>
      <Head title="Settings" text="Manage your profile and experience." />
      <div className="settings">
        <section className="card form">
          <Title title="Patient profile" />
          <label>
            Display name
            <input defaultValue={currentUser?.user_metadata?.full_name || ""} />
          </label>
          <label>
            Email
            <input defaultValue={currentUser?.email || ""} />
          </label>
          <label>
            Preferred reminder time
            <input type="time" defaultValue="08:00" />
          </label>
        </section>
        <section className="card">
          <Title title="Notifications" />
          <Toggle
            k="reminders"
            title="Exercise reminders"
            text="Receive a reminder for your daily plan."
          />
          <Toggle
            k="weekly"
            title="Weekly check-in"
            text="See a summary of your weekly activity."
          />
        </section>
        <section className="card form">
          <Title title="Accessibility" />
          <Toggle
            k="large"
            title="Larger interface text"
            text="Improve readability across the portal."
          />
          <label>
            Theme
            <select
              value={s.theme}
              onChange={(e) => setS({ ...s, theme: e.target.value })}
            >
              <option>System</option>
              <option>Light</option>
              <option>Dark</option>
            </select>
          </label>
        </section>
      </div>
      <button
        className="primary"
        onClick={() => {
          localStorage.setItem("pt-settings", JSON.stringify(s));
          notify("Settings saved");
        }}
      >
        Save changes
      </button>
    </Page>
  );
}
export default App;
