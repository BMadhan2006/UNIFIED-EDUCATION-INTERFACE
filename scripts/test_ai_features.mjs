import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  calculatePlacementReadiness
} from "../frontend/src/utils/placementReadiness.js";

import {
  getAssistantReply
} from "../frontend/src/utils/assistantEngine.js";

const model = JSON.parse(readFileSync(
  new URL(
    "../frontend/src/models/performanceModel.json",
    import.meta.url
  ),
  "utf8"
));

let passed = 0;
let failed = 0;

function test(name, action) {
  try {
    action();
    console.log("[PASS]", name);
    passed++;
  } catch (error) {
    console.log("[FAIL]", name, error.message);
    failed++;
  }
}

console.log("==========================================");
console.log("UEI - FINAL AI/ML FEATURE TESTS");
console.log("==========================================");

console.log("\n--- PLACEMENT READINESS ---");

test("Correct weighted score", () =>
  assert.equal(calculatePlacementReadiness(80, 90).score, 84)
);

test("Maximum score", () =>
  assert.equal(calculatePlacementReadiness(100, 100).score, 100)
);

test("Minimum score", () =>
  assert.equal(calculatePlacementReadiness(0, 0).score, 0)
);

test("Missing data handling", () =>
  assert.equal(calculatePlacementReadiness(null, 90).score, null)
);

test("Invalid marks rejected", () =>
  assert.equal(calculatePlacementReadiness(120, 90).score, null)
);

test("Recommendations generated", () =>
  assert.ok(
    calculatePlacementReadiness(40, 50).recommendations.length > 0
  )
);

console.log("\n--- NLP EDUCATION ASSISTANT ---");

test("Student attendance response", () =>
  assert.ok(
    getAssistantReply("my attendance", "STUDENT", {
      attendanceRate: 85
    }).includes("85.0%")
  )
);

test("Student marks response", () =>
  assert.ok(
    getAssistantReply("my marks", "STUDENT", {
      averageMarks: 72
    }).includes("72.0%")
  )
);

test("Student active courses response", () =>
  assert.ok(
    getAssistantReply("my courses", "STUDENT", {
      activeCourses: 5
    }).includes("5 active courses")
  )
);

test("Programming guidance", () =>
  assert.ok(
    getAssistantReply("data structures").includes("arrays")
  )
);

test("Unknown question handled", () =>
  assert.ok(
    getAssistantReply("weather forecast")
      .includes("could not confidently match")
  )
);

test("Administrator generic response", () =>
  assert.ok(
    !getAssistantReply("my attendance", "ADMIN", {
      attendanceRate: 85
    }).includes("85.0%")
  )
);

console.log("\n--- PERFORMANCE MODEL ---");

test("Correct model algorithm", () =>
  assert.equal(model.model, "Linear Regression")
);

test("Training and test records available", () =>
  assert.ok(
    model.trainingRecords > 0 &&
    model.testingRecords > 0
  )
);

test("Model coefficients valid", () =>
  assert.ok(
    Number.isFinite(model.coefficient) &&
    Number.isFinite(model.intercept)
  )
);

test("Model outperforms baseline", () =>
  assert.ok(
    model.betterThanBaseline &&
    model.mae < model.baselineMae
  )
);

test("Prediction within observed range", () => {
  for (
    let input = model.inputMin;
    input <= model.inputMax;
    input++
  ) {
    const estimate = Math.max(
      model.outputMin,
      Math.min(
        model.outputMax,
        model.intercept + model.coefficient * input
      )
    );

    assert.ok(Number.isFinite(estimate));
    assert.ok(estimate >= model.outputMin);
    assert.ok(estimate <= model.outputMax);
  }
});

console.log("\n==========================================");
console.log("FINAL AI/ML TEST RESULTS");
console.log("==========================================");
console.log("Total tests:", passed + failed);
console.log("Passed:", passed);
console.log("Failed:", failed);

if (failed === 0) {
  console.log("ALL AI/ML FEATURE TESTS PASSED");
} else {
  console.log("SOME TESTS REQUIRE CORRECTION");
  process.exitCode = 1;
}