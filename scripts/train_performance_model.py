import json
from collections import Counter
from datetime import datetime, timezone
from getpass import getpass
from pathlib import Path

import mysql.connector
import numpy as np

from sklearn.linear_model import LinearRegression
from sklearn.dummy import DummyRegressor
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)

ROOT = Path(__file__).resolve().parents[1]

print("=" * 65)
print("UEI - STUDENT PERFORMANCE MODEL TRAINING")
print("=" * 65)

password = getpass("uei_app database password: ")

connection = mysql.connector.connect(
    host="localhost",
    user="uei_app",
    password=password,
    database="unified_education_interface"
)

cursor = connection.cursor()

try:
    cursor.execute("""
        SELECT student_id,
               course_code,
               internal_marks,
               external_marks,
               total_marks
        FROM marks
    """)

    rows = cursor.fetchall()
finally:
    cursor.close()
    connection.close()

print("Original records:", len(rows))

counts = Counter(
    (row[0], row[1]) for row in rows
)

clean = []

for student, course, internal, external, total in rows:

    if not student or not course:
        continue

    if counts[(student, course)] != 1:
        continue

    if internal is None or external is None or total is None:
        continue

    if not (
        0 <= internal <= 100
        and 0 <= external <= 100
        and 0 <= total <= 100
    ):
        continue

    if internal + external != total:
        continue

    clean.append((student, internal, external))

print("Valid training candidates:", len(clean))
print("Excluded records:", len(rows) - len(clean))

groups = np.array([row[0] for row in clean])

if len(clean) < 100 or len(set(groups)) < 20:
    raise SystemExit("Insufficient suitable training data")

X = np.array([[row[1]] for row in clean], dtype=float)
y = np.array([row[2] for row in clean], dtype=float)

print("Unique students:", len(set(groups)))
print("Internal marks range:", X.min(), "-", X.max())
print("External marks range:", y.min(), "-", y.max())

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.2,
    random_state=42
)

train, test = next(
    splitter.split(X, y, groups)
)

assert not set(groups[train]).intersection(groups[test])

X_train, X_test = X[train], X[test]
y_train, y_test = y[train], y[test]

print("\n--- MODEL TRAINING ---")
print("Training records:", len(train))
print("Testing records:", len(test))

model = LinearRegression()
model.fit(X_train, y_train)

baseline = DummyRegressor(strategy="mean")
baseline.fit(X_train, y_train)

minimum = float(y_train.min())
maximum = float(y_train.max())

predictions = np.clip(
    model.predict(X_test),
    minimum,
    maximum
)

baseline_predictions = baseline.predict(X_test)

mae = float(mean_absolute_error(y_test, predictions))
rmse = float(np.sqrt(
    mean_squared_error(y_test, predictions)
))
r2 = float(r2_score(y_test, predictions))

baseline_mae = float(
    mean_absolute_error(y_test, baseline_predictions)
)

better_than_baseline = (
    mae < baseline_mae and r2 > 0
)

print("\n--- MODEL EVALUATION ---")
print("Algorithm: Linear Regression")
print("Baseline MAE:", round(baseline_mae, 4))
print("Model MAE:", round(mae, 4))
print("Model RMSE:", round(rmse, 4))
print("R-squared:", round(r2, 4))
print("Better than baseline:", better_than_baseline)

artifact = {
    "model": "Linear Regression",
    "feature": "internal_marks",
    "target": "external_marks",
    "coefficient": float(model.coef_[0]),
    "intercept": float(model.intercept_),
    "inputMin": float(X_train.min()),
    "inputMax": float(X_train.max()),
    "outputMin": minimum,
    "outputMax": maximum,
    "trainingRecords": len(train),
    "testingRecords": len(test),
    "mae": mae,
    "rmse": rmse,
    "r2": r2,
    "baselineMae": baseline_mae,
    "betterThanBaseline": better_than_baseline,
    "trainedAt": datetime.now(timezone.utc).isoformat()
}

destination = (
    ROOT / "frontend" / "src" / "models"
    / "performanceModel.json"
)

destination.parent.mkdir(
    parents=True,
    exist_ok=True
)

destination.write_text(
    json.dumps(artifact, indent=2, allow_nan=False),
    encoding="utf-8"
)

print("\n--- MODEL EXPORT ---")
print("Model coefficients exported:", destination)
print("No individual student records exported.")

if better_than_baseline:
    print("MODEL OUTPERFORMS THE BASELINE")
else:
    print("MODEL DOES NOT RELIABLY OUTPERFORM BASELINE")

print("MODEL TRAINING AND EVALUATION COMPLETED")