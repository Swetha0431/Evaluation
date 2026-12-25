import unittest
from unittest.mock import MagicMock, patch

from fastapi import HTTPException

from backend.app.reviews import InvitationConfirmation, send_rejection_email


class RejectionEmailTests(unittest.TestCase):
    def test_email_claim_prevents_duplicate_or_reopened_send(self):
        db = MagicMock(rowcount=0)
        with (
            patch("backend.app.reviews.rejection_email_preview", return_value={}),
            patch("backend.app.reviews.confirmed_message"),
            patch("backend.app.reviews.deliver_message") as deliver,
        ):
            with self.assertRaises(HTTPException) as caught:
                send_rejection_email(
                    1,
                    InvitationConfirmation(recipient="candidate@example.test"),
                    {},
                    db,
                )
        self.assertEqual(caught.exception.status_code, 409)
        deliver.assert_not_called()

    def test_claimed_rejection_records_mail_server_acceptance(self):
        db = MagicMock(rowcount=1)
        with (
            patch("backend.app.reviews.rejection_email_preview", return_value={}),
            patch("backend.app.reviews.confirmed_message"),
            patch(
                "backend.app.reviews.deliver_message", return_value="accepted"
            ) as deliver,
        ):
            result = send_rejection_email(
                1, InvitationConfirmation(recipient="candidate@example.test"), {}, db
            )
        self.assertEqual(result["status"], "accepted")
        self.assertEqual(db.execute.call_args.args[1], ("accepted", 1))
        deliver.assert_called_once()
