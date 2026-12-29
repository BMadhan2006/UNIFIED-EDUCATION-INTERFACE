import getpass
import test_staff_dashboard as test


ACCOUNTS = [
    ("ADMIN", "Madhan"),
    ("STUDENT", "gokul"),
    ("STAFF", "mitesh"),
    ("PARENT", "balakumar")
]

ENDPOINTS = {
    "ADMIN": "/dashboard/stats",
    "STUDENT": "/student/dashboard",
    "STAFF": "/staff/dashboard",
    "PARENT": "/parent/dashboard"
}


def main():

    print("=" * 60)
    print("UEI - FINAL CROSS ROLE SECURITY TEST")
    print("=" * 60)

    for expected_role, default_username in ACCOUNTS:

        print("\n" + "=" * 60)
        print("TESTING ROLE:", expected_role)
        print("=" * 60)

        username = input(
            f"Username [{default_username}]: "
        ).strip() or default_username

        password = getpass.getpass("Password: ")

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
            and login.get("role") == expected_role
            and bool(login.get("token"))
        )

        test.check(
            f"{expected_role} authentication",
            authenticated
        )

        if not authenticated:
            continue

        token = login["token"]

        for target_role, endpoint in ENDPOINTS.items():

            expected_status = (
                200 if expected_role == target_role
                else 403
            )

            status, _ = test.request(
                "GET",
                endpoint,
                token=token
            )

            test.check(
                f"{expected_role} -> {endpoint} "
                f"HTTP {status}, expected {expected_status}",
                status == expected_status
            )

    print("\n" + "=" * 60)
    print("UNAUTHENTICATED ACCESS TESTS")
    print("=" * 60)

    for endpoint in ENDPOINTS.values():

        status, _ = test.request("GET", endpoint)

        test.check(
            f"Guest -> {endpoint} HTTP {status}",
            status == 401
        )

    print("\n" + "=" * 60)
    print("INVALID JWT TESTS")
    print("=" * 60)

    for endpoint in ENDPOINTS.values():

        status, _ = test.request(
            "GET",
            endpoint,
            token="invalid.jwt.token"
        )

        test.check(
            f"Invalid JWT -> {endpoint} HTTP {status}",
            status == 401
        )

    print("\n" + "=" * 60)
    print("FINAL SECURITY TEST RESULTS")
    print("=" * 60)

    print("Total tests:", test.passed + test.failed)
    print("Passed:", test.passed)
    print("Failed:", test.failed)

    if test.failed == 0 and test.passed == 28:
        print("ALL CROSS ROLE SECURITY TESTS PASSED")
        return 0

    print("SECURITY VERIFICATION INCOMPLETE")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())