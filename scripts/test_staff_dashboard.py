
import json
import getpass
import urllib.request
import urllib.error

BASE_URL = "http://localhost:8081/api"

passed = 0
failed = 0


def request(method, path, data=None, token=None):

    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = json.dumps(data).encode("utf-8") if data else None

    req = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            raw = response.read().decode("utf-8")
            return response.status, json.loads(raw) if raw else {}

    except urllib.error.HTTPError as error:
        return error.code, {}

    except urllib.error.URLError as error:
        print("Connection error:", error.reason)
        return 0, {}


def check(name, condition):

    global passed, failed

    if condition:
        passed += 1
        print("[PASS]", name)
    else:
        failed += 1
        print("[FAIL]", name)


def main():

    print("=" * 60)
    print("UEI - STAFF DASHBOARD API TEST")
    print("=" * 60)

    username = input("Staff username: ").strip()
    password = getpass.getpass("Staff password: ")

    status, login = request(
        "POST",
        "/auth/login",
        {
            "username": username,
            "password": password
        }
    )

    print("\nLogin HTTP status:", status)

    check("Staff login successful", status == 200)

    if status != 200:
        return

    role = login.get("role")
    token = login.get("token")

    print("Authenticated role:", role)

    check("Correct staff role", role in ("STAFF", "TEACHER"))
    check("JWT token received", bool(token))

    if not token or role not in ("STAFF", "TEACHER"):
        return

    status, dashboard = request(
        "GET",
        "/staff/dashboard",
        token=token
    )

    print("\nDashboard HTTP status:", status)

    check("Staff Dashboard accessible", status == 200)

    if status != 200:
        return

    staff = dashboard.get("staff", {})
    summary = dashboard.get("summary", {})
    courses = dashboard.get("courses", [])
    students = dashboard.get("students", [])
    attendance = dashboard.get("attendance", {})
    academics = dashboard.get("academics", {})
    assignments = dashboard.get("assignments", [])

    print("\n" + "=" * 60)
    print("STAFF PROFILE")
    print("=" * 60)

    for key, value in staff.items():
        print(f"{key}: {value}")

    check(
        "Correct linked teacher profile",
        staff.get("teacherId") == "T013"
    )

    print("\n" + "=" * 60)
    print("DASHBOARD SUMMARY")
    print("=" * 60)

    for key, value in summary.items():
        print(f"{key}: {value}")

    print("\n" + "=" * 60)
    print("ASSIGNED COURSES")
    print("=" * 60)

    for course in courses:
        print(
            course.get("courseCode"),
            "|", course.get("courseName"),
            "| Semester:", course.get("semester"),
            "| Students:", course.get("totalStudents"),
            "| Attendance:", course.get("attendancePercentage"),
            "| Average marks:", course.get("averageMarks")
        )

    expected_codes = {
        "UEIC0105",
        "UEIC0108",
        "DEMO010",
        "UEIC0118"
    }

    actual_codes = {
        course.get("courseCode")
        for course in courses
    }

    check("Only assigned courses returned",
          actual_codes == expected_codes)

    check("Four assigned courses",
          summary.get("totalCourses") == 4)

    check("68 active enrollments",
          summary.get("totalEnrollments") == 68)

    check("14 assigned credits",
          summary.get("totalCredits") == 14)

    student_ids = {
        student.get("studentId")
        for student in students
    }

    check(
        "Unique student count consistent",
        len(student_ids) == len(students)
        and len(students) == summary.get("totalStudents")
    )

    allowed_pairs = {
        (student.get("studentId"), code)
        for student in students
        for code in student.get("courseCodes", [])
    }

    check(
        "Student enrollment scope valid",
        all(code in expected_codes for _, code in allowed_pairs)
        and len(allowed_pairs) == summary.get("totalEnrollments")
    )

    print("\n" + "=" * 60)
    print("ATTENDANCE ANALYTICS")
    print("=" * 60)

    for key in (
        "totalRecords",
        "presentRecords",
        "absentRecords",
        "otherRecords",
        "attendancePercentage"
    ):
        print(f"{key}: {attendance.get(key)}")

    attendance_records = attendance.get("records", [])

    check(
        "Attendance restricted to assigned students and courses",
        all(
            (row.get("studentId"), row.get("courseCode"))
            in allowed_pairs
            for row in attendance_records
        )
    )

    total = attendance.get("totalRecords", 0)
    present = attendance.get("presentRecords", 0)
    absent = attendance.get("absentRecords", 0)
    other = attendance.get("otherRecords", 0)

    check(
        "Attendance record counts consistent",
        total == present + absent + other
        and total == len(attendance_records)
    )

    percentage = attendance.get("attendancePercentage")

    expected_percentage = (
        present / (present + absent) * 100
        if present + absent > 0 else None
    )

    check(
        "Attendance percentage calculation",
        (
            percentage is None
            if expected_percentage is None
            else percentage is not None
            and abs(percentage - expected_percentage) < 0.011
        )
    )

    print("\n" + "=" * 60)
    print("ACADEMIC PERFORMANCE")
    print("=" * 60)

    for key in (
        "totalRecords",
        "validRecords",
        "averageMarks",
        "highestMarks",
        "lowestMarks",
        "passedRecords",
        "failedRecords",
        "passPercentage"
    ):
        print(f"{key}: {academics.get(key)}")

    marks_records = academics.get("records", [])

    check(
        "Marks restricted to assigned students and courses",
        all(
            (row.get("studentId"), row.get("courseCode"))
            in allowed_pairs
            for row in marks_records
        )
    )

    valid_marks = [
        row["totalMarks"]
        for row in marks_records
        if isinstance(row.get("totalMarks"), (int, float))
        and 0 <= row["totalMarks"] <= 100
    ]

    check(
        "Valid marks count consistent",
        len(valid_marks) == academics.get("validRecords")
    )

    average = academics.get("averageMarks")

    check(
        "Average marks calculation",
        (
            average is not None
            and abs(average - sum(valid_marks) / len(valid_marks)) < 0.011
        ) if valid_marks else average is None
    )

    check(
        "Pass and failure counts consistent",
        academics.get("passedRecords") ==
        sum(mark >= 40 for mark in valid_marks)
        and academics.get("failedRecords") ==
        sum(mark < 40 for mark in valid_marks)
    )

    print("\n" + "=" * 60)
    print("ASSIGNMENTS")
    print("=" * 60)

    print("Total assignments:", len(assignments))

    check(
        "Assignments restricted to assigned courses",
        all(
            row.get("courseCode") in expected_codes
            for row in assignments
        )
    )

    check(
        "Assignment count consistent",
        len(assignments) == summary.get("totalAssignments")
    )

    print("\n" + "=" * 60)
    print("ROLE-BASED SECURITY TESTS")
    print("=" * 60)

    restricted_endpoints = [
        "/students",
        "/teachers",
        "/courses",
        "/attendance",
        "/marks",
        "/fees",
        "/users",
        "/dashboard/stats",
        "/student/dashboard",
        "/parent/dashboard"
    ]

    for endpoint in restricted_endpoints:

        status, _ = request(
            "GET",
            endpoint,
            token=token
        )

        check(
            f"{endpoint} blocked - HTTP {status}",
            status == 403
        )

    status, _ = request(
        "GET",
        "/staff/dashboard"
    )

    check(
        "Dashboard without JWT blocked - HTTP 401",
        status == 401
    )

    print("\n" + "=" * 60)
    print("FINAL TEST RESULTS")
    print("=" * 60)

    print("Total tests:", passed + failed)
    print("Passed:", passed)
    print("Failed:", failed)

    if failed == 0:
        print("ALL STAFF DASHBOARD TESTS PASSED")
    else:
        print("SOME TESTS REQUIRE CORRECTION")


if __name__ == "__main__":
    main()
