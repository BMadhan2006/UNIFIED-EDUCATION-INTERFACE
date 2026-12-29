
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import api from "../services/api";
import "../styles/parentDashboard.css";

const money = (value) =>
  value == null
    ? "N/A"
    : Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
      });

const percentage = (value) =>
  value == null ? "N/A" : `${value}%`;

const menu = [
  { id: "overview", icon: "🏠", label: "Overview" },
  { id: "profile", icon: "👨‍🎓", label: "Student Profile" },
  { id: "attendance", icon: "📅", label: "Attendance" },
  { id: "academics", icon: "📊", label: "Academic Performance" },
  { id: "fees", icon: "💳", label: "Fee Status" },
  { id: "courses", icon: "📚", label: "Enrolled Courses" }
];

export default function ParentDashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const token = sessionStorage.getItem("token");
  const role = sessionStorage.getItem("role");

  const logout = useCallback(() => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("username");
    sessionStorage.removeItem("profileImage");
    navigate("/", { replace: true });
  }, [navigate]);

  const loadDashboard = useCallback(async () => {
    if (!token || role !== "PARENT") {
      navigate("/", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await api.get("/parent/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setDashboard(response.data);
    } catch (err) {
      setDashboard(null);

      if (err.response?.status === 401) {
        logout();
        return;
      }

      if (err.response?.status === 403) {
        setError("Access denied. Parent account required.");
      } else {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard. Check the backend connection."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [token, role, navigate, logout]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const changePage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setSearch("");
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      logout();
    }
  };

  if (!token || role !== "PARENT") {
    return null;
  }

  const parent = dashboard?.parent || {};
  const student = dashboard?.student || {};
  const attendance = dashboard?.attendance || {};
  const academics = dashboard?.academics || {};
  const fees = dashboard?.fees || {};
  const courses = dashboard?.courses || [];

  const attendanceRecords = attendance.records || [];
  const marksRecords = academics.records || [];
  const feeRecords = fees.records || [];

  const activeCourses = courses.filter(
    (course) => course.status?.toUpperCase() === "ACTIVE"
  ).length;

  const attendanceData = [
    {
      name: "Present",
      value: attendance.presentClasses || 0,
      color: "#22c55e"
    },
    {
      name: "Absent",
      value: attendance.absentClasses || 0,
      color: "#ef4444"
    },
    {
      name: "Other",
      value: attendance.otherClasses || 0,
      color: "#94a3b8"
    }
  ].filter((item) => item.value > 0);

  const marksData = marksRecords
    .filter(
      (item) =>
        item.totalMarks != null &&
        item.totalMarks >= 0 &&
        item.totalMarks <= 100
    )
    .map((item) => ({
      subject: item.courseCode,
      name: item.courseName,
      marks: item.totalMarks
    }));

  const paymentPercentage = fees.paymentPercentage;

  const validPaymentPercentage =
    paymentPercentage != null &&
    paymentPercentage >= 0 &&
    paymentPercentage <= 100;

  const matchesSearch = (record) =>
    Object.values(record).some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  const statusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (["present", "paid", "active"].includes(value)) {
      return "pd-status pd-status-green";
    }

    if (["absent", "pending", "inactive"].includes(value)) {
      return "pd-status pd-status-red";
    }

    return "pd-status pd-status-amber";
  };

  const renderAttendanceChart = () => (
    <section className="pd-panel">
      <h3>Attendance Overview</h3>

      {attendanceData.length > 0 ? (
        <div className="pd-chart">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={attendanceData}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={3}
              >
                {attendanceData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color}
                  />
                ))}
              </Pie>

              <Tooltip />
            </PieChart>
          </ResponsiveContainer>

          <div className="pd-chart-center">
            <strong>
              {percentage(attendance.attendancePercentage)}
            </strong>
            <span>Attendance</span>
          </div>
        </div>
      ) : (
        <p className="pd-empty">
          No attendance records available.
        </p>
      )}

      <div className="pd-legend">
        {attendanceData.map((item) => (
          <div key={item.name}>
            <span
              className="pd-legend-dot"
              style={{ background: item.color }}
            />
            {item.name}: {item.value}
          </div>
        ))}
      </div>

      <p className="pd-muted">
        Total classes: {attendance.totalClasses ?? 0}
      </p>
    </section>
  );

  const renderAcademicChart = () => (
    <section className="pd-panel">
      <h3>Subject-wise Academic Performance</h3>

      {marksData.length > 0 ? (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={marksData}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#334155"
            />

            <XAxis
              dataKey="subject"
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
            />

            <YAxis
              domain={[0, 100]}
              stroke="#94a3b8"
            />

            <Tooltip
              labelFormatter={(label, payload) =>
                payload?.[0]?.payload?.name || label
              }
              contentStyle={{
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: "10px",
                color: "#ffffff"
              }}
            />

            <Bar
              dataKey="marks"
              name="Total Marks"
              fill="#6366f1"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="pd-empty">
          No valid marks available.
        </p>
      )}
    </section>
  );

  const renderFeeOverview = () => (
    <section className="pd-panel">
      <h3>Fee Payment Overview</h3>

      <p className="pd-muted">Total Fee</p>

      <h2 className="pd-fee-total">
        {money(fees.totalFee)}
      </h2>

      {validPaymentPercentage ? (
        <div
          className="pd-payment-bar"
          role="img"
          aria-label={`${paymentPercentage}% paid`}
        >
          <div
            className="pd-payment-paid"
            style={{ width: `${paymentPercentage}%` }}
          >
            {paymentPercentage >= 15
              ? `${paymentPercentage}%`
              : ""}
          </div>

          <div
            className="pd-payment-balance"
            style={{
              width: `${100 - paymentPercentage}%`
            }}
          >
            {100 - paymentPercentage >= 15
              ? `${(100 - paymentPercentage).toFixed(2)}%`
              : ""}
          </div>
        </div>
      ) : (
        <p className="pd-muted">
          Payment percentage unavailable.
        </p>
      )}

      <div className="pd-fee-grid">
        <div>
          <span>Paid Amount</span>
          <strong className="pd-green">
            {money(fees.paidAmount)}
          </strong>
        </div>

        <div>
          <span>Outstanding Balance</span>
          <strong className="pd-amber">
            {money(fees.balanceAmount)}
          </strong>
        </div>
      </div>
    </section>
  );

  const renderSearch = (placeholder) => (
    <input
      className="pd-search"
      type="search"
      placeholder={placeholder}
      aria-label={placeholder}
      value={search}
      onChange={(event) => setSearch(event.target.value)}
    />
  );

  const renderCourses = () => (
    <section className="pd-panel">
      <div className="pd-section-header">
        <h3>Enrolled Courses</h3>
        {renderSearch("Search courses...")}
      </div>

      <div className="pd-table-wrapper">
        <table className="pd-table">
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Enrollment Date</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {courses.filter(matchesSearch).map((course, i) => (
              <tr key={`${course.courseCode}-${i}`}>
                <td>{course.courseCode}</td>
                <td>{course.courseName}</td>
                <td>{course.enrollmentDate || "N/A"}</td>
                <td>
                  <span className={statusClass(course.status)}>
                    {course.status || "Unknown"}
                  </span>
                </td>
              </tr>
            ))}

            {courses.filter(matchesSearch).length === 0 && (
              <tr>
                <td colSpan={4}>No matching courses.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="pd-layout">

      <aside
        className={`pd-sidebar ${sidebarOpen ? "pd-open" : ""}`}
      >
        <div className="pd-brand">
          <span>🎓</span>
          <div>
            <h2>UEI</h2>
            <small>Parent Portal</small>
          </div>
        </div>

        <div className="pd-sidebar-label">
          MAIN MENU
        </div>

        <nav>
          {menu.map((item) => (
            <button
              key={item.id}
              className={
                activePage === item.id
                  ? "pd-nav-button pd-active"
                  : "pd-nav-button"
              }
              onClick={() => changePage(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pd-sidebar-bottom">
          <button
            className="pd-logout"
            onClick={handleLogout}
          >
            🚪 Logout
          </button>
        </div>
      </aside>

      <main className="pd-main">

        <header className="pd-topbar">
          <div className="pd-topbar-title">
            <button
              className="pd-menu-toggle"
              aria-label="Toggle navigation"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              ☰
            </button>

            <h2>
              {menu.find((item) => item.id === activePage)?.label}
            </h2>
          </div>

          <div className="pd-topbar-actions">
            <button
              className="pd-refresh"
              onClick={loadDashboard}
              disabled={loading}
            >
              ↻ Refresh
            </button>

            <div className="pd-avatar">P</div>

            <div className="pd-user">
              <strong>{parent.fullName || "Parent"}</strong>
              <small>Parent Account</small>
            </div>
          </div>
        </header>

        <div className="pd-content">

          {loading ? (
            <div className="pd-loading">
              Loading Parent Dashboard...
            </div>
          ) : error ? (
            <div className="pd-error" role="alert">
              <h3>Unable to load dashboard</h3>
              <p>{error}</p>
              <button
                className="pd-refresh"
                onClick={loadDashboard}
              >
                Try Again
              </button>
            </div>
          ) : dashboard && (
            <>
              {activePage === "overview" && (
                <>
                  <section className="pd-welcome">
                    <div>
                      <p>UNIFIED EDUCATION INTERFACE</p>
                      <h1>Welcome, {parent.fullName}</h1>
                      <span>
                        Monitor your child's academic progress
                        and educational information.
                      </span>
                    </div>
                    <div className="pd-welcome-icon">🎓</div>
                  </section>

                  <section className="pd-student-banner">
                    <div className="pd-student-avatar">👨‍🎓</div>

                    <div>
                      <small>LINKED STUDENT</small>
                      <h2>{student.fullName}</h2>
                      <p>
                        {student.studentId} · {student.department}
                      </p>
                      <p>
                        Year {student.year} · Semester {student.semester}
                      </p>
                    </div>
                  </section>

                  <div className="pd-stats">
                    {[
                      {
                        icon: "📅",
                        title: "Attendance",
                        value: percentage(attendance.attendancePercentage),
                        page: "attendance"
                      },
                      {
                        icon: "📊",
                        title: "Average Marks",
                        value: academics.averageMarks == null
                          ? "N/A"
                          : `${academics.averageMarks}/100`,
                        page: "academics"
                      },
                      {
                        icon: "📚",
                        title: "Active Courses",
                        value: activeCourses,
                        page: "courses"
                      },
                      {
                        icon: "💳",
                        title: "Outstanding Fees",
                        value: money(fees.balanceAmount),
                        page: "fees"
                      }
                    ].map((item) => (
                      <button
                        key={item.title}
                        className="pd-stat-card"
                        onClick={() => changePage(item.page)}
                      >
                        <span className="pd-stat-icon">
                          {item.icon}
                        </span>
                        <span>{item.title}</span>
                        <strong>{item.value}</strong>
                        <small>View details →</small>
                      </button>
                    ))}
                  </div>

                  <div className="pd-chart-grid">
                    {renderAttendanceChart()}
                    {renderAcademicChart()}
                  </div>

                  {renderFeeOverview()}
                  {renderCourses()}
                </>
              )}

              {activePage === "profile" && (
                <div className="pd-chart-grid">
                  <section className="pd-panel">
                    <h3>Student Profile</h3>

                    {[
                      ["Student ID", student.studentId],
                      ["Full Name", student.fullName],
                      ["Department", student.department],
                      ["Year", student.year],
                      ["Semester", student.semester]
                    ].map(([label, value]) => (
                      <div className="pd-profile-row" key={label}>
                        <span>{label}</span>
                        <strong>{value ?? "N/A"}</strong>
                      </div>
                    ))}
                  </section>

                  <section className="pd-panel">
                    <h3>Parent Profile</h3>

                    {[
                      ["Parent ID", parent.parentId],
                      ["Full Name", parent.fullName],
                      ["Relationship", parent.relationship]
                    ].map(([label, value]) => (
                      <div className="pd-profile-row" key={label}>
                        <span>{label}</span>
                        <strong>{value ?? "N/A"}</strong>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {activePage === "attendance" && (
                <>
                  <div className="pd-stats">
                    {[
                      ["Total Classes", attendance.totalClasses],
                      ["Present", attendance.presentClasses],
                      ["Absent", attendance.absentClasses],
                      ["Attendance", percentage(attendance.attendancePercentage)]
                    ].map(([label, value]) => (
                      <div className="pd-stat-card" key={label}>
                        <span>{label}</span>
                        <strong>{value ?? "N/A"}</strong>
                      </div>
                    ))}
                  </div>

                  {renderAttendanceChart()}

                  <section className="pd-panel">
                    <div className="pd-section-header">
                      <h3>Attendance History</h3>
                      {renderSearch("Search attendance...")}
                    </div>

                    <div className="pd-table-wrapper">
                      <table className="pd-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Course Code</th>
                            <th>Subject</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {attendanceRecords
                            .filter(matchesSearch)
                            .map((record, i) => (
                              <tr key={i}>
                                <td>{record.attendanceDate}</td>
                                <td>{record.courseCode}</td>
                                <td>{record.courseName}</td>
                                <td>
                                  <span className={statusClass(record.status)}>
                                    {record.status || "Unknown"}
                                  </span>
                                </td>
                              </tr>
                            ))}

                          {attendanceRecords.filter(matchesSearch).length === 0 && (
                            <tr>
                              <td colSpan={4}>No matching records.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}

              {activePage === "academics" && (
                <>
                  <div className="pd-stats">
                    {[
                      ["Subjects with Marks", academics.totalSubjects],
                      ["Average Marks", academics.averageMarks],
                      ["Highest Marks", academics.highestMarks],
                      ["Lowest Marks", academics.lowestMarks]
                    ].map(([label, value]) => (
                      <div className="pd-stat-card" key={label}>
                        <span>{label}</span>
                        <strong>{value ?? "N/A"}</strong>
                      </div>
                    ))}
                  </div>

                  {renderAcademicChart()}

                  <section className="pd-panel">
                    <div className="pd-section-header">
                      <h3>Detailed Marks</h3>
                      {renderSearch("Search subjects...")}
                    </div>

                    <div className="pd-table-wrapper">
                      <table className="pd-table">
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Subject</th>
                            <th>Internal</th>
                            <th>External</th>
                            <th>Total</th>
                            <th>Grade</th>
                          </tr>
                        </thead>

                        <tbody>
                          {marksRecords
                            .filter(matchesSearch)
                            .map((record, i) => (
                              <tr key={i}>
                                <td>{record.courseCode}</td>
                                <td>{record.courseName}</td>
                                <td>{record.internalMarks ?? "N/A"}</td>
                                <td>{record.externalMarks ?? "N/A"}</td>
                                <td>{record.totalMarks ?? "N/A"}</td>
                                <td>{record.grade || "N/A"}</td>
                              </tr>
                            ))}

                          {marksRecords.filter(matchesSearch).length === 0 && (
                            <tr>
                              <td colSpan={6}>No matching marks.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}

              {activePage === "fees" && (
                <>
                  {renderFeeOverview()}

                  <section className="pd-panel">
                    <h3>Fee Records</h3>

                    <div className="pd-table-wrapper">
                      <table className="pd-table">
                        <thead>
                          <tr>
                            <th>Fee ID</th>
                            <th>Semester</th>
                            <th>Total Fee</th>
                            <th>Paid</th>
                            <th>Balance</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {feeRecords.map((record, i) => (
                            <tr key={`${record.feeId}-${i}`}>
                              <td>{record.feeId}</td>
                              <td>{record.semester ?? "N/A"}</td>
                              <td>{money(record.totalFee)}</td>
                              <td>{money(record.paidAmount)}</td>
                              <td>{money(record.balanceAmount)}</td>
                              <td>
                                <span className={statusClass(record.paymentStatus)}>
                                  {record.paymentStatus || "Unknown"}
                                </span>
                              </td>
                            </tr>
                          ))}

                          {feeRecords.length === 0 && (
                            <tr>
                              <td colSpan={6}>No fee records available.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}

              {activePage === "courses" && renderCourses()}
            </>
          )}

          <footer className="pd-footer">
            © {new Date().getFullYear()} Unified Education Interface
            | Parent Portal
          </footer>

        </div>
      </main>
    </div>
  );
}
