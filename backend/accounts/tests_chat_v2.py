import json
from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Channel, ChannelGroup, ChannelMessage, Conversation, Message, Reaction, Server


class ChatV2ApiTests(TestCase):
    """بخش‌بندی تاپیک‌ها، نام فارسی، پاسخ، ری‌اکشن، پیوست/ویس، استیج، لینک دعوت و بج‌ها"""

    def setUp(self):
        User = get_user_model()
        self.alice = User.objects.create_user(username="alice", password="StrongPass123!")
        self.bob = User.objects.create_user(username="bob", password="StrongPass123!")
        self.client.force_login(self.alice)
        created = self.post_json("/api/servers/create/", {"name": "NOVA"})
        self.server = Server.objects.get(pk=created.json()["id"])
        self.client.post("/api/servers/join/", data=json.dumps({"invite_code": self.server.invite_code}), content_type="application/json")
        self.client.force_login(self.bob)
        self.client.post("/api/servers/join/", data=json.dumps({"invite_code": self.server.invite_code}), content_type="application/json")
        self.client.force_login(self.alice)
        self.general = Channel.objects.get(server=self.server, name="general")

    def post_json(self, url, payload):
        return self.client.post(url, data=json.dumps(payload), content_type="application/json")

    def patch_json(self, url, payload):
        return self.client.patch(url, data=json.dumps(payload), content_type="application/json")

    def test_channel_names_can_be_persian(self):
        response = self.post_json(f"/api/servers/{self.server.pk}/channels/create/", {"name": "گپ عمومی", "topic": "گفتگوی آزاد"})
        self.assertEqual(response.status_code, 201)
        self.assertTrue(Channel.objects.filter(server=self.server, name="گپ عمومی").exists())
        duplicate = self.post_json(f"/api/servers/{self.server.pk}/channels/create/", {"name": "گپ عمومی"})
        self.assertEqual(duplicate.status_code, 409)

    def test_channel_groups_group_channels(self):
        group = self.post_json(f"/api/servers/{self.server.pk}/groups/", {"name": "فضای خبری"})
        self.assertEqual(group.status_code, 201)
        group_id = group.json()["group"]["id"]
        listed = self.client.get("/api/servers/").json()["servers"][0]
        self.assertEqual(listed["groups"][0]["name"], "فضای خبری")
        channel = self.post_json(f"/api/servers/{self.server.pk}/channels/create/", {"name": "اخبار بازی", "kind": "news", "group_id": group_id})
        self.assertEqual(channel.status_code, 201)
        listed = self.client.get("/api/servers/").json()["servers"][0]
        news_channel = next(c for c in listed["channels"] if c["name"] == "اخبار بازی")
        self.assertEqual(news_channel["group_id"], group_id)
        moved = self.patch_json(f"/api/servers/{self.server.pk}/channels/{self.general.pk}/", {"group_id": group_id})
        self.assertEqual(moved.status_code, 200)
        self.general.refresh_from_db()
        self.assertEqual(self.general.group_id, group_id)
        renamed = self.patch_json(f"/api/servers/{self.server.pk}/groups/{group_id}/", {"name": "اخبار"})
        self.assertEqual(renamed.status_code, 200)
        deleted = self.client.delete(f"/api/servers/{self.server.pk}/groups/{group_id}/")
        self.assertEqual(deleted.status_code, 200)
        self.general.refresh_from_db()
        self.assertIsNone(self.general.group_id)

    def test_channel_update_and_delete_require_admin(self):
        self.client.force_login(self.bob)
        forbidden = self.patch_json(f"/api/servers/{self.server.pk}/channels/{self.general.pk}/", {"name": "هاک"})
        self.assertEqual(forbidden.status_code, 403)
        self.client.force_login(self.alice)
        response = self.patch_json(f"/api/servers/{self.server.pk}/channels/{self.general.pk}/", {"name": "گپ اصلی", "topic": "قلب سرور"})
        self.assertEqual(response.status_code, 200)
        self.general.refresh_from_db()
        self.assertEqual(self.general.name, "گپ اصلی")
        deleted = self.client.delete(f"/api/servers/{self.server.pk}/channels/{self.general.pk}/")
        self.assertEqual(deleted.status_code, 200)
        self.assertFalse(Channel.objects.filter(pk=self.general.pk).exists())

    def test_channel_reply_reaction_and_voice(self):
        sent = self.post_json(f"/api/channels/{self.general.pk}/send/", {"content": "سلام بچه‌ها"})
        message_id = sent.json()["message"]["id"]
        voice = self.post_json(f"/api/channels/{self.general.pk}/send/", {
            "content": "",
            "attachment": {"kind": "audio", "data": "data:audio/webm;base64," + "A" * 128, "name": "voice-message.webm"}})
        self.assertEqual(voice.status_code, 201)
        self.assertEqual(voice.json()["message"]["attachment"]["kind"], "audio")
        bad_voice = self.post_json(f"/api/channels/{self.general.pk}/send/", {
            "content": "",
            "attachment": {"kind": "audio", "data": "data:text/html;base64,AAAA", "name": "x"}})
        self.assertEqual(bad_voice.status_code, 400)
        reply = self.post_json(f"/api/channels/{self.general.pk}/send/", {"content": "سلام!", "reply_to": message_id})
        self.assertEqual(reply.status_code, 201)
        self.assertEqual(reply.json()["message"]["reply_to"]["content"], "سلام بچه‌ها")
        reacted = self.post_json(f"/api/channels/{self.general.pk}/messages/{message_id}/react/", {"emoji": "🔥"})
        self.assertEqual(reacted.json()["reactions"][0]["count"], 1)
        self.assertTrue(reacted.json()["reactions"][0]["mine"])
        self.client.force_login(self.bob)
        reacted_bob = self.post_json(f"/api/channels/{self.general.pk}/messages/{message_id}/react/", {"emoji": "🔥"})
        self.assertEqual(reacted_bob.json()["reactions"][0]["count"], 2)
        self.assertTrue(reacted_bob.json()["reactions"][0]["mine"])
        self.client.force_login(self.alice)
        toggled_off = self.post_json(f"/api/channels/{self.general.pk}/messages/{message_id}/react/", {"emoji": "🔥"})
        self.assertEqual(toggled_off.json()["reactions"][0]["count"], 1)
        self.assertFalse(toggled_off.json()["reactions"][0]["mine"])
        feed = self.client.get(f"/api/channels/{self.general.pk}/messages/").json()["messages"]
        self.assertTrue(any(m["reply_to"] and m["reply_to"]["id"] == message_id for m in feed))

    def test_conversation_reply_and_reaction(self):
        created = self.post_json("/api/conversations/create/", {"kind": "direct", "usernames": ["bob"]})
        conversation_id = created.json()["id"]
        sent = self.post_json(f"/api/conversations/{conversation_id}/send/", {"content": "پیام اول"})
        message_id = sent.json()["message"]["id"]
        reply = self.post_json(f"/api/conversations/{conversation_id}/send/", {"content": "جواب", "reply_to": message_id})
        self.assertEqual(reply.json()["message"]["reply_to"]["id"], message_id)
        reacted = self.post_json(f"/api/conversations/{conversation_id}/messages/{message_id}/react/", {"emoji": "❤️"})
        self.assertEqual(reacted.json()["reactions"][0]["emoji"], "❤️")

    def test_stage_flow_admin_speakers_and_member_hands(self):
        stage = self.post_json(f"/api/servers/{self.server.pk}/channels/create/", {"name": "استیج شبانه", "kind": "stage"})
        stage_id = stage.json()["id"]
        self.client.force_login(self.bob)
        forbidden_join = self.post_json(f"/api/channels/{stage_id}/stage/", {"action": "join"})
        self.assertEqual(forbidden_join.status_code, 403)
        hand = self.post_json(f"/api/channels/{stage_id}/stage/", {"action": "hand_up"})
        self.assertEqual(hand.status_code, 200)
        feed = self.client.get(f"/api/channels/{stage_id}/messages/").json()
        self.assertTrue(feed["stage"]["my_hand"])
        self.assertEqual(len(feed["stage"]["hands"]), 1)
        self.client.force_login(self.alice)
        invited = self.post_json(f"/api/channels/{stage_id}/stage/", {"action": "invite_speaker", "user_id": self.bob.pk})
        self.assertEqual(invited.status_code, 200)
        feed = self.client.get(f"/api/channels/{stage_id}/messages/").json()
        self.assertEqual(len(feed["stage"]["speakers"]), 1)
        self.assertFalse(feed["stage"]["my_hand"])
        self.assertTrue(feed["stage"]["can_join"])
        joined = self.post_json(f"/api/channels/{stage_id}/stage/", {"action": "join"})
        self.assertEqual(joined.status_code, 200)
        removed = self.post_json(f"/api/channels/{stage_id}/stage/", {"action": "remove_speaker", "user_id": self.bob.pk})
        self.assertEqual(removed.status_code, 200)
        feed = self.client.get(f"/api/channels/{stage_id}/messages/").json()
        self.assertEqual(len(feed["stage"]["speakers"]), 1)

    def test_invite_regenerate_rotates_code(self):
        old_code = self.server.invite_code
        response = self.post_json(f"/api/servers/{self.server.pk}/invite/regenerate/", {})
        self.assertEqual(response.status_code, 200)
        self.server.refresh_from_db()
        self.assertNotEqual(self.server.invite_code, old_code)
        self.client.force_login(self.bob)
        forbidden = self.post_json(f"/api/servers/{self.server.pk}/invite/regenerate/", {})
        self.assertEqual(forbidden.status_code, 404)

    def test_profile_payload_includes_badges(self):
        profile = self.client.get("/api/profile/").json()["profile"]
        badge_ids = [badge["id"] for badge in profile["badges"]]
        self.assertIn("gamer", badge_ids)
        self.assertIn("architect", badge_ids)
        other = self.client.get(f"/api/users/{self.bob.pk}/profile/").json()["profile"]
        self.assertIn("gamer", [badge["id"] for badge in other["badges"]])

    def test_message_payload_has_no_placeholder_leaks(self):
        sent = self.post_json(f"/api/channels/{self.general.pk}/send/", {"content": "ویس بفرست 🎤"})
        payload = sent.json()["message"]
        for key in ("id", "content", "created_at", "sender", "is_mine", "reactions"):
            self.assertIn(key, payload)
