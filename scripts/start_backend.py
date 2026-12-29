import os
import subprocess
import mysql.connector

from pathlib import Path
from getpass import getpass

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend" / "backend"

JAVA_HOME = r"C:\Program Files\bmadhanJava\jdk-21.0.10"

print("=" * 60)
print("UEI - SECURE BACKEND LAUNCHER")
print("=" * 60)

password = getpass("Enter uei_app database password: ")

try:
    connection = mysql.connector.connect(
        host="localhost",
        port=3306,
        user="uei_app",
        password=password,
        database="unified_education_interface",
        connection_timeout=5
    )

    cursor = connection.cursor()
    cursor.execute("SELECT COUNT(*) FROM students")

    print("[PASS] Database authentication")
    print(f"[PASS] Student records: {cursor.fetchone()[0]}")

    cursor.close()
    connection.close()

except mysql.connector.Error as error:
    print(f"[FAIL] Database connection: MySQL error {error.errno}")
    raise SystemExit(1)

env = os.environ.copy()
env.setdefault("SPRING_PROFILES_ACTIVE","dev")

env["JAVA_HOME"] = JAVA_HOME
env["PATH"] = JAVA_HOME + r"\bin;" + env["PATH"]

env["UEI_DB_USERNAME"] = "uei_app"
env["UEI_DB_PASSWORD"] = password

env["SPRING_DATASOURCE_USERNAME"] = "uei_app"
env["SPRING_DATASOURCE_PASSWORD"] = password

env["SPRING_JPA_HIBERNATE_DDL_AUTO"] = "validate"

build_directory = os.path.join(
    env["LOCALAPPDATA"],
    "UEI",
    "backend-build-20261229"
)

key_file = Path(env["LOCALAPPDATA"]) / "UEI" / "secrets" / "jwt-signing.key"
if not key_file.is_file():
    raise SystemExit("JWT signing key is missing")
key = key_file.read_text(encoding="utf-8").strip()
if len(key) != 64 or any(c not in "0123456789abcdefABCDEF" for c in key):
    raise SystemExit("Invalid JWT signing key format")
env["UEI_JWT_SECRET"] = key
print("[PASS] Private JWT signing key loaded")

print("[PASS] Java 21 configured")
print("[PASS] Restricted database account configured")
print("[PASS] Hibernate validation mode configured")
print("Starting Spring Boot backend...\n")

raise SystemExit(
    subprocess.call(
        [
            "cmd.exe",
            "/d",
            "/c",
            "mvn",
            "-Duei.build.directory=" + build_directory,
            "spring-boot:run"
        ],
        cwd=BACKEND,
        env=env
    )
)