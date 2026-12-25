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
        created = self.post_json("/api/servers/create/", {"name":"NOVA GAMING","description":"A gaming community"})
        self.assertEqual(created.status_code, 201)
        server = Server.objects.get(pk=created.json()["id"])
        channel = Channel.objects.get(server=server, name="general")
        self.client.force_login(self.bob)
        joined = self.post_json("/api/servers/join/", {"invite_code":server.invite_code})
        self.assertEqual(joined.status_code, 200)
        sent = self.post_json(f"/api/channels/{channel.pk}/send/", {"content":"Welcome!"})
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(self.client.get(f"/api/channels/{channel.pk}/messages/").json()["messages"][0]["content"], "Welcome!")

    def test_profile_preferences_are_persisted(self):
        updated = self.client.patch("/api/profile/", data=json.dumps({"display_name":"Alice","theme":"aurora","bio":"Gamer"}), content_type="application/json")
        self.assertEqual(updated.status_code, 200)
        profile = self.alice.fuse_settings
        self.assertEqual(profile.display_name, "Alice")
        self.assertEqual(profile.theme, "aurora")
        self.assertEqual(profile.bio, "Gamer")
