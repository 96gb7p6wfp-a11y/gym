"""Observe the public preview for a specific product commit, without deployment credentials."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, build_opener


def github(path):
    # The GitHub CLI only receives GitHub API paths. The public HTTP client
    # never receives GH_TOKEN or attempts to bypass access controls.
    raw = subprocess.check_output(['gh', 'api', 'repos/96gb7p6wfp-a11y/gym/' + path])
    return json.loads(raw)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def observe(report):
    environment = 'Preview – gym-kveq'
    query = urlencode({'sha': report['revision'], 'environment': environment, 'per_page': 1})
    deployments = github('deployments?' + query)
    if not deployments:
        report['error'] = 'No preview deployment found for this SHA'
        return
    deployment = deployments[0]
    assert deployment['sha'] == report['revision'] and deployment['environment'] == environment
    report['deployment'] = deployment['id']
    statuses = github(f"deployments/{deployment['id']}/statuses")
    if not statuses or statuses[0]['state'] != 'success':
        report['error'] = 'The preview deployment has not succeeded'
        return
    origin = statuses[0]['environment_url'].rstrip('/')
    if not re.fullmatch('https://gym-kveq-[a-z0-9-]+[.]vercel[.]app', origin):
        report['error'] = 'The preview hostname could not be verified'
        return
    report['origin'] = origin
    client = build_opener(NoRedirect())
    routes = {'/': 'index.html', '/service-worker.js': 'service-worker.js'}
    for route, filename in routes.items():
        expected = (Path('product/dist') / filename).read_bytes()
        entry = {'expected_sha256': hashlib.sha256(expected).hexdigest()}
        report[route] = entry
        try:
            with client.open(origin + route, timeout=15) as response:
                actual = response.read(1024 * 1024 + 1)
                entry.update(status=response.status, sha256=hashlib.sha256(actual).hexdigest(),
                             matches_candidate=actual == expected)
        except HTTPError as error:
            entry['status'] = error.code
        except (OSError, URLError) as error:
            entry['error'] = type(error).__name__
    report['verified'] = all(report[route].get('status') == 200 and report[route].get('matches_candidate')
                             for route in routes)


if __name__ == '__main__':
    report = {'revision': Path('evidence/candidate.txt').read_text().strip(), 'verified': False}
    try:
        observe(report)
    except (subprocess.CalledProcessError, KeyError, ValueError, OSError) as error:
        report['error'] = type(error).__name__
    Path('evidence/preview-observation.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report))
    if not report['verified']:
        print('::warning::Public preview could not be verified. Check preview-observation.json before sharing it.')
