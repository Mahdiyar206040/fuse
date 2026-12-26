import re
from urllib.parse import urlparse

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings

from .models import EmailVerificationChallenge, GoogleIdentity


class StagedEmailAuthenticationTests(TestCase):
    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_existing_email_goes_to_password_without_sending_email(self):
        User = get_user_model()
        User.objects.create_user(username="existing_user", email="player@example.com", password="Strong!Pass123")
        response = self.client.post(
            "/api/auth/email-step/",
            data='{"email":"player@example.com"}',
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["step"], "password")
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_new_email_must_be_verified_before_registration(self):
        response = self.client.post(
            "/api/auth/email-step/",
            data='{"email":"new-player@example.com"}',
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["step"], "verify_email")
        self.assertEqual(len(mail.outbox), 1)
        code = re.search(r"\b(\d{6})\b", mail.outbox[0].body).group(1)

        blocked = self.client.post(
            "/api/auth/register/",
            data='{"email":"new-player@example.com","username":"new_player","password":"Strong!Pass123"}',
            content_type="application/json",
        )
        self.assertEqual(blocked.status_code, 403)

        verified = self.client.post(
            "/api/auth/verify-email/",
            data='{"email":"new-player@example.com","code":"' + code + '"}',
            content_type="application/json",
        )
        self.assertEqual(verified.status_code, 200)
        created = self.client.post(
            "/api/auth/register/",
            data='{"email":"new-player@example.com","username":"new_player","password":"Strong!Pass123"}',
            content_type="application/json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertTrue(created.json()["authenticated"])
        self.assertTrue(get_user_model().objects.filter(email="new-player@example.com").exists())
        self.assertFalse(EmailVerificationChallenge.objects.filter(email="new-player@example.com").exists())

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_verification_code_is_limited_to_five_attempts(self):
        self.client.post(
            "/api/auth/email-step/",
            data='{"email":"tries@example.com"}',
            content_type="application/json",
        )
        code = re.search(r"\b(\d{6})\b", mail.outbox[0].body).group(1)
        wrong_code = f"{(int(code) + 1) % 1000000:06d}"
        for _ in range(5):
            self.client.post(
                "/api/auth/verify-email/",
                data='{"email":"tries@example.com","code":"' + wrong_code + '"}',
                content_type="application/json",
            )
        locked = self.client.post(
            "/api/auth/verify-email/",
            data='{"email":"tries@example.com","code":"' + wrong_code + '"}',
            content_type="application/json",
        )
        self.assertEqual(locked.status_code, 429)


class GoogleAccountCompletionTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="fuse_pending", email="google@example.com")
        self.identity = GoogleIdentity.objects.create(
            user=self.user,
            google_sub="google-subject-123",
            email="google@example.com",
            profile_complete=False,
            email_activated=False,
        )
        self.client.force_login(self.user)

    def test_google_user_must_choose_unique_username(self):
        response = self.client.post(
            "/api/auth/google/profile/",
            data='{"username":"player_google","password":"Strong!Pass123"}',
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.identity.refresh_from_db()
        self.user.refresh_from_db()
        self.assertTrue(self.identity.profile_complete)
        self.assertEqual(self.user.username, "player_google")

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_google_activation_email_is_only_sent_on_request(self):
        self.assertEqual(len(mail.outbox), 0)
        response = self.client.post(
            "/api/auth/google/activation-email/",
            data="{}",
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        match = re.search(r"https?://[^\s]+", mail.outbox[0].body)
        self.assertIsNotNone(match)
        path = urlparse(match.group(0)).path
        activated = self.client.get(path)
        self.assertEqual(activated.status_code, 302)
        self.identity.refresh_from_db()
        self.assertTrue(self.identity.email_activated)
