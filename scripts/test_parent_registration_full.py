
import json
import re
import getpass
import urllib.request
import urllib.error

BASE_URL = "http://localhost:8081/api"

PARENT_ID = "PAR0001"
PARENT_EMAIL = "demo.par0001@example.com"
PARENT_USERNAME = "amaira"


def request(method, endpoint, data=None, token=None):

    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = "Bearer " + token

    body = json.dumps(data).encode("utf-8") if data is not None else None

    req = urllib.request.Request(
        BASE_URL + endpoint,
        data=body,
        headers=headers,
        method=method
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            content = response.read().decode("utf-8")
            return response.status, json.loads(content) if content else {}

    except urllib.error.HTTPError as error:
        content = error.read().decode("utf-8")

        try:
            result = json.loads(content)
        except ValueError:
            result = {"message": content}

        return error.code, result

    except urllib.error.URLError:
        print("Cannot connect to backend on port 8081.")
        raise SystemExit(1)


print("=" * 60)
print("UEI - AUTOMATIC PARENT REGISTRATION TEST")
print("=" * 60)

admin_username = input("Administrator username: ").strip()
admin_password = getpass.getpass("Administrator password: ")

parent_password = getpass.getpass("Create parent password: ")
confirm_password = getpass.getpass("Confirm parent password: ")

if parent_password != confirm_password:
    print("Passwords do not match.")
    raise SystemExit(1)

if len(parent_password) < 8 or len(parent_password.encode("utf-8")) > 72:
    print("Password must have at least 8 characters and at most 72 bytes.")
    raise SystemExit(1)


# STEP 1 - Administrator login

status, result = request(
    "POST",
    "/auth/login",
    {
        "username": admin_username,
        "password": admin_password
    }
)

print("\nAdministrator login HTTP:", status)

if status != 200 or result.get("role") != "ADMIN":
    print("Administrator login: FAILED")
    print(result.get("message", "Unknown error"))
    raise SystemExit(1)

admin_token = result.get("token")

if not admin_token:
    print("Administrator JWT missing.")
    raise SystemExit(1)

print("Administrator login: SUCCESS")


# STEP 2 - Generate parent activation code

status, result = request(
    "POST",
    "/admin/activation/generate",
    {
        "role": "PARENT",
        "profileId": PARENT_ID
    },
    admin_token
)

print("\nActivation generation HTTP:", status)

if status != 200:
    print("Activation generation: FAILED")
    print(result.get("message", "Unknown error"))
    raise SystemExit(1)

activation_code = result.get("activationCode", "")

if not re.fullmatch(r"[A-Za-z0-9_-]{32}", activation_code):
    print("Invalid activation code format.")
    raise SystemExit(1)

print("Activation generation: SUCCESS")
print("Activation code format: VALID")
print("Parent ID:", PARENT_ID)


# STEP 3 - Parent Sign Up

signup_data = {
    "role": "PARENT",
    "profileId": PARENT_ID,
    "email": PARENT_EMAIL,
    "activationCode": activation_code,
    "username": PARENT_USERNAME,
    "password": parent_password,
    "confirmPassword": confirm_password
}

status, result = request(
    "POST",
    "/auth/signup",
    signup_data
)

print("\nParent Sign Up HTTP:", status)

if status != 201:
    print("Parent registration: FAILED")
    print(result.get("message", "Unknown error"))
    raise SystemExit(1)

print("Parent registration: SUCCESS")


# STEP 4 - Parent login

status, result = request(
    "POST",
    "/auth/login",
    {
        "username": PARENT_USERNAME,
        "password": parent_password
    }
)

print("\nParent login HTTP:", status)

if status != 200 or result.get("role") != "PARENT":
    print("Parent login or role verification: FAILED")
    raise SystemExit(1)

parent_token = result.get("token")

if not parent_token:
    print("Parent JWT missing.")
    raise SystemExit(1)

print("Parent login: SUCCESS")
print("Username:", PARENT_USERNAME)
print("Assigned role:", result.get("role"))


# STEP 5 - Administrator API protection

print("\n--- PARENT ACCESS PROTECTION ---")

all_passed = True

for endpoint in [
    "/users",
    "/students",
    "/teachers",
    "/dashboard/stats"
]:

    status, result = request(
        "GET",
        endpoint,
        token=parent_token
    )

    print(endpoint, "HTTP:", status)

    if status != 403:
        all_passed = False


# STEP 6 - Repeat registration protection

status, result = request(
    "POST",
    "/auth/signup",
    signup_data
)

print("\nRepeated Sign Up HTTP:", status)

if status in (400, 409):
    print("Repeated registration protection: PASSED")
else:
    print("Repeated registration protection: FAILED")
    all_passed = False


# STEP 7 - Prevent parent from generating activation codes

status, result = request(
    "POST",
    "/admin/activation/generate",
    {
        "role": "PARENT",
        "profileId": "PAR0002"
    },
    parent_token
)

print("\nUnauthorized activation generation HTTP:", status)

if status == 403:
    print("Activation API protection: PASSED")
else:
    print("Activation API protection: FAILED")
    all_passed = False


print("\n" + "=" * 60)

if all_passed:
    print("ALL PARENT REGISTRATION TESTS PASSED")
else:
    print("PARENT ACCOUNT CREATED - SECURITY TEST REVIEW REQUIRED")

print("=" * 60)
