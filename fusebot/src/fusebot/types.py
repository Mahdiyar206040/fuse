from dataclasses import dataclass


@dataclass(frozen=True)
class FuseMessage:
    bot: object
    update_id: int
    channel_id: int
    server_id: int
    text: str
    sender: dict
    created_at: str

    @property
    def chat_id(self):
        """Alias for channel_id for developers familiar with chat SDKs."""
        return self.channel_id

    def reply(self, text):
        return self.bot.send_message(self.channel_id, text)
