# Fusebot

Fusebot is the official Python SDK for creating bots for FUSE Messenger.

## Install

From the repository root:

    pip install ./fusebot

When published to PyPI, installation will be:

    pip install fusebot

## Create a bot

Sign in to FUSE and create a bot with an authenticated POST request to `/api/bots/create/` using your FUSE session and CSRF token. Send JSON such as `{"name":"My helper bot"}`. The response contains the bot token once; copy it immediately and store it in an environment variable. The token is not included in the bot list response.

Install the bot into a FUSE server that you own with an authenticated POST request to `/api/bots/{bot_id}/install/` and JSON `{"server_id":123}`. The first SDK release supports text channels in installed servers. A dedicated graphical bot-management page is not included yet.

## Quick start

    import os
    from fusebot import FuseBot

    bot = FuseBot(os.environ["FUSE_BOT_TOKEN"])

    @bot.command("start")
    def start(message):
        message.reply("Hello from Fusebot!")

    @bot.on_message
    def on_message(message):
        if message.text.lower() == "hello":
            message.reply("Hi!")

    bot.run_polling()

## Send a message

    bot.send_message(channel_id=123, text="Hello FUSE!")

## Message fields

Each handler receives a FuseMessage with `update_id`, `channel_id`, `chat_id`, `server_id`, `text`, `sender`, and `created_at`. Call `message.reply(text)` to answer in the same channel. The polling cursor is the last update ID successfully returned to the SDK; passing an offset acknowledges and removes older updates for that bot.

## API coverage in 0.1

- `get_me()` — check the bot token and read bot identity.
- `get_updates(offset, limit)` — read new messages from installed servers.
- `send_message(channel_id, text)` — send text to an installed text channel.
- `@bot.command("start")` — register a slash-command handler.
- `@bot.on_message` — register a general message handler.
- `run_polling()` / `stop_polling()` — receive updates continuously.

The initial release intentionally supports text messages in server channels only. Direct-message bots, attachments, interactive buttons, WebSockets, and webhook delivery are not part of this release.

## Run SDK tests

From the repository root:

    python -m unittest discover -s fusebot/tests

Run the backend API tests from the backend environment:

    python backend/manage.py test bots

## Security

Never publish your bot token or commit it to source control. If a token is exposed, regenerate it from the authenticated FUSE account. Bots can only send messages to text channels in servers where they have been installed. Server installation is restricted to the server owner.
