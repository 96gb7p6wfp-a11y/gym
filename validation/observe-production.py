"""Read the public shell fingerprints. This step never sends credentials or writes to the site."""
import hashlib
import json
from pathlib import Path
import re
from urllib.error import URLError
from urllib.request import urlopen

origin = 'https://gym-kveq.vercel.app'
report = {'origin': origin}
for route, filename in [('/', 'index.html'), ('/service-worker.js', 'service-worker.js')]:
    expected = (Path('baseline/dist') / filename).read_bytes()
    entry = {'expected_sha256': hashlib.sha256(expected).hexdigest()}
    try:
        with urlopen(origin + route, timeout=15) as response:
            actual = response.read(1024 * 1024 + 1)
            if len(actual) > 1024 * 1024:
                raise ValueError('Public response exceeded the inspection budget')
            entry.update(status=response.status, sha256=hashlib.sha256(actual).hexdigest(),
                         matches_baseline=actual == expected)
            pattern = rb'/assets/index-[\w-]+\.(?:js|css)' if route == '/' else rb'CACHE_NAME = CACHE_PREFIX \+ "([0-9a-f]+)"'
            entry['observed_build_markers'] = [hit.decode() for hit in re.findall(pattern, actual)]
            entry['expected_build_markers'] = [hit.decode() for hit in re.findall(pattern, expected)]
    except (OSError, URLError, ValueError) as error:
        entry['error'] = str(error)
    report[route] = entry
Path('evidence/production-observation.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report))
