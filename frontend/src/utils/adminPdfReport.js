export async function downloadAdminPdf(data) {
  if (!data) {
    throw new Error("Dashboard data is unavailable");
  }

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  let y = 55;

  const label = (key) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (c) => c.toUpperCase());

  const format = (value) =>
    typeof value === "number"
      ? value.toLocaleString("en-IN")
      : String(value ?? "N/A");

  function header() {
    doc.setFillColor(23, 37, 84);
    doc.rect(0, 0, width, 35, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(19);
    doc.text("Unified Education Interface", 15, 15);

    doc.setFontSize(11);
    doc.text("Institutional Analytics Report", 15, 24);

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");

    doc.text(
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      15,
      43
    );
  }

  function ensureSpace(required = 12) {
    if (y + required > height - 20) {
      doc.addPage();
      header();
      y = 55;
    }
  }

  function section(title, values) {
    if (!values || typeof values !== "object") return;

    ensureSpace(26);

    doc.setFillColor(30, 64, 175);
    doc.roundedRect(15, y, width - 30, 10, 2, 2, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title, 19, y + 6.5);

    y += 16;

    Object.entries(values).forEach(([key, value]) => {
      if (value !== null && typeof value === "object") {
        return;
      }

      ensureSpace(10);

      doc.setTextColor(51, 65, 85);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);

      doc.text(label(key), 19, y);
      doc.text(format(value), width - 19, y, {
        align: "right",
      });

      doc.setDrawColor(226, 232, 240);
      doc.line(19, y + 3, width - 19, y + 3);

      y += 10;
    });

    y += 6;
  }

  header();

  section("Institution Overview", data.overview);
  section("Attendance Analytics", data.attendance);
  section("Academic Performance", data.academics);
  section("Financial Analytics (INR)", data.finance);
  section("Library Analytics", data.library);

  if (Array.isArray(data.departments)) {
    data.departments.forEach((department) => {
      const { department: name, ...statistics } = department;
      section(name || "Department", statistics);
    });
  }

  const pages = doc.getNumberOfPages();

  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);

    doc.text(
      `UEI Administrative Report | Page ${page} of ${pages}`,
      width / 2,
      height - 10,
      { align: "center" }
    );
  }

  const date = new Date().toISOString().slice(0, 10);

  doc.save(`UEI-Admin-Report-${date}.pdf`);
}