import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase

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
        return client.post(
            path,
            data=json.dumps(payload),
            content_type="application/json",
        )

    def test_developer_registration_requires_fuse_login(self):
        response = self.post_json(
            self.client,
            "/api/developer/register/",
            {"username": "dev_owner", "password": "Developer!Pass2026"},
        )
        self.assertEqual(response.status_code, 302)
        self.assertFalse(DeveloperAccount.objects.exists())

    def test_developer_account_is_separate_and_can_login_without_fuse_login(self):
        self.client.force_login(self.fuse_user)
        response = self.post_json(
            self.client,
            "/api/developer/register/",
            {"username": "dev_owner", "password": "Developer!Pass2026"},
        )
        self.assertEqual(response.status_code, 201)
        account = DeveloperAccount.objects.get(fuse_user=self.fuse_user)
        self.assertNotEqual(account.password, "Developer!Pass2026")
        self.assertTrue(account.password.startswith("pbkdf2_"))

        developer_client = Client()
        login_response = self.post_json(
            developer_client,
            "/api/developer/login/",
            {"username": "dev_owner", "password": "Developer!Pass2026"},
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertTrue(login_response.json()["ok"])
        self.assertTrue(developer_client.get("/api/developer/me/").json()["authenticated"])

    def test_duplicate_developer_account_is_rejected(self):
        self.client.force_login(self.fuse_user)
        payload = {"username": "dev_owner", "password": "Developer!Pass2026"}
        self.assertEqual(self.post_json(self.client, "/api/developer/register/", payload).status_code, 201)
        duplicate = self.post_json(
            self.client,
            "/api/developer/register/",
            {"username": "another_dev", "password": "Another!Pass2026"},
        )
        self.assertEqual(duplicate.status_code, 409)
        self.assertEqual(DeveloperAccount.objects.count(), 1)

    def test_developer_session_can_create_and_manage_its_bots(self):
        self.client.force_login(self.fuse_user)
        self.post_json(
            self.client,
            "/api/developer/register/",
            {"username": "dev_owner", "password": "Developer!Pass2026"},
        )
        created = self.post_json(
            self.client,
            "/api/developer/bots/create/",
            {"name": "Dashboard bot"},
        )
        self.assertEqual(created.status_code, 201)
        payload = created.json()
        bot = Bot.objects.get(pk=payload["bot"]["id"])
        self.assertEqual(bot.owner, self.fuse_user)
        self.assertNotEqual(bot.token_hash, payload["token"])
        self.assertTrue(payload["token"].startswith("fuse_"))

        regenerated = self.post_json(
            self.client,
            f"/api/developer/bots/{bot.pk}/token/",
            {},
        )
        self.assertEqual(regenerated.status_code, 200)
        self.assertNotEqual(regenerated.json()["token"], payload["token"])

        disabled = self.post_json(
            self.client,
            f"/api/developer/bots/{bot.pk}/status/",
            {"active": False},
        )
        self.assertEqual(disabled.status_code, 200)
        bot.refresh_from_db()
        self.assertFalse(bot.is_active)

    def test_dashboard_route_renders(self):
        response = self.client.get("/developers/dashboard/")
        self.assertEqual(response.status_code, 200)
