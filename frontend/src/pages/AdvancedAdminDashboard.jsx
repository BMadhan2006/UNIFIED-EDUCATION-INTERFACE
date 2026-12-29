import PerformancePrediction from "../components/PerformancePrediction";
import ChatBot from "../components/ChatBot";
import { downloadAdminCsv } from "../utils/adminCsvReport";
import { downloadAdminExcel } from "../utils/adminExcelReport";
import { downloadAdminPdf } from "../utils/adminPdfReport";
import DepartmentComparisonChart from "../components/DepartmentComparisonChart";
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/advancedAdminDashboard.css";
import { FiUsers, FiUser, FiHeart, FiGrid, FiBookOpen, FiClipboard, FiUserCheck, FiActivity, FiBarChart2, FiAward, FiUserPlus, FiBriefcase, FiLayers, FiHome, FiDollarSign, FiSettings, FiMonitor, FiLogOut, FiRefreshCw } from "react-icons/fi";

function NavIcon({ name }) {
  const icons = { overview: FiHome, departments: FiGrid, attendance: FiClipboard, academics: FiBarChart2, finance: FiDollarSign, accounts: FiUsers, operations: FiSettings, management: FiMonitor, logout: FiLogOut, refresh: FiRefreshCw };
  const Icon = icons[name] || FiLayers;
  return <Icon className="aad-nav-icon" aria-hidden="true" />;
}

function MetricIcon({ label }) {
  const icons = {
    "Total Students": FiUsers,
    "Teaching Staff": FiUser,
    "Parents": FiHeart,
    "Departments": FiGrid,
    "Courses": FiBookOpen,
    "Active Enrollments": FiClipboard,
    "Registered Users": FiUserCheck,
    "Attendance Rate": FiActivity,
    "Average Marks": FiBarChart2,
    "Marks Pass Rate": FiAward,
    "Admissions": FiUserPlus,
    "Placement Records": FiBriefcase
  };
  const Icon = icons[label] || FiLayers;
  return <Icon className="aad-metric-icon" aria-hidden="true" />;
}


const tabs = [
  ["overview", "Overview"],
  ["departments", "Departments"],
  ["attendance", "Attendance"],
  ["academics", "Academic Performance"],
  ["finance", "Financial Analytics"],
  ["accounts", "Account Management"],
  ["operations", "Institution Operations"],
];

const number = (value) =>
  value == null ? "—" : Number(value).toLocaleString("en-IN");

const percent = (value) =>
  value == null ? "—" : `${Number(value).toFixed(2)}%`;

const money = (value) =>
  value == null
    ? "—"
    : Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      });

function MetricGrid({ items }) {
  return (
    <div className="aad-metric-grid">
      {items.map(([label, value]) => (
        <article className="aad-metric" key={label}>
          <span className="aad-metric-label">{label}<MetricIcon label={label} /></span>
          <h2>{value}</h2>
        </article>
      ))}
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="aad-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function DataTable({ columns, rows, rowKey }) {
  return (
    <div className="aad-table-wrap">
      <table className="aad-table">
        <thead>
          <tr>
            {columns.map(([key, label]) => (
              <th key={key}>{label}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map(([key]) => (
                <td key={key}>
                  {key === rowKey
                    ? row[key]
                    : typeof row[key] === "number"
                    ? number(row[key])
                    : row[key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}

          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length}>
                No records available.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function StatusPanel({ title, rows }) {
  return (
    <Panel title={title}>
      <DataTable
        columns={[
          ["status", "Status"],
          ["total", "Total"],
        ]}
        rows={rows}
        rowKey="status"
      />
    </Panel>
  );
}

function AdvancedAdminDashboard() {
  const navigate = useNavigate();

  const token = sessionStorage.getItem("token");
  const role = sessionStorage.getItem("role");
  const username = sessionStorage.getItem("username");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState("overview");
  const [search, setSearch] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const authorized = Boolean(token) && role === "ADMIN";

  useEffect(() => {
    if (!authorized) return;

    const controller = new AbortController();

    api
      .get("/admin/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      })
      .then((response) => {
        if (!controller.signal.aborted) {
          setData(response.data);
          setError("");
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        setData(null);

        if (err.response?.status === 401) {
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("role");
          sessionStorage.removeItem("username");
          sessionStorage.removeItem("profileImage");

          navigate("/", { replace: true });
          return;
        }

        setError(
          err.response?.status === 403
            ? "Administrator access is required."
            : "Unable to load dashboard data. Check the backend."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [authorized, token, refreshVersion, navigate]);

  function refresh() {
    setLoading(true);
    setError("");
    setRefreshVersion((previous) => previous + 1);
  }

  function logout() {
    if (!window.confirm("Are you sure you want to logout?")) {
      return;
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("username");
    sessionStorage.removeItem("profileImage");

    navigate("/", { replace: true });
  }

  function changePage(nextPage) {
    setPage(nextPage);
    setSearch("");
  }

  if (!authorized) {
    return <Navigate to="/" replace />;
  }

  function renderContent() {
    if (loading) {
      return <Panel title="Loading dashboard" />;
    }

    if (error) {
      return (
        <Panel title="Unable to load dashboard">
          <p role="alert">{error}</p>
          <button onClick={refresh}>Try Again</button>
        </Panel>
      );
    }

    if (!data) return null;

    const overview = data.overview;
    const attendance = data.attendance;
    const academics = data.academics;
    const finance = data.finance;
    const library = data.library;

    switch (page) {
      case "overview":
        return (
          <>
            <Panel title="Institution Overview">
              <MetricGrid
                items={[
                  ["Total Students", number(overview.students)],
                  ["Teaching Staff", number(overview.teachers)],
                  ["Parents", number(overview.parents)],
                  ["Departments", number(data.departments.length)],
                  ["Courses", number(overview.courses)],
                  ["Active Enrollments", number(overview.activeEnrollments)],
                  ["Registered Users", number(overview.users)],
                  ["Attendance Rate", percent(attendance.attendancePercentage)],
                  ["Average Marks", number(academics.averageMarks)],
                  ["Marks Pass Rate", percent(academics.passPercentage)],
                  ["Admissions", number(overview.admissions)],
                  ["Placement Records", number(overview.placements)],
                ]}
              />
            </Panel>

            <Panel title="Course Allocation">
              <MetricGrid
                items={[
                  ["Assigned Courses", number(overview.assignedCourses)],
                  ["Unassigned Courses", number(overview.unassignedCourses)],
                ]}
              />

              <progress
                max={Math.max(overview.courses, 1)}
                value={overview.assignedCourses}
                aria-label="Assigned courses"
              />

              <p>
                {overview.assignedCourses} of {overview.courses} courses assigned
              </p>
            </Panel>
          </>
        );

      case "departments":
        return (
          <Panel title="Department Distribution">
            <input
              type="search"
              placeholder="Search department..."
              aria-label="Search department"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <DataTable
              columns={[
                ["department", "Department"],
                ["students", "Students"],
                ["teachers", "Staff"],
                ["courses", "Courses"],
              ]}
              rows={data.departments.filter((row) =>
                row.department
                  .toLowerCase()
                  .includes(search.toLowerCase())
              )}
              rowKey="department"
            />
          </Panel>
        );

      case "attendance":
        return (
          <Panel title="Attendance Analytics">
            <MetricGrid
              items={[
                ["Total Records", number(attendance.totalRecords)],
                ["Present", number(attendance.presentRecords)],
                ["Absent", number(attendance.absentRecords)],
                ["Other Statuses", number(attendance.otherRecords)],
                ["Attendance Rate", percent(attendance.attendancePercentage)],
              ]}
            />
          </Panel>
        );

      case "academics":
        return (
          <Panel title="Academic Performance">
            <MetricGrid
              items={[
                ["Total Marks Records", number(academics.totalRecords)],
                ["Valid Records", number(academics.validRecords)],
                ["Invalid Records", number(academics.invalidRecords)],
                ["Average Marks", number(academics.averageMarks)],
                ["Highest Marks", number(academics.highestMarks)],
                ["Lowest Marks", number(academics.lowestMarks)],
                ["Passed Records", number(academics.passedRecords)],
                ["Failed Records", number(academics.failedRecords)],
                ["Pass Percentage", percent(academics.passPercentage)],
              ]}
            />

            <p>Pass threshold: 40 out of 100.</p>
          </Panel>
        );

      case "finance": {
        const valid =
          finance.totalFee > 0 &&
          finance.invalidRecords === 0;

        const rate = valid
          ? (finance.paidAmount / finance.totalFee) * 100
          : null;

        return (
          <>
            <Panel title="Financial Overview">
              <MetricGrid
                items={[
                  ["Expected Fees", money(finance.totalFee)],
                  ["Collected Amount", money(finance.paidAmount)],
                  ["Outstanding Balance", money(finance.outstandingAmount)],
                  ["Collection Rate", percent(rate)],
                  ["Fee Records", number(finance.totalRecords)],
                  ["Invalid Fee Records", number(finance.invalidRecords)],
                ]}
              />

              {rate !== null && (
                <progress
                  max={100}
                  value={Math.min(100, Math.max(0, rate))}
                  aria-label="Fee collection percentage"
                />
              )}
            </Panel>

            <StatusPanel
              title="Payment Status Distribution"
              rows={data.paymentStatus}
            />
          </>
        );
      }

      case "accounts":
        return (
          <>
            <Panel title="Account Registration">
              <DataTable
                columns={[
                  ["role", "Role"],
                  ["totalProfiles", "Total Profiles"],
                  ["registered", "Registered"],
                  ["unregistered", "Unregistered"],
                ]}
                rows={data.registration}
                rowKey="role"
              />
            </Panel>

            <StatusPanel
              title="Registered Account Roles"
              rows={data.accountRoles}
            />

            <StatusPanel
              title="Activation Code Status"
              rows={data.activationStatus}
            />

            <button
              onClick={() => navigate("/activation-management")}
            >
              Manage Account Activation
            </button>
          </>
        );

      case "operations":
        return (
          <>
            <Panel title="Institution Records">
              <MetricGrid
                items={[
                  ["Assignments", number(overview.assignments)],
                  ["Examinations", number(overview.examinations)],
                  ["Admissions", number(overview.admissions)],
                  ["Placements", number(overview.placements)],
                  ["Timetable Records", number(overview.timetable)],
                  ["Notifications", number(overview.notifications)],
                ]}
              />
            </Panel>

            <Panel title="Library Inventory">
              <MetricGrid
                items={[
                  ["Catalog Records", number(library.catalogRecords)],
                  ["Total Copies", number(library.totalBooks)],
                  ["Available Copies", number(library.availableBooks)],
                  ["Unavailable Copies", number(library.unavailableBooks)],
                  ["Invalid Records", number(library.invalidRecords)],
                ]}
              />
            </Panel>

            <StatusPanel
              title="Enrollment Status"
              rows={data.enrollmentStatus}
            />

            <StatusPanel
              title="Admission Status"
              rows={data.admissionStatus}
            />

            <StatusPanel
              title="Placement Status"
              rows={data.placementStatus}
            />

            <StatusPanel
              title="Assignment Status"
              rows={data.assignmentStatus}
            />
          </>
        );

      default:
        return null;
    }
  }

  return (
    <div className="aad-layout">
      <aside className="aad-sidebar">
        <div className="aad-brand">
          <h2>UEI</h2>
          <p>Administrator Portal</p>
        </div>

        <nav aria-label="Administrator navigation">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              aria-current={page === key ? "page" : undefined}
              onClick={() => changePage(key)}
            >
              <NavIcon name={key} />
              {label}
            </button>
          ))}
        </nav>

        <button onClick={() => navigate("/dashboard")}>
          <NavIcon name="management" />
          Management Dashboard
        </button>

        <button className="aad-logout" onClick={logout}>
          <NavIcon name="logout" />
          Logout
        </button>
      </aside>

      <main className="aad-main">
        <ChatBot role="ADMIN" />
        <header className="aad-topbar">
          <div>
            <h1>Unified Education Interface</h1>
            <p>Welcome, {username || "Administrator"}</p>
          </div>

          <button
            onClick={refresh}
            disabled={loading}
          >
            <NavIcon name="refresh" /> {loading ? "Loading..." : "Refresh Dashboard"}
          </button>
        </header>

        <div className="aad-content">
          <h2>{tabs.find(([key]) => key === page)?.[1]}</h2>

          {data && (
            <p className="aad-updated">
              Last updated:{" "}
              {new Date(data.generatedAt).toLocaleString("en-IN")}
            </p>
          )}

          {page === "departments" && data && <DepartmentComparisonChart departments={data.departments} />}
          {data && <div className="aad-report-actions"><button className="aad-pdf-btn" onClick={() => downloadAdminPdf(data).catch(() => window.alert("Unable to generate PDF report"))}>Download PDF Report</button><button className="aad-excel-btn" onClick={() => downloadAdminExcel(data).catch((error) => { console.error("UEI Excel export failed:", error); window.alert("Excel report error: " + (error?.message || String(error))); })}>Download Excel Report</button><button className="aad-csv-btn" onClick={() => downloadAdminCsv(data)}>Download CSV</button></div>}
          {tabs.find(([key]) => key === page)?.[1] === "Academic Performance" && <PerformancePrediction />}
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

export default AdvancedAdminDashboard;