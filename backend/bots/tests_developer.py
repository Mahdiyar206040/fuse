import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.test.utils import override_settings

from .models import Bot, DeveloperAccount


class DeveloperAccountTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.fuse_user = User.objects.create_user(
            username="fuse-owner",
            email="owner@example.test",
            password="FUSE-Account!2026",
        )
        self.client = Client()

    def post_json(self, client, path, payload):
        return client.post(path, data=json.dumps(payload), content_type="application/json")

    def activate(self, client=None, username=None):
        client = client or self.client
        return self.post_json(client, "/api/developer/register/", {
            "terms_accepted": True,
            "terms_version": "1.0",
        })

    def test_developer_activation_requires_fuse_login(self):
        response = self.activate()
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["error"], "fuse_auth_required")
        self.assertFalse(DeveloperAccount.objects.exists())

    def test_activation_requires_explicit_terms_acceptance(self):
        self.client.force_login(self.fuse_user)
        response = self.post_json(self.client, "/api/developer/register/", {
            "terms_accepted": False, "terms_version": "1.0",
        })
        self.assertEqual(response.status_code, 400)
        self.assertFalse(DeveloperAccount.objects.exists())

    def test_activation_creates_profile_on_shared_fuse_identity(self):
        self.client.force_login(self.fuse_user)
        response = self.activate()
        self.assertEqual(response.status_code, 201)
        account = DeveloperAccount.objects.get(fuse_user=self.fuse_user)
        self.assertEqual(account.username, self.fuse_user.get_username())
        self.assertTrue(account.terms_accepted_at)
        self.assertEqual(account.terms_version, "1.0")
        self.assertTrue(account.password.startswith("!"))
        self.assertTrue(self.client.get("/api/developer/me/").json()["authenticated"])
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)

    def test_existing_profile_is_preserved_and_must_accept_current_terms(self):
        account = DeveloperAccount.objects.create(
            fuse_user=self.fuse_user, username="توسعه‌دهنده", password="legacy-hash"
        )
        self.client.force_login(self.fuse_user)
        before_id = account.pk
        response = self.activate()
        self.assertEqual(response.status_code, 200)
        account.refresh_from_db()
        self.assertEqual(account.pk, before_id)
        self.assertEqual(account.username, self.fuse_user.get_username())
        self.assertTrue(account.terms_accepted_at)
        self.assertTrue(account.password.startswith("!"))

    def test_standalone_developer_login_is_retired(self):
        response = self.post_json(self.client, "/api/developer/login/", {
            "username": "dev_owner", "password": "anything",
        })
        self.assertEqual(response.status_code, 410)

    def test_developer_logout_does_not_log_out_of_fuse(self):
        self.client.force_login(self.fuse_user)
        response = self.post_json(self.client, "/api/developer/logout/", {})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)

    def test_developer_session_can_create_and_manage_its_bots(self):
        self.client.force_login(self.fuse_user)
        self.activate()
        created = self.post_json(self.client, "/api/developer/bots/create/", {"name": "Dashboard bot", "username": "dashboardbot"})
        self.assertEqual(created.status_code, 201)
        payload = created.json()
        bot = Bot.objects.get(pk=payload["bot"]["id"])
        self.assertEqual(bot.owner, self.fuse_user)
        self.assertEqual(bot.bot_user.get_username(), "dashboardbot")
        bot_profile = self.client.get(f"/api/users/{bot.bot_user_id}/profile/").json()["profile"]
        self.assertTrue(bot_profile["is_bot"])
        self.assertEqual(bot_profile["bot_name"], "Dashboard bot")
        self.assertNotEqual(bot.token_hash, payload["token"])
        self.assertTrue(payload["token"].startswith("fuse_"))
        listed = self.client.get("/api/developer/bots/").json()["bots"]
        self.assertEqual(listed[0]["username"], "dashboardbot")

        current = self.post_json(self.client, f"/api/developer/bots/{bot.pk}/token/current/", {})
        self.assertEqual(current.status_code, 200)
        self.assertEqual(current.json()["token"], payload["token"])
        details = self.client.get(f"/api/developer/bots/{bot.pk}/").json()["bot"]
        self.assertTrue(details["token_available"])
        updated = self.client.patch(f"/api/developer/bots/{bot.pk}/", data=json.dumps({
            "name": "Renamed bot", "bio": "Bot profile bio",
        }), content_type="application/json")
        self.assertEqual(updated.status_code, 200)
        bot.refresh_from_db()
        self.assertEqual(bot.name, "Renamed bot")
        self.assertEqual(bot.bot_user.fuse_settings.bio, "Bot profile bio")
        invalid_username = self.post_json(self.client, "/api/developer/bots/create/", {
            "name": "Invalid suffix", "username": "no_suffix",
        })
        self.assertEqual(invalid_username.status_code, 400)
        regenerated = self.post_json(self.client, f"/api/developer/bots/{bot.pk}/token/", {})
        self.assertEqual(regenerated.status_code, 200)
        self.assertNotEqual(regenerated.json()["token"], payload["token"])
        current_after_rotation = self.post_json(self.client, f"/api/developer/bots/{bot.pk}/token/current/", {})
        self.assertEqual(current_after_rotation.json()["token"], regenerated.json()["token"])

        disabled = self.post_json(self.client, f"/api/developer/bots/{bot.pk}/status/", {"active": False})
        self.assertEqual(disabled.status_code, 200)
        bot.refresh_from_db()
        self.assertFalse(bot.is_active)

    @override_settings(STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    })
    def test_dashboard_route_renders_without_a_separate_login_form(self):
        response = self.client.get("/developers/dashboard/")
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "تنظیمات حساب FUSE")
        self.assertNotContains(response, "ورود به حساب FUSE")

        # Visiting the public landing/dashboard must not clear the FUSE session.
        self.client.force_login(self.fuse_user)
        response = self.client.get("/developers/dashboard/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)
