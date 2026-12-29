import mysql.connector
from getpass import getpass

ORIGINAL = "unified_education_interface"
RECOVERY = "uei_recovery_test"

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


print("=" * 65)
print("UEI - DATABASE BACKUP AND RECOVERY VERIFICATION")
print("=" * 65)

connection = mysql.connector.connect(
    host="localhost",
    user="root",
    password=getpass("MySQL root password: ")
)

cursor = connection.cursor()


def get_tables(database):
    cursor.execute(
        """
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = %s
        AND TABLE_TYPE = 'BASE TABLE'
        """,
        (database,)
    )

    return {row[0] for row in cursor.fetchall()}


def get_count(database, table):
    cursor.execute(
        f"SELECT COUNT(*) FROM `{database}`.`{table}`"
    )
    return cursor.fetchone()[0]


def get_definition(database, table):
    cursor.execute(
        f"SHOW CREATE TABLE `{database}`.`{table}`"
    )
    return cursor.fetchone()[1]


try:
    original_tables = get_tables(ORIGINAL)
    recovery_tables = get_tables(RECOVERY)

    print("\n--- DATABASE STRUCTURE ---")

    check("Original database has 18 tables",
          len(original_tables) == 18)

    check("Recovery database has 18 tables",
          len(recovery_tables) == 18)

    check("Exact table names match",
          original_tables == recovery_tables)

    print("\n--- RECORD COUNT COMPARISON ---")

    original_total = 0
    recovery_total = 0

    for table in sorted(original_tables & recovery_tables):

        original_count = get_count(ORIGINAL, table)
        recovery_count = get_count(RECOVERY, table)

        original_total += original_count
        recovery_total += recovery_count

        check(
            f"{table}: Original={original_count:,}, "
            f"Recovered={recovery_count:,}",
            original_count == recovery_count
        )

    print("\n--- TABLE DEFINITION COMPARISON ---")

    for table in sorted(original_tables & recovery_tables):

        check(
            f"{table}: Table definition matches",
            get_definition(ORIGINAL, table)
            == get_definition(RECOVERY, table)
        )

    print("\n--- DATABASE DEFAULTS ---")

    cursor.execute(
        """
        SELECT SCHEMA_NAME,
               DEFAULT_CHARACTER_SET_NAME,
               DEFAULT_COLLATION_NAME
        FROM information_schema.SCHEMATA
        WHERE SCHEMA_NAME IN (%s, %s)
        """,
        (ORIGINAL, RECOVERY)
    )

    defaults = {
        row[0]: (row[1], row[2])
        for row in cursor.fetchall()
    }

    check(
        "Database character set and collation match",
        defaults.get(ORIGINAL) == defaults.get(RECOVERY)
    )

    print("\n--- TOTAL RECORD VERIFICATION ---")

    print(f"Original records:  {original_total:,}")
    print(f"Recovered records: {recovery_total:,}")

    check(
        "Total record counts match",
        original_total == recovery_total
    )

finally:
    cursor.close()
    connection.close()


print("\n" + "=" * 65)
print("FINAL DATABASE RECOVERY TEST RESULTS")
print("=" * 65)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL DATABASE RECOVERY TESTS PASSED")
else:
    print("SOME RECOVERY TESTS REQUIRE REVIEW")

raise SystemExit(0 if failed == 0 else 1)