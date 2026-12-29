import json
import os
import requests
from pathlib import Path

directory = Path(os.environ["LOCALAPPDATA"]) / "UEI"
source = directory / "backend-dependencies.json"
report = directory / "backend-vulnerability-report.json"

print("=" * 65)
print("UEI - BACKEND DEPENDENCY SECURITY AUDIT")
print("=" * 65)

if not source.is_file():
    raise SystemExit("Dependency tree file not found")

tree = json.loads(source.read_text(encoding="utf-8"))
packages = {}

def collect(node):
    name = node["groupId"] + ":" + node["artifactId"]
    version = node["version"]
    scope = node.get("scope", "unknown")

    packages.setdefault((name, version), set()).add(scope)

    for child in node.get("children", []):
        collect(child)

for child in tree.get("children", []):
    collect(child)

if not packages:
    raise SystemExit("No dependencies found")

entries = sorted(packages)
findings = {entry: set() for entry in entries}

print("Dependencies identified:", len(entries))
print("Scanning against OSV vulnerability database...")

try:
    with requests.Session() as session:
        for start in range(0, len(entries), 50):
            pending = [
                (
                    entry,
                    {
                        "package": {
                            "ecosystem": "Maven",
                            "name": entry[0]
                        },
                        "version": entry[1]
                    }
                )
                for entry in entries[start:start + 50]
            ]

            while pending:
                response = session.post(
                    "https://api.osv.dev/v1/querybatch",
                    json={
                        "queries": [
                            query for _, query in pending
                        ]
                    },
                    timeout=60
                )

                response.raise_for_status()
                results = response.json()["results"]

                if len(results) != len(pending):
                    raise ValueError("Incomplete API response")

                next_page = []

                for (entry, query), result in zip(
                    pending, results
                ):
                    for vulnerability in result.get("vulns", []):
                        findings[entry].add(vulnerability["id"])

                    token = result.get("next_page_token")

                    if token:
                        next_page.append(
                            (entry, dict(query, page_token=token))
                        )

                pending = next_page

            print(
                "Scanned:",
                min(start + 50, len(entries)),
                "/",
                len(entries)
            )

except (requests.RequestException, ValueError, KeyError) as error:
    raise SystemExit(f"AUDIT INCOMPLETE: {error}")

records = []

for name, version in entries:
    ids = sorted(findings[(name, version)])
    scopes = sorted(packages[(name, version)])

    records.append({
        "package": name,
        "version": version,
        "scopes": scopes,
        "advisories": ids
    })

    if ids:
        print(
            "[REVIEW]",
            name,
            version,
            ",".join(scopes),
            ",".join(ids)
        )
    else:
        print("[CLEAR]", name, version)

affected = sum(bool(record["advisories"]) for record in records)

unique_ids = {
    advisory
    for record in records
    for advisory in record["advisories"]
}

report.write_text(
    json.dumps(records, indent=2),
    encoding="utf-8"
)

print()
print("=" * 65)
print("FINAL BACKEND AUDIT RESULTS")
print("=" * 65)
print("Dependencies scanned:", len(entries))
print("Packages without OSV findings:", len(entries) - affected)
print("Packages requiring review:", affected)
print("Distinct advisory IDs:", len(unique_ids))
print("Report saved:", report)

if affected == 0:
    print("NO KNOWN OSV VULNERABILITIES REPORTED")
else:
    print("DEPENDENCY FINDINGS REQUIRE REVIEW")