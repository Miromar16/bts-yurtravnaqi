import re
def compact(source):
    return re.sub(r",([)\]}])", r"\1", re.sub(r"\s+", "", source).replace(chr(34), chr(39)))
"""Offline checks of applicant Telegram confirmations and compact modal."""
import ast
from html import escape
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
BOT = ROOT / 'telegram-python-bot' / 'bot.py'
API = ROOT / 'apps' / 'api' / 'src' / 'index.ts'
SCHEMA = ROOT / 'apps' / 'api' / 'prisma' / 'schema.prisma'
MODAL = ROOT / 'apps' / 'web' / 'src' / 'components' / 'AdmissionApplicationModal.vue'
CSS = ROOT / 'apps' / 'web' / 'src' / 'telegram-admissions.css'


class ApplicationNotificationTests(unittest.TestCase):
    def test_confirmation_text_is_escaped_and_localized(self):
        tree = ast.parse(BOT.read_text(encoding='utf-8'))
        fn = next(node for node in tree.body if isinstance(node, ast.FunctionDef)
                  and node.name == 'application_confirmation')
        module = ast.Module(body=[fn], type_ignores=[])
        ns = {'escape': escape}
        exec(compile(module, '<confirmation>', 'exec'), ns)
        render = ns['application_confirmation']
        for lang, expected in (('uz', 'Arizangiz yuborildi'),
                               ('ru', 'Заявка отправлена'),
                               ('en', 'Application submitted')):
            message = render({'language': lang, 'programNameUz': '<u>x</u>',
                              'programNameRu': '<u>x</u>', 'applicationId': 'a1'})
            self.assertIn(expected, message)
            self.assertNotIn('<u>x</u>', message)
            self.assertIn('&lt;u&gt;x&lt;/u&gt;', message)
            self.assertNotIn('telefon', message.lower())

    def test_bot_polls_and_acknowledges_notifications(self):
        bot = BOT.read_text(encoding='utf-8')
        for fragment in ('application_notification_worker', 'notifications/claim',
                         'notifications/ack', '"delivered": delivered',
                         'notice_worker.cancel()', 'chat_id=int(notification["telegramId"])'):
            self.assertIn(fragment, bot)

    def test_database_outbox_is_persistent_and_unique(self):
        schema = SCHEMA.read_text(encoding='utf-8')
        api = '\n'.join((ROOT/'apps/api/src'/p).read_text(encoding='utf-8') for p in ['routes/telegram.ts','routes/admissions.ts'])
        for fragment in ('model TelegramApplicationNotice',
                         'applicationId String @unique', 'claimToken String?'):
            self.assertIn(fragment, schema)
        for fragment in ('await prisma.$transaction(async(tx)=>',
                         'tx.telegramApplicationNotice.create',
                         "app.post('/api/telegram/bot/notifications/claim'",
                         "app.post('/api/telegram/bot/notifications/ack'"):
            self.assertIn(compact(fragment), compact(api))

    def test_modal_is_usable_and_above_sticky_header(self):
        modal = MODAL.read_text(encoding='utf-8')
        css = CSS.read_text(encoding='utf-8')
        for fragment in ('<Teleport to="body">', ':disabled="saving"',
                         'type="checkbox" required', 'type="date" required'):
            self.assertIn(fragment, modal)
        self.assertIn('z-index:3000!important', css)
        self.assertIn('max-height:calc(100dvh - 24px)', css)


if __name__ == '__main__':
    unittest.main()
