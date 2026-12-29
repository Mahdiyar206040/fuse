import logging
import threading
import time

import requests

from .errors import FuseAPIError
from .types import FuseMessage


logger = logging.getLogger("fusebot")


class FuseBot:
    """Small synchronous client for the FUSE Messenger Bot API."""

    def __init__(self, token, base_url="https://fuse-messenger.onrender.com", timeout=15):
        if not token or not isinstance(token, str):
            raise ValueError("A bot token is required")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({"Authorization": f"Bearer {token}", "User-Agent": "Fusebot-Python/0.1.0"})
        self._message_handler = None
        self._commands = {}
        self._stop_event = threading.Event()
        self._offset = 0

    def _request(self, method, path, **kwargs):
        try:
            response = self.session.request(method, self.base_url + path, timeout=self.timeout, **kwargs)
        except requests.RequestException as exc:
            raise FuseAPIError(f"Could not connect to FUSE: {exc}") from exc
        try:
            payload = response.json()
        except ValueError as exc:
            raise FuseAPIError("FUSE returned an invalid response", response.status_code) from exc
        if not response.ok or payload.get("ok") is False:
            raise FuseAPIError(payload.get("error", "FUSE API request failed"), response.status_code, payload)
        return payload.get("result", payload)

    def get_me(self):
        return self._request("GET", "/api/bot/getMe/")

    def get_updates(self, offset=None, limit=50):
        params = {"limit": max(1, min(int(limit), 100))}
        if offset is not None:
            params["offset"] = int(offset)
        return self._request("GET", "/api/bot/getUpdates/", params=params)

    def send_message(self, channel_id, text):
        return self._request("POST", "/api/bot/sendMessage/", json={"channel_id": int(channel_id), "text": str(text)})

    def on_message(self, handler):
        """Register a handler called with each incoming FuseMessage."""
        self._message_handler = handler
        return handler

    def command(self, name):
        """Register a slash command, for example @bot.command('start')."""
        command_name = str(name).strip().lstrip("/").lower()
        if not command_name:
            raise ValueError("Command name cannot be empty")

        def decorator(handler):
            self._commands[command_name] = handler
            return handler
        return decorator

    def _dispatch(self, update):
        if update.get("type") != "message":
            return
        raw = update.get("message") or {}
        message = FuseMessage(
            bot=self,
            update_id=int(update.get("update_id", 0)),
            channel_id=int(raw.get("channel_id", 0)),
            server_id=int(raw.get("server_id", 0)),
            text=str(raw.get("text", "")),
            sender=raw.get("sender") or {},
            created_at=str(raw.get("created_at", "")),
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

    def run_polling(self, interval=1.0, limit=50):
        """Poll for new channel messages until stop_polling() is called."""
        self._stop_event.clear()
        while not self._stop_event.is_set():
            try:
                updates = self.get_updates(offset=self._offset, limit=limit)
                for update in updates:
                    update_id = int(update.get("update_id", 0))
                    try:
                        self._dispatch(update)
                    except Exception:
                        logger.exception("Fusebot message handler failed")
                    self._offset = max(self._offset, update_id + 1)
            except FuseAPIError:
                logger.exception("Fusebot polling request failed")
                self._stop_event.wait(max(1.0, float(interval)))
                continue
            if not updates:
                self._stop_event.wait(max(0.1, float(interval)))

    def stop_polling(self):
        self._stop_event.set()
