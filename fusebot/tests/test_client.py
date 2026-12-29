import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fusebot import AsyncFuseBot, FuseBot, FuseMessage


class FuseBotClientTests(unittest.TestCase):
    def setUp(self):
        self.bot = FuseBot("fuse_test_token", base_url="https://example.test")

    def tearDown(self):
        self.bot.close()

    def test_send_message_uses_bot_api(self):
        response = Mock()
        response.ok = True
        response.json.return_value = {"ok": True, "result": {"message_id": 7}}
        self.bot.session.request = Mock(return_value=response)
        result = self.bot.send_message(12, "hello")
        self.assertEqual(result["message_id"], 7)
        args, kwargs = self.bot.session.request.call_args
        self.assertEqual(args, ("POST", "https://example.test/api/bot/sendMessage/"))
        self.assertEqual(kwargs["json"], {"channel_id": 12, "text": "hello"})

    def test_dispatches_registered_command(self):
        received = []
        self.bot.command("start")(lambda message: received.append(message.text))
        self.bot._dispatch({"update_id": 1, "type": "message", "message": {
            "id": 8, "channel_id": 4, "server_id": 2, "text": "/start",
            "sender": {"username": "tester"}
        }})
        self.assertEqual(received, ["/start"])

    def test_message_reply_targets_same_channel_and_message(self):
        self.bot.send_message = Mock(return_value={"message_id": 9})
        message = FuseMessage(
            bot=self.bot, update_id=1, id=44, channel_id=12, server_id=2, text="hello"
        )
        message.reply("reply")
        self.bot.send_message.assert_called_once_with(
            12, "reply", reply_to=44, attachment=None, extra=None
        )

    def test_edit_and_delete_use_message_routes(self):
        self.bot._request = Mock(return_value={"ok": True})
        self.bot.edit_message(12, 44, "updated")
        self.bot._request.assert_called_with(
            "PATCH", "/api/bot/channels/12/messages/44/", json={"text": "updated"}
        )
        self.bot.delete_message(12, 44)
        self.bot._request.assert_called_with(
            "DELETE", "/api/bot/channels/12/messages/44/"
        )

    def test_async_client_exposes_async_api(self):
        async_bot = AsyncFuseBot("fuse_test_token", base_url="https://example.test")
        self.assertTrue(hasattr(async_bot, "run_polling"))
        self.assertTrue(hasattr(async_bot, "send_message"))
        async_bot._client.close()



    def test_send_dm_uses_private_message_endpoint(self):
        self.bot._request = Mock(return_value={"conversation_id": 14})
        result = self.bot.send_dm(username="tester", text="private hello")
        self.assertEqual(result["conversation_id"], 14)
        self.bot._request.assert_called_once_with(
            "POST", "/api/bot/sendDM/", json={"text": "private hello", "username": "tester"}
        )

    def test_dm_message_reply_targets_conversation(self):
        self.bot.send_conversation_message = Mock(return_value={"ok": True})
        message = FuseMessage(
            bot=self.bot, update_id=3, id=22, conversation_id=14, text="hello"
        )
        message.reply("reply")
        self.bot.send_conversation_message.assert_called_once_with(
            14, "reply", reply_to=22, attachment=None, extra=None
        )

    def test_dispatch_preserves_dm_conversation_id(self):
        received = []
        self.bot.on_message(lambda message: received.append(message))
        self.bot._dispatch({"update_id": 9, "type": "message", "message": {
            "id": 22, "conversation_id": 14, "channel_id": 0,
            "server_id": 0, "text": "private hello",
            "sender": {"username": "tester"},
        }})
        self.assertEqual(received[0].conversation_id, 14)
        self.assertEqual(received[0].chat_id, 14)
        self.assertTrue(received[0].is_dm)

    def test_async_client_exposes_dm_methods(self):
        async_bot = AsyncFuseBot("fuse_test_token", base_url="https://example.test")
        self.assertTrue(hasattr(async_bot, "send_dm"))
        self.assertTrue(hasattr(async_bot, "get_dm_conversations"))
        self.assertTrue(hasattr(async_bot, "get_dm_messages"))
        async_bot._client.close()


if __name__ == "__main__":
    unittest.main()
