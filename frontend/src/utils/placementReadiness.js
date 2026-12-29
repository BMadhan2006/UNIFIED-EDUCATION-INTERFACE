export function calculatePlacementReadiness(
  averageMarks,
  attendanceRate
) {
  const valid = (value) =>
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100;

  if (!valid(averageMarks) || !valid(attendanceRate)) {
    return {
      score: null,
      level: "Insufficient Data",
      recommendations: [
        "Collect additional academic and attendance records."
      ]
    };
  }

  const score = Math.round(
    averageMarks * 0.6 +
    attendanceRate * 0.4
  );

  const level =
    score >= 80
      ? "Strong Academic Foundation"
      : score >= 60
      ? "Developing Foundation"
      : "Additional Preparation Recommended";

  const recommendations = [];

  if (averageMarks < 60) {
    recommendations.push(
      "Strengthen core academic subjects."
    );
  }

  if (attendanceRate < 75) {
    recommendations.push(
      "Improve class attendance and consistency."
    );
  }

  recommendations.push(
    "Practice aptitude and logical reasoning.",
    "Practice data structures and algorithms.",
    "Prepare a resume and attend mock interviews."
  );

  return {
    score,
    level,
    averageMarks,
    attendanceRate,
    recommendations
  };
}