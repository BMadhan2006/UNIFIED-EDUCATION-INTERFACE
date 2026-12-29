import getpass
import mysql.connector
import test_staff_dashboard as test


ACCOUNTS = [
    ("mitesh", "T013", 4),
    ("rachita", "T053", 10)
]


def main():

    print("=" * 60)
    print("UEI - CROSS STAFF DATA ISOLATION TEST")
    print("=" * 60)

    db_password = getpass.getpass("MySQL root password: ")

    connection = mysql.connector.connect(
        host="localhost",
        port=3306,
        user="root",
        password=db_password,
        database="unified_education_interface"
    )

    cursor = connection.cursor()
    expected = {}

    try:
        for username, teacher_id, count in ACCOUNTS:

            cursor.execute("""
                SELECT c.course_code
                FROM courses c
                JOIN teachers t
                    ON c.teacher_ref_id = t.id
                WHERE t.teacher_id = %s
            """, (teacher_id,))

            codes = {row[0] for row in cursor.fetchall()}

            cursor.execute("""
                SELECT DISTINCT
                    e.student_id,
                    e.course_code
                FROM enrollments e
                JOIN courses c
                    ON e.course_code = c.course_code
                JOIN teachers t
                    ON c.teacher_ref_id = t.id
                WHERE t.teacher_id = %s
                AND UPPER(e.status) = 'ACTIVE'
            """, (teacher_id,))

            pairs = set(cursor.fetchall())

            expected[username] = (codes, pairs)

            test.check(
                f"{username}: expected course allocation",
                len(codes) == count
            )

    finally:
        cursor.close()
        connection.close()

    test.check(
        "Database course allocations do not overlap",
        expected["mitesh"][0].isdisjoint(
            expected["rachita"][0]
        )
    )

    returned_courses = {}

    for username, teacher_id, count in ACCOUNTS:

        print("\n" + "=" * 60)
        print("TESTING ACCOUNT:", username)
        print("=" * 60)

        password = getpass.getpass(
            f"Password for {username}: "
        )

        status, login = test.request(
            "POST",
            "/auth/login",
            {
                "username": username,
                "password": password
            }
        )

        authenticated = (
            status == 200
            and login.get("role") == "STAFF"
            and bool(login.get("token"))
        )

        test.check("Staff authentication", authenticated)

        if not authenticated:
            continue

        status, dashboard = test.request(
            "GET",
            "/staff/dashboard",
            token=login["token"]
        )

        test.check("Dashboard accessible", status == 200)

        if status != 200:
            continue

        required = {
            "staff", "summary", "courses",
            "students", "attendance",
            "academics", "assignments"
        }

        complete = required.issubset(dashboard)

        test.check("Dashboard response structure", complete)

        if not complete:
            continue

        staff = dashboard["staff"]
        summary = dashboard["summary"]
        courses = dashboard["courses"]
        students = dashboard["students"]
        attendance = dashboard["attendance"]
        academics = dashboard["academics"]
        assignments = dashboard["assignments"]

        expected_codes, expected_pairs = expected[username]

        actual_codes = {
            row.get("courseCode")
            for row in courses
        }

        actual_pairs = {
            (student.get("studentId"), code)
            for student in students
            for code in student.get("courseCodes", [])
        }

        actual_students = {
            student.get("studentId")
            for student in students
        }

        expected_students = {
            student_id
            for student_id, code in expected_pairs
        }

        returned_courses[username] = actual_codes

        test.check(
            "Correct linked teacher identity",
            staff.get("teacherId") == teacher_id
        )

        test.check(
            "Exact assigned course isolation",
            actual_codes == expected_codes
            and len(courses) == len(expected_codes)
        )

        test.check(
            "Course count consistent",
            summary.get("totalCourses") == count
        )

        test.check(
            "Exact student enrollment isolation",
            actual_pairs == expected_pairs
        )

        test.check(
            "Exact student identity isolation",
            actual_students == expected_students
            and len(students) == len(expected_students)
        )

        test.check(
            "Enrollment count consistent",
            summary.get("totalEnrollments")
            == len(expected_pairs)
        )

        attendance_rows = attendance.get("records", [])
        marks_rows = academics.get("records", [])

        test.check(
            "Attendance record isolation",
            "records" in attendance
            and all(
                (row.get("studentId"), row.get("courseCode"))
                in expected_pairs
                for row in attendance_rows
            )
        )

        test.check(
            "Attendance count consistent",
            attendance.get("totalRecords")
            == len(attendance_rows)
        )

        test.check(
            "Academic marks isolation",
            "records" in academics
            and all(
                (row.get("studentId"), row.get("courseCode"))
                in expected_pairs
                for row in marks_rows
            )
        )

        test.check(
            "Marks count consistent",
            academics.get("totalRecords") == len(marks_rows)
        )

        test.check(
            "Assignment isolation",
            all(
                row.get("courseCode") in expected_codes
                for row in assignments
            )
        )

        print("\nAssigned courses:", len(actual_codes))
        print("Unique students:", len(actual_students))
        print("Active enrollments:", len(actual_pairs))
        print("Attendance records:", len(attendance_rows))
        print("Marks records:", len(marks_rows))
        print("Assignments:", len(assignments))

        print("\nCOURSE CODES")

        for code in sorted(actual_codes):
            print(code)

    print("\n" + "=" * 60)
    print("CROSS ACCOUNT VERIFICATION")
    print("=" * 60)

    test.check(
        "Both staff dashboards verified",
        len(returned_courses) == 2
    )

    test.check(
        "No cross-staff course leakage",
        len(returned_courses) == 2
        and returned_courses["mitesh"].isdisjoint(
            returned_courses["rachita"]
        )
    )

    status, _ = test.request(
        "GET",
        "/staff/dashboard"
    )

    test.check(
        "Unauthenticated dashboard access blocked",
        status == 401
    )

    print("\n" + "=" * 60)
    print("FINAL ISOLATION TEST RESULTS")
    print("=" * 60)

    print("Total tests:", test.passed + test.failed)
    print("Passed:", test.passed)
    print("Failed:", test.failed)

    if test.failed == 0:
        print("ALL STAFF ISOLATION TESTS PASSED")
    else:
        print("STAFF ISOLATION TESTS FAILED")

    return 1 if test.failed else 0


if __name__ == "__main__":
    raise SystemExit(main())