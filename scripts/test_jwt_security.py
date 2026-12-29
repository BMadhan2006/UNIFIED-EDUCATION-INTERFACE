import os
import time
import json
import base64
import hashlib
import hmac
import requests

from pathlib import Path
from getpass import getpass

BASE = os.environ.get("UEI_TEST_API_URL", "http://localhost:8081/api")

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


def encode(data):
    return base64.urlsafe_b64encode(
        data
    ).rstrip(b"=").decode("ascii")


def decode(data):
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def encode_json(data):
    return encode(
        json.dumps(data, separators=(",", ":")).encode()
    )


def test_token(name, token, expected):

    response = requests.get(
        BASE + "/student/dashboard",
        headers={"Authorization": f"Bearer {token}"},
        timeout=15
    )

    check(
        f"{name}: HTTP {response.status_code}",
        response.status_code == expected
    )


print("=" * 60)
print("UEI - JWT SECURITY VERIFICATION")
print("=" * 60)

response = requests.post(
    BASE + "/auth/login",
    json={
        "username": "gokul",
        "password": getpass("Student login password: ")
    },
    timeout=15
)

check("Student authentication", response.status_code == 200)

if response.status_code != 200:
    raise SystemExit("Authentication failed")

token = response.json().get("token")

check("JWT received", bool(token))

if not token:
    raise SystemExit("Missing JWT")

header_part, payload_part, signature = token.split(".")

header = json.loads(decode(header_part))
payload = json.loads(decode(payload_part))

print("\n--- JWT STRUCTURE ---")

check("HS256 signing algorithm", header.get("alg") == "HS256")
check("Correct subject", payload.get("sub") == "gokul")

check(
    "Configured token lifetime is 10 hours",
    payload["exp"] - payload["iat"] == 36000
)

check("Token has not expired", payload["exp"] > time.time())


print("\n--- PRIVATE SIGNING KEY ---")

key_file = (
    Path(os.environ["LOCALAPPDATA"])
    / "UEI"
    / "secrets"
    / "jwt-signing.key"
)

key = bytes.fromhex(key_file.read_text().strip())

signing_input = f"{header_part}.{payload_part}".encode()

expected_signature = encode(
    hmac.new(key, signing_input, hashlib.sha256).digest()
)

check(
    "Token matches external signing key",
    hmac.compare_digest(signature, expected_signature)
)


print("\n--- VALID TOKEN ---")

test_token("Valid student JWT", token, 200)

response = requests.get(
    BASE + "/admin/dashboard",
    headers={"Authorization": f"Bearer {token}"},
    timeout=15
)

check(
    "Student JWT blocked from admin dashboard",
    response.status_code == 403
)


print("\n--- INVALID TOKEN TESTS ---")

replacement = "B" if signature[0] == "A" else "A"

invalid_signature = replacement + signature[1:]

test_token(
    "Modified signature rejected",
    f"{header_part}.{payload_part}.{invalid_signature}",
    401
)

modified_payload = dict(payload)
modified_payload["sub"] = "Madhan"

test_token(
    "Modified payload rejected",
    f"{header_part}.{encode_json(modified_payload)}.{signature}",
    401
)

unsigned_header = encode_json({"alg": "none", "typ": "JWT"})

test_token(
    "Unsigned token rejected",
    f"{unsigned_header}.{payload_part}.",
    401
)

expired_payload = dict(payload)

expired_payload["iat"] = int(time.time()) - 36001
expired_payload["exp"] = int(time.time()) - 1

expired_part = encode_json(expired_payload)

expired_input = f"{header_part}.{expired_part}".encode()

expired_signature = encode(
    hmac.new(key, expired_input, hashlib.sha256).digest()
)

test_token(
    "Expired signed token rejected",
    f"{header_part}.{expired_part}.{expired_signature}",
    401
)


print("\n" + "=" * 60)
print("FINAL JWT SECURITY RESULTS")
print("=" * 60)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL JWT SECURITY TESTS PASSED")
else:
    print("SOME JWT SECURITY TESTS REQUIRE REVIEW")

raise SystemExit(0 if failed == 0 else 1)