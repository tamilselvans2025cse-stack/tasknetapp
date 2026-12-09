import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Circle,
  Clock3,
  Leaf,
  ListTodo,
  LockKeyhole,
  LogOut,
  Mail,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";
  const submit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");
    setBusy(true);

    try {
      if (register && !form.name.trim()) throw new Error("Please enter your name.");
      let data;

      if (register) {
        // SIGNUP
        const result = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            data: {
              name: form.name,
            },
          },
        });

        data = result.data;

        if (result.error) throw result.error;
      } else {
        // LOGIN
        const result = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        });

        data = result.data;

        if (result.error) throw result.error;
      }

      // Email confirmation may be required before Supabase creates a session.
      if (!data.session) {
        setMessage("Check your email to verify your account!");
        return;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand" href="#">
          <span className="brand-mark">
            <Leaf size={19} />
          </span>{" "}
          tasknest
        </a>
        <div className="story-copy">
          <span className="eyebrow">
            <Sparkles size={14} /> A LITTLE MORE ROOM TO THINK
          </span>
          <h1>
            Make space for
            <br />
            <em>what matters.</em>
          </h1>
          <p>
            Your plans, in one calm place. Start small, keep going, and let the
            little wins add up.
          </p>
          <div className="story-note">
            <span className="note-icon">
              <Check size={17} />
            </span>
            <span>
              <b>One thing at a time.</b>
              <small>You’ve got this part covered.</small>
            </span>
            <span className="note-spark">✳</span>
          </div>
        </div>
        <div className="story-footer">
          <span>LESS NOISE, MORE DOING.</span>
          <span>
            EST. TODAY <span className="footer-dot">●</span>
          </span>
        </div>
      </section>
      <section className="auth-side">
        <div className="auth-card">
          <div className="mobile-brand">
            <span className="brand-mark">
              <Leaf size={19} />
            </span>{" "}
            tasknest
          </div>
          <span className="auth-kicker">
            {register ? "A FRESH START" : "WELCOME BACK"}
          </span>
          <h2>{register ? "Create your account" : "Good to see you."}</h2>
          <p className="auth-subtitle">
            {register
              ? "A little space for all the things on your mind."
              : "Pick up right where you left off."}
          </p>
          <form onSubmit={submit}>
            {register && (
              <label>
                Your name
                <div className="input-wrap">
                  <input
                    autoComplete="name"
                    placeholder="What should we call you?"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={60}
                  />
                </div>
              </label>
            )}
            <label>
              Email address
              <div className="input-wrap">
                <Mail size={17} />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </label>
            <label>
              Password
              <div className="input-wrap">
                <LockKeyhole size={17} />
                <input
                  type="password"
                  autoComplete={register ? "new-password" : "current-password"}
                  placeholder={
                    register ? "At least 8 characters" : "Your password"
                  }
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                  minLength={register ? 8 : undefined}
                />
              </div>
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            {message && <div className="form-success">{message}</div>}
            <button className="primary-btn auth-submit" disabled={busy}>
              {busy ? "One moment…" : register ? "Create account" : "Sign in"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {register ? "Already have an account?" : "New around here?"}{" "}
            <button
              onClick={() => {
                setMode(register ? "login" : "register");
                setError("");
              }}
            >
              {" "}
              {register ? "Sign in" : "Create an account"}
            </button>
          </div>
          <div className="privacy-note">
            <LockKeyhole size={13} /> Your tasks are private to your account.
          </div>
        </div>
        <div className="auth-bottom">
          MADE FOR REAL LIFE <span>✳</span> ONE DAY AT A TIME
        </div>
      </section>
    </main>
  );
}

function Dashboard({ session, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const token = session.access_token;
  useEffect(() => {
    request("/tasks", { token })
      .then(setTasks)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);
  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          filter === "all" ||
          (filter === "active" ? !task.completed : task.completed),
      ),
    [tasks, filter],
  );
  const addTask = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      const task = await request("/tasks", {
        token,
        method: "POST",
        body: JSON.stringify({ title: draft }),
      });
      setTasks([task, ...tasks]);
      setDraft("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (task) => {
    if (task.completed) return;
    try {
      const updated = await request(`/tasks/${task._id}`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ completed: !task.completed }),
      });
      setTasks((current) =>
        current.map((item) => (item._id === task._id ? updated : item)),
      );
    } catch (err) {
      setError(err.message);
    }
  };
  const remove = async (id) => {
    try {
      await request(`/tasks/${id}`, { token, method: "DELETE" });
      setTasks((current) => current.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };
  const date = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark">
            <Leaf size={19} />
          </span>{" "}
          tasknest
        </a>
        <div className="side-label">YOUR SPACE</div>
        <nav>
          <button className="nav-item active">
            <ListTodo size={18} /> My tasks <span>{remaining}</span>
          </button>
        </nav>
        <div className="side-bottom">
          <div className="side-quote">
            <span>“</span>
            <p>Small steps still move you forward.</p>
            <small>A GENTLER REMINDER</small>
          </div>
          <div className="profile">
            <div className="avatar">
              {session.user.name.charAt(0).toUpperCase()}
            </div>
            <div className="profile-text">
              <b>{session.user.name}</b>
              <small>{session.user.email}</small>
            </div>
            <button
              title="Sign out"
              className="icon-button logout"
              onClick={onLogout}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <span className="crumb">
            YOUR SPACE <span>/</span> MY TASKS
          </span>
          <span className="top-date">
            <Clock3 size={15} /> {date}
          </span>
        </header>
        <div className="dashboard-content">
          <div className="greeting">
            <div>
              <span className="eyebrow">
                A FRESH PAGE, EVERY DAY <span className="tiny-star">✳</span>
              </span>
              <h1>
                Let’s make it <em>count.</em>
              </h1>
              <p>
                A little progress is still progress,{" "}
                {session.user.name.split(" ")[0]}.
              </p>
            </div>
            <div className="progress-card">
              <div className="progress-top">
                <span>YOUR MOMENTUM</span>
                <span className="progress-icon">
                  <Sparkles size={15} />
                </span>
              </div>
              <div className="progress-count">
                {completed}
                <small> / {tasks.length} done</small>
              </div>
              <div className="progress-bar">
                <span
                  style={{
                    width: `${tasks.length ? (completed / tasks.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="progress-caption">
                {tasks.length
                  ? remaining
                    ? `${remaining} more to go at your pace`
                    : "Look at you, all caught up!"
                  : "Your first little win is waiting"}
              </div>
            </div>
          </div>
          <section className="tasks-card">
            <div className="tasks-heading">
              <div>
                <span className="section-eyebrow">THE LIST</span>
                <h2>
                  Today’s tasks <span>{remaining}</span>
                </h2>
              </div>
              <div className="filters">
                <button
                  className={filter === "all" ? "selected" : ""}
                  onClick={() => setFilter("all")}
                >
                  All <span>{tasks.length}</span>
                </button>
                <button
                  className={filter === "active" ? "selected" : ""}
                  onClick={() => setFilter("active")}
                >
                  To do <span>{remaining}</span>
                </button>
                <button
                  className={filter === "completed" ? "selected" : ""}
                  onClick={() => setFilter("completed")}
                >
                  Done <span>{completed}</span>
                </button>
              </div>
            </div>
            <form className="add-task" onSubmit={addTask}>
              <Plus size={19} />
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add something to your list…"
                maxLength={160}
                aria-label="New task"
              />
              <button
                type="submit"
                disabled={busy || !draft.trim()}
                aria-label="Add task"
              >
                <ArrowUpRight size={18} />
              </button>
            </form>
            {error && (
              <div className="inline-error" role="alert">
                {error}
              </div>
            )}
            <div className="task-list">
              {loading ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Circle size={22} />
                  </span>
                  <b>Getting your list ready…</b>
                  <p>Just a little moment.</p>
                </div>
              ) : visibleTasks.length ? (
                visibleTasks.map((task) => (
                  <article
                    className={`task-row ${task.completed ? "is-done" : ""}`}
                    key={task._id}
                  >
                    <button
                      className="task-check"
                      onClick={() => toggle(task)}
                      disabled={task.completed}
                      aria-label={
                        task.completed ? "Completed" : "Mark complete"
                      }
                      title={
                        task.completed
                          ? "This task is in Done"
                          : "Mark complete"
                      }
                    >
                      {task.completed ? <Check size={15} /> : null}
                    </button>
                    <span className="task-title">{task.title}</span>
                    <span className="task-date">
                      {new Intl.DateTimeFormat("en", {
                        month: "short",
                        day: "numeric",
                      }).format(new Date(task.createdAt))}
                    </span>
                    <button
                      className="icon-button delete-task"
                      onClick={() => remove(task._id)}
                      title="Delete task"
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">
                    {filter === "completed" ? (
                      <CheckCheck size={22} />
                    ) : (
                      <Sparkles size={21} />
                    )}
                  </span>
                  <b>
                    {filter === "completed"
                      ? "Nothing checked off just yet."
                      : filter === "active"
                        ? "You’re all caught up."
                        : "A little room to breathe."}
                  </b>
                  <p>
                    {filter === "completed"
                      ? "Your finished tasks will find a home here."
                      : filter === "active"
                        ? "Enjoy the quiet. You’ve earned it."
                        : "Add a task above whenever you’re ready."}
                  </p>
                </div>
              )}
            </div>
            <div className="list-footer">
              <span>
                <span className="green-dot" />{" "}
                {remaining
                  ? `${remaining} ${remaining === 1 ? "thing" : "things"} still in motion`
                  : "A clear list. A clear mind."}
              </span>
              <span>
                TAKE IT ONE STEP AT A TIME <ArrowDown size={13} />
              </span>
            </div>
          </section>
          <footer className="dashboard-footer">
            <span>
              MAKE ROOM FOR WHAT MATTERS <span>✳</span>
            </span>
            <span>YOU’RE DOING JUST FINE.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived = true;
      setSession(nextSession);
      setAuthReady(true);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!authEventReceived) setSession(data.session);
      if (error) setAuthError(error.message);
      setAuthReady(true);
    }).catch((error) => {
      setAuthError(error.message || "Could not restore your session.");
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    setAuthError("");
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  };

  if (!authReady) return <main className="auth-page"><p role="status">Restoring your session…</p></main>;
  if (authError && !session) return <main className="auth-page"><p className="form-error" role="alert">{authError}</p><AuthScreen /></main>;

  const user = session?.user;
  const dashboardSession = session && {
    ...session,
    user: {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.name || user.email,
    },
  };
  return dashboardSession ? <Dashboard session={dashboardSession} onLogout={logout} /> : <AuthScreen />;
}
