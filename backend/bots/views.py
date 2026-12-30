import base64
import hashlib
import json
import re
import secrets

from django.conf import settings

from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import JsonResponse
from types import SimpleNamespace
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from accounts.models import Channel, ChannelMessage, Reaction, Server, ServerMember, UserSettings
from accounts.views import _attachment_valid, _clean_extra, _do_draw, _image_data_valid, _member_can_send_channel, _message_dict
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


def _token_cipher():
    from cryptography.fernet import Fernet
    key = base64.urlsafe_b64encode(hashlib.sha256(settings.SECRET_KEY.encode("utf-8")).digest())
    return Fernet(key)


def _encrypt_token(token):
    return _token_cipher().encrypt(token.encode("utf-8")).decode("ascii")


def _decrypt_token(value):
    from cryptography.fernet import InvalidToken
    try:
        return _token_cipher().decrypt(value.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError, UnicodeError):
        return None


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
        bot_user = User.objects.create_user(username="fuse_" + secrets.token_hex(7) + "bot")
        bot_user.set_unusable_password()
        bot_user.save(update_fields=["password"])
        UserSettings.objects.create(user=bot_user, display_name=name)
        bot = Bot.objects.create(name=name, owner=request.user, bot_user=bot_user,
                                 token_hash=_token_hash(token), token_prefix=token[:12], token_encrypted=_encrypt_token(token))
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
    bot.token_encrypted = _encrypt_token(token)
    bot.save(update_fields=["token_hash", "token_prefix", "token_encrypted"])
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
    content = str(data.get("text", data.get("content", ""))).strip()
    if len(content) > 4000:
        return _error("message_too_long")
    attachment = data.get("attachment")
    attach_kind = attach_data = attach_name = ""
    if isinstance(attachment, dict) and attachment.get("data"):
        attach_kind = str(attachment.get("kind", "")).lower()
        attach_data = str(attachment.get("data", ""))
        attach_name = str(attachment.get("name", "")).strip()[:120]
        if not _attachment_valid(attach_kind, attach_data):
            return _error("invalid_attachment")
    extra = _clean_extra(data)
    if extra is None:
        return _error("invalid_extra")
    if extra.get("type") == "music" and attach_kind != "audio":
        return _error("invalid_attachment")
    if not content and not attach_data and not extra:
        return _error("empty_message")
    channel = Channel.objects.filter(pk=channel_id, kind="text").first()
    if not channel:
        return _error("channel_not_found_or_unsupported", 404)
    installation = BotInstallation.objects.filter(bot=bot, server_id=channel.server_id).first()
    if not installation:
        return _error("bot_not_installed", 403)
    member = ServerMember.objects.filter(server_id=installation.server_id, user=bot.bot_user).first()
    if not _member_can_send_channel(channel, member):
        return _error("channel_send_forbidden", 403)
    reply_to = None
    if data.get("reply_to"):
        reply_to = ChannelMessage.objects.filter(pk=data["reply_to"], channel=channel).first()
        if not reply_to:
            return _error("reply_not_found", 404)
    message = ChannelMessage.objects.create(
        channel=channel, sender=bot.bot_user, content=content, reply_to=reply_to,
        attachment_data=attach_data, attachment_kind=attach_kind,
        attachment_name=attach_name, extra_data=extra,
    )
    return JsonResponse({"ok": True, "result": {
        "message_id": message.pk, "channel_id": channel.pk, "server_id": channel.server_id,
        "text": message.content, "created_at": message.created_at.isoformat(),
        "message": _message_dict(message, SimpleNamespace(user=bot.bot_user)),
    }}, status=201)


def _bot_channel(bot, channel_id):
    channel = Channel.objects.filter(pk=channel_id, kind="text").first()
    if not channel or not BotInstallation.objects.filter(bot=bot, server_id=channel.server_id).exists():
        return None
    if not ServerMember.objects.filter(server_id=channel.server_id, user=bot.bot_user).exists():
        return None
    return channel


@csrf_exempt
@require_GET
def bot_get_servers(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    server_ids = BotInstallation.objects.filter(bot=bot).values_list("server_id", flat=True)
    rows = Server.objects.filter(pk__in=server_ids)
    return JsonResponse({"ok": True, "result": [
        {"id": row.pk, "name": row.name, "description": row.description} for row in rows
    ]})


@csrf_exempt
@require_GET
def bot_get_channels(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    try:
        server_id = int(request.GET.get("server_id", "0"))
    except ValueError:
        return _error("invalid_server_id")
    if not BotInstallation.objects.filter(bot=bot, server_id=server_id).exists():
        return _error("bot_not_installed", 403)
    channels = Channel.objects.filter(server_id=server_id, kind="text").order_by("position", "id")
    return JsonResponse({"ok": True, "result": [
        {"id": item.pk, "server_id": item.server_id, "name": item.name, "topic": item.topic}
        for item in channels
    ]})


@csrf_exempt
@require_GET
def bot_get_messages(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    try:
        channel_id = int(request.GET.get("channel_id", "0"))
        before = max(0, int(request.GET.get("before", "0")))
        limit = min(60, max(1, int(request.GET.get("limit", "30"))))
    except ValueError:
        return _error("invalid_cursor_or_limit")
    channel = _bot_channel(bot, channel_id)
    if not channel:
        return _error("channel_not_found_or_not_installed", 404)
    rows = ChannelMessage.objects.filter(channel=channel).select_related("sender", "reply_to__sender").order_by("-id")
    if before:
        rows = rows.filter(id__lt=before)
    items = list(rows[:limit])
    request.user = bot.bot_user
    return JsonResponse({"ok": True, "result": [_message_dict(item, request) for item in reversed(items)]})


@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def bot_message_action(request, channel_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    channel = _bot_channel(bot, channel_id)
    if not channel:
        return _error("channel_not_found_or_not_installed", 404)
    message = ChannelMessage.objects.filter(pk=message_id, channel=channel, sender=bot.bot_user).first()
    if not message:
        return _error("message_not_found", 404)
    if request.method == "DELETE":
        message.delete()
        return JsonResponse({"ok": True})
    data = _body(request)
    content = str((data or {}).get("text", (data or {}).get("content", ""))).strip()
    if not content:
        return _error("empty_message")
    if len(content) > 4000:
        return _error("message_too_long")
    from django.utils import timezone
    message.content = content
    message.edited_at = timezone.now()
    message.save(update_fields=["content", "edited_at"])
    return JsonResponse({"ok": True, "result": {"message_id": message.pk, "text": message.content, "edited_at": message.edited_at.isoformat()}})


@csrf_exempt
@require_POST
def bot_react(request, channel_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    channel = _bot_channel(bot, channel_id)
    if not channel:
        return _error("channel_not_found_or_not_installed", 404)
    message = ChannelMessage.objects.filter(pk=message_id, channel=channel).first()
    if not message:
        return _error("message_not_found", 404)
    data = _body(request) or {}
    emoji = str(data.get("emoji", "")).strip()
    if not emoji or len(emoji) > 16:
        return _error("invalid_emoji")
    allowed = channel.server.allowed_reactions or []
    if allowed and emoji not in allowed:
        return _error("reaction_not_allowed", 403)
    existing = Reaction.objects.filter(channel_message=message, user=bot.bot_user, emoji=emoji).first()
    if existing:
        existing.delete()
        added = False
    else:
        Reaction.objects.create(channel_message=message, user=bot.bot_user, emoji=emoji)
        added = True
    counts = {}
    for item in message.reactions.all():
        counts[item.emoji] = counts.get(item.emoji, 0) + 1
    return JsonResponse({"ok": True, "result": {"added": added, "reactions": [{"emoji": key, "count": value} for key, value in counts.items()]}})


@csrf_exempt
@require_POST
def bot_vote(request, channel_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    channel = _bot_channel(bot, channel_id)
    if not channel:
        return _error("channel_not_found_or_not_installed", 404)
    from accounts.models import PollVote
    message = ChannelMessage.objects.filter(pk=message_id, channel=channel).first()
    if not message:
        return _error("message_not_found", 404)
    data = _body(request) or {}
    extra = message.extra_data if isinstance(message.extra_data, dict) else {}
    if extra.get("type") == "poll":
        try:
            choice = int(data.get("choice", -1))
        except (TypeError, ValueError):
            return _error("invalid_choice")
        options = extra.get("options") or []
        if not 0 <= choice < len(options):
            return _error("invalid_choice")
        vote, created = PollVote.objects.get_or_create(channel_message=message, user=bot.bot_user, defaults={"choice": choice})
        if not created:
            if vote.choice == choice:
                vote.delete()
                selected = None
            else:
                vote.choice = choice
                vote.save(update_fields=["choice"])
                selected = choice
        else:
            selected = choice
        return JsonResponse({"ok": True, "result": {"selected": selected}})
    if extra.get("type") == "raffle":
        vote = PollVote.objects.filter(channel_message=message, user=bot.bot_user).first()
        if vote:
            vote.delete()
            joined = False
        else:
            PollVote.objects.create(channel_message=message, user=bot.bot_user, choice=0)
            joined = True
        return JsonResponse({"ok": True, "result": {"joined": joined}})
    return _error("message_is_not_poll_or_raffle")



@csrf_exempt
@require_POST
def bot_draw_raffle(request, channel_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    channel = _bot_channel(bot, channel_id)
    if not channel:
        return _error("channel_not_found_or_not_installed", 404)
    message = ChannelMessage.objects.filter(
        pk=message_id, channel=channel, sender=bot.bot_user
    ).first()
    if not message:
        return _error("raffle_not_found_or_not_owned", 404)
    request.user = bot.bot_user
    return _do_draw(request, message)


# FUSE Developer Hub: one FUSE identity, optional developer profile.
from django.contrib.auth.hashers import make_password
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from .models import DeveloperAccount

DEVELOPER_TERMS_VERSION = "1.0"


def _developer_account(request):
    if not getattr(request.user, "is_authenticated", False):
        return None
    return DeveloperAccount.objects.select_related("fuse_user").filter(
        fuse_user=request.user, is_active=True, fuse_user__is_active=True
    ).first()


def _fuse_login_required(view):
    from functools import wraps

    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"ok": False, "error": "fuse_auth_required"}, status=401)
        return view(request, *args, **kwargs)
    return wrapped


def _developer_required(view):
    from functools import wraps

    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"ok": False, "error": "fuse_auth_required"}, status=401)
        account = _developer_account(request)
        if not account:
            return JsonResponse({"ok": False, "error": "developer_profile_required"}, status=403)
        if account.terms_version != DEVELOPER_TERMS_VERSION or not account.terms_accepted_at:
            return JsonResponse({"ok": False, "error": "developer_terms_required"}, status=403)
        request.developer_account = account
        return view(request, *args, **kwargs)
    return wrapped


@ensure_csrf_cookie
def developer_dashboard(request):
    from django.shortcuts import render
    return render(request, "developer_dashboard.html")


@_fuse_login_required
@require_POST
def developer_register(request):
    data = _body(request)
    if data is None:
        return _error("invalid_request")
    if data.get("terms_accepted") is not True:
        return _error("developer_terms_required", 400)
    if data.get("terms_version") != DEVELOPER_TERMS_VERSION:
        return _error("developer_terms_outdated", 409)

    # Developer identity is the FUSE identity: there is no separate handle.
    username = request.user.get_username()
    account = DeveloperAccount.objects.filter(fuse_user=request.user).first()
    if account:
        if not account.is_active:
            return _error("developer_account_disabled", 403)
        account.username = username
        account.terms_version = DEVELOPER_TERMS_VERSION
        account.terms_accepted_at = timezone.now()
        account.password = make_password(None)
        account.save(update_fields=["username", "terms_version", "terms_accepted_at", "password"])
        return JsonResponse({"ok": True, "created": False, "developer": {"username": username}})

    account = DeveloperAccount.objects.create(
        fuse_user=request.user,
        username=username,
        password=make_password(None),
        terms_version=DEVELOPER_TERMS_VERSION,
        terms_accepted_at=timezone.now(),
    )
    return JsonResponse({"ok": True, "created": True, "developer": {"username": username}}, status=201)


@require_POST
def developer_login(request):
    # Standalone developer credentials are intentionally retired.
    return _error("fuse_login_required", 410)


@require_POST
def developer_logout(request):
    # Developer Hub has no independent session. Never log the user out of FUSE here.
    return JsonResponse({"ok": True, "shared_session": True})


@require_GET
def developer_me(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": True, "fuse_authenticated": False, "authenticated": False})
    account = _developer_account(request)
    if not account:
        return JsonResponse({
            "ok": True, "fuse_authenticated": True, "authenticated": False,
            "terms_version": DEVELOPER_TERMS_VERSION,
        })
    accepted = account.terms_version == DEVELOPER_TERMS_VERSION and bool(account.terms_accepted_at)
    return JsonResponse({
        "ok": True, "fuse_authenticated": True, "authenticated": accepted,
        "has_profile": True, "terms_accepted": accepted,
        "terms_version": DEVELOPER_TERMS_VERSION,
        "developer": {
            "username": account.username,
            "fuse_username": account.fuse_user.get_username(),
            "created_at": account.created_at.isoformat(),
        },
    })


@_developer_required
@require_GET
def developer_bots(request):
    bots = Bot.objects.filter(owner=request.developer_account.fuse_user).select_related("bot_user__fuse_settings").prefetch_related("installations").order_by("-created_at")
    return JsonResponse({"ok": True, "bots": [{
        "id": bot.pk, "name": bot.name, "username": bot.bot_user.get_username(),
        "avatar_data": getattr(getattr(bot.bot_user, "fuse_settings", None), "avatar_data", ""),
        "active": bot.is_active, "servers": [item.server_id for item in bot.installations.all()],
        "created_at": bot.created_at.isoformat(), "token_prefix": bot.token_prefix,
    } for bot in bots]})


@_developer_required
@require_POST
def developer_bot_create(request):
    data = _body(request)
    if data is None:
        return _error("invalid_request")
    name = str(data.get("name", "")).strip()
    username = str(data.get("username", "")).strip()
    avatar_data = str(data.get("avatar_data", "") or "")
    if not name or len(name) > 40:
        return _error("invalid_bot_name")
    if not re.fullmatch(r"[A-Za-z0-9_]{1,21}bot", username, re.IGNORECASE):
        return _error("invalid_bot_username")
    User = get_user_model()
    if User.objects.filter(username__iexact=username).exists():
        return _error("bot_username_taken", 409)
    if avatar_data and (len(avatar_data) > 1_500_000 or not re.fullmatch(r"data:image/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+", avatar_data)):
        return _error("invalid_bot_avatar")
    token = _new_token()
    with transaction.atomic():
        bot_user = User.objects.create_user(username=username)
        bot_user.set_unusable_password()
        bot_user.save(update_fields=["password"])
        UserSettings.objects.create(user=bot_user, display_name=name, avatar_data=avatar_data)
        bot = Bot.objects.create(
            name=name, owner=request.developer_account.fuse_user, bot_user=bot_user,
            token_hash=_token_hash(token), token_prefix=token[:12], token_encrypted=_encrypt_token(token),
        )
    return JsonResponse({"ok": True, "bot": {"id": bot.pk, "name": bot.name,
        "username": bot_user.get_username(), "avatar_data": avatar_data}, "token": token}, status=201)


@_developer_required
@require_POST
def developer_bot_regenerate_token(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.developer_account.fuse_user, is_active=True).first()
    if not bot:
        return _error("bot_not_found", 404)
    token = _new_token()
    bot.token_hash = _token_hash(token)
    bot.token_prefix = token[:12]
    bot.token_encrypted = _encrypt_token(token)
    bot.save(update_fields=["token_hash", "token_prefix", "token_encrypted"])
    return JsonResponse({"ok": True, "token": token})


@_developer_required
@require_POST
def developer_bot_toggle(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.developer_account.fuse_user).first()
    if not bot:
        return _error("bot_not_found", 404)
    data = _body(request) or {}
    active = data.get("active")
    if not isinstance(active, bool):
        return _error("invalid_request")
    bot.is_active = active
    bot.save(update_fields=["is_active"])
    return JsonResponse({"ok": True, "active": bot.is_active})


@_developer_required
@require_http_methods(["GET", "PATCH"])
def developer_bot_detail(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.developer_account.fuse_user).select_related("bot_user").first()
    if not bot:
        return _error("bot_not_found", 404)
    profile, _ = UserSettings.objects.get_or_create(user=bot.bot_user)
    if request.method == "GET":
        return JsonResponse({"ok": True, "bot": {
            "id": bot.pk, "name": bot.name, "username": bot.bot_user.get_username(),
            "bio": profile.bio, "avatar_data": profile.avatar_data,
            "active": bot.is_active, "token_available": bool(bot.token_encrypted),
            "token_prefix": bot.token_prefix,
            "servers": [item.server_id for item in bot.installations.all()],
            "created_at": bot.created_at.isoformat(),
        }})
    data = _body(request)
    if data is None:
        return _error("invalid_request")
    if "name" in data:
        name = str(data["name"]).strip()
        if not name or len(name) > 40:
            return _error("invalid_bot_name")
        bot.name = name
        profile.display_name = name
    if "bio" in data:
        profile.bio = str(data["bio"] or "").strip()[:180]
    if "avatar_data" in data:
        avatar = str(data["avatar_data"] or "")
        if avatar and not _image_data_valid(avatar, 400000):
            return _error("invalid_bot_avatar")
        profile.avatar_data = avatar
    bot.save(update_fields=["name"])
    profile.save(update_fields=["display_name", "bio", "avatar_data"])
    return JsonResponse({"ok": True, "bot": {
        "id": bot.pk, "name": bot.name, "username": bot.bot_user.get_username(),
        "bio": profile.bio, "avatar_data": profile.avatar_data,
    }})


@_developer_required
@require_POST
def developer_bot_current_token(request, bot_id):
    bot = Bot.objects.filter(pk=bot_id, owner=request.developer_account.fuse_user, is_active=True).first()
    if not bot:
        return _error("bot_not_found", 404)
    if not bot.token_encrypted:
        return _error("token_unavailable_rotate_required", 409)
    token = _decrypt_token(bot.token_encrypted)
    if not token:
        return _error("token_unavailable_rotate_required", 409)
    return JsonResponse({"ok": True, "token": token})
