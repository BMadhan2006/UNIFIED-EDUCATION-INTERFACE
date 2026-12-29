
import json
import urllib.request
import urllib.error
from getpass import getpass

BASE_URL = "http://localhost:8081/api"


def request(path, token=None, data=None):

    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = json.dumps(data).encode() if data is not None else None

    req = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method="POST" if data is not None else "GET"
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return response.status, json.loads(response.read())

    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


print("=" * 55)
print("UEI - PARENT DASHBOARD API TEST")
print("=" * 55)

username = input("Parent username: ").strip()
password = getpass("Parent password: ")

status, login = request(
    "/auth/login",
    data={
        "username": username,
        "password": password
    }
)

print("\nLogin HTTP status:", status)

if status != 200:
    print("FAIL: Login unsuccessful")
    raise SystemExit(1)

if login.get("role") != "PARENT":
    print("FAIL: Account is not a Parent")
    raise SystemExit(1)

token = login["token"]

print("PASS: Parent authentication successful")

status, dashboard = request("/parent/dashboard", token)

print("\nDashboard HTTP status:", status)

if status != 200:
    print("FAIL: Dashboard request unsuccessful")
    print(dashboard)
    raise SystemExit(1)

print("PASS: Parent Dashboard accessible")

parent = dashboard["parent"]
student = dashboard["student"]
attendance = dashboard["attendance"]
academics = dashboard["academics"]
fees = dashboard["fees"]
courses = dashboard["courses"]

print("\n--- PARENT INFORMATION ---")
print("Parent ID:", parent["parentId"])
print("Parent Name:", parent["fullName"])
print("Relationship:", parent["relationship"])

print("\n--- LINKED STUDENT ---")
print("Student ID:", student["studentId"])
print("Student Name:", student["fullName"])
print("Department:", student["department"])
print("Year:", student["year"])
print("Semester:", student["semester"])

print("\n--- ATTENDANCE ---")
print("Total Classes:", attendance["totalClasses"])
print("Present:", attendance["presentClasses"])
print("Absent:", attendance["absentClasses"])
print("Attendance Percentage:", attendance["attendancePercentage"])

print("\n--- ACADEMIC PERFORMANCE ---")
print("Total Subjects:", academics["totalSubjects"])
print("Average Marks:", academics["averageMarks"])
print("Highest Marks:", academics["highestMarks"])
print("Lowest Marks:", academics["lowestMarks"])

print("\n--- FEE INFORMATION ---")
print("Total Fee:", fees["totalFee"])
print("Paid Amount:", fees["paidAmount"])
print("Outstanding:", fees["balanceAmount"])
print("Payment Percentage:", fees["paymentPercentage"])

print("\n--- ENROLLED COURSES ---")

for course in courses:
    print(
        course["courseCode"],
        "-",
        course["courseName"],
        "-",
        course["status"]
    )

print("\n--- SECURITY TESTS ---")

passed = 0
failed = 0

for endpoint in [
    "/students",
    "/teachers",
    "/marks",
    "/fees",
    "/users",
    "/dashboard/stats"
]:

    status, _ = request(endpoint, token)

    if status == 403:
        print(f"PASS: {endpoint} -> 403 Forbidden")
        passed += 1
    else:
        print(f"FAIL: {endpoint} -> {status}")
        failed += 1

print("\n" + "=" * 55)
print("Security tests passed:", passed)
print("Security tests failed:", failed)

if failed == 0:
    print("ALL TESTED PARENT ACCESS CHECKS PASSED")
else:
    print("SECURITY REVIEW REQUIRED")

print("=" * 55)

raise SystemExit(1 if failed else 0)
