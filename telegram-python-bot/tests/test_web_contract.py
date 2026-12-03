import re
def compact(source):
    return re.sub(r",([)\]}])", r"\1", re.sub(r"\s+", "", source).replace(chr(34), chr(39)))
"""Verify this Python bot matches the existing BST YURT RAVNAQI frontend/API contract."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]

class WebContractTests(unittest.TestCase):
    def test_telegram_login_and_application_endpoints(self):
        api = '\n'.join((ROOT/'apps/api/src'/p).read_text(encoding='utf-8') for p in ['app.ts','routes/telegram.ts','routes/admissions.ts','routes/admin.ts'])
        for endpoint in ("'/api/telegram/bot/contact'", "'/api/telegram/bot/handoff'",
                         "'/api/telegram/consume'", "'/api/admissions'", "'/api/admin/admissions'"):
            self.assertIn(compact(endpoint), compact(api))
        self.assertIn(compact("req.header('x-bst-bot-secret')"), compact(api))

    def test_site_reads_language_and_one_time_ticket(self):
        test = (ROOT/'apps/web/src/views/Test.vue').read_text(encoding='utf-8')
        self.assertIn("url.searchParams.get('bst_login')",test)
        self.assertIn("url.searchParams.get('lang')",test)
        self.assertIn("store.setLang(botLang)",test)
        self.assertIn("url.searchParams.delete('bst_login')",test)
        self.assertIn("url.searchParams.delete('lang')",test)
        self.assertIn("await post('/telegram/consume',{token})",test)
        self.assertIn("telegramConnected.value=true",test)

    def test_application_form_fields(self):
        modal=(ROOT/'apps/web/src/components/AdmissionApplicationModal.vue').read_text(encoding='utf-8')
        for field in ('fullName', 'birthDate', 'school', 'consent'):
            self.assertIn(field,modal)
        self.assertNotIn("schoolStatus", modal)

if __name__=='__main__':unittest.main()
