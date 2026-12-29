# Fusebot

Fusebot is the official Python SDK for building bots for FUSE Messenger. It provides synchronous and asyncio clients, command handlers, polling, rich messages, attachments, reactions, and poll/raffle interactions.

## Requirements

- Python 3.10+
- A FUSE account
- A bot created in FUSE and installed in a server you own

## Install

Install from this repository:

```bash
pip install ./fusebot
```

The package metadata is ready for publication to PyPI. After publication, the install command will be:

```bash
pip install fusebot
```

## Create and install a bot

1. Sign in to FUSE.
2. Create a bot with an authenticated `POST /api/bots/create/` request. Send JSON: `{"name":"My helper bot"}`.
3. Save the returned token immediately. It is only returned at creation or regeneration.
4. Install the bot in a server you own using `POST /api/bots/{bot_id}/install/` and JSON: `{"server_id":123}`.
5. Store the token in an environment variable. Never commit it to source control.

Bot management endpoints use your normal FUSE session and CSRF protection. Bot runtime endpoints use the bot token as a Bearer token.

## Quick start (synchronous)

```python
import os
from fusebot import FuseBot

bot = FuseBot(os.environ["FUSE_BOT_TOKEN"])

@bot.command("start")
def start(message):
    message.reply("Hello! I am running on FUSE.")

@bot.command("help")
def help_command(message):
    message.reply("Available commands: /start, /help")

@bot.on_message
def on_message(message):
    if message.text.lower() == "hello":
        message.reply("Hi!")

bot.run_polling()
```

## Asyncio

```python
import asyncio
import os
from fusebot import AsyncFuseBot

async def main():
    bot = AsyncFuseBot(os.environ["FUSE_BOT_TOKEN"])

    @bot.command("start")
    async def start(message):
        await message.reply("Hello from async Fusebot!")

    await bot.run_polling()

asyncio.run(main())
```

## Direct messages

Bots can open a direct conversation with a user who allows direct messages, or continue an existing direct conversation. Incoming messages from a direct conversation are delivered through the same polling stream as server-channel updates.

Send a DM by username or user ID:

```python
bot.send_dm(username="alice", text="Hello in private!")
# or
bot.send_dm(user_id=42, text="Hello in private!")
```

List conversations and read their messages:

```python
for conversation in bot.get_dm_conversations():
    print(conversation["id"], conversation["user"]["username"])

messages = bot.get_dm_messages(conversation_id=123)
```

Reply to an incoming DM in a handler:

```python
@bot.on_message
def on_message(message):
    if message.conversation_id:
        message.reply("Thanks for your private message!")
```

The same `FuseMessage` helpers support DM reactions, edits, and deletions. Use `send_conversation_message(conversation_id, ...)` to continue a conversation. The async client exposes matching awaitable methods.

A bot can start a DM only when the recipient's `allow_direct_messages` setting is enabled. Users can disable incoming DMs in their FUSE profile settings. A bot can only read conversations in which its bot account is a member.

## Client methods

### Identity and discovery

- `get_me()` — validate the token and get bot identity.
- `get_servers()` — list servers where the bot is installed.
- `get_channels(server_id)` — list text channels in an installed server.
- `get_messages(channel_id, before=None, limit=30)` — read recent messages.

### Messaging

- `send_message(channel_id, text, reply_to=None, attachment=None, extra=None)`
- `send_photo(channel_id, file_path, caption="")`
- `send_audio(channel_id, file_path, caption="")`
- `send_file(channel_id, file_path, caption="")`
- `edit_message(channel_id, message_id, text)`
- `delete_message(channel_id, message_id)`
- `react(channel_id, message_id, emoji)`
- `vote(channel_id, message_id, choice)`

A bot can edit or delete only messages it authored. Reactions and votes use the bot's own FUSE identity.

### Rich messages

```python
bot.create_poll(123, "Choose a feature", ["Themes", "Stickers", "Voice"])
raffle = bot.create_raffle(123, "FUSE premium", winners_count=1)
bot.draw_raffle(123, raffle["message_id"])
bot.create_location(123, 50.1109, 8.6821, "Frankfurt")
bot.create_music_card(123, "Track title", "Artist", audio_path="track.mp3")
```

Music cards require an audio attachment. Attachments are encoded as data URLs and are subject to FUSE's server-side size and MIME-type validation.

### Message handlers

```python
@bot.on_message
def every_message(message):
    print(message.sender, message.text)

@bot.command("ping")
def ping(message):
    message.reply("Pong!")
```

Each `FuseMessage` exposes:

- `id`, `update_id`, `channel_id`, `chat_id`, `server_id`
- `text`, `sender`, `created_at`
- `attachment`, `extra`, `reply_to`
- `reply(text)`, `react(emoji)`, `edit(text)`, `delete()`

The `edit()` and `delete()` helpers work only for messages authored by the bot.

## Polling and update acknowledgement

`run_polling()` continuously calls `get_updates()`. The SDK advances its update offset after dispatching each update. Calling `get_updates(offset=N)` acknowledges and removes that bot's updates up to N. If you call the low-level method yourself, persist the last processed update ID and pass it as the next offset.

Use `stop_polling()` to stop the synchronous polling loop. The async client exposes the same method set and an awaitable `run_polling()`.

## Error handling

API and connection failures raise `FuseAPIError`. It exposes:

- `message` — human-readable error
- `status_code` — HTTP status, when available
- `payload` — response JSON, when available

```python
from fusebot import FuseBot, FuseAPIError

bot = FuseBot("YOUR_TOKEN")
try:
    print(bot.get_me())
except FuseAPIError as error:
    print(error.status_code, error)
```

## Current API scope

This release supports text channels in servers where the bot is installed:

- Bot identity, server and channel discovery
- Direct-message conversations, reading, sending, replies, reactions and message management
- Polling message updates
- Text, image, audio and file attachments
- Replies, message edits and deletions
- Reactions
- Polls, raffles, location cards and music cards

Webhook delivery, interactive buttons, stage voice/video controls, and moderation or server-administration actions are not exposed through the bot API yet.

## Security

- Treat the bot token like a password.
- Use environment variables or a secret manager.
- Regenerate the token immediately if it is exposed.
- Only install bots in servers you own.
- Do not give the bot more server permissions than it needs.

## Tests

From the repository root:

```bash
python -m unittest discover -s fusebot/tests
python backend/manage.py test bots
```
