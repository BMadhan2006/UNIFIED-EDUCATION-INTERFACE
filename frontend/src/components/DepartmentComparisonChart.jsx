import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const metrics = {
  students: { label: "Students", color: "#60a5fa" },
  teachers: { label: "Teachers", color: "#a78bfa" },
  courses: { label: "Courses", color: "#34d399" },
};

export default function DepartmentComparisonChart({
  departments = [],
}) {
  const [metric, setMetric] = useState("students");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("desc");

  const rows = Array.isArray(departments)
    ? departments.filter((d) => String(d.department).toLowerCase().includes(search.toLowerCase())).sort((a, b) => order === "desc" ? Number(b[metric]) - Number(a[metric]) : Number(a[metric]) - Number(b[metric]))
    : [];

  return (
    <section className="aad-panel">
      <h3>Interactive Department Comparison</h3>

      <label htmlFor="department-metric">
        Compare by:{" "}
      </label>

      <select
        id="department-metric"
        value={metric}
        onChange={(e) => setMetric(e.target.value)}
        style={{
          background: "#1e293b",
          color: "#f8fafc",
          border: "1px solid #475569",
          borderRadius: "8px",
          padding: "10px 16px",
          marginBottom: "20px",
        }}
      >
        <option value="students">Total Students</option>
        <option value="teachers">Teaching Staff</option>
        <option value="courses">Total Courses</option>
      </select>
      <div className="aad-chart-filter">
        <input type="search" aria-label="Search departments" placeholder="Search departments..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort departments" value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="desc">Highest first</option>
          <option value="asc">Lowest first</option>
        </select>
        <span>Showing {rows.length} departments</span>
      </div>

      {rows.length === 0 ? (
        <p>No department data available.</p>
      ) : (
        <ResponsiveContainer
          width="100%"
          height={Math.max(320, rows.length * 44)}
        >
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="4 4" />

            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: "#cbd5e1" }}
            />

            <YAxis
              type="category"
              dataKey="department"
              width={145}
              tick={{ fill: "#cbd5e1", fontSize: 11 }}
              tickFormatter={(name) =>
                name.length > 22
                  ? `${name.slice(0, 22)}…`
                  : name
              }
            />

            <Tooltip />

            <Bar
              dataKey={metric}
              name={metrics[metric].label}
              fill={metrics[metric].color}
              radius={[0, 6, 6, 0]}
              barSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}