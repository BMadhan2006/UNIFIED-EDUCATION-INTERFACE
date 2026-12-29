export function downloadAdminCsv(data) {
  if (!data) {
    throw new Error("Dashboard data unavailable");
  }

  const rows = [
    ["Category", "Record", "Metric", "Value"],
  ];

  const formatLabel = (key) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (c) => c.toUpperCase());

  function escapeCsv(value) {
    let text =
      value !== null && typeof value === "object"
        ? JSON.stringify(value)
        : String(value ?? "");

    // Reduce spreadsheet formula injection risk.
    if (
      typeof value !== "number" &&
      /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)
    ) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  function addSection(category, values) {
    if (!values || typeof values !== "object") {
      return;
    }

    if (Array.isArray(values)) {
      values.forEach((record, index) => {
        Object.entries(record).forEach(([key, value]) => {
          rows.push([
            category,
            index + 1,
            formatLabel(key),
            value,
          ]);
        });
      });
    } else {
      Object.entries(values).forEach(([key, value]) => {
        rows.push([
          category,
          "",
          formatLabel(key),
          value,
        ]);
      });
    }
  }

  addSection("Overview", data.overview);
  addSection("Departments", data.departments);
  addSection("Attendance", data.attendance);
  addSection("Academics", data.academics);
  addSection("Finance INR", data.finance);
  addSection("Library", data.library);
  addSection("Registration", data.registration);
  addSection("Enrollments", data.enrollmentStatus);
  addSection("Admissions", data.admissionStatus);
  addSection("Placements", data.placementStatus);
  addSection("Assignments", data.assignmentStatus);
  addSection("Payments", data.paymentStatus);
  addSection("Account Roles", data.accountRoles);
  addSection("Activation Status", data.activationStatus);

  const csv = rows
    .map((row) => row.map(escapeCsv).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  const date = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `UEI-Admin-Report-${date}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}