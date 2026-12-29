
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


passed = 0
failed = 0
skipped = 0

print("=" * 55)
print("UEI - PARENT ROLE SECURITY TEST")
print("=" * 55)

for role in ["ADMIN", "STUDENT", "STAFF"]:

    print(f"\n--- {role} ACCOUNT ---")

    username = input("Username (Enter to skip): ").strip()

    if not username:
        skipped += 1
        print("SKIPPED")
        continue

    password = getpass("Password: ")

    status, login = request(
        "/auth/login",
        data={
            "username": username,
            "password": password
        }
    )

    if status != 200:
        print("FAIL: Login unsuccessful")
        failed += 1
        continue

    actual_role = login.get("role")

    if actual_role != role:
        print("FAIL: Incorrect account role:", actual_role)
        failed += 1
        continue

    print("PASS: Login successful")

    status, _ = request(
        "/parent/dashboard",
        login["token"]
    )

    if status == 403:
        print(f"PASS: {role} blocked from Parent Dashboard")
        passed += 1
    else:
        print(f"FAIL: Unexpected HTTP status {status}")
        failed += 1

print("\n" + "=" * 55)
print("Passed:", passed)
print("Failed:", failed)
print("Skipped:", skipped)

if passed == 3 and failed == 0:
    print("ALL ROLE SECURITY TESTS PASSED")
else:
    print("ROLE SECURITY VERIFICATION INCOMPLETE")

print("=" * 55)
