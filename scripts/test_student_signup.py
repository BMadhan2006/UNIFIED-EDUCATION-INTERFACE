import json
import urllib.request
import urllib.error
from getpass import getpass

BASE_URL = "http://localhost:8081/api"


def request_api(path, data=None, token=None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = json.dumps(data).encode("utf-8") if data is not None else None

    request = urllib.request.Request(
        BASE_URL + path,
        data=body,
        headers=headers,
        method="POST" if data is not None else "GET"
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read())

    except urllib.error.HTTPError as error:
        response_body = error.read().decode("utf-8")
        print("Backend error:", response_body)
        return error.code, {}

    except urllib.error.URLError:
        print("Cannot connect to backend.")
        raise SystemExit(1)


print("=" * 50)
print("UEI - STUDENT SIGN UP TEST")
print("=" * 50)

activation_code = getpass("Enter new activation code: ").strip()

username = input("Create student username: ").strip()

password = getpass("Create student password: ")
confirm_password = getpass("Confirm student password: ")

if password != confirm_password:
    print("Passwords do not match.")
    raise SystemExit(1)

if len(password) < 8 or len(password.encode("utf-8")) > 72:
    print("Password must have at least 8 characters and at most 72 bytes.")
    raise SystemExit(1)

data = {
    "role": "STUDENT",
    "profileId": "STU062",
    "email": "stu062@example.com",
    "activationCode": activation_code,
    "username": username,
    "password": password,
    "confirmPassword": confirm_password
}

status, result = request_api("/auth/signup", data)

print()
print("Sign Up HTTP status:", status)

if status != 201:
    print("Student registration failed.")
    raise SystemExit(1)

print("Student registration: SUCCESS")

status, result = request_api(
    "/auth/login",
    {
        "username": username.lower(),
        "password": password
    }
)

print("Login HTTP status:", status)

token = result.get("token")
role = result.get("role")

if status != 200 or role != "STUDENT" or not token:
    print("Student login failed.")
    raise SystemExit(1)

print("Student login: SUCCESS")
print("Assigned role:", role)

status, _ = request_api("/users", token=token)

print("Admin users API HTTP status:", status)

if status == 403:
    print("Admin access protection: PASSED")
else:
    print("Admin access protection: FAILED")
    raise SystemExit(1)

status, _ = request_api("/auth/signup", data)

print("Repeated Sign Up HTTP status:", status)

if status in (400, 409):
    print("Repeated registration protection: PASSED")
else:
    print("Repeated registration protection: FAILED")
    raise SystemExit(1)

print()
print("STUDENT REGISTRATION TEST COMPLETED")
print("=" * 50)