import json
from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import Channel, Role, Server, ServerMember


class RolesTopicsPasswordTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(username="owner", password="StrongPass123!")
        self.member = User.objects.create_user(username="member", password="StrongPass123!")
        self.client.force_login(self.owner)
        created = self.client.post("/api/servers/create/", data=json.dumps({"name": "NOVA"}), content_type="application/json")
        self.server_id = created.json()["id"]
        self.server = Server.objects.get(pk=self.server_id)
        ServerMember.objects.create(server=self.server, user=self.member)

    def post_json(self, url, payload):
        return self.client.post(url, data=json.dumps(payload), content_type="application/json")

    def patch_json(self, url, payload):
        return self.client.patch(url, data=json.dumps(payload), content_type="application/json")

    def test_owner_can_create_role_and_members_see_it(self):
        created = self.post_json(f"/api/servers/{self.server_id}/roles/", {"name": "معاون", "color": "#38bdf8", "is_admin": True})
        self.assertEqual(created.status_code, 201)
        role = Role.objects.get(server=self.server, name="معاون")
        self.assertTrue(role.is_admin)
        listed = self.client.get("/api/servers/").json()["servers"][0]
        self.assertEqual(listed["roles"][0]["name"], "معاون")
        self.client.force_login(self.member)
        listed = self.client.get("/api/servers/").json()["servers"][0]
        self.assertEqual(listed["roles"][0]["color"], "#38bdf8")

    def test_non_owner_cannot_create_role(self):
        self.client.force_login(self.member)
        created = self.post_json(f"/api/servers/{self.server_id}/roles/", {"name": "هکر"})
        self.assertEqual(created.status_code, 403)

    def test_multiple_roles_can_be_assigned_to_member_and_revoked(self):
        first_id = self.post_json(f"/api/servers/{self.server_id}/roles/", {"name": "رویدادگذار", "color": "#4adebb"}).json()["role"]["id"]
        second_id = self.post_json(f"/api/servers/{self.server_id}/roles/", {"name": "نویسنده", "color": "#38bdf8"}).json()["role"]["id"]
        membership_id = ServerMember.objects.get(server=self.server, user=self.member).pk
        assigned = self.patch_json(f"/api/servers/{self.server_id}/members/{membership_id}/role/", {"role_ids": [first_id, second_id]})
        self.assertEqual(assigned.status_code, 200)
        self.assertEqual(set(assigned.json()["role_ids"]), {first_id, second_id})
        membership = ServerMember.objects.get(pk=membership_id)
        self.assertEqual(membership.role_ref_id, first_id)
        self.assertEqual(set(membership.roles.values_list("id", flat=True)), {first_id, second_id})
        revoked = self.patch_json(f"/api/servers/{self.server_id}/members/{membership_id}/role/", {"role_ids": []})
        self.assertEqual(revoked.status_code, 200)
        membership.refresh_from_db()
        self.assertIsNone(membership.role_ref)
        self.assertFalse(membership.roles.exists())

    def test_owner_membership_role_is_locked(self):
        membership_id = ServerMember.objects.get(server=self.server, user=self.owner).pk
        denied = self.patch_json(f"/api/servers/{self.server_id}/members/{membership_id}/role/", {"role_id": None})
        self.assertEqual(denied.status_code, 403)

    def test_topic_kinds_are_created_and_news_is_admin_only(self):
        created = self.post_json(f"/api/servers/{self.server_id}/channels/create/", {"name": "news-room", "topic": "اخبار رسمی", "kind": "news"})
        self.assertEqual(created.status_code, 201)
        channel = Channel.objects.get(server=self.server, name="news-room")
        self.assertEqual(channel.kind, "news")
        bad = self.post_json(f"/api/servers/{self.server_id}/channels/create/", {"name": "weird", "kind": "video"})
        self.assertEqual(bad.status_code, 400)
        # سازنده (owner) می‌تواند در تاپیک خبر بنویسد
        ok = self.post_json(f"/api/channels/{channel.pk}/send/", {"content": "FUSE ۱.۰ منتشر شد"})
        self.assertEqual(ok.status_code, 201)
        # عضو عادی اجازه ندارد
        self.client.force_login(self.member)
        denied = self.post_json(f"/api/channels/{channel.pk}/send/", {"content": "سلام"})
        self.assertEqual(denied.status_code, 403)

    def test_stage_chat_is_open_to_members_until_locked(self):
        created = self.post_json(f"/api/servers/{self.server_id}/channels/create/", {"name": "main-stage", "kind": "stage"})
        self.assertEqual(created.status_code, 201)
        channel = Channel.objects.get(server=self.server, name="main-stage")
        self.client.force_login(self.member)
        stage_state = self.client.get(f"/api/channels/{channel.pk}/messages/").json()["stage"]
        self.assertEqual([viewer["id"] for viewer in stage_state["audience"]], [self.member.pk])
        allowed = self.post_json(f"/api/channels/{channel.pk}/send/", {"content": "من هم هستم"})
        self.assertEqual(allowed.status_code, 201)
        channel.stage_chat_locked = True
        channel.save(update_fields=["stage_chat_locked"])
        denied = self.post_json(f"/api/channels/{channel.pk}/send/", {"content": "چت بسته است"})
        self.assertEqual(denied.status_code, 403)

    def test_password_change_flow(self):
        wrong = self.post_json("/api/account/password/", {"current_password": "nope", "new_password": "EvenStronger123!"})
        self.assertEqual(wrong.status_code, 403)
        changed = self.post_json("/api/account/password/", {"current_password": "StrongPass123!", "new_password": "EvenStronger123!"})
        self.assertEqual(changed.status_code, 200)
        self.owner.refresh_from_db()
        self.assertTrue(self.owner.check_password("EvenStronger123!"))
        weak = self.post_json("/api/account/password/", {"current_password": "EvenStronger123!", "new_password": "123"})
        self.assertEqual(weak.status_code, 400)

    def test_server_settings_accept_icon_and_topics_in_payload(self):
        icon = "data:image/png;base64," + ("A" * 64)
        updated = self.patch_json(f"/api/servers/{self.server_id}/", {"name": "NOVA GAMING", "description": "desc", "image_data": icon})
        self.assertEqual(updated.status_code, 200)
        self.server.refresh_from_db()
        self.assertEqual(self.server.image_data, icon)
        payload = self.client.get("/api/servers/").json()["servers"][0]
        self.assertTrue(all("kind" in channel for channel in payload["channels"]))
        self.assertTrue(all("role_id" in member and "is_admin" in member for member in payload["members"]))
