import getpass
import json
import mysql.connector
import test_staff_dashboard as test


def main():

    print("=" * 60)
    print("UEI - ADMIN DASHBOARD API TEST")
    print("=" * 60)

    username = input(
        "Administrator username [Madhan]: "
    ).strip() or "Madhan"

    password = getpass.getpass("Administrator password: ")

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
        and login.get("role") == "ADMIN"
        and bool(login.get("token"))
    )

    test.check("Administrator authentication", authenticated)

    if not authenticated:
        return 1

    token = login["token"]

    status, dashboard = test.request(
        "GET",
        "/admin/dashboard",
        token=token
    )

    print("Dashboard HTTP status:", status)

    test.check("Advanced dashboard accessible", status == 200)

    if status != 200:
        return 1

    required = {
        "generatedAt",
        "overview",
        "departments",
        "attendance",
        "academics",
        "finance",
        "library",
        "registration",
        "enrollmentStatus",
        "admissionStatus",
        "placementStatus",
        "assignmentStatus",
        "paymentStatus",
        "accountRoles",
        "activationStatus"
    }

    complete = required.issubset(dashboard)

    test.check("Complete dashboard response", complete)

    if not complete:
        print("Missing sections:", required - set(dashboard))
        return 1

    print("\n" + "=" * 60)
    print("INSTITUTION OVERVIEW")
    print("=" * 60)

    overview = dashboard["overview"]

    for key, value in overview.items():
        print(f"{key}: {value}")

    db_password = getpass.getpass("\nMySQL root password: ")

    db = mysql.connector.connect(
        host="localhost",
        port=3306,
        user="root",
        password=db_password,
        database="unified_education_interface"
    )

    cursor = db.cursor()

    def scalar(sql):
        cursor.execute(sql)
        return cursor.fetchone()[0]

    def close_enough(actual, expected):
        if actual is None or expected is None:
            return actual is None and expected is None

        return abs(float(actual) - float(expected)) < 0.011

    try:

        print("\n--- DATABASE COUNT VERIFICATION ---")

        tables = [
            "students",
            "teachers",
            "parents",
            "courses",
            "enrollments",
            "attendance",
            "marks",
            "assignments",
            "examinations",
            "fees",
            "library",
            "admissions",
            "placements",
            "timetable",
            "notifications",
            "users"
        ]

        for table in tables:

            expected = scalar(
                f"SELECT COUNT(*) FROM {table}"
            )

            test.check(
                f"{table}: API matches MySQL ({expected})",
                overview.get(table) == expected
            )

        assigned = scalar("""
            SELECT COUNT(*) FROM courses
            WHERE teacher_ref_id IS NOT NULL
        """)

        test.check(
            "Assigned courses correct",
            overview["assignedCourses"] == assigned
        )

        test.check(
            "Unassigned courses correct",
            overview["unassignedCourses"]
            == overview["courses"] - assigned
        )

        active = scalar("""
            SELECT COUNT(*) FROM enrollments
            WHERE UPPER(TRIM(status)) = 'ACTIVE'
        """)

        test.check(
            "Active enrollment count correct",
            overview["activeEnrollments"] == active
        )

        print("\n--- DEPARTMENT ANALYTICS ---")

        departments = dashboard["departments"]

        for row in departments:
            print(row)

        for key in ("students", "teachers", "courses"):

            total = sum(
                row[key] for row in departments
            )

            test.check(
                f"Department {key} total consistent",
                total == overview[key]
            )

        print("\n--- ATTENDANCE ANALYTICS ---")

        attendance = dashboard["attendance"]

        print(json.dumps(attendance, indent=2))

        present = scalar("""
            SELECT COUNT(*) FROM attendance
            WHERE UPPER(TRIM(status)) = 'PRESENT'
        """)

        absent = scalar("""
            SELECT COUNT(*) FROM attendance
            WHERE UPPER(TRIM(status)) = 'ABSENT'
        """)

        test.check(
            "Present attendance count correct",
            attendance["presentRecords"] == present
        )

        test.check(
            "Absent attendance count correct",
            attendance["absentRecords"] == absent
        )

        test.check(
            "Other attendance count correct",
            attendance["otherRecords"]
            == overview["attendance"] - present - absent
        )

        expected_percentage = (
            present / (present + absent) * 100
            if present + absent else None
        )

        test.check(
            "Attendance percentage correct",
            close_enough(
                attendance["attendancePercentage"],
                expected_percentage
            )
        )

        print("\n--- ACADEMIC PERFORMANCE ---")

        academics = dashboard["academics"]

        print(json.dumps(academics, indent=2))

        cursor.execute("""
            SELECT
                COUNT(*),
                AVG(total_marks),
                MAX(total_marks),
                MIN(total_marks),
                COUNT(CASE WHEN total_marks >= 40
                    THEN 1 END),
                COUNT(CASE WHEN total_marks < 40
                    THEN 1 END)
            FROM marks
            WHERE total_marks BETWEEN 0 AND 100
        """)

        expected = cursor.fetchone()

        keys = [
            "validRecords",
            "averageMarks",
            "highestMarks",
            "lowestMarks",
            "passedRecords",
            "failedRecords"
        ]

        for key, value in zip(keys, expected):

            test.check(
                f"Academic {key} correct",
                close_enough(academics[key], value)
            )

        test.check(
            "Invalid marks count correct",
            academics["invalidRecords"]
            == overview["marks"] - expected[0]
        )

        pass_percentage = (
            expected[4] / expected[0] * 100
            if expected[0] else None
        )

        test.check(
            "Academic pass percentage correct",
            close_enough(
                academics["passPercentage"],
                pass_percentage
            )
        )

        print("\n--- FINANCIAL ANALYTICS ---")

        finance = dashboard["finance"]

        print(json.dumps(finance, indent=2))

        cursor.execute("""
            SELECT
                COALESCE(SUM(total_fee), 0),
                COALESCE(SUM(paid_amount), 0),
                COALESCE(SUM(balance_amount), 0)
            FROM fees
        """)

        expected = cursor.fetchone()

        for key, value in zip(
            ["totalFee", "paidAmount", "outstandingAmount"],
            expected
        ):

            test.check(
                f"Finance {key} correct",
                close_enough(finance[key], value)
            )

        test.check(
            "Fee record count correct",
            finance["totalRecords"] == overview["fees"]
        )

        print("\n--- LIBRARY ANALYTICS ---")

        library = dashboard["library"]

        print(json.dumps(library, indent=2))

        cursor.execute("""
            SELECT
                COUNT(*),
                COALESCE(SUM(quantity), 0),
                COALESCE(SUM(available_quantity), 0),
                COALESCE(
                    SUM(quantity - available_quantity),
                    0
                )
            FROM library
        """)

        expected = cursor.fetchone()

        for key, value in zip(
            [
                "catalogRecords",
                "totalBooks",
                "availableBooks",
                "unavailableBooks"
            ],
            expected
        ):

            test.check(
                f"Library {key} correct",
                close_enough(library[key], value)
            )

        print("\n--- ACCOUNT REGISTRATION ---")

        registration = {
            row["role"]: row
            for row in dashboard["registration"]
        }

        for role, table in [
            ("STUDENT", "students"),
            ("STAFF", "teachers"),
            ("PARENT", "parents")
        ]:

            cursor.execute(f"""
                SELECT COUNT(*), COUNT(user_id)
                FROM {table}
            """)

            total, registered = cursor.fetchone()

            row = registration[role]

            print(row)

            test.check(
                f"{role} registration data correct",
                row["totalProfiles"] == total
                and row["registered"] == registered
                and row["unregistered"] == total - registered
            )

        print("\n--- STATUS DISTRIBUTIONS ---")

        status_sections = [
            ("enrollmentStatus", "enrollments", "status"),
            ("admissionStatus", "admissions", "status"),
            ("placementStatus", "placements", "status"),
            ("assignmentStatus", "assignments", "status"),
            ("paymentStatus", "fees", "payment_status"),
            ("accountRoles", "users", "role")
        ]

        for section, table, column in status_sections:

            cursor.execute(f"""
                SELECT
                    COALESCE(
                        NULLIF(UPPER(TRIM({column})), ''),
                        'UNKNOWN'
                    ) AS label,
                    COUNT(*)
                FROM {table}
                GROUP BY label
            """)

            expected = dict(cursor.fetchall())

            actual = {
                row["status"]: row["total"]
                for row in dashboard[section]
            }

            test.check(
                f"{section} matches MySQL",
                actual == expected
            )

        activation_total = scalar("""
            SELECT COUNT(*)
            FROM account_activation_codes
        """)

        test.check(
            "Activation code count consistent",
            sum(
                row["total"]
                for row in dashboard["activationStatus"]
            ) == activation_total
        )

    finally:
        cursor.close()
        db.close()

    print("\n--- API SECURITY AND COMPATIBILITY ---")

    status, _ = test.request(
        "GET",
        "/admin/dashboard"
    )

    test.check(
        "Guest access blocked",
        status == 401
    )

    status, _ = test.request(
        "GET",
        "/admin/dashboard",
        token="invalid.jwt.token"
    )

    test.check(
        "Invalid JWT blocked",
        status == 401
    )

    status, _ = test.request(
        "GET",
        "/dashboard/stats",
        token=token
    )

    test.check(
        "Existing dashboard endpoint works",
        status == 200
    )

    print("\n" + "=" * 60)
    print("FINAL ADMIN DASHBOARD TEST RESULTS")
    print("=" * 60)

    print("Total tests:", test.passed + test.failed)
    print("Passed:", test.passed)
    print("Failed:", test.failed)

    if test.failed == 0:
        print("ALL ADMIN DASHBOARD CHECKS PASSED")
        return 0

    print("SOME CHECKS REQUIRE CORRECTION")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())