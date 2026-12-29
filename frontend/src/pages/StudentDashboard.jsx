import PerformancePrediction from "../components/PerformancePrediction";
import ChatBot from "../components/ChatBot";
import PlacementReadiness from "../components/PlacementReadiness";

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
    Legend,
    ResponsiveContainer
} from "recharts";

import api from "../services/api";
import "../styles/studentDashboard.css";

const menuItems = [
    { id: "overview", icon: "🏠", label: "Overview" },
    { id: "profile", icon: "👤", label: "My Profile" },
    { id: "attendance", icon: "📅", label: "My Attendance" },
    { id: "academics", icon: "📊", label: "My Marks" },
    { id: "fees", icon: "💳", label: "My Fees" },
    { id: "courses", icon: "📚", label: "My Courses" }
];

const money = (value) =>
    value == null
        ? "N/A"
        : Number(value).toLocaleString("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 2
          });

const percent = (value) =>
    value == null ? "N/A" : `${value}%`;

const display = (value) =>
    value == null || value === "" ? "N/A" : value;

const matches = (record, search) =>
    Object.values(record).some((value) =>
        String(value ?? "")
            .toLowerCase()
            .includes(search.toLowerCase().trim())
    );

function StatCard({ icon, label, value, description, color }) {
    return (
        <div className={`sd-stat-card sd-${color}`}>
            <div className="sd-stat-icon">{icon}</div>
            <div className="sd-stat-label">{label}</div>
            <div className="sd-stat-value">{value}</div>
            <div className="sd-stat-description">
                {description}
            </div>
        </div>
    );
}

function Panel({ title, subtitle, children }) {
    return (
        <section className="sd-panel">
            <div className="sd-panel-heading">
                <h2>{title}</h2>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {children}
        </section>
    );
}

function EmptyState({ message = "No records available." }) {
    return <div className="sd-empty">{message}</div>;
}

function DataTable({ columns, records, search = "" }) {
    const filtered = records.filter((record) =>
        matches(record, search)
    );

    if (!filtered.length) {
        return (
            <EmptyState message="No matching records found." />
        );
    }

    return (
        <div className="sd-table-wrapper">
            <table className="sd-table">
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th key={column.key}>
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {filtered.map((record, index) => (
                        <tr key={index}>
                            {columns.map((column) => (
                                <td key={column.key}>
                                    {column.render
                                        ? column.render(
                                              record[column.key],
                                              record
                                          )
                                        : display(
                                              record[column.key]
                                          )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function StatusBadge({ value }) {
    const status = String(value ?? "").toLowerCase();

    const color =
        ["present", "paid", "active", "completed"].includes(status)
            ? "green"
            : ["absent", "failed", "rejected"].includes(status)
              ? "red"
              : ["partial", "pending"].includes(status)
                ? "orange"
                : "blue";

    return (
        <span className={`sd-badge sd-badge-${color}`}>
            {display(value)}
        </span>
    );
}

function AttendanceChart({ attendance }) {
    const data = [
        {
            name: "Present",
            value: attendance.presentClasses ?? 0,
            color: "#22c55e"
        },
        {
            name: "Absent",
            value: attendance.absentClasses ?? 0,
            color: "#ef4444"
        },
        {
            name: "Other",
            value: attendance.otherClasses ?? 0,
            color: "#64748b"
        }
    ].filter((item) => item.value > 0);

    if (!data.length) {
        return <EmptyState message="No attendance data available." />;
    }

    return (
        <div className="sd-attendance-chart">
            <div className="sd-donut-wrapper">
                <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={70}
                            outerRadius={95}
                            paddingAngle={3}
                            stroke="none"
                        >
                            {data.map((item) => (
                                <Cell
                                    key={item.name}
                                    fill={item.color}
                                />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>

                <div className="sd-donut-center">
                    <strong>
                        {percent(attendance.attendancePercentage)}
                    </strong>
                    <span>Attendance</span>
                </div>
            </div>

            <div className="sd-chart-legend">
                <div>
                    <span>Total Classes</span>
                    <strong>{attendance.totalClasses}</strong>
                </div>

                {data.map((item) => (
                    <div key={item.name}>
                        <span>
                            <i
                                style={{
                                    background: item.color
                                }}
                            />
                            {item.name}
                        </span>
                        <strong>{item.value}</strong>
                    </div>
                ))}
            </div>
        </div>
    );
}

function SubjectAttendance({ subjects = [] }) {
    if (!subjects.length) {
        return <EmptyState />;
    }

    return (
        <div className="sd-subject-list">
            {subjects.map((subject, index) => {
                const value = subject.attendancePercentage;

                const color =
                    value == null
                        ? "#64748b"
                        : value < 75
                          ? "#ef4444"
                          : value < 80
                            ? "#eab308"
                            : "#22c55e";

                return (
                    <div
                        className="sd-subject-item"
                        key={`${subject.courseCode}-${index}`}
                    >
                        <div className="sd-subject-heading">
                            <span>{subject.courseName}</span>

                            <strong style={{ color }}>
                                {percent(value)}
                            </strong>
                        </div>

                        <div className="sd-progress-track">
                            <div
                                className="sd-progress-fill"
                                style={{
                                    width: `${Math.max(
                                        0,
                                        Math.min(100, value ?? 0)
                                    )}%`,
                                    background: color
                                }}
                            />
                        </div>

                        <div className="sd-subject-details">
                            <span>
                                {subject.courseCode}
                            </span>
                            <span>
                                {subject.presentClasses} present /
                                {" "}
                                {subject.totalClasses} classes
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function MarksChart({ records = [] }) {
    if (!records.length) {
        return <EmptyState message="No marks available." />;
    }

    const data = records.map((record) => ({
        subject: record.courseCode,
        courseName: record.courseName,
        Internal: record.internalMarks,
        External: record.externalMarks
    }));

    return (
        <div className="sd-marks-chart">
            <ResponsiveContainer width="100%" height={320}>
                <BarChart
                    data={data}
                    margin={{
                        top: 15,
                        right: 10,
                        left: -20,
                        bottom: 15
                    }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#334155"
                        vertical={false}
                    />

                    <XAxis
                        dataKey="subject"
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />

                    <YAxis
                        domain={[0, "auto"]}
                        tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />

                    <Tooltip
                        contentStyle={{
                            background: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "12px",
                            color: "#ffffff"
                        }}
                        labelStyle={{ color: "#ffffff" }}
                        labelFormatter={(label, payload) =>
                            payload?.[0]?.payload?.courseName ||
                            label
                        }
                    />

                    <Legend />

                    <Bar
                        dataKey="Internal"
                        fill="#6366f1"
                        radius={[5, 5, 0, 0]}
                    />

                    <Bar
                        dataKey="External"
                        fill="#06b6d4"
                        radius={[5, 5, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

function FeeOverview({ fees }) {
    const payment = fees.paymentPercentage;

    const valid =
        payment != null &&
        Number.isFinite(Number(payment)) &&
        payment >= 0 &&
        payment <= 100;

    return (
        <div className="sd-fee-overview">
            <div className="sd-fee-total">
                <span>Total Academic Fees</span>
                <strong>{money(fees.totalFee)}</strong>
            </div>

            {valid ? (
                <div className="sd-fee-progress">
                    <div
                        className="sd-fee-paid"
                        style={{ width: `${payment}%` }}
                    >
                        {payment >= 12 && percent(payment)}
                    </div>

                    <div
                        className="sd-fee-pending"
                        style={{ width: `${100 - payment}%` }}
                    >
                        {100 - payment >= 12 &&
                            percent(
                                Number(
                                    (100 - payment).toFixed(2)
                                )
                            )}
                    </div>
                </div>
            ) : (
                <EmptyState message="Payment percentage unavailable." />
            )}

            <div className="sd-fee-summary">
                <div className="sd-fee-paid-card">
                    <span>Paid Amount</span>
                    <strong>{money(fees.paidAmount)}</strong>
                </div>

                <div className="sd-fee-pending-card">
                    <span>Outstanding Amount</span>
                    <strong>{money(fees.balanceAmount)}</strong>
                </div>
            </div>

            <div className="sd-fee-note">
                Payment completion: {percent(payment)}
            </div>
        </div>
    );
}

function ProfileField({ label, value }) {
    return (
        <div className="sd-profile-field">
            <span>{label}</span>
            <strong>{display(value)}</strong>
        </div>
    );
}

export default function StudentDashboard() {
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

    const loadDashboard = useCallback(
        async (signal) => {
            if (!token || role !== "STUDENT") {
                navigate("/", { replace: true });
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await api.get(
                    "/student/dashboard",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        signal
                    }
                );

                setDashboard(response.data);
            } catch (err) {
                if (signal?.aborted) {
                    return;
                }

                const status = err.response?.status;

                if (status === 401) {
                    logout();
                    return;
                }

                if (status === 403) {
                    setDashboard(null);
                    setError(
                        "Access denied. Please use a registered Student account."
                    );
                } else {
                    setError(
                        err.response?.data?.message ||
                            "Unable to load your dashboard. Please check the backend connection."
                    );
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false);
                }
            }
        },
        [token, role, navigate, logout]
    );

    useEffect(() => {
        const controller = new AbortController();

        const timer = setTimeout(() => {
            loadDashboard(controller.signal);
        }, 0);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [loadDashboard]);

    const changePage = (page) => {
        setActivePage(page);
        setSearch("");
        setSidebarOpen(false);
    };

    const handleLogout = () => {
        if (window.confirm("Are you sure you want to logout?")) {
            logout();
        }
    };

    if (!token || role !== "STUDENT") {
        return (
            <div className="sd-screen-message">
                <h2>Student authentication required</h2>
                <button onClick={logout}>Back to Login</button>
            </div>
        );
    }

    const student = dashboard?.student ?? {};
    const attendance = dashboard?.attendance ?? {};
    const academics = dashboard?.academics ?? {};
    const fees = dashboard?.fees ?? {};
    const courses = dashboard?.courses ?? [];

    const activeCourses = courses.filter(
        (course) =>
            String(course.status).toUpperCase() === "ACTIVE"
    );

    const attendanceRecords = attendance.records ?? [];
    const subjectRecords = attendance.subjects ?? [];
    const marksRecords = academics.records ?? [];
    const feeRecords = fees.records ?? [];

    const pageTitle =
        menuItems.find((item) => item.id === activePage)?.label ||
        "Overview";

    const attendanceColumns = [
        { key: "attendanceDate", label: "Date" },
        { key: "courseCode", label: "Course Code" },
        { key: "courseName", label: "Subject" },
        {
            key: "status",
            label: "Status",
            render: (value) => <StatusBadge value={value} />
        }
    ];

    const marksColumns = [
        { key: "courseCode", label: "Course Code" },
        { key: "courseName", label: "Subject" },
        { key: "internalMarks", label: "Internal" },
        { key: "externalMarks", label: "External" },
        { key: "totalMarks", label: "Total" },
        {
            key: "grade",
            label: "Grade",
            render: (value) => (
                <span className="sd-grade">
                    {display(value)}
                </span>
            )
        }
    ];

    const feeColumns = [
        { key: "feeId", label: "Fee ID" },
        { key: "semester", label: "Semester" },
        {
            key: "totalFee",
            label: "Total Fee",
            render: money
        },
        {
            key: "paidAmount",
            label: "Paid",
            render: money
        },
        {
            key: "balanceAmount",
            label: "Outstanding",
            render: money
        },
        {
            key: "paymentStatus",
            label: "Status",
            render: (value) => <StatusBadge value={value} />
        }
    ];

    const courseColumns = [
        { key: "courseCode", label: "Course Code" },
        { key: "courseName", label: "Course Name" },
        { key: "enrollmentDate", label: "Enrollment Date" },
        {
            key: "status",
            label: "Status",
            render: (value) => <StatusBadge value={value} />
        }
    ];

    const renderOverview = () => (
        <>
            <div className="sd-welcome">
                <div>
                    <span className="sd-welcome-tag">
                        STUDENT PORTAL
                    </span>

                    <h1>
                        Welcome, {student.fullName || "Student"}!
                    </h1>

                    <p>
                        {student.department}
                    </p>

                    <div className="sd-welcome-meta">
                        <span>ID: {student.studentId}</span>
                        <span>Year {student.year}</span>
                        <span>Semester {student.semester}</span>
                    </div>
                </div>

                <div className="sd-welcome-icon">🎓</div>
            </div>

            <div className="sd-stats-grid">
                <StatCard
                    icon="📅"
                    label="Overall Attendance"
                    value={percent(
                        attendance.attendancePercentage
                    )}
                    description={`${attendance.presentClasses ?? 0} classes attended`}
                    color="green"
                />

                <StatCard
                    icon="📊"
                    label="Average Marks"
                    value={display(academics.averageMarks)}
                    description={`${academics.totalSubjects ?? 0} subjects evaluated`}
                    color="purple"
                />

                <StatCard
                    icon="📚"
                    label="Active Courses"
                    value={activeCourses.length}
                    description="Current active enrollments"
                    color="blue"
                />

                <StatCard
                    icon="💳"
                    label="Outstanding Fees"
                    value={money(fees.balanceAmount)}
                    description={`${percent(fees.paymentPercentage)} paid`}
                    color="orange"
                />
            </div>

            <ChatBot role="STUDENT" context={{ averageMarks: academics.totalSubjects === 0 ? null : academics.averageMarks, attendanceRate: attendance.totalClasses === 0 ? null : attendance.attendancePercentage, activeCourses: activeCourses.length }} />

            <PerformancePrediction />

            <PlacementReadiness
                averageMarks={academics.totalSubjects === 0 ? null : academics.averageMarks}
                attendanceRate={attendance.totalClasses === 0 ? null : attendance.attendancePercentage}
            />

            <div className="sd-two-column">
                <Panel
                    title="Attendance Overview"
                    subtitle="Your overall attendance performance"
                >
                    <AttendanceChart attendance={attendance} />

                    <button
                        className="sd-link-button"
                        onClick={() => changePage("attendance")}
                    >
                        View Attendance Details →
                    </button>
                </Panel>

                <Panel
                    title="Subject-wise Attendance"
                    subtitle="Illustrative attendance target: 75%"
                >
                    <SubjectAttendance
                        subjects={subjectRecords}
                    />
                </Panel>
            </div>

            <div className="sd-two-column">
                <Panel
                    title="Academic Performance"
                    subtitle="Internal and external marks"
                >
                    <MarksChart records={marksRecords} />

                    <button
                        className="sd-link-button"
                        onClick={() => changePage("academics")}
                    >
                        View All Marks →
                    </button>
                </Panel>

                <Panel
                    title="Fee Payment Overview"
                    subtitle="Academic fee payment summary"
                >
                    <FeeOverview fees={fees} />

                    <button
                        className="sd-link-button"
                        onClick={() => changePage("fees")}
                    >
                        View Fee Details →
                    </button>
                </Panel>
            </div>

            <Panel
                title="My Enrolled Courses"
                subtitle={`${activeCourses.length} active courses`}
            >
                <div className="sd-course-grid">
                    {activeCourses.map((course, index) => (
                        <div
                            className="sd-course-card"
                            key={`${course.courseCode}-${index}`}
                        >
                            <div className="sd-course-icon">
                                📖
                            </div>

                            <span className="sd-course-code">
                                {course.courseCode}
                            </span>

                            <h3>{course.courseName}</h3>

                            <StatusBadge value={course.status} />
                        </div>
                    ))}
                </div>

                {!activeCourses.length && <EmptyState />}

                <button
                    className="sd-link-button"
                    onClick={() => changePage("courses")}
                >
                    View All Courses →
                </button>
            </Panel>
        </>
    );

    const renderProfile = () => (
        <Panel
            title="Student Profile"
            subtitle="Your registered personal and academic information"
        >
            <div className="sd-profile-banner">
                <div className="sd-profile-avatar">
                    {student.fullName?.charAt(0) || "S"}
                </div>

                <div>
                    <h2>{student.fullName}</h2>
                    <p>{student.studentId}</p>
                    <StatusBadge value="STUDENT" />
                </div>
            </div>

            <div className="sd-profile-grid">
                <ProfileField
                    label="Student ID"
                    value={student.studentId}
                />

                <ProfileField
                    label="Full Name"
                    value={student.fullName}
                />

                <ProfileField
                    label="Email Address"
                    value={student.email}
                />

                <ProfileField
                    label="Phone Number"
                    value={student.phone}
                />

                <ProfileField
                    label="Department"
                    value={student.department}
                />

                <ProfileField
                    label="Academic Year"
                    value={student.year}
                />

                <ProfileField
                    label="Semester"
                    value={student.semester}
                />

                <ProfileField
                    label="Address"
                    value={student.address}
                />
            </div>

            <div className="sd-info">
                Contact your institution administrator to update
                official student information.
            </div>
        </Panel>
    );

    const renderAttendance = () => (
        <>
            <div className="sd-stats-grid">
                <StatCard
                    icon="📅"
                    label="Total Classes"
                    value={attendance.totalClasses ?? 0}
                    color="blue"
                />

                <StatCard
                    icon="✓"
                    label="Present"
                    value={attendance.presentClasses ?? 0}
                    color="green"
                />

                <StatCard
                    icon="✕"
                    label="Absent"
                    value={attendance.absentClasses ?? 0}
                    color="red"
                />

                <StatCard
                    icon="📈"
                    label="Attendance"
                    value={percent(
                        attendance.attendancePercentage
                    )}
                    color="purple"
                />
            </div>

            {attendance.attendancePercentage != null &&
                attendance.attendancePercentage < 75 && (
                    <div className="sd-warning">
                        Your attendance is below the illustrative
                        75% target. Please review your attendance
                        records.
                    </div>
                )}

            <div className="sd-two-column">
                <Panel title="Attendance Distribution">
                    <AttendanceChart attendance={attendance} />
                </Panel>

                <Panel title="Subject-wise Attendance">
                    <SubjectAttendance
                        subjects={subjectRecords}
                    />
                </Panel>
            </div>

            <Panel
                title="Attendance History"
                subtitle={`${attendanceRecords.length} attendance records`}
            >
                <DataTable
                    columns={attendanceColumns}
                    records={attendanceRecords}
                    search={search}
                />
            </Panel>
        </>
    );

    const renderAcademics = () => (
        <>
            <div className="sd-stats-grid">
                <StatCard
                    icon="📚"
                    label="Total Subjects"
                    value={academics.totalSubjects ?? 0}
                    color="blue"
                />

                <StatCard
                    icon="📊"
                    label="Average Marks"
                    value={display(academics.averageMarks)}
                    color="purple"
                />

                <StatCard
                    icon="🏆"
                    label="Highest Marks"
                    value={display(academics.highestMarks)}
                    color="green"
                />

                <StatCard
                    icon="📉"
                    label="Lowest Marks"
                    value={display(academics.lowestMarks)}
                    color="orange"
                />
            </div>

            <Panel title="Subject Performance Analysis">
                <MarksChart records={marksRecords} />
            </Panel>

            <Panel
                title="Academic Marks"
                subtitle="Subject-wise marks and grades"
            >
                <DataTable
                    columns={marksColumns}
                    records={marksRecords}
                    search={search}
                />
            </Panel>
        </>
    );

    const renderFees = () => (
        <>
            <div className="sd-stats-grid">
                <StatCard
                    icon="💰"
                    label="Total Fee"
                    value={money(fees.totalFee)}
                    color="blue"
                />

                <StatCard
                    icon="✓"
                    label="Paid Amount"
                    value={money(fees.paidAmount)}
                    color="green"
                />

                <StatCard
                    icon="💳"
                    label="Outstanding"
                    value={money(fees.balanceAmount)}
                    color="orange"
                />

                <StatCard
                    icon="📈"
                    label="Payment Completion"
                    value={percent(fees.paymentPercentage)}
                    color="purple"
                />
            </div>

            <Panel title="Fee Payment Analytics">
                <FeeOverview fees={fees} />
            </Panel>

            <Panel title="Semester Fee Records">
                <DataTable
                    columns={feeColumns}
                    records={feeRecords}
                    search={search}
                />
            </Panel>

            <div className="sd-info">
                This page displays fee information only.
                Contact the institution for payment assistance.
            </div>
        </>
    );

    const renderCourses = () => (
        <>
            <div className="sd-stats-grid">
                <StatCard
                    icon="📚"
                    label="Total Enrollments"
                    value={courses.length}
                    color="blue"
                />

                <StatCard
                    icon="✓"
                    label="Active Courses"
                    value={activeCourses.length}
                    color="green"
                />
            </div>

            <Panel title="My Course Catalog">
                <div className="sd-course-grid">
                    {courses
                        .filter((course) =>
                            matches(course, search)
                        )
                        .map((course, index) => (
                            <div
                                className="sd-course-card"
                                key={`${course.courseCode}-${index}`}
                            >
                                <div className="sd-course-icon">
                                    📖
                                </div>

                                <span className="sd-course-code">
                                    {course.courseCode}
                                </span>

                                <h3>{course.courseName}</h3>

                                <p>
                                    Enrolled:{" "}
                                    {display(
                                        course.enrollmentDate
                                    )}
                                </p>

                                <StatusBadge
                                    value={course.status}
                                />
                            </div>
                        ))}
                </div>

                {!courses.filter((course) =>
                    matches(course, search)
                ).length && <EmptyState />}
            </Panel>

            <Panel title="Enrollment Records">
                <DataTable
                    columns={courseColumns}
                    records={courses}
                    search={search}
                />
            </Panel>
        </>
    );

    const renderPage = () => {
        switch (activePage) {
            case "profile":
                return renderProfile();
            case "attendance":
                return renderAttendance();
            case "academics":
                return renderAcademics();
            case "fees":
                return renderFees();
            case "courses":
                return renderCourses();
            default:
                return renderOverview();
        }
    };

    return (
        <div className="sd-layout">
            {sidebarOpen && (
                <div
                    className="sd-sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                className={`sd-sidebar ${
                    sidebarOpen ? "sd-sidebar-open" : ""
                }`}
            >
                <div className="sd-brand">
                    <div className="sd-brand-icon">🎓</div>
                    <div>
                        <h2>UEI</h2>
                        <span>Student Portal</span>
                    </div>
                </div>

                <div className="sd-sidebar-profile">
                    <div className="sd-avatar">
                        {student.fullName?.charAt(0) || "S"}
                    </div>

                    <div>
                        <strong>
                            {student.fullName || "Student"}
                        </strong>
                        <span>{student.studentId || "Student Account"}</span>
                    </div>
                </div>

                <div className="sd-menu-label">
                    MAIN MENU
                </div>

                <nav className="sd-menu">
                    {menuItems.map((item) => (
                        <button
                            key={item.id}
                            className={`sd-menu-item ${
                                activePage === item.id
                                    ? "sd-active"
                                    : ""
                            }`}
                            aria-current={
                                activePage === item.id
                                    ? "page"
                                    : undefined
                            }
                            onClick={() =>
                                changePage(item.id)
                            }
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="sd-sidebar-bottom">
                    <div className="sd-secure-label">
                        🔒 Secure Student Portal
                    </div>

                    <button
                        className="sd-logout"
                        onClick={handleLogout}
                    >
                        🚪 Logout
                    </button>
                </div>
            </aside>

            <main className="sd-main">
                <header className="sd-topbar">
                    <div className="sd-topbar-left">
                        <button
                            className="sd-menu-toggle"
                            aria-label="Toggle navigation"
                            aria-expanded={sidebarOpen}
                            onClick={() =>
                                setSidebarOpen(!sidebarOpen)
                            }
                        >
                            ☰
                        </button>

                        <div>
                            <h2>{pageTitle}</h2>
                            <span>
                                Unified Education Interface
                            </span>
                        </div>
                    </div>

                    <div className="sd-topbar-actions">
                        {[
                            "attendance",
                            "academics",
                            "fees",
                            "courses"
                        ].includes(activePage) && (
                            <input
                                className="sd-search"
                                type="search"
                                aria-label="Search records"
                                placeholder="Search records..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        )}

                        <button
                            className="sd-refresh"
                            disabled={loading}
                            onClick={() => loadDashboard()}
                        >
                            {loading
                                ? "Loading..."
                                : "↻ Refresh"}
                        </button>

                        <button
                            className="sd-topbar-avatar"
                            aria-label="Open my profile"
                            onClick={() => changePage("profile")}
                        >
                            {student.fullName?.charAt(0) || "S"}
                        </button>
                    </div>
                </header>

                <div className="sd-content">
                    {loading ? (
                        <div className="sd-loading">
                            <div className="sd-spinner" />
                            <h3>Loading Student Dashboard</h3>
                            <p>
                                Retrieving your academic records...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="sd-error" role="alert">
                            <h2>Unable to load dashboard</h2>
                            <p>{error}</p>

                            <button
                                onClick={() => loadDashboard()}
                            >
                                Try Again
                            </button>

                            <button onClick={logout}>
                                Back to Login
                            </button>
                        </div>
                    ) : dashboard ? (
                        renderPage()
                    ) : (
                        <EmptyState />
                    )}
                </div>

                <footer className="sd-footer">
                    © {new Date().getFullYear()} Unified
                    Education Interface | Student Portal
                </footer>
            </main>
        </div>
    );
}
