export async function downloadAdminExcel(data) {
  if (!data) {
    throw new Error("Dashboard data unavailable");
  }

  const { default: writeExcelFile } =
    await import("write-excel-file/browser");

  const sheets = [];

  const label = (key) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (c) => c.toUpperCase());

  const normalize = (value) => {
    if (value === null || value === undefined) {
      return "";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    return value;
  };

  const headerCell = (value) => ({
    value,
    fontWeight: "bold",
    textColor: "#FFFFFF",
    backgroundColor: "#1E3A8A",
    align: "center",
  });

  const dataCell = (value, index) => ({
    value: normalize(value),
    backgroundColor:
      index % 2 === 0 ? "#EFF6FF" : "#FFFFFF",
  });

  function addSheet(name, values) {
    if (!values || typeof values !== "object") {
      return;
    }

    let rows;

    if (Array.isArray(values)) {
      const keys = [
        ...new Set(
          values.flatMap((item) => Object.keys(item))
        ),
      ];

      rows = keys.length
        ? [
            keys.map((key) => headerCell(label(key))),
            ...values.map((item, index) =>
              keys.map((key) =>
                dataCell(item[key], index)
              )
            ),
          ]
        : [[headerCell("No records available")]];
    } else {
      rows = [
        [
          headerCell("Metric"),
          headerCell("Value"),
        ],
        ...Object.entries(values).map(
          ([key, value], index) => [
            dataCell(label(key), index),
            dataCell(value, index),
          ]
        ),
      ];
    }

    const columns = rows[0].map((_, index) => ({
      width: Math.min(
        60,
        Math.max(
          18,
          ...rows.map(
            (row) =>
              String(row[index]?.value ?? "").length + 4
          )
        )
      ),
    }));

    sheets.push({
      sheet: name,
      data: rows,
      columns,
      stickyRowsCount: 1,
    });
  }

  addSheet("Overview", data.overview);
  addSheet("Departments", data.departments);
  addSheet("Attendance", data.attendance);
  addSheet("Academics", data.academics);
  addSheet("Finance INR", data.finance);
  addSheet("Library", data.library);
  addSheet("Registration", data.registration);
  addSheet("Enrollments", data.enrollmentStatus);
  addSheet("Admissions", data.admissionStatus);
  addSheet("Placements", data.placementStatus);
  addSheet("Assignments", data.assignmentStatus);
  addSheet("Payments", data.paymentStatus);
  addSheet("Account Roles", data.accountRoles);
  addSheet("Activation Status", data.activationStatus);

  if (sheets.length === 0) {
    throw new Error("No report data available");
  }

  const date = new Date().toISOString().slice(0, 10);

  await writeExcelFile(sheets).toFile(
    `UEI-Admin-Report-${date}.xlsx`
  );
}