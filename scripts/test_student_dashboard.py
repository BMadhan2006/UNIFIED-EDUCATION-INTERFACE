
import json
import getpass
import urllib.request
import urllib.error

BASE_URL = "http://localhost:8081/api"

def request(path, method="GET", data=None, token=None):

    headers = {
        "Content-Type": "application/json"
    }

    if token:
        headers["Authorization"] = "Bearer " + token

    body = None

    if data is not None:
        body = json.dumps(data).encode("utf-8")

    req = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return response.status, json.loads(
                response.read().decode("utf-8")
            )

    except urllib.error.HTTPError as error:
        content = error.read().decode("utf-8")

        try:
            return error.code, json.loads(content)
        except json.JSONDecodeError:
            return error.code, {"message": content}


def main():

    print("=" * 60)
    print("UEI - STUDENT DASHBOARD API TEST")
    print("=" * 60)

    username = input("Student username: ").strip()
    password = getpass.getpass("Student password: ")

    status, login = request(
        "/auth/login",
        method="POST",
        data={
            "username": username,
            "password": password
        }
    )

    print("\nLogin HTTP status:", status)

    if status != 200:
        print("LOGIN FAILED")
        print(login.get("message", "Unknown error"))
        return

    if login.get("role") != "STUDENT":
        print("Incorrect account role.")
        return

    token = login.get("token")

    if not token:
        print("JWT token missing.")
        return

    print("Student login: PASSED")
    print("Role: STUDENT")

    status, dashboard = request(
        "/student/dashboard",
        token=token
    )

    print("\nDashboard HTTP status:", status)

    if status != 200:
        print("DASHBOARD TEST FAILED")
        print(dashboard.get("message", "Unknown error"))
        return

    student = dashboard["student"]
    attendance = dashboard["attendance"]
    academics = dashboard["academics"]
    fees = dashboard["fees"]
    courses = dashboard["courses"]

    print("\n" + "=" * 60)
    print("STUDENT PROFILE")
    print("=" * 60)

    print("Student ID:", student["studentId"])
    print("Student Name:", student["fullName"])
    print("Department:", student["department"])
    print("Year:", student["year"])
    print("Semester:", student["semester"])

    print("\n" + "=" * 60)
    print("ATTENDANCE ANALYTICS")
    print("=" * 60)

    print("Total Classes:", attendance["totalClasses"])
    print("Present:", attendance["presentClasses"])
    print("Absent:", attendance["absentClasses"])
    print("Other:", attendance["otherClasses"])
    print("Attendance %:", attendance["attendancePercentage"])

    print("\nSUBJECT-WISE ATTENDANCE")

    for subject in attendance["subjects"]:
        print(
            subject["courseCode"],
            "|", subject["courseName"],
            "| Total:", subject["totalClasses"],
            "| Present:", subject["presentClasses"],
            "| Absent:", subject["absentClasses"],
            "| Percentage:", subject["attendancePercentage"]
        )

    print("\n" + "=" * 60)
    print("ACADEMIC PERFORMANCE")
    print("=" * 60)

    print("Total Subjects:", academics["totalSubjects"])
    print("Average Marks:", academics["averageMarks"])
    print("Highest Marks:", academics["highestMarks"])
    print("Lowest Marks:", academics["lowestMarks"])

    for mark in academics["records"]:
        print(
            mark["courseName"],
            "| Internal:", mark["internalMarks"],
            "| External:", mark["externalMarks"],
            "| Total:", mark["totalMarks"],
            "| Grade:", mark["grade"]
        )

    print("\n" + "=" * 60)
    print("FEE ANALYTICS")
    print("=" * 60)

    print("Total Fee:", fees["totalFee"])
    print("Paid Amount:", fees["paidAmount"])
    print("Outstanding:", fees["balanceAmount"])
    print("Payment %:", fees["paymentPercentage"])

    print("\n" + "=" * 60)
    print("ENROLLED COURSES")
    print("=" * 60)

    print("Total Enrollments:", len(courses))

    for course in courses:
        print(
            course["courseCode"],
            "|", course["courseName"],
            "|", course["status"]
        )

    print("\n" + "=" * 60)
    print("SECURITY TESTS")
    print("=" * 60)

    results = []

    profile_ok = (
        username.lower() == "gokul"
        and student["studentId"] == "STU062"
    )

    results.append(profile_ok)

    print(
        "Expected linked student:",
        "PASS" if profile_ok else "FAIL"
    )

    attendance_ok = (
        attendance["totalClasses"]
        == attendance["presentClasses"]
        + attendance["absentClasses"]
        + attendance["otherClasses"]
        == len(attendance["records"])
    )

    results.append(attendance_ok)

    print(
        "Attendance count consistency:",
        "PASS" if attendance_ok else "FAIL"
    )

    recorded = (
        attendance["presentClasses"]
        + attendance["absentClasses"]
    )

    actual_percentage = attendance["attendancePercentage"]

    if recorded == 0:
        percentage_ok = actual_percentage is None
    else:
        expected_percentage = (
            attendance["presentClasses"] * 100 / recorded
        )

        percentage_ok = (
            actual_percentage is not None
            and abs(actual_percentage - expected_percentage) <= 0.01
        )

    results.append(percentage_ok)

    print(
        "Attendance percentage calculation:",
        "PASS" if percentage_ok else "FAIL"
    )

    restricted_endpoints = [
        "/students",
        "/teachers",
        "/marks",
        "/fees",
        "/users",
        "/dashboard/stats",
        "/parent/dashboard"
    ]

    for endpoint in restricted_endpoints:

        status, response = request(
            endpoint,
            token=token
        )

        passed = status == 403
        results.append(passed)

        print(
            endpoint,
            "| HTTP:", status,
            "|", "PASS" if passed else "FAIL"
        )

    status, response = request("/student/dashboard")

    passed = status == 401
    results.append(passed)

    print(
        "Without JWT",
        "| HTTP:", status,
        "|", "PASS" if passed else "FAIL"
    )

    print("\n" + "=" * 60)
    print("FINAL TEST RESULT")
    print("=" * 60)

    print("Tests passed:", sum(results))
    print("Tests failed:", len(results) - sum(results))

    if all(results):
        print("ALL SCRIPT CHECKS PASSED")
    else:
        print("SOME CHECKS FAILED")


if __name__ == "__main__":
    try:
        main()
    except urllib.error.URLError as error:
        print("Backend connection failed:", error.reason)
    except Exception as error:
        print("Test failed:", error)
