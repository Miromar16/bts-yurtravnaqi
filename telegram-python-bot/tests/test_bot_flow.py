"""Offline tests that run without a Telegram token or aiogram installation."""
import ast
import pathlib
import sys
import unittest

BOT_ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BOT_ROOT))
from bot_helpers import make_test_url, normalize_uz_phone, ConfigurationError


class BSTBotTests(unittest.TestCase):
    def test_phone_normalization(self):
        self.assertEqual(normalize_uz_phone('90 123 45 67'), '+998901234567')
        self.assertEqual(normalize_uz_phone('+998 (90) 123 45 67'), '+998901234567')
        for bad in ('12345', '+77011234567', '', '998901234567999'):
            self.assertIsNone(normalize_uz_phone(bad))

    def test_one_time_link_format_and_language(self):
        token = 'a' * 43
        for lang in ('uz','en','ru'):
            url = make_test_url('https://bst.example.uz', token, lang)
            self.assertEqual(url, f'https://bst.example.uz/test?bst_login={token}&lang={lang}')
        self.assertNotIn('+998', url)
        self.assertNotIn('BOT_TOKEN', url)

    def test_reject_http_and_weak_token(self):
        for url in ('http://localhost:5173', 'https://localhost:5173', 'http://bst.example.uz'):
            with self.assertRaises(ConfigurationError):
                make_test_url(url, 'a'*43)
        with self.assertRaises(ValueError):
            make_test_url('https://bst.example.uz', 'not-valid')


    def test_local_url_requires_explicit_mode(self):
        token = 'a' * 43
        for local_site in ('http://127.0.0.1:5173', 'http://localhost:5173',
                           'http://192.168.1.20:5173', 'http://172.20.10.3:5173'):
            with self.assertRaises(ConfigurationError):
                make_test_url(local_site, token)
            self.assertEqual(make_test_url(local_site, token, 'ru', local_test=True),
                             local_site + '/test?bst_login=' + token + '&lang=ru')
        # Never emit plaintext one-use tickets on public HTTP endpoints.
        for unsafe in ('http://example.com:5173', 'http://8.8.8.8:5173',
                       'http://192.168.1.5:3000', 'http://user:pass@127.0.0.1:5173',
                       'http://127.0.0.1:5173/a', 'http://127.0.0.1:5173/?x=y'):
            with self.assertRaises(ConfigurationError):
                make_test_url(unsafe, token, local_test=True)

    def test_handlers_and_own_contact_verification_are_present(self):
        source = (BOT_ROOT/'bot.py').read_text(encoding='utf-8')
        tree = ast.parse(source)
        names = {n.name for n in tree.body if isinstance(n, (ast.AsyncFunctionDef, ast.FunctionDef))}
        expected = {'start_handler','contact_handler','test_handler','fresh_link_handler',
                    'programs_handler','about_handler','admission_handler','news_handler',
                    'resources_handler','admin_handler','update_language_handler','main'}
        self.assertTrue(expected.issubset(names))
        self.assertIn('contact.user_id != message.from_user.id', source)
        self.assertIn('request_contact=True', source)
        self.assertIn('"contact", {"telegramId":', source)
        self.assertIn('"handoff", {"telegramId":', source)
        self.assertIn('callback_data="bst_start_test"', source)
        self.assertNotIn('ADMIN_ID =', source)
        self.assertIn('application_notification_worker', source)
        self.assertIn('await telegram_bot.send_message(', source)
        self.assertIn('notifications/claim', source)
        self.assertIn('notifications/ack', source)
        self.assertIn('otp/verify', source)
        self.assertIn('waiting_for_otp', source)
        # The original source is structurally preserved as a Python/aiogram bot.
        program_assignment = next(n for n in tree.body if isinstance(n, ast.Assign)
                                  and any(isinstance(t, ast.Name) and t.id=='PROGRAMS' for t in n.targets))
        self.assertEqual(len(ast.literal_eval(program_assignment.value)), 8)

    def test_environment_template_has_no_real_secrets(self):
        template = (BOT_ROOT/'.env.example').read_text(encoding='utf-8')
        self.assertIn('BST_BOT_BRIDGE_SECRET=',template)
        self.assertNotRegex(template, r'\b\d{8,12}:[A-Za-z0-9_-]{30,}\b')


if __name__ == '__main__':
    unittest.main()
