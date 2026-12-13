"""Verify the public production alias against fingerprints from a tested build."""
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

config = json.loads(Path("validation/production-expected.json").read_text())
origin = "https://gym-kveq.vercel.app"
report = {"origin": origin, "revision": config["revision"], "routes": {}}
assert "/" in config["routes"] and "/service-worker.js" in config["routes"]
for route, expected in config["routes"].items():
    assert route in {"/", "/service-worker.js"} or re.fullmatch(r"/assets/[\w-]+\.(js|css)", route)
    observation = {"expected": expected}
    report["routes"][route] = observation
    try:
        request = Request(origin + route, headers={"Cache-Control": "no-cache", "Accept-Encoding": "identity"})
        with urlopen(request, timeout=20) as response:
            payload = response.read(4 * 1024 * 1024 + 1)
            checksum = sha256(payload).hexdigest()
            observation.update(
                status=response.status, sha256=checksum, exact_url=response.url == origin + route,
                content_type=response.headers.get("content-type"),
                cache_control=response.headers.get("cache-control"),
                vercel_id=response.headers.get("x-vercel-id"),
                matches=response.status == 200 and response.url == origin + route and checksum == expected,
            )
            if route == "/service-worker.js":
                observation["cache_version"] = [
                    item.decode() for item in re.findall(rb'CACHE_NAME = CACHE_PREFIX \+ "([0-9a-f]+)"', payload)
                ]
    except OSError as error:
        observation.update(matches=False, error=str(error))
report["verified"] = all(item["matches"] for item in report["routes"].values())
serialized = json.dumps(report, indent=2) + "\n"
Path("validation/production-observed.json").write_text(serialized)
print(serialized, end="")
if not report["verified"]:
    raise SystemExit("The production site does not match the expected build.")
