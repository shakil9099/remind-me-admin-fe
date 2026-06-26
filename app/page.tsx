"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import {
  BarChart3,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

type AuthResponse = {
  token: string;
  username: string;
  mustChangePassword: boolean;
};

type MeResponse = {
  username: string;
  mustChangePassword: boolean;
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  lastLoginAt: string;
  createdAt: string;
  updatedAt?: string;
};

type UsersResponse = {
  users: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type UserResponse = {
  user: AdminUser;
};

type SeriesPoint = {
  date: string;
  count: number;
};

type AnalyticsResponse = {
  range: {
    startDate: string;
    endDate: string;
  };
  usersJoined: SeriesPoint[];
  reminders: {
    upcoming: SeriesPoint[];
    notCompleted: SeriesPoint[];
    completed: SeriesPoint[];
  };
  totals: {
    usersJoined: number;
    upcoming: number;
    notCompleted: number;
    completed: number;
  };
};

type ApiErrorResponse = {
  message?: string;
};

type DashboardView = "users" | "analytics" | "profile";

const tokenKey = "remind-me-admin-token";
const apiUrl = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? "http://localhost:4001";
const usersPageSize = 10;

async function readJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("Admin API returned an unexpected response. Check NEXT_PUBLIC_ADMIN_API_URL.");
  }

  return (await response.json()) as T;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function defaultDateRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return {
    startDate: dayKey(start),
    endDate: dayKey(end),
  };
}

function buildQuery(startDate: string, endDate: string) {
  return new URLSearchParams({ startDate, endDate }).toString();
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [activeView, setActiveView] = useState<DashboardView>("users");

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [startDate, setStartDate] = useState(() => defaultDateRange().startDate);
  const [endDate, setEndDate] = useState(() => defaultDateRange().endDate);
  const [analytics, setAnalytics] = useState<AnalyticsResponse>();
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const [selectedUser, setSelectedUser] = useState<AdminUser>();
  const [selectedUserAnalytics, setSelectedUserAnalytics] = useState<AnalyticsResponse>();
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    const savedToken = window.localStorage.getItem(tokenKey);
    if (!savedToken) {
      return;
    }

    async function verifySavedSession() {
      setIsLoading(true);

      try {
        const response = await fetch(`${apiUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${savedToken}` },
        });

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const data = await readJson<MeResponse>(response);
        setToken(savedToken);
        setUsername(data.username);
        setMustChangePassword(data.mustChangePassword);
        setIsAuthenticated(true);
      } catch {
        window.localStorage.removeItem(tokenKey);
      } finally {
        setIsLoading(false);
      }
    }

    void verifySavedSession();
  }, []);

  useEffect(() => {
    if (!token || !isAuthenticated || mustChangePassword) {
      return;
    }

    async function loadUsers() {
      setIsUsersLoading(true);
      setUsersError("");

      try {
        const response = await fetch(
          `${apiUrl}/api/users?page=${usersPage}&limit=${usersPageSize}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        if (!response.ok) {
          const error = await readJson<ApiErrorResponse>(response);
          throw new Error(error.message ?? "Unable to load users");
        }

        const data = await readJson<UsersResponse>(response);
        setUsers(data.users);
        setUsersTotal(data.pagination.total);
        setUsersTotalPages(data.pagination.totalPages);
      } catch (error) {
        setUsersError(error instanceof Error ? error.message : "Unable to load users");
      } finally {
        setIsUsersLoading(false);
      }
    }

    void loadUsers();
  }, [isAuthenticated, mustChangePassword, token, usersPage]);

  useEffect(() => {
    if (!token || !isAuthenticated || mustChangePassword || activeView !== "analytics") {
      return;
    }

    async function loadAnalytics() {
      setIsAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const response = await fetch(
          `${apiUrl}/api/analytics?${buildQuery(startDate, endDate)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (!response.ok) {
          const error = await readJson<ApiErrorResponse>(response);
          throw new Error(error.message ?? "Unable to load analytics");
        }

        setAnalytics(await readJson<AnalyticsResponse>(response));
      } catch (error) {
        setAnalyticsError(error instanceof Error ? error.message : "Unable to load analytics");
      } finally {
        setIsAnalyticsLoading(false);
      }
    }

    void loadAnalytics();
  }, [activeView, endDate, isAuthenticated, mustChangePassword, startDate, token]);

  useEffect(() => {
    if (!token || !selectedUser || activeView !== "profile") {
      return;
    }
    const user = selectedUser;

    async function loadProfileAnalytics() {
      setIsProfileLoading(true);
      setProfileError("");

      try {
        const response = await fetch(
          `${apiUrl}/api/analytics/users/${user.id}?${buildQuery(startDate, endDate)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (!response.ok) {
          const error = await readJson<ApiErrorResponse>(response);
          throw new Error(error.message ?? "Unable to load user analytics");
        }

        setSelectedUserAnalytics(await readJson<AnalyticsResponse>(response));
      } catch (error) {
        setProfileError(error instanceof Error ? error.message : "Unable to load user analytics");
      } finally {
        setIsProfileLoading(false);
      }
    }

    void loadProfileAnalytics();
  }, [activeView, endDate, selectedUser, startDate, token]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const response = await fetch(`${apiUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
      const error = await readJson<ApiErrorResponse>(response);
      setMessage(error.message ?? "Unable to log in");
      return;
    }

    const auth = await readJson<AuthResponse>(response);
    window.localStorage.setItem(tokenKey, auth.token);
    setToken(auth.token);
    setUsername(auth.username);
    setCurrentPassword(password);
    setPassword("");
    setMustChangePassword(auth.mustChangePassword);
    setIsAuthenticated(true);
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const response = await fetch(`${apiUrl}/api/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!response.ok) {
      const error = await readJson<ApiErrorResponse>(response);
      setMessage(error.message ?? "Unable to update password");
      return;
    }

    const auth = await readJson<AuthResponse>(response);
    window.localStorage.setItem(tokenKey, auth.token);
    setToken(auth.token);
    setMustChangePassword(false);
    setCurrentPassword("");
    setNewPassword("");
    setMessage("Password updated successfully.");
  }

  async function openUserProfile(user: AdminUser) {
    setActiveView("profile");
    setSelectedUser(user);
    setSelectedUserAnalytics(undefined);
    setProfileError("");

    if (!token) {
      return;
    }

    try {
      const response = await fetch(`${apiUrl}/api/users/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        return;
      }
      const data = await readJson<UserResponse>(response);
      setSelectedUser(data.user);
    } catch {
      // The list row already has enough profile data to render.
    }
  }

  function logout() {
    window.localStorage.removeItem(tokenKey);
    setToken(null);
    setIsAuthenticated(false);
    setMustChangePassword(false);
    setPassword("");
    setCurrentPassword("");
    setNewPassword("");
    setUsers([]);
    setUsersPage(1);
    setUsersTotal(0);
    setUsersTotalPages(1);
    setUsersError("");
    setAnalytics(undefined);
    setSelectedUser(undefined);
    setSelectedUserAnalytics(undefined);
    setActiveView("users");
    setMessage("");
  }

  if (isLoading) {
    return <main className="shell center">Loading admin panel...</main>;
  }

  if (isAuthenticated && !mustChangePassword) {
    return (
      <main className="adminShell">
        <aside className="sidebar">
          <div className="sidebarBrand">
            <div className="brandMark small">
              <BellRing size={22} aria-hidden />
            </div>
            <div>
              <p className="eyebrow">Remind Me</p>
              <strong>Admin</strong>
            </div>
          </div>

          <nav className="sideNav" aria-label="Admin sections">
            <button
              className={`sideNavItem ${activeView === "users" || activeView === "profile" ? "active" : ""}`}
              type="button"
              onClick={() => setActiveView("users")}
            >
              <Users size={18} aria-hidden />
              Users
            </button>
            <button
              className={`sideNavItem ${activeView === "analytics" ? "active" : ""}`}
              type="button"
              onClick={() => setActiveView("analytics")}
            >
              <BarChart3 size={18} aria-hidden />
              Analytics
            </button>
          </nav>
        </aside>

        <section className="contentPanel">
          <header className="contentHeader">
            <div className="titleGroup">
              {activeView === "profile" ? (
                <button
                  className="iconBackButton"
                  type="button"
                  onClick={() => setActiveView("users")}
                  aria-label="Back to users"
                >
                  <ChevronLeft size={20} aria-hidden />
                </button>
              ) : null}
              <div>
              <p className="eyebrow">Dashboard</p>
              <h1>
                {activeView === "analytics"
                  ? "Analytics"
                  : activeView === "profile"
                    ? "User Profile"
                    : "Users"}
              </h1>
              </div>
            </div>
            <button className="secondaryButton compact" type="button" onClick={logout}>
              <LogOut size={18} aria-hidden />
              Log out
            </button>
          </header>

          {activeView === "analytics" ? (
            <AnalyticsView
              analytics={analytics}
              error={analyticsError}
              loading={isAnalyticsLoading}
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
          ) : activeView === "profile" && selectedUser ? (
            <ProfileView
              user={selectedUser}
              analytics={selectedUserAnalytics}
              error={profileError}
              loading={isProfileLoading}
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
          ) : (
            <UsersView
              users={users}
              usersTotal={usersTotal}
              usersPage={usersPage}
              usersTotalPages={usersTotalPages}
              isUsersLoading={isUsersLoading}
              usersError={usersError}
              onUserClick={openUserProfile}
              onPrevious={() => setUsersPage((page) => Math.max(1, page - 1))}
              onNext={() => setUsersPage((page) => Math.min(usersTotalPages, page + 1))}
            />
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="shell">
      <section className="panel">
        <div className="brandRow">
          <div className="brandMark">
            <BellRing size={28} aria-hidden />
          </div>
          <div>
            <p className="eyebrow">Remind Me</p>
            <h1>Admin Panel</h1>
          </div>
        </div>

        {!isAuthenticated ? (
          <form className="form" onSubmit={login}>
            <label>
              Username
              <span className="inputWrap">
                <UserRound size={18} aria-hidden />
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  required
                />
              </span>
            </label>

            <label>
              Password
              <span className="inputWrap">
                <Lock size={18} aria-hidden />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  className="iconButton"
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                </button>
              </span>
            </label>

            {message ? <p className="error">{message}</p> : null}
            <button className="primaryButton" type="submit">
              Log in
            </button>
          </form>
        ) : mustChangePassword ? (
          <form className="form" onSubmit={changePassword}>
            <div className="notice">
              <ShieldCheck size={20} aria-hidden />
              <span>Change the default password to continue.</span>
            </div>

            <label>
              Current password
              <span className="inputWrap">
                <Lock size={18} aria-hidden />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </span>
            </label>

            <label>
              New password
              <span className="inputWrap">
                <Lock size={18} aria-hidden />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </span>
            </label>

            {message ? <p className="error">{message}</p> : null}
            <button className="primaryButton" type="submit">
              Update password
            </button>
          </form>
        ) : null}
      </section>
    </main>
  );
}

function UsersView({
  users,
  usersTotal,
  usersPage,
  usersTotalPages,
  isUsersLoading,
  usersError,
  onUserClick,
  onPrevious,
  onNext,
}: {
  users: AdminUser[];
  usersTotal: number;
  usersPage: number;
  usersTotalPages: number;
  isUsersLoading: boolean;
  usersError: string;
  onUserClick: (user: AdminUser) => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <div className="summaryRow">
        <Metric label="Total users" value={usersTotal} />
      </div>

      <section className="usersSection">
        <div className="sectionHeader">
          <div>
            <h2>Users</h2>
            <p>Click a user to open their profile and analytics.</p>
          </div>
          <span>
            Page {usersPage} of {usersTotalPages}
          </span>
        </div>

        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Last login</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {isUsersLoading ? (
                <TableState>Loading users...</TableState>
              ) : usersError ? (
                <TableState isError>{usersError}</TableState>
              ) : users.length === 0 ? (
                <TableState>No users found.</TableState>
              ) : (
                users.map((user) => (
                  <tr
                    className="clickableRow"
                    key={user.id}
                    onClick={() => onUserClick(user)}
                    tabIndex={0}
                  >
                    <td>
                      <UserCell user={user} />
                    </td>
                    <td>{user.email}</td>
                    <td>{formatDate(user.lastLoginAt)}</td>
                    <td>{formatDate(user.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <button
            className="secondaryButton compact"
            type="button"
            onClick={onPrevious}
            disabled={usersPage <= 1 || isUsersLoading}
          >
            <ChevronLeft size={18} aria-hidden />
            Previous
          </button>
          <button
            className="secondaryButton compact"
            type="button"
            onClick={onNext}
            disabled={usersPage >= usersTotalPages || isUsersLoading}
          >
            Next
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </section>
    </>
  );
}

function AnalyticsView({
  analytics,
  error,
  loading,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: {
  analytics?: AnalyticsResponse;
  error: string;
  loading: boolean;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}) {
  return (
    <>
      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={onStartDateChange}
        onEndDateChange={onEndDateChange}
      />
      <AnalyticsContent analytics={analytics} error={error} loading={loading} />
    </>
  );
}

function ProfileView({
  user,
  analytics,
  error,
  loading,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: {
  user: AdminUser;
  analytics?: AnalyticsResponse;
  error: string;
  loading: boolean;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}) {
  return (
    <>
      <section className="profileHeader">
        <div className="profileCard">
          <UserCell user={user} />
          <div className="profileMeta">
            <span>{user.email}</span>
            <span>Joined {formatDate(user.createdAt)}</span>
          </div>
        </div>
      </section>
      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={onStartDateChange}
        onEndDateChange={onEndDateChange}
      />
      <AnalyticsContent analytics={analytics} error={error} loading={loading} />
    </>
  );
}

function AnalyticsContent({
  analytics,
  error,
  loading,
}: {
  analytics?: AnalyticsResponse;
  error: string;
  loading: boolean;
}) {
  if (loading && !analytics) {
    return <section className="usersSection chartState">Loading analytics...</section>;
  }

  if (error) {
    return <section className="usersSection chartState error">{error}</section>;
  }

  if (!analytics) {
    return <section className="usersSection chartState">No analytics available.</section>;
  }

  return (
    <>
      <div className="summaryRow analyticsSummary">
        <Metric label="Users joined" value={analytics.totals.usersJoined} />
        <Metric label="Upcoming" value={analytics.totals.upcoming} />
        <Metric label="Not completed" value={analytics.totals.notCompleted} />
        <Metric label="Completed" value={analytics.totals.completed} />
      </div>

      <section className="chartGrid">
        <ChartPanel
          title="Users joined"
          subtitle={`${analytics.range.startDate} to ${analytics.range.endDate}`}
        >
          <BarChart data={analytics.usersJoined} color="#155e63" />
        </ChartPanel>
        <ChartPanel
          title="Reminder task status"
          subtitle="Upcoming, not completed, and completed"
        >
          <LineChart
            series={[
              { label: "Upcoming", color: "#155e63", data: analytics.reminders.upcoming },
              { label: "Not completed", color: "#b54708", data: analytics.reminders.notCompleted },
              { label: "Completed", color: "#027a48", data: analytics.reminders.completed },
            ]}
          />
        </ChartPanel>
      </section>
    </>
  );
}

function DateRangeFilter({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}) {
  return (
    <section className="filterBar">
      <label>
        Start date
        <input
          type="date"
          value={startDate}
          max={endDate}
          onChange={(event) => onStartDateChange(event.target.value)}
        />
      </label>
      <label>
        End date
        <input
          type="date"
          value={endDate}
          min={startDate}
          onChange={(event) => onEndDateChange(event.target.value)}
        />
      </label>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function UserCell({ user }: { user: AdminUser }) {
  return (
    <div className="userCell">
      {user.avatarUrl ? (
        <span
          className="avatarImage"
          style={{ backgroundImage: `url(${user.avatarUrl})` }}
          aria-hidden
        />
      ) : (
        <span>{user.name.slice(0, 1).toUpperCase()}</span>
      )}
      <strong>{user.name}</strong>
    </div>
  );
}

function TableState({
  children,
  isError = false,
}: {
  children: ReactNode;
  isError?: boolean;
}) {
  return (
    <tr>
      <td colSpan={4} className={`tableState ${isError ? "error" : ""}`}>
        {children}
      </td>
    </tr>
  );
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="usersSection chartPanel">
      <div className="sectionHeader">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function BarChart({ data, color }: { data: SeriesPoint[]; color: string }) {
  const width = 720;
  const height = 260;
  const padding = 28;
  const max = Math.max(1, ...data.map((point) => point.count));
  const barWidth = Math.max(3, (width - padding * 2) / Math.max(1, data.length) - 4);

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img">
      <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} />
      {data.map((point, index) => {
        const x = padding + index * ((width - padding * 2) / Math.max(1, data.length));
        const barHeight = ((height - padding * 2) * point.count) / max;
        return (
          <rect
            key={point.date}
            x={x}
            y={height - padding - barHeight}
            width={barWidth}
            height={barHeight}
            rx={3}
            fill={color}
          />
        );
      })}
    </svg>
  );
}

function LineChart({
  series,
}: {
  series: Array<{ label: string; color: string; data: SeriesPoint[] }>;
}) {
  const width = 720;
  const height = 280;
  const padding = 32;
  const max = Math.max(1, ...series.flatMap((item) => item.data.map((point) => point.count)));
  const totalPoints = Math.max(1, series[0]?.data.length ?? 1);

  function toPath(data: SeriesPoint[]) {
    return data
      .map((point, index) => {
        const x = padding + (index * (width - padding * 2)) / Math.max(1, totalPoints - 1);
        const y = height - padding - (point.count * (height - padding * 2)) / max;
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  }

  return (
    <div>
      <div className="chartLegend">
        {series.map((item) => (
          <span key={item.label}>
            <i style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
      <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img">
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} />
        {series.map((item) => (
          <path key={item.label} d={toPath(item.data)} fill="none" stroke={item.color} strokeWidth="3" />
        ))}
      </svg>
    </div>
  );
}
