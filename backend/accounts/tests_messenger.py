import json
from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import Conversation, Message, Server, Channel


class MessengerApiTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.alice = User.objects.create_user(username="alice", password="StrongPass123!")
        self.bob = User.objects.create_user(username="bob", password="StrongPass123!")
        self.client.force_login(self.alice)

    def post_json(self, url, payload):
        return self.client.post(url, data=json.dumps(payload), content_type="application/json")

    def test_create_direct_conversation_and_send_persistent_message(self):
        created = self.post_json("/api/conversations/create/", {"kind":"direct","usernames":["bob"]})
        self.assertEqual(created.status_code, 201)
        conversation_id = created.json()["id"]
        sent = self.post_json(f"/api/conversations/{conversation_id}/send/", {"content":"Hello FUSE"})
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(Message.objects.get(conversation_id=conversation_id).content, "Hello FUSE")
        fetched = self.client.get(f"/api/conversations/{conversation_id}/messages/")
        self.assertEqual(fetched.status_code, 200)
        self.assertEqual(fetched.json()["messages"][0]["content"], "Hello FUSE")

    def test_non_member_cannot_read_or_send_conversation_messages(self):
        c = Conversation.objects.create(kind="group", title="Private", created_by=self.alice)
        from .models import ConversationMember
        ConversationMember.objects.create(conversation=c, user=self.alice)
        self.client.force_login(self.bob)
        self.assertEqual(self.client.get(f"/api/conversations/{c.pk}/messages/").status_code, 404)
        self.assertEqual(self.post_json(f"/api/conversations/{c.pk}/send/", {"content":"intrude"}).status_code, 404)

    def test_server_creation_invite_join_and_channel_message(self):
        created = self.post_json("/api/servers/create/", {"name":"NOVA GAMING","description":"A gaming community","image_data":"data:image/png;base64,"+("A"*64)})
        self.assertEqual(created.status_code, 201)
        server = Server.objects.get(pk=created.json()["id"])
        channel = Channel.objects.get(server=server, name="general")
        self.assertEqual(channel.topic, "General")
        self.assertTrue(server.image_data.startswith("data:image/png;base64,"))
        self.client.force_login(self.bob)
        joined = self.post_json("/api/servers/join/", {"invite_code":server.invite_code})
        self.assertEqual(joined.status_code, 200)
        listed = self.client.get("/api/servers/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual([item["id"] for item in listed.json()["servers"]], [server.pk])
        self.assertEqual(listed.json()["servers"][0]["channels"][0]["name"], "general")
        sent = self.post_json(f"/api/channels/{channel.pk}/send/", {"content":"Welcome!"})
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(self.client.get(f"/api/channels/{channel.pk}/messages/").json()["messages"][0]["content"], "Welcome!")

    def test_own_message_can_be_edited_and_deleted_but_not_others(self):
        created = self.post_json("/api/conversations/create/", {"kind":"direct","usernames":["bob"]})
        conversation_id = created.json()["id"]
        sent = self.post_json(f"/api/conversations/{conversation_id}/send/", {"content":"Original"})
        message_id = sent.json()["message"]["id"]
        edited = self.client.patch(f"/api/conversations/{conversation_id}/messages/{message_id}/", data=json.dumps({"content":"Edited"}), content_type="application/json")
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(Message.objects.get(pk=message_id).content, "Edited")
        self.assertEqual(self.client.delete(f"/api/conversations/{conversation_id}/messages/{message_id}/").status_code, 200)
        self.assertFalse(Message.objects.filter(pk=message_id).exists())

    def test_channel_message_can_be_edited_and_deleted_by_author(self):
        created = self.post_json("/api/servers/create/", {"name":"TEST SERVER"})
        server = Server.objects.get(pk=created.json()["id"])
        channel = Channel.objects.get(server=server, name="general")
        sent = self.post_json(f"/api/channels/{channel.pk}/send/", {"content":"First"})
        message_id = sent.json()["message"]["id"]
        edited = self.client.patch(f"/api/channels/{channel.pk}/messages/{message_id}/", data=json.dumps({"content":"Updated"}), content_type="application/json")
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(channel.messages.get(pk=message_id).content, "Updated")
        deleted = self.client.delete(f"/api/channels/{channel.pk}/messages/{message_id}/")
        self.assertEqual(deleted.status_code, 200)
        self.assertFalse(channel.messages.filter(pk=message_id).exists())

    def test_profile_avatar_and_fuse_theme_are_persisted(self):
        avatar = "data:image/png;base64," + ("A" * 64)
        banner = "data:image/webp;base64," + ("B" * 64)
        updated = self.client.patch("/api/profile/", data=json.dumps({"theme":"fuse","avatar_data":avatar,"banner_data":banner,"username":"alice_new"}), content_type="application/json")
        self.assertEqual(updated.status_code, 200)
        profile = self.alice.fuse_settings
        self.assertEqual(profile.theme, "fuse")
        self.assertEqual(profile.avatar_data, avatar)
        self.assertEqual(profile.banner_data, banner)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.username, "alice_new")
        public = self.client.get(f"/api/users/{self.alice.pk}/profile/")
        self.assertEqual(public.status_code, 200)
        self.assertEqual(public.json()["profile"]["avatar_data"], avatar)
        self.assertEqual(public.json()["profile"]["banner_data"], banner)
        created = self.post_json("/api/conversations/create/", {"kind":"direct","usernames":["bob"]})
        sent = self.post_json(f"/api/conversations/{created.json()['id']}/send/", {"content":"Profile avatar check"})
        self.assertEqual(sent.json()["message"]["sender"]["avatar_data"], avatar)

    def test_profile_preferences_are_persisted(self):
        updated = self.client.patch("/api/profile/", data=json.dumps({"display_name":"Alice","theme":"aurora","bio":"Gamer"}), content_type="application/json")
        self.assertEqual(updated.status_code, 200)
        profile = self.alice.fuse_settings
        self.assertEqual(profile.display_name, "Alice")
        self.assertEqual(profile.theme, "aurora")
        self.assertEqual(profile.bio, "Gamer")
