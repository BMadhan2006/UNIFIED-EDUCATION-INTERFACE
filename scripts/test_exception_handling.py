import requests
from getpass import getpass

BASE = "http://localhost:8081/api"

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

def verify(name, response, expected, timestamp=False):

    check(
        f"{name}: HTTP {response.status_code}, expected {expected}",
        response.status_code == expected
    )

    try:
        body = response.json()
        check(f"{name}: JSON response", isinstance(body, dict))

        check(
            f"{name}: Correct status field",
            body.get("status") == expected
        )

        forbidden = {
            "trace",
            "stackTrace",
            "exception"
        }

        check(
            f"{name}: No exposed exception fields",
            not forbidden.intersection(body.keys())
        )

        if timestamp:
            check(
                f"{name}: Timestamp and message available",
                bool(body.get("timestamp"))
                and bool(body.get("message"))
            )

    except ValueError:
        check(f"{name}: Valid JSON response", False)

print("=" * 60)
print("UEI - GLOBAL EXCEPTION HANDLING TEST")
print("=" * 60)

print("\n--- BAD REQUEST TESTS ---")

response = requests.post(
    BASE + "/auth/login",
    json={},
    timeout=15
)

verify("Empty credentials", response, 400, True)

response = requests.post(
    BASE + "/auth/login",
    data='{"username":',
    headers={"Content-Type": "application/json"},
    timeout=15
)

verify("Malformed JSON", response, 400, True)

response = requests.post(
    BASE + "/auth/signup",
    json={},
    timeout=15
)

verify("Signup validation", response, 400, True)

print("\n--- UNAUTHORIZED ACCESS TESTS ---")

response = requests.post(
    BASE + "/auth/login",
    json={
        "username": "uei_nonexistent_test_user",
        "password": "Testing123"
    },
    timeout=15
)

verify("Unknown account", response, 401, True)

response = requests.get(
    BASE + "/admin/dashboard",
    timeout=15
)

verify("Unauthenticated access", response, 401)

response = requests.get(
    BASE + "/admin/dashboard",
    headers={"Authorization": "Bearer invalid-token"},
    timeout=15
)

verify("Invalid JWT", response, 401)

print("\n--- FORBIDDEN ACCESS TEST ---")

password = getpass("Student password for gokul: ")

response = requests.post(
    BASE + "/auth/login",
    json={
        "username": "gokul",
        "password": password
    },
    timeout=15
)

check("Student authentication", response.status_code == 200)

if response.status_code == 200:

    token = response.json().get("token")

    response = requests.get(
        BASE + "/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
        timeout=15
    )

    verify("Student accessing admin API", response, 403)

print("\n--- NOT FOUND AND DEFAULT ERROR TESTS ---")

password = getpass("Administrator password for Madhan: ")

response = requests.post(
    BASE + "/auth/login",
    json={
        "username": "Madhan",
        "password": password
    },
    timeout=15
)

check("Administrator authentication", response.status_code == 200)

if response.status_code == 200:

    token = response.json().get("token")

    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json"
    }

    response = requests.get(
        BASE + "/nonexistent-uei-test-endpoint",
        params={"trace": "true"},
        headers=headers,
        timeout=15
    )

    verify("Unknown API endpoint", response, 404)

print("\n" + "=" * 60)
print("FINAL EXCEPTION HANDLING RESULTS")
print("=" * 60)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL EXCEPTION HANDLING TESTS PASSED")
else:
    print("SOME TESTS REQUIRE CORRECTION")

raise SystemExit(0 if failed == 0 else 1)