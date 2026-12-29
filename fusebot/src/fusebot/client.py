"""Synchronous Fusebot client for the FUSE Messenger Bot API."""
import base64
import logging
import mimetypes
import os
import threading
from pathlib import Path
from urllib.parse import urljoin

import requests

from .errors import FuseAPIError
from .types import FuseMessage

logger = logging.getLogger("fusebot")


class FuseBot:
    """Create and operate a FUSE bot using its secret API token.

    Example:
        bot = FuseBot("fuse_...")
        @bot.command("start")
        def start(message):
            message.reply("Hello!")
        bot.run_polling()
    """

    def __init__(self, token, base_url="https://fuse-messenger.onrender.com", timeout=20,
                 session=None, user_agent="Fusebot-Python/0.3.0"):
        if not isinstance(token, str) or not token.strip():
            raise ValueError("A bot token is required")
        self.base_url = base_url.rstrip("/") + "/"
        self.timeout = timeout
        self.session = session or requests.Session()
        self.session.headers.update({
            "Authorization": f"Bearer {token.strip()}",
            "User-Agent": user_agent,
            "Accept": "application/json",
        })
        self._message_handler = None
        self._commands = {}
        self._stop_event = threading.Event()
        self._offset = 0

    def close(self):
        """Close the underlying HTTP session."""
        self.session.close()

    def __enter__(self):
        return self

    def __exit__(self, *_exc):
        self.close()

    def _request(self, method, path, *, params=None, json=None):
        url = urljoin(self.base_url, path.lstrip("/"))
        try:
            response = self.session.request(
                method, url, params=params, json=json, timeout=self.timeout
            )
        except requests.RequestException as exc:
            raise FuseAPIError(f"Could not connect to FUSE: {exc}") from exc
        try:
            payload = response.json()
        except ValueError as exc:
            raise FuseAPIError(
                "FUSE returned a non-JSON response", response.status_code
            ) from exc
        if not response.ok or payload.get("ok") is False:
            raise FuseAPIError(
                payload.get("error", "FUSE API request failed"),
                response.status_code,
                payload,
            )
        return payload.get("result", payload)

    def get_me(self):
        """Return this bot's identity."""
        return self._request("GET", "/api/bot/getMe/")

    def get_servers(self):
        """List servers where this bot is installed."""
        return self._request("GET", "/api/bot/getServers/")

    def get_channels(self, server_id):
        """List text channels in an installed server."""
        return self._request("GET", "/api/bot/getChannels/",
                             params={"server_id": int(server_id)})

    def get_messages(self, channel_id, before=None, limit=30):
        """Fetch recent channel messages, optionally before a message ID."""
        params = {"channel_id": int(channel_id), "limit": max(1, min(int(limit), 60))}
        if before is not None:
            params["before"] = int(before)
        return self._request("GET", "/api/bot/getMessages/", params=params)

    def get_dm_conversations(self):
        """List direct conversations that include this bot."""
        return self._request("GET", "/api/bot/getDMs/")

    def get_dm_messages(self, conversation_id, before=None, limit=30):
        """Fetch recent messages from a direct conversation."""
        params = {"limit": max(1, min(int(limit), 60))}
        if before is not None:
            params["before"] = int(before)
        return self._request(
            "GET", f"/api/bot/getDMMessages/{int(conversation_id)}/", params=params
        )

    def send_dm(self, user_id=None, text="", *, username=None, conversation_id=None,
                reply_to=None, attachment=None, extra=None):
        """Send a private message by user ID, username, or existing conversation ID."""
        targets = sum(value is not None for value in (user_id, conversation_id)) + bool(username)
        if targets != 1:
            raise ValueError("Provide exactly one of user_id, username, or conversation_id")
        data = {"text": str(text)}
        if user_id is not None:
            data["user_id"] = int(user_id)
        if username:
            data["username"] = str(username).strip()
        if conversation_id is not None:
            data["conversation_id"] = int(conversation_id)
        if reply_to is not None:
            data["reply_to"] = int(reply_to)
        if attachment is not None:
            data["attachment"] = attachment
        if extra is not None:
            data["extra"] = extra
        return self._request("POST", "/api/bot/sendDM/", json=data)

    def send_conversation_message(self, conversation_id, text="", **kwargs):
        """Send a message to an existing direct conversation."""
        return self.send_dm(conversation_id=conversation_id, text=text, **kwargs)

    def edit_dm_message(self, conversation_id, message_id, text):
        """Edit a message authored by this bot in a direct conversation."""
        return self._request(
            "PATCH",
            f"/api/bot/dms/{int(conversation_id)}/messages/{int(message_id)}/",
            json={"text": str(text)},
        )

    def delete_dm_message(self, conversation_id, message_id):
        """Delete a message authored by this bot in a direct conversation."""
        return self._request(
            "DELETE",
            f"/api/bot/dms/{int(conversation_id)}/messages/{int(message_id)}/",
        )

    def react_dm(self, conversation_id, message_id, emoji):
        """Toggle this bot's reaction on a direct message."""
        return self._request(
            "POST",
            f"/api/bot/dms/{int(conversation_id)}/messages/{int(message_id)}/react/",
            json={"emoji": str(emoji)},
        )

    def get_updates(self, offset=None, limit=50):
        """Fetch updates. Passing the next offset acknowledges older updates."""
        params = {"limit": max(1, min(int(limit), 100))}
        if offset is not None:
            params["offset"] = max(0, int(offset))
        return self._request("GET", "/api/bot/getUpdates/", params=params)

    def send_message(self, channel_id, text="", *, reply_to=None, attachment=None, extra=None):
        """Send text, an attachment, or a supported rich-content message."""
        data = {"channel_id": int(channel_id), "text": str(text)}
        if reply_to is not None:
            data["reply_to"] = int(reply_to)
        if attachment is not None:
            data["attachment"] = attachment
        if extra is not None:
            data["extra"] = extra
        return self._request("POST", "/api/bot/sendMessage/", json=data)

    def send_photo(self, channel_id, file_path, caption="", *, reply_to=None):
        """Send a PNG, JPEG, WEBP, or GIF image from a local file."""
        return self.send_message(
            channel_id, caption, reply_to=reply_to,
            attachment=self._file_attachment(file_path, "image"),
        )

    def send_audio(self, channel_id, file_path, caption="", *, reply_to=None):
        """Send an audio attachment supported by FUSE."""
        return self.send_message(
            channel_id, caption, reply_to=reply_to,
            attachment=self._file_attachment(file_path, "audio"),
        )

    def send_file(self, channel_id, file_path, caption="", *, reply_to=None):
        """Send a supported document or generic file attachment."""
        return self.send_message(
            channel_id, caption, reply_to=reply_to,
            attachment=self._file_attachment(file_path, "file"),
        )

    @staticmethod
    def _file_attachment(file_path, kind):
        path = Path(file_path)
        if not path.is_file():
            raise FileNotFoundError(str(path))
        mime, _ = mimetypes.guess_type(path.name)
        if kind == "image" and mime not in ("image/png", "image/jpeg", "image/webp", "image/gif"):
            raise ValueError("Image must be PNG, JPEG, WEBP, or GIF")
        if kind == "audio" and mime not in (
            "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav"
        ):
            raise ValueError("Unsupported audio format")
        if not mime:
            mime = "application/octet-stream"
        encoded = base64.b64encode(path.read_bytes()).decode("ascii")
        return {"kind": kind, "name": path.name, "data": f"data:{mime};base64,{encoded}"}

    def edit_message(self, channel_id, message_id, text):
        """Edit a message authored by this bot."""
        return self._request(
            "PATCH", f"/api/bot/channels/{int(channel_id)}/messages/{int(message_id)}/",
            json={"text": str(text)},
        )

    def delete_message(self, channel_id, message_id):
        """Delete a message authored by this bot."""
        return self._request(
            "DELETE", f"/api/bot/channels/{int(channel_id)}/messages/{int(message_id)}/"
        )

    def react(self, channel_id, message_id, emoji):
        """Toggle this bot's reaction on a channel message."""
        return self._request(
            "POST", f"/api/bot/channels/{int(channel_id)}/messages/{int(message_id)}/react/",
            json={"emoji": str(emoji)},
        )

    def vote(self, channel_id, message_id, choice):
        """Vote in a poll, or join/leave a raffle when choice is omitted."""
        data = {} if choice is None else {"choice": int(choice)}
        return self._request(
            "POST", f"/api/bot/channels/{int(channel_id)}/messages/{int(message_id)}/vote/",
            json=data,
        )

    def create_poll(self, channel_id, question, options):
        """Post a FUSE poll."""
        return self.send_message(
            channel_id, extra={"type": "poll", "question": question, "options": list(options)}
        )

    def create_raffle(self, channel_id, prize, winners_count=1):
        """Post a FUSE raffle."""
        return self.send_message(
            channel_id,
            extra={"type": "raffle", "prize": prize, "winners_count": winners_count},
        )

    def draw_raffle(self, channel_id, message_id):
        """Draw winners for a raffle created by this bot."""
        return self._request(
            "POST", f"/api/bot/channels/{int(channel_id)}/messages/{int(message_id)}/draw/",
            json={},
        )

    def create_location(self, channel_id, latitude, longitude, label=""):
        """Post a location card."""
        return self.send_message(
            channel_id,
            extra={"type": "location", "lat": latitude, "lng": longitude, "label": label},
        )

    def create_music_card(self, channel_id, title, artist="", audio_path=None):
        """Post a music card, optionally with an audio attachment."""
        if not audio_path:
            raise ValueError("A music card requires an audio_path")
        attachment = self._file_attachment(audio_path, "audio")
        return self.send_message(
            channel_id, attachment=attachment,
            extra={"type": "music", "title": title, "artist": artist},
        )

    def on_message(self, handler):
        """Register a callback for every incoming message."""
        self._message_handler = handler
        return handler

    def command(self, name):
        """Register a slash command: @bot.command('start')."""
        command_name = str(name).strip().lstrip("/").split("@", 1)[0].lower()
        if not command_name or any(ch.isspace() for ch in command_name):
            raise ValueError("Command name must be a non-empty single word")

        def decorator(handler):
            self._commands[command_name] = handler
            return handler
        return decorator

    def on_command(self, name):
        """Alias for command()."""
        return self.command(name)

    def _dispatch(self, update):
        if update.get("type") != "message":
            return
        raw = update.get("message") or {}
        message = FuseMessage(
            bot=self,
            update_id=int(update.get("update_id", 0)),
            id=int(raw.get("id", 0)),
            channel_id=int(raw.get("channel_id", 0)),
            server_id=int(raw.get("server_id", 0)),
            conversation_id=int(raw.get("conversation_id", 0)),
            text=str(raw.get("text", "")),
            sender=raw.get("sender") or {},
            created_at=str(raw.get("created_at", "")),
            attachment=raw.get("attachment"),
            extra=raw.get("extra"),
            reply_to=raw.get("reply_to"),
        )
        first = message.text.strip().split(maxsplit=1)[0] if message.text.strip() else ""
        if first.startswith("/"):
            command_name = first[1:].split("@", 1)[0].lower()
            handler = self._commands.get(command_name)
            if handler:
                handler(message)
                return
        if self._message_handler:
            self._message_handler(message)

    def run_polling(self, interval=1.0, limit=50, *, raise_errors=False):
        """Continuously receive updates until stop_polling() is called."""
        self._stop_event.clear()
        while not self._stop_event.is_set():
            try:
                updates = self.get_updates(offset=self._offset, limit=limit)
                handler_failed = False
                for update in updates:
                    update_id = int(update.get("update_id", 0))
                    try:
                        self._dispatch(update)
                    except Exception:
                        logger.exception("Fusebot message handler failed")
                        if raise_errors:
                            raise
                        handler_failed = True
                        break
                    self._offset = max(self._offset, update_id)
                if handler_failed:
                    self._stop_event.wait(max(0.5, float(interval)))
            except FuseAPIError:
                logger.exception("Fusebot polling request failed")
                if raise_errors:
                    raise
                self._stop_event.wait(max(1.0, float(interval)))
                continue
            if not updates:
                self._stop_event.wait(max(0.1, float(interval)))

    def stop_polling(self):
        """Ask the polling loop to stop after the current request."""
        self._stop_event.set()
