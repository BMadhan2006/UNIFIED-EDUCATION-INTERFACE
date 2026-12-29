import requests
from getpass import getpass

URL = "http://localhost:8081/api/auth/login"

passed = 0
failed = 0


def check(name, condition):
    global passed, failed

    if condition:
        passed += 1
        print(f"[PASS] {name}")
    else:
        failed += 1
        print(f"[FAIL] {name}")


def test_request(name, payload, expected):
    try:
        response = requests.post(
            URL,
            json=payload,
            timeout=15
        )

        check(
            f"{name}: HTTP {response.status_code}, expected {expected}",
            response.status_code == expected
        )

    except requests.RequestException as error:
        check(f"{name}: {error}", False)


print("=" * 60)
print("UEI - LOGIN VALIDATION TEST")
print("=" * 60)

print("\n--- INVALID INPUT TESTS ---")

tests = [
    ("Empty request", {}, 400),

    ("Missing username", {
        "password": "Testing123"
    }, 400),

    ("Missing password", {
        "username": "Madhan"
    }, 400),

    ("Empty username", {
        "username": "",
        "password": "Testing123"
    }, 400),

    ("Empty password", {
        "username": "Madhan",
        "password": ""
    }, 400),

    ("Blank username", {
        "username": "   ",
        "password": "Testing123"
    }, 400),

    ("Blank password", {
        "username": "Madhan",
        "password": "   "
    }, 400),

    ("Null credentials", {
        "username": None,
        "password": None
    }, 400),

    ("Oversized username", {
        "username": "A" * 256,
        "password": "Testing123"
    }, 400),

    ("Oversized password", {
        "username": "Madhan",
        "password": "A" * 73
    }, 400),

    ("Unknown account", {
        "username": "uei_nonexistent_test_user",
        "password": "Testing123"
    }, 401),
]

for name, payload, expected in tests:
    test_request(name, payload, expected)


print("\n--- EXISTING ACCOUNT COMPATIBILITY ---")

accounts = [
    ("ADMIN", "Madhan"),
    ("STUDENT", "gokul"),
    ("STAFF", "mitesh"),
    ("PARENT", "balakumar")
]

for role, username in accounts:

    print(f"\nTesting role: {role}")

    password = getpass(f"Password for {username}: ")

    try:
        response = requests.post(
            URL,
            json={
                "username": username,
                "password": password
            },
            timeout=15
        )

        check(
            f"{role} authentication",
            response.status_code == 200
        )

        if response.status_code == 200:
            data = response.json()

            check(
                f"{role} correct role",
                data.get("role") == role
            )

            check(
                f"{role} JWT received",
                bool(data.get("token"))
            )

    except requests.RequestException as error:
        check(f"{role}: {error}", False)


print("\n" + "=" * 60)
print("FINAL LOGIN VALIDATION RESULTS")
print("=" * 60)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL LOGIN VALIDATION TESTS PASSED")
else:
    print("SOME TESTS REQUIRE CORRECTION")

raise SystemExit(0 if failed == 0 else 1)