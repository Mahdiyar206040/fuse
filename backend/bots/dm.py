"""Bot API endpoints for private conversations."""
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from accounts.models import Conversation, ConversationMember, Message, Reaction, UserSettings
from accounts.views import (
    _attachment_valid, _clean_extra, _do_vote, _message_dict,
    _public_user_payload, _reaction_summary,
)
from .models import BotUpdate
from .views import _authenticated_bot, _body, _error


def _bot_conversation(bot, conversation_id):
    return Conversation.objects.filter(
        pk=conversation_id,
        kind=Conversation.DIRECT,
        memberships__user=bot.bot_user,
    ).first()


@csrf_exempt
@require_GET
def bot_get_updates_all(request):
    """Return both server-channel and private-message updates in one ID stream."""
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    try:
        offset = max(0, int(request.GET.get("offset", "0")))
        limit = min(100, max(1, int(request.GET.get("limit", "50"))))
    except ValueError:
        return _error("invalid_offset_or_limit")

    updates_for_bot = BotUpdate.objects.filter(
        Q(bot=bot) | Q(installation__bot=bot)
    )
    if offset:
        updates_for_bot.filter(id__lte=offset).delete()
    rows = updates_for_bot.order_by("id")[:limit]
    return JsonResponse({
        "ok": True,
        "result": [{"update_id": row.pk, **row.payload} for row in rows],
    })


@csrf_exempt
@require_GET
def bot_get_dms(request):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    conversations = (
        Conversation.objects.filter(
            kind=Conversation.DIRECT, memberships__user=bot.bot_user
        ).prefetch_related("memberships__user").order_by("-updated_at")
    )
    result = []
    for conversation in conversations:
        peer = next(
            (member.user for member in conversation.memberships.all()
             if member.user_id != bot.bot_user_id),
            None,
        )
        if peer is None:
            continue
        result.append({
            "id": conversation.pk,
            "kind": conversation.kind,
            "user": _public_user_payload(peer),
            "updated_at": conversation.updated_at.isoformat(),
        })
    return JsonResponse({"ok": True, "result": result})


@csrf_exempt
@require_GET
def bot_get_dm_messages(request, conversation_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    conversation = _bot_conversation(bot, conversation_id)
    if not conversation:
        return _error("conversation_not_found", 404)
    try:
        before = max(0, int(request.GET.get("before", "0")))
        limit = min(60, max(1, int(request.GET.get("limit", "30"))))
    except ValueError:
        return _error("invalid_cursor_or_limit")
    rows = conversation.messages.select_related(
        "sender", "reply_to__sender"
    ).order_by("-id")
    if before:
        rows = rows.filter(id__lt=before)
    items = list(rows[:limit])
    request.user = bot.bot_user
    ConversationMember.objects.filter(
        conversation=conversation, user=bot.bot_user
    ).update(last_read_at=timezone.now())
    return JsonResponse({
        "ok": True,
        "result": [_message_dict(item, request) for item in reversed(items)],
    })


@csrf_exempt
@require_POST
def bot_send_dm(request):
    """Send a DM to a user or into an existing direct conversation."""
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    data = _body(request)
    if data is None:
        return _error("invalid_request")

    conversation = None
    conversation_id = data.get("conversation_id")
    if conversation_id is not None:
        try:
            conversation_id = int(conversation_id)
        except (TypeError, ValueError):
            return _error("invalid_conversation_id")
        conversation = _bot_conversation(bot, conversation_id)
        if not conversation:
            return _error("conversation_not_found", 404)
        recipient = next(
            (member.user for member in conversation.memberships.select_related("user")
             if member.user_id != bot.bot_user_id),
            None,
        )
        if recipient is None:
            return _error("recipient_not_found", 404)
    else:
        user_id = data.get("user_id")
        username = str(data.get("username", "")).strip()
        User = get_user_model()
        recipient = None
        if user_id is not None:
            try:
                recipient = User.objects.filter(pk=int(user_id)).first()
            except (TypeError, ValueError):
                return _error("invalid_user_id")
        elif username:
            recipient = User.objects.filter(username__iexact=username).first()
        else:
            return _error("user_id_or_username_required")
        if not recipient:
            return _error("user_not_found", 404)
        if recipient.pk == bot.bot_user_id:
            return _error("cannot_message_self")

        with transaction.atomic():
            settings, _ = UserSettings.objects.get_or_create(user=recipient)
            if not settings.allow_direct_messages:
                return _error("direct_messages_disabled", 403)
            conversation = (
                Conversation.objects.filter(
                    kind=Conversation.DIRECT,
                    memberships__user=bot.bot_user,
                ).filter(memberships__user=recipient).first()
            )
            if conversation is None:
                conversation = Conversation.objects.create(
                    kind=Conversation.DIRECT, created_by=bot.bot_user
                )
                ConversationMember.objects.bulk_create([
                    ConversationMember(conversation=conversation, user=bot.bot_user, role="owner"),
                    ConversationMember(conversation=conversation, user=recipient),
                ])

    recipient_settings, _ = UserSettings.objects.get_or_create(user=recipient)
    if not recipient_settings.allow_direct_messages:
        return _error("direct_messages_disabled", 403)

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

    reply_to = None
    if data.get("reply_to"):
        reply_to = Message.objects.filter(
            pk=data["reply_to"], conversation=conversation
        ).first()
        if not reply_to:
            return _error("reply_not_found", 404)

    message = Message.objects.create(
        conversation=conversation, sender=bot.bot_user, content=content,
        reply_to=reply_to, attachment_data=attach_data,
        attachment_kind=attach_kind, attachment_name=attach_name,
        extra_data=extra,
    )
    Conversation.objects.filter(pk=conversation.pk).update(updated_at=timezone.now())
    request.user = bot.bot_user
    return JsonResponse({
        "ok": True,
        "result": {
            "conversation_id": conversation.pk,
            "message": _message_dict(message, request),
        },
    }, status=201)


@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def bot_dm_message_action(request, conversation_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    conversation = _bot_conversation(bot, conversation_id)
    if not conversation:
        return _error("conversation_not_found", 404)
    message = Message.objects.filter(
        pk=message_id, conversation=conversation, sender=bot.bot_user
    ).first()
    if not message:
        return _error("message_not_found", 404)
    if request.method == "DELETE":
        message.delete()
        return JsonResponse({"ok": True})
    data = _body(request) or {}
    content = str(data.get("text", data.get("content", ""))).strip()
    if not content:
        return _error("empty_message")
    if len(content) > 4000:
        return _error("message_too_long")
    message.content = content
    message.edited_at = timezone.now()
    message.save(update_fields=["content", "edited_at"])
    return JsonResponse({
        "ok": True,
        "result": {
            "message_id": message.pk, "text": message.content,
            "edited_at": message.edited_at.isoformat(),
        },
    })


@csrf_exempt
@require_POST
def bot_dm_react(request, conversation_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    conversation = _bot_conversation(bot, conversation_id)
    if not conversation:
        return _error("conversation_not_found", 404)
    message = Message.objects.filter(pk=message_id, conversation=conversation).first()
    if not message:
        return _error("message_not_found", 404)
    data = _body(request) or {}
    emoji = str(data.get("emoji", "")).strip()
    if not emoji or len(emoji) > 16:
        return _error("invalid_emoji")
    existing = Reaction.objects.filter(
        message=message, user=bot.bot_user, emoji=emoji
    ).first()
    if existing:
        existing.delete()
        added = False
    else:
        Reaction.objects.create(message=message, user=bot.bot_user, emoji=emoji)
        added = True
    return JsonResponse({
        "ok": True,
        "result": {
            "added": added,
            "reactions": _reaction_summary(message, bot.bot_user_id),
        },
    })


@csrf_exempt
@require_POST
def bot_dm_vote(request, conversation_id, message_id):
    bot = _authenticated_bot(request)
    if not bot:
        return _error("invalid_bot_token", 401)
    conversation = _bot_conversation(bot, conversation_id)
    if not conversation:
        return _error("conversation_not_found", 404)
    message = Message.objects.filter(pk=message_id, conversation=conversation).first()
    if not message:
        return _error("message_not_found", 404)
    request.user = bot.bot_user
    return _do_vote(request, message)
