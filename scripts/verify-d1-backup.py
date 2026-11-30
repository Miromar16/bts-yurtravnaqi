"""Verify an existing private SQL backup locally without uploading any data."""
import argparse
import importlib.util
import json
from pathlib import Path
import sys

spec = importlib.util.spec_from_file_location('release', Path(__file__).with_name('release-production-backend.py'))
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('backup', type=Path)
args = parser.parse_args()
try:
    print(json.dumps(release.verify_backup(args.backup)))
except Exception:
    print('Backup verification failed; backup contents were not printed.', file=sys.stderr)
    sys.exit(1)
