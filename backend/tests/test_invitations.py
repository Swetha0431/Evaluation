import smtplib
import unittest
from email import message_from_bytes
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

from fastapi import HTTPException

from backend.app.reviews import InvitationConfirmation, send_invitation


class InvitationTests(unittest.TestCase):
    def setUp(self):
        self.config = self.start_patch(patch("backend.app.reviews.settings"))
        self.config.LOCAL_TEST_OUTBOX = False
        self.db = MagicMock(rowcount=1)
        self.confirmation = InvitationConfirmation(
            recipient="candidate@example.test",
            subject="Synthetic interview",
            body="Please reply.",
        )
        self.start_patch(
            patch.dict(
                "os.environ",
                {
                    "ROLEWISE_SMTP_HOST": "localhost",
                    "ROLEWISE_SMTP_FROM": "recruiter@example.test",
                    "ROLEWISE_SMTP_USER": "",
                },
            )
        )
        self.start_patch(
            patch(
                "backend.app.reviews.invitation_preview",
                return_value={
                    "enabled": True,
                    "recipient": self.confirmation.recipient,
                },
            )
        )
        transport = self.start_patch(patch("backend.app.reviews.smtplib.SMTP_SSL"))
        self.smtp = transport.return_value.__enter__.return_value

    def start_patch(self, patcher):
        result = patcher.start()
        self.addCleanup(patcher.stop)
        return result

    def send(self):
        return send_invitation(1, self.confirmation, {}, self.db)

    def test_custom_message_accepted_and_duplicate_blocked(self):
        self.assertEqual(self.send(), {"status": "accepted"})
        message = self.smtp.send_message.call_args.args[0]
        self.assertEqual(str(message["Subject"]), "Synthetic interview")
        self.assertEqual(str(message["To"]), self.confirmation.recipient)
        self.db.rowcount = 0
        with self.assertRaises(HTTPException) as caught:
            self.send()
        self.assertEqual(caught.exception.status_code, 409)
        self.smtp.send_message.assert_called_once()

    def test_test_outbox_captures_verified_message(self):
        self.config.LOCAL_TEST_OUTBOX = True
        with (
            TemporaryDirectory() as directory,
            patch("backend.app.reviews.HOME", Path(directory)),
        ):
            self.assertEqual(self.send(), {"status": "captured"})
            messages = list((Path(directory) / "test-outbox" / "new").iterdir())
            self.assertEqual(len(messages), 1)
            message = message_from_bytes(messages[0].read_bytes())
            self.assertEqual(message["To"], self.confirmation.recipient)
            self.assertEqual(message["Subject"], self.confirmation.subject)
            self.assertEqual(message.get_payload().strip(), self.confirmation.body)
        self.smtp.send_message.assert_not_called()

    def test_refused_message_is_retryable(self):
        self.smtp.send_message.side_effect = smtplib.SMTPDataError(550, b"Rejected")
        self.assertEqual(self.send(), {"status": "failed"})

    def test_disconnect_during_send_is_unconfirmed(self):
        self.smtp.send_message.side_effect = smtplib.SMTPServerDisconnected()
        self.assertEqual(self.send(), {"status": "uncertain"})

    def test_unverified_recipient_never_reaches_smtp(self):
        self.confirmation.recipient = "other@example.test"
        with self.assertRaises(HTTPException) as caught:
            self.send()
        self.assertEqual(caught.exception.status_code, 422)
        self.smtp.send_message.assert_not_called()
