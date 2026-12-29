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
        return error.code, {}

    except urllib.error.URLError:
        print("Cannot connect to the backend.")
        raise SystemExit(1)


print("=" * 50)
print("UEI - STUDENT ACTIVATION TEST")
print("=" * 50)

username = input("Administrator username: ").strip()
password = getpass("Administrator password: ")

status, result = request_api(
    "/auth/login",
    {
        "username": username,
        "password": password
    }
)

print("Login HTTP status:", status)

if status != 200:
    print("Administrator login failed.")
    raise SystemExit(1)

token = result.get("token")
role = result.get("role")

if not token or role != "ADMIN":
    print("Administrator authentication failed.")
    raise SystemExit(1)

print("Administrator login: SUCCESS")
print("Role:", role)

status, result = request_api(
    "/admin/activation/generate",
    {
        "role": "STUDENT",
        "profileId": "STU062"
    },
    token
)

print("Activation HTTP status:", status)

if status != 200:
    print("Activation code generation failed.")
    raise SystemExit(1)

activation_code = result.get("activationCode")

if not activation_code:
    print("Activation code missing.")
    raise SystemExit(1)

print()
print("Activation code generation: SUCCESS")
print("Student ID: STU062")
print("Role: STUDENT")
print("Validity:", result.get("validityHours"), "hours")
print()
print("PRIVATE ACTIVATION CODE:")
print(activation_code)
print()
print("Keep this code private for the next step.")
print("=" * 50)