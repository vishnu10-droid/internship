import { FormEvent, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Activity, ArrowRight } from "lucide-react";
import { supabase } from "../../supabase";

type AdminUser = {
  id: string;
  email: string;
  user_metadata: { role: "admin"; full_name: string };
};

interface AdminSetupPageProps {
  setLoggedIn: (loggedIn: boolean) => void;
  setUser: (user: AdminUser) => void;
  setDataOwner: (id: string | null) => void;
}

export function AdminSetupPage({
  setLoggedIn,
  setUser,
  setDataOwner,
}: AdminSetupPageProps) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const form = event.currentTarget;
    const values = new FormData(form);
    const result = await supabase.admin.createFirstAccount(
      {
        full_name: String(values.get("full_name") || ""),
        email: String(values.get("email") || ""),
        password: String(values.get("password") || ""),
      },
      String(values.get("setup_key") || ""),
    );

    if (result.error || !result.data.user) {
      setError(result.error?.message || "Unable to create the administrator account.");
      setIsSubmitting(false);
      return;
    }

    setUser(result.data.user as AdminUser);
    setDataOwner(null);
    setLoggedIn(true);
    navigate("/admin-dashboard", { replace: true });
  };

  return (
    <div className="auth auth-v2">
      <header className="auth-top">
        <NavLink to="/" className="brand">
          <i><Activity /></i>
          Physio<span>Med</span>
        </NavLink>
        <NavLink to="/admin-login" className="auth-back">
          <ArrowRight size={15} /> Admin login
        </NavLink>
      </header>
      <main className="auth-layout">
        <section className="auth-card">
          <span className="eyebrow">SECURE ADMINISTRATOR SETUP</span>
          <h1>Create the first admin account</h1>
          <p>
            Use the setup key configured privately on the backend. This one-time
            setup works only before the first administrator exists.
          </p>
          <form onSubmit={submit}>
            <label>
              Full name
              <input name="full_name" autoComplete="name" required />
            </label>
            <label>
              Email address
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Admin password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
              <small>Use at least 12 characters.</small>
            </label>
            <label>
              Backend setup key
              <input name="setup_key" type="password" autoComplete="off" required />
              <small>This key is not saved in the browser.</small>
            </label>
            {error && <p className="autherror" role="alert">{error}</p>}
            <button type="submit" className="primary full" disabled={isSubmitting}>
              {isSubmitting ? "Creating administrator…" : "Create admin account"}
              <ArrowRight size={16} />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
