import json

from django.contrib.auth import get_user_model
from django.test import TestCase, Client

from accounts.models import Channel, ChannelMessage, Server, ServerMember
from .models import Bot, BotUpdate


class FuseBotAPITests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(username="server-owner", password="test-password")
        self.server = Server.objects.create(name="Test server", owner=self.owner, invite_code="test-invite-code")
        ServerMember.objects.create(server=self.server, user=self.owner, role="owner")
        self.channel = Channel.objects.create(server=self.server, name="general")
        self.client = Client()
        self.client.force_login(self.owner)

    def create_bot(self, name):
        response = self.client.post("/api/bots/create/", data=json.dumps({"name": name}), content_type="application/json")
        self.assertEqual(response.status_code, 201)
        payload = response.json()
        bot = Bot.objects.get(pk=payload["bot"]["id"])
        self.assertNotEqual(bot.token_hash, payload["token"])
        return bot, payload["token"]

    def install_bot(self, bot):
        response = self.client.post(
            f"/api/bots/{bot.pk}/install/",
            data=json.dumps({"server_id": self.server.pk}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)

    def test_bot_can_send_to_installed_text_channel(self):
        bot, token = self.create_bot("Test bot")
        self.install_bot(bot)
        response = self.client.post(
            "/api/bot/sendMessage/",
            data=json.dumps({"channel_id": self.channel.pk, "text": "Hello from a bot"}),
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {token}",
        )
        self.assertEqual(response.status_code, 201)
        message = ChannelMessage.objects.get(pk=response.json()["result"]["message_id"])
        self.assertEqual(message.sender_id, bot.bot_user_id)

    def test_other_installed_bots_receive_message_updates(self):
        sender_bot, sender_token = self.create_bot("Sender bot")
        receiver_bot, receiver_token = self.create_bot("Receiver bot")
        self.install_bot(sender_bot)
        self.install_bot(receiver_bot)
        sent = self.client.post(
            "/api/bot/sendMessage/",
            data=json.dumps({"channel_id": self.channel.pk, "text": "A bot message"}),
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {sender_token}",
        )
        self.assertEqual(sent.status_code, 201)
        receiver = Client().get("/api/bot/getUpdates/", HTTP_AUTHORIZATION=f"Bearer {receiver_token}")
        sender = Client().get("/api/bot/getUpdates/", HTTP_AUTHORIZATION=f"Bearer {sender_token}")
        self.assertEqual(receiver.status_code, 200)
        self.assertEqual(len(receiver.json()["result"]), 1)
        self.assertEqual(receiver.json()["result"][0]["message"]["text"], "A bot message")
        self.assertEqual(sender.json()["result"], [])

    def test_bot_cannot_send_to_uninstalled_server(self):
        bot, token = self.create_bot("Uninstalled bot")
        response = Client().post(
            "/api/bot/sendMessage/",
            data=json.dumps({"channel_id": self.channel.pk, "text": "Not allowed"}),
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {token}",
        )
        self.assertEqual(response.status_code, 403)
