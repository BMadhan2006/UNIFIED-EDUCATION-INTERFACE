import { useState } from "react";
import model from "../models/performanceModel.json";

export default function PerformancePrediction() {
  const [internalMarks, setInternalMarks] = useState(
    Math.round((model.inputMin + model.inputMax) / 2)
  );

  const prediction = Math.max(
    model.outputMin,
    Math.min(
      model.outputMax,
      model.intercept +
      model.coefficient * internalMarks
    )
  );

  const improvement = model.baselineMae > 0
    ? (
        (model.baselineMae - model.mae) /
        model.baselineMae
      ) * 100
    : null;

  return (
    <section style={{
      background: "linear-gradient(135deg,#172554,#312e81)",
      color: "#f8fafc",
      border: "1px solid #6366f1",
      borderRadius: "16px",
      padding: "24px",
      margin: "16px 0"
    }}>
      <h2 style={{ marginTop: 0 }}>
        Student Performance Prediction
      </h2>

      <p style={{ color: "#cbd5e1" }}>
        Machine Learning — Linear Regression
      </p>

      <label>
        Internal Assessment Marks: {internalMarks}
        <input
          type="range"
          min={model.inputMin}
          max={model.inputMax}
          step="1"
          value={internalMarks}
          onChange={event =>
            setInternalMarks(Number(event.target.value))
          }
          style={{
            display: "block",
            width: "100%",
            margin: "16px 0",
            accentColor: "#a5b4fc"
          }}
        />
      </label>

      {model.betterThanBaseline ? (
        <div style={{
          background: "rgba(255,255,255,0.08)",
          padding: "20px",
          borderRadius: "12px"
        }}>
          <div style={{ fontSize: "15px" }}>
            Estimated External Marks
          </div>

          <strong style={{
            fontSize: "42px",
            color: "#86efac"
          }}>
            {prediction.toFixed(1)}
          </strong>

          <p style={{ color: "#cbd5e1" }}>
            Observed marks range:
            {" "}{model.outputMin}–{model.outputMax}
          </p>
        </div>
      ) : (
        <p>
          The model did not outperform the baseline.
          Individual estimates are disabled.
        </p>
      )}

      <h3>Model Evaluation</h3>

      <div style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit,minmax(135px,1fr))",
        gap: "12px"
      }}>
        {[
          ["Training Records", model.trainingRecords],
          ["Testing Records", model.testingRecords],
          ["Mean Absolute Error", model.mae.toFixed(2)],
          ["RMSE", model.rmse.toFixed(2)],
          ["R-squared", model.r2.toFixed(4)],
          [
            "MAE Reduction",
            improvement === null
              ? "N/A"
              : `${improvement.toFixed(2)}%`
          ]
        ].map(([label, value]) => (
          <div
            key={label}
            style={{
              background: "rgba(255,255,255,0.08)",
              padding: "14px",
              borderRadius: "10px"
            }}
          >
            <small>{label}</small>
            <div style={{
              fontSize: "22px",
              fontWeight: 700,
              marginTop: "6px"
            }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <p style={{
        fontSize: "12px",
        color: "#cbd5e1",
        marginTop: "18px"
      }}>
        Experimental estimate based on historical
        assessment records. R-squared is not an
        accuracy percentage. The prediction is not a
        guaranteed examination result.
      </p>
    </section>
  );
}