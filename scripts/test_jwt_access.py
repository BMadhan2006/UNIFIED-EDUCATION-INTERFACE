import json
import urllib.request
import urllib.error
from getpass import getpass

BASE_URL = "http://localhost:8081/api"


def request_api(path, data=None, token=None):

    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = (
        json.dumps(data).encode("utf-8")
        if data is not None else None
    )

    request = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method="POST" if data is not None else "GET"
    )

    try:
        with urllib.request.urlopen(
            request, timeout=30
        ) as response:

            raw = response.read()

            return response.status, (
                json.loads(raw) if raw else {}
            )

    except urllib.error.HTTPError as error:
        return error.code, {}

    except urllib.error.URLError:
        print("Cannot connect to backend.")
        raise SystemExit(1)


def login(username, password, expected_role):

    status, result = request_api(
        "/auth/login",
        {
            "username": username,
            "password": password
        }
    )

    print(username, "login HTTP:", status)

    token = result.get("token")
    role = result.get("role")

    if status != 200 or not token or role != expected_role:
        print("Login or role verification failed.")
        raise SystemExit(1)

    print("Assigned role:", role)
    print("JWT received: YES")

    return token


print("=" * 55)
print("UEI - JWT ACCESS PROTECTION TEST")
print("=" * 55)

admin_password = getpass("Administrator password: ")
student_password = getpass("Student password: ")

print("\n--- ADMIN LOGIN ---")

admin_token = login(
    "Madhan",
    admin_password,
    "ADMIN"
)

print("\n--- STUDENT LOGIN ---")

student_token = login(
    "gokul",
    student_password,
    "STUDENT"
)

endpoints = [
    "/users",
    "/students",
    "/dashboard/stats"
]

print("\n--- WITHOUT TOKEN ---")

for endpoint in endpoints:
    status, _ = request_api(endpoint)
    print(endpoint, "HTTP:", status)

print("\n--- ADMIN TOKEN ---")

for endpoint in endpoints:
    status, _ = request_api(
        endpoint,
        token=admin_token
    )
    print(endpoint, "HTTP:", status)

print("\n--- STUDENT TOKEN ---")

for endpoint in endpoints:
    status, _ = request_api(
        endpoint,
        token=student_token
    )
    print(endpoint, "HTTP:", status)

print("\nJWT ACCESS TEST COMPLETED")
print("=" * 55)