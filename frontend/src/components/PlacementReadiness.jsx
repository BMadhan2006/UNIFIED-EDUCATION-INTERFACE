import { calculatePlacementReadiness } from "../utils/placementReadiness";

export default function PlacementReadiness({
  averageMarks,
  attendanceRate
}) {
  const result = calculatePlacementReadiness(
    averageMarks,
    attendanceRate
  );

  const available = result.score !== null;

  const color =
    !available ? "#94a3b8" :
    result.score >= 80 ? "#34d399" :
    result.score >= 60 ? "#fbbf24" :
    "#fb923c";

  return (
    <section
      style={{
        background: "linear-gradient(135deg,#172554,#0f172a)",
        border: "1px solid #334155",
        borderRadius: "16px",
        padding: "24px",
        color: "#f8fafc",
        gridColumn: "1 / -1",
        margin: "12px 0"
      }}
    >
      <h2 style={{ marginTop: 0 }}>
        Placement Readiness Analysis
      </h2>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "24px",
        alignItems: "center"
      }}>
        <div>
          <div style={{
            fontSize: "48px",
            fontWeight: 700,
            color
          }}>
            {available ? result.score : "N/A"}
            {available && (
              <span style={{ fontSize: "18px" }}>
                /100
              </span>
            )}
          </div>

          <strong style={{ color }}>
            {result.level}
          </strong>
        </div>

        {available && (
          <div style={{ flex: "1 1 220px" }}>
            <progress
              aria-label="Placement readiness score"
              value={result.score}
              max="100"
              style={{
                width: "100%",
                height: "18px",
                accentColor: color
              }}
            />

            <p>
              Average Marks: {averageMarks.toFixed(1)}%
            </p>

            <p>
              Attendance: {attendanceRate.toFixed(1)}%
            </p>
          </div>
        )}
      </div>

      <h3>Recommended Preparation</h3>

      <ul style={{
        lineHeight: 1.9,
        paddingLeft: "22px",
        color: "#cbd5e1"
      }}>
        {result.recommendations.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <p style={{
        color: "#94a3b8",
        fontSize: "12px",
        marginBottom: 0
      }}>
        Academic readiness indicator based on marks
        and attendance. Not a placement probability
        or hiring eligibility decision.
      </p>
    </section>
  );
}