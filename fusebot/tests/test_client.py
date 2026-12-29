import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from fusebot import FuseBot, FuseMessage


class FuseBotClientTests(unittest.TestCase):
    def setUp(self):
        self.bot = FuseBot("fuse_test_token", base_url="https://example.test")

    def tearDown(self):
        self.bot.session.close()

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
            "channel_id": 4, "server_id": 2, "text": "/start", "sender": {"username": "tester"}
        }})
        self.assertEqual(received, ["/start"])

    def test_message_reply_targets_same_channel(self):
        self.bot.send_message = Mock(return_value={"message_id": 9})
        message = FuseMessage(self.bot, 1, 44, 2, "hello", {}, "")
        message.reply("reply")
        self.bot.send_message.assert_called_once_with(44, "reply")


if __name__ == "__main__":
    unittest.main()
