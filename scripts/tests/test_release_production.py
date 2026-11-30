import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('release', Path(__file__).resolve().parents[1] / 'release-production-backend.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class ReleaseGuards(unittest.TestCase):
    def settings(self):
        return {'compatibility_date': '2026-11-18', 'bindings': [
            {'name': 'DB', 'type': 'd1', 'id': release.DATABASE},
            *[{'name': name, 'type': 'secret_text'} for name in
              ('JWT_SECRET', 'ADMIN_SERVICE_SECRET', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_WEBHOOK_SECRET')],
            {'name': 'ASSETS', 'type': 'assets'},
            {'name': 'CUSTOM_SETTING', 'type': 'plain_text', 'text': 'synthetic'},
        ]}

    def test_concurrent_or_split_release_rejected(self):
        for versions in ([], [{'version_id': 'other', 'percentage': 100}],
                         [{'version_id': 'expected', 'percentage': 50}]):
            with self.assertRaises(RuntimeError):
                release.validate_state(self.settings(), versions, 'expected')

    def test_wrong_database_rejected(self):
        settings = self.settings()
        settings['bindings'][0]['id'] = 'temporary-database'
        with self.assertRaises(RuntimeError):
            release.validate_state(settings, [{'version_id': 'expected', 'percentage': 100}], 'expected')

    def test_metadata_preserves_assets_and_unrelated_settings(self):
        settings = self.settings()
        release.validate_state(settings, [{'version_id': 'expected', 'percentage': 100}], 'expected')
        result = release.metadata(settings)
        self.assertTrue(result['keep_assets'])
        self.assertIn('secret_text', result['keep_bindings'])
        self.assertIn(settings['bindings'][-1], result['bindings'])
        self.assertEqual(result['assets']['config']['run_worker_first'], ['/api/*', '/admin', '/admin/*'])
        self.assertFalse(any(b['type'] == 'secret_text' for b in result['bindings']))

    def test_backup_requires_restorable_security_schema(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'synthetic.sql'
            path.write_text('CREATE TABLE unrelated(id INTEGER);', encoding='utf-8')
            with self.assertRaises(RuntimeError):
                release.verify_backup(path)
            path.write_text('\n'.join(f'CREATE TABLE {name}(id INTEGER PRIMARY KEY);' for name in release.REQUIRED_TABLES), encoding='utf-8')
            self.assertEqual(release.verify_backup(path)['integrity'], 'ok')
            with path.open('a', encoding='utf-8') as output:
                output.write('CREATE TABLE bad(parent INTEGER REFERENCES AuthSession(id)); INSERT INTO bad VALUES(999);')
            with self.assertRaises(RuntimeError):
                release.verify_backup(path)


if __name__ == '__main__':
    unittest.main()
