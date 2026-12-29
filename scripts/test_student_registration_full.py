import json
import re
import urllib.request
import urllib.error
from getpass import getpass

BASE_URL = "http://localhost:8081/api"

STUDENT_ID = "STU062"
STUDENT_EMAIL = "stu062@example.com"
STUDENT_USERNAME = "gokul"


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

        raw = error.read()

        try:
            result = json.loads(raw)
        except (ValueError, UnicodeError):
            result = {}

        return error.code, result

    except urllib.error.URLError:

        print("Cannot connect to backend.")
        raise SystemExit(1)


def fail(message, result):

    print(message)
    print("Backend message:", result.get("message", "Unavailable"))
    raise SystemExit(1)


print("=" * 55)
print("UEI - AUTOMATIC STUDENT REGISTRATION TEST")
print("=" * 55)

# STEP 1: Collect credentials

admin_username = input(
    "Administrator username: "
).strip()

admin_password = getpass(
    "Administrator password: "
)

student_password = getpass(
    "Create student password: "
)

confirm_password = getpass(
    "Confirm student password: "
)

if student_password != confirm_password:
    print("Passwords do not match.")
    raise SystemExit(1)

if (
    len(student_password) < 8
    or len(student_password.encode("utf-8")) > 72
):
    print("Password must have at least 8 characters.")
    print("Maximum password size is 72 bytes.")
    raise SystemExit(1)

if student_password == admin_password:
    print("Use a different student password.")
    raise SystemExit(1)


# STEP 2: Administrator login

status, result = request_api(
    "/auth/login",
    {
        "username": admin_username,
        "password": admin_password
    }
)

print("\nAdministrator login HTTP:", status)

admin_token = result.get("token")

if (
    status != 200
    or result.get("role") != "ADMIN"
    or not admin_token
):
    fail("Administrator login failed.", result)

print("Administrator login: SUCCESS")


# STEP 3: Generate activation code

status, result = request_api(
    "/admin/activation/generate",
    {
        "role": "STUDENT",
        "profileId": STUDENT_ID
    },
    admin_token
)

print("\nActivation generation HTTP:", status)

if status != 200:
    fail("Activation generation failed.", result)

activation_code = result.get("activationCode")

if not isinstance(activation_code, str):
    print("Activation code missing.")
    raise SystemExit(1)

if not re.fullmatch(
    r"[A-Za-z0-9_-]{32}", activation_code
):
    print("Invalid activation code format.")
    print("Code length:", len(activation_code))
    raise SystemExit(1)

print("Activation generation: SUCCESS")
print("Activation code length:", len(activation_code))
print("Activation code format: VALID")
print("Student ID:", STUDENT_ID)


# STEP 4: Automatic student registration

signup_data = {
    "role": "STUDENT",
    "profileId": STUDENT_ID,
    "email": STUDENT_EMAIL,
    "activationCode": activation_code,
    "username": STUDENT_USERNAME,
    "password": student_password,
    "confirmPassword": confirm_password
}

status, result = request_api(
    "/auth/signup",
    signup_data
)

print("\nStudent Sign Up HTTP:", status)

if status != 201:
    fail("Student registration failed.", result)

print("Student registration: SUCCESS")


# STEP 5: Student login

status, result = request_api(
    "/auth/login",
    {
        "username": STUDENT_USERNAME,
        "password": student_password
    }
)

print("\nStudent login HTTP:", status)

student_token = result.get("token")

if (
    status != 200
    or result.get("role") != "STUDENT"
    or not student_token
):
    fail("Student login failed.", result)

print("Student login: SUCCESS")
print("Username:", STUDENT_USERNAME)
print("Assigned role:", result.get("role"))


# STEP 6: Administrator API protection

status, _ = request_api(
    "/users",
    token=student_token
)

print("\nAdmin API access HTTP:", status)

if status != 403:
    print("Admin access protection: FAILED")
    raise SystemExit(1)

print("Admin access protection: PASSED")


# STEP 7: Repeated registration protection

status, _ = request_api(
    "/auth/signup",
    signup_data
)

print("\nRepeated registration HTTP:", status)

if status not in (400, 409):
    print("Repeated registration protection: FAILED")
    raise SystemExit(1)

print("Repeated registration protection: PASSED")

print("\n" + "=" * 55)
print("ALL STUDENT REGISTRATION TESTS PASSED")
print("=" * 55)