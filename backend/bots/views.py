import hashlib
import json
import secrets

from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from accounts.models import Channel, ChannelMessage, Server, ServerMember, UserSettings
from accounts.views import _member_can_send_channel
from .models import Bot, BotInstallation, BotUpdate


def _body(request):
    try:
        value = json.loads(request.body or "{}")
        return value if isinstance(value, dict) else None
    except (TypeError, ValueError):
        return None


def _error(message, status=400):
    return JsonResponse({"ok": False, "error": message}, status=status)


def _new_token():
    return "fuse_" + secrets.token_urlsafe(32)


def _token_hash(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _authenticated_bot(request):
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None
    digest = _token_hash(token.strip())
    return Bot.objects.select_related("bot_user").filter(token_hash=digest, is_active=True).first()


@login_required(login_url="/")
@require_GET
def bot_list(request):
    bots = Bot.objects.filter(owner=request.user).prefetch_related("installations").order_by("-created_at")
    return JsonResponse({"bots": [{
        "id": bot.pk,
        "name": bot.name,
        "username": bot.bot_user.get_username(),
        "active": bot.is_active,
        "servers": [item.server_id for item in bot.installations.all()],
        "created_at": bot.created_at.isoformat(),
    } for bot in bots]})


@login_required(login_url="/")
@require_POST
def bot_create(request):
    data = _body(request)
    if data is None:
        return _error("invalid_request")
    name = str(data.get("name", "")).strip()
    if not name or len(name) > 40:
        return _error("invalid_bot_name")
    token = _new_token()
    User = get_user_model()
    with transaction.atomic():
        bot_user = User.objects.create_user(username="fusebot_" + secrets.token_hex(8))
        bot_user.set_unusable_password()
        bot_user.save(update_fields=["password"])
        UserSettings.objects.create(user=bot_user, display_name=name)
        bot = Bot.objects.create(name=name, owner=request.user, bot_user=bot_user,
                                 token_hash=_token_hash(token), token_prefix=token[:12])
    return JsonResponse({"ok": True, "bot": {"id": bot.pk, "name": bot.name, "username": bot_user.get_username()},
                         "token": token}, status=201)


@login_required(login_url="/")
@require_POST
def bot_regenerate_token(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.user).first()
    if not bot:
        return _error("bot_not_found", 404)
    token = _new_token()
    bot.token_hash = _token_hash(token)
    bot.token_prefix = token[:12]
    bot.save(update_fields=["token_hash", "token_prefix"])
    return JsonResponse({"ok": True, "token": token})


@login_required(login_url="/")
@require_POST
def bot_install(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.user, is_active=True).first()
    if not bot:
        return _error("bot_not_found", 404)
    data = _body(request)
    try:
        server_id = int((data or {}).get("server_id", 0))
    except (TypeError, ValueError):
        return _error("invalid_server_id")
    server = Server.objects.filter(pk=server_id, owner=request.user).first()
    if not server:
        return _error("server_not_found_or_not_owner", 404)
    with transaction.atomic():
        installation, created = BotInstallation.objects.get_or_create(bot=bot, server_id=server.pk)
        ServerMember.objects.get_or_create(server=server, user=bot.bot_user, defaults={"role": "bot"})
    return JsonResponse({"ok": True, "installed": True, "already_installed": not created,
                         "server_id": server.pk})


@csrf_exempt
@require_GET
def bot_get_me(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    return JsonResponse({"ok": True, "result": {"id": bot.pk, "name": bot.name,
                         "username": bot.bot_user.get_username(), "is_bot": True}})


@csrf_exempt
@require_GET
def bot_get_updates(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    try:
        offset = max(0, int(request.GET.get("offset", "0")))
        limit = min(100, max(1, int(request.GET.get("limit", "50"))))
    except ValueError:
        return _error("invalid_offset_or_limit")
    if offset:
        BotUpdate.objects.filter(installation__bot=bot, id__lte=offset).delete()
    rows = BotUpdate.objects.filter(installation__bot=bot, id__gt=offset).order_by("id")[:limit]
    updates = [{"update_id": row.pk, **row.payload} for row in rows]
    return JsonResponse({"ok": True, "result": updates})


@csrf_exempt
@require_POST
def bot_send_message(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    data = _body(request)
    if data is None:
        return _error("invalid_request")
    try:
        channel_id = int(data.get("channel_id", 0))
    except (TypeError, ValueError):
        return _error("invalid_channel_id")
    content = str(data.get("text", "")).strip()
    if not content:
        return _error("empty_message")
    if len(content) > 4000:
        return _error("message_too_long")
    channel = Channel.objects.filter(pk=channel_id, kind="text").first()
    if not channel:
        return _error("channel_not_found_or_unsupported", 404)
    installation = BotInstallation.objects.filter(bot=bot, server_id=channel.server_id).first()
    if not installation:
        return _error("bot_not_installed", 403)
    member = ServerMember.objects.filter(server_id=installation.server_id, user=bot.bot_user).first()
    if not _member_can_send_channel(channel, member):
        return _error("channel_send_forbidden", 403)
    message = ChannelMessage.objects.create(channel=channel, sender=bot.bot_user, content=content)
    return JsonResponse({"ok": True, "result": {
        "message_id": message.pk,
        "channel_id": channel.pk,
        "server_id": channel.server_id,
        "text": message.content,
        "created_at": message.created_at.isoformat(),
    }}, status=201)
