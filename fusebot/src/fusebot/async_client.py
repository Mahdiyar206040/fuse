"""Asyncio interface for Fusebot."""
import asyncio
import inspect
import logging

from .client import FuseBot
from .errors import FuseAPIError
from .types import FuseMessage

logger = logging.getLogger("fusebot")


class AsyncFuseBot:
    """Async wrapper around FuseBot, suitable for asyncio applications."""

    def __init__(self, token, **kwargs):
        self._client = FuseBot(token, **kwargs)
        self._commands = {}
        self._message_handler = None
        self._stopping = False
        self._offset = 0

    async def _call(self, method, *args, **kwargs):
        return await asyncio.to_thread(getattr(self._client, method), *args, **kwargs)

    async def close(self):
        await asyncio.to_thread(self._client.close)

    async def get_me(self):
        return await self._call("get_me")

    async def get_servers(self):
        return await self._call("get_servers")

    async def get_channels(self, server_id):
        return await self._call("get_channels", server_id)

    async def get_messages(self, channel_id, before=None, limit=30):
        return await self._call("get_messages", channel_id, before, limit)

    async def get_updates(self, offset=None, limit=50):
        return await self._call("get_updates", offset, limit)

    async def get_dm_conversations(self):
        return await self._call("get_dm_conversations")

    async def get_dm_messages(self, conversation_id, before=None, limit=30):
        return await self._call("get_dm_messages", conversation_id, before, limit)

    async def send_dm(self, user_id=None, text="", **kwargs):
        return await self._call("send_dm", user_id, text, **kwargs)

    async def send_conversation_message(self, conversation_id, text="", **kwargs):
        return await self._call("send_conversation_message", conversation_id, text, **kwargs)

    async def edit_dm_message(self, conversation_id, message_id, text):
        return await self._call("edit_dm_message", conversation_id, message_id, text)

    async def delete_dm_message(self, conversation_id, message_id):
        return await self._call("delete_dm_message", conversation_id, message_id)

    async def react_dm(self, conversation_id, message_id, emoji):
        return await self._call("react_dm", conversation_id, message_id, emoji)


    async def send_message(self, channel_id, text="", **kwargs):
        return await self._call("send_message", channel_id, text, **kwargs)

    async def send_photo(self, channel_id, file_path, caption="", **kwargs):
        return await self._call("send_photo", channel_id, file_path, caption, **kwargs)

    async def send_audio(self, channel_id, file_path, caption="", **kwargs):
        return await self._call("send_audio", channel_id, file_path, caption, **kwargs)

    async def send_file(self, channel_id, file_path, caption="", **kwargs):
        return await self._call("send_file", channel_id, file_path, caption, **kwargs)

    async def edit_message(self, channel_id, message_id, text):
        return await self._call("edit_message", channel_id, message_id, text)

    async def delete_message(self, channel_id, message_id):
        return await self._call("delete_message", channel_id, message_id)

    async def react(self, channel_id, message_id, emoji):
        return await self._call("react", channel_id, message_id, emoji)

    async def vote(self, channel_id, message_id, choice):
        return await self._call("vote", channel_id, message_id, choice)

    async def create_poll(self, channel_id, question, options):
        return await self._call("create_poll", channel_id, question, options)

    async def create_raffle(self, channel_id, prize, winners_count=1):
        return await self._call("create_raffle", channel_id, prize, winners_count)

    async def draw_raffle(self, channel_id, message_id):
        return await self._call("draw_raffle", channel_id, message_id)

    async def create_location(self, channel_id, latitude, longitude, label=""):
        return await self._call("create_location", channel_id, latitude, longitude, label)

    async def create_music_card(self, channel_id, title, artist="", audio_path=None):
        return await self._call("create_music_card", channel_id, title, artist, audio_path)

    def on_message(self, handler):
        self._message_handler = handler
        return handler

    def command(self, name):
        command_name = str(name).strip().lstrip("/").split("@", 1)[0].lower()
        if not command_name or any(ch.isspace() for ch in command_name):
            raise ValueError("Command name must be a non-empty single word")

        def decorator(handler):
            self._commands[command_name] = handler
            return handler
        return decorator

    on_command = command

    async def _dispatch(self, update):
        if update.get("type") != "message":
            return
        raw = update.get("message") or {}
        message = FuseMessage(
            bot=self, update_id=int(update.get("update_id", 0)),
            id=int(raw.get("id", 0)), channel_id=int(raw.get("channel_id", 0)),
            server_id=int(raw.get("server_id", 0)),
            conversation_id=int(raw.get("conversation_id", 0)),
            text=str(raw.get("text", "")),
            sender=raw.get("sender") or {}, created_at=str(raw.get("created_at", "")),
            attachment=raw.get("attachment"), extra=raw.get("extra"),
            reply_to=raw.get("reply_to"),
        )
        first = message.text.strip().split(maxsplit=1)[0] if message.text.strip() else ""
        handler = None
        if first.startswith("/"):
            handler = self._commands.get(first[1:].split("@", 1)[0].lower())
        handler = handler or self._message_handler
        if handler:
            result = handler(message)
            if inspect.isawaitable(result):
                await result

    async def run_polling(self, interval=1.0, limit=50, *, raise_errors=False):
        self._stopping = False
        while not self._stopping:
            try:
                updates = await self.get_updates(offset=self._offset, limit=limit)
                handler_failed = False
                for update in updates:
                    update_id = int(update.get("update_id", 0))
                    try:
                        await self._dispatch(update)
                    except Exception:
                        logger.exception("Async Fusebot handler failed")
                        if raise_errors:
                            raise
                        handler_failed = True
                        break
                    self._offset = max(self._offset, update_id)
                if handler_failed:
                    await asyncio.sleep(max(0.5, float(interval)))
            except FuseAPIError:
                logger.exception("Async Fusebot polling failed")
                if raise_errors:
                    raise
                await asyncio.sleep(max(1.0, float(interval)))
                continue
            if not updates:
                await asyncio.sleep(max(0.1, float(interval)))

    def stop_polling(self):
        self._stopping = True
