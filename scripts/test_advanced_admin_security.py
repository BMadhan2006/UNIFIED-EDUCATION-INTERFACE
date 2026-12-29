import json
import getpass
import urllib.request
import urllib.error

BASE_URL = "http://localhost:8081/api"

passed = 0
failed = 0


def request(path, method="GET", payload=None, token=None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = json.dumps(payload).encode() if payload else None

    req = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()


def check(label, actual, expected):
    global passed, failed

    if actual == expected:
        passed += 1
        print(f"[PASS] {label}: HTTP {actual}")
    else:
        failed += 1
        print(
            f"[FAIL] {label}: HTTP {actual}, "
            f"expected {expected}"
        )


print("=" * 60)
print("UEI - ADVANCED ADMIN DASHBOARD SECURITY TEST")
print("=" * 60)

accounts = [
    ("ADMIN", "Madhan", 200),
    ("STUDENT", "gokul", 403),
    ("STAFF", "mitesh", 403),
    ("PARENT", "balakumar", 403),
]

for role, default_username, expected in accounts:
    print()
    print(f"TESTING ROLE: {role}")

    username = input(
        f"Username [{default_username}]: "
    ).strip() or default_username

    password = getpass.getpass("Password: ")

    status, body = request(
        "/auth/login",
        method="POST",
        payload={
            "username": username,
            "password": password
        }
    )

    check(f"{role} authentication", status, 200)

    if status != 200:
        continue

    result = json.loads(body)
    token = result.get("token") or result.get("accessToken")

    if not token:
        failed += 1
        print("[FAIL] JWT token unavailable")
        continue

    actual_role = str(result.get("role", "")).upper()

    if actual_role != role:
        failed += 1
        print("[FAIL] Unexpected authenticated role")
        continue

    status, _ = request(
        "/admin/dashboard",
        token=token
    )

    check(
        f"{role} advanced dashboard access",
        status,
        expected
    )

print()
print("UNAUTHENTICATED AND INVALID TOKEN TESTS")

status, _ = request("/admin/dashboard")
check("Guest access blocked", status, 401)

status, _ = request(
    "/admin/dashboard",
    token="invalid.jwt.token"
)
check("Invalid JWT blocked", status, 401)

print()
print("=" * 60)
print("FINAL SECURITY RESULTS")
print("=" * 60)
print("Tests passed:", passed)
print("Tests failed:", failed)

if failed == 0 and passed == 10:
    print("ALL ADVANCED ADMIN SECURITY TESTS PASSED")
else:
    print("SECURITY VERIFICATION INCOMPLETE")