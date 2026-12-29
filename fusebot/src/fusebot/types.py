"""Typed message objects exposed to Fusebot handlers."""
from dataclasses import dataclass, field


@dataclass(frozen=True)
class FuseMessage:
    bot: object = field(repr=False, compare=False)
    update_id: int = 0
    id: int = 0
    channel_id: int = 0
    server_id: int = 0
    text: str = ""
    sender: dict = field(default_factory=dict)
    created_at: str = ""
    attachment: dict | None = None
    extra: dict | None = None
    reply_to: dict | None = None

    @property
    def chat_id(self):
        """Alias for channel_id."""
        return self.channel_id

    @property
    def author(self):
        """Alias for sender."""
        return self.sender

    def reply(self, text="", *, attachment=None, extra=None):
        """Reply in the same channel, quoting this message."""
        return self.bot.send_message(
            self.channel_id, text, reply_to=self.id or None,
            attachment=attachment, extra=extra,
        )

    def react(self, emoji):
        """React to this message as the bot."""
        return self.bot.react(self.channel_id, self.id, emoji)

    def edit(self, text):
        """Edit this message if it was authored by this bot."""
        return self.bot.edit_message(self.channel_id, self.id, text)

    def delete(self):
        """Delete this message if it was authored by this bot."""
        return self.bot.delete_message(self.channel_id, self.id)
