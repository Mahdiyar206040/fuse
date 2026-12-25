import base64
import hashlib
import secrets
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import PasswordResetForm
from django.core.exceptions import ValidationError
from django.http import JsonResponse, HttpResponseRedirect
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from django.core.validators import validate_email
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from google.auth.exceptions import GoogleAuthError

from .models import GoogleIdentity

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"


def _frontend_redirect(status):
    separator = "&" if "?" in settings.FRONTEND_URL else "?"
    return HttpResponseRedirect(f"{settings.FRONTEND_URL}{separator}{urlencode({'auth': status})}")


@ensure_csrf_cookie
@require_GET
def home(request):
    from django.shortcuts import render
    return render(request, "index.html")


@login_required(login_url="/")
def messenger_home(request):
    from django.shortcuts import render
    return render(request, "messenger.html")


def _json_error(message, status=400):
    return JsonResponse({"ok": False, "error": message}, status=status)


@require_GET
def health(request):
    return JsonResponse({"status": "ok", "service": "fuse-backend"})


@require_POST
def register(request):
    import json
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    email = str(data.get("email", "")).strip().lower()
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    try:
        validate_email(email)
    except ValidationError:
        return _json_error("invalid_email")
    if not 3 <= len(username) <= 24 or not username.replace("_", "").replace("-", "").isalnum():
        return _json_error("invalid_username")
    if len(password) < 8:
        return _json_error("weak_password")
    User = get_user_model()
    if User.objects.filter(username__iexact=username).exists():
        return _json_error("username_taken", 409)
    if User.objects.filter(email__iexact=email).exists():
        return _json_error("email_taken", 409)
    user = User.objects.create_user(username=username, email=email, password=password)
    # Email is intentionally unverified for password-based registration.
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return JsonResponse({"ok": True, "authenticated": True, "user": _user_payload(user)} , status=201)


def _user_payload(user):
    google_verified = GoogleIdentity.objects.filter(user=user).exists()
    return {
        "id": user.pk,
        "username": user.get_username(),
        "email": user.email,
        "email_verified": bool(google_verified),
        "auth_provider": "google" if google_verified else "password",
    }


@require_POST
def password_login(request):
    import json
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    identifier = str(data.get("identifier", "")).strip()
    password = str(data.get("password", ""))
    if not identifier or not password:
        return _json_error("missing_credentials")
    User = get_user_model()
    user_obj = User.objects.filter(email__iexact=identifier).first() if "@" in identifier else User.objects.filter(username__iexact=identifier).first()
    user = authenticate(request, username=user_obj.get_username(), password=password) if user_obj else None
    if user is None:
        return _json_error("invalid_credentials", 401)
    login(request, user)
    return JsonResponse({"ok": True, "authenticated": True, "user": _user_payload(user)})


@require_POST
def password_reset_request(request):
    import json
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    email = str(data.get("email", "")).strip()
    form = PasswordResetForm({"email": email})
    if not form.is_valid():
        return _json_error("invalid_email")
    # Django sends a reset email only when an eligible account exists.
    form.save(
        request=request,
        use_https=request.is_secure(),
        from_email=settings.DEFAULT_FROM_EMAIL,
        email_template_name="registration/password_reset_email.html",
        subject_template_name="registration/password_reset_subject.txt",
    )
    return JsonResponse({"ok": True, "message": "If an account exists for this email, a reset link will be sent."})


@require_GET
def google_login(request):
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET or not settings.GOOGLE_REDIRECT_URI:
        return JsonResponse({"error": "google_oauth_not_configured"}, status=503)
    state = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    request.session["google_oauth_state"] = state
    request.session["google_oauth_nonce"] = nonce
    request.session["google_oauth_verifier"] = verifier
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "nonce": nonce,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "prompt": "select_account",
    }
    return HttpResponseRedirect(f"{GOOGLE_AUTH_URL}?{urlencode(params)}")


@require_GET
def google_callback(request):
    if request.GET.get("error"):
        request.session.flush()
        return _frontend_redirect("google_error")
    state = request.GET.get("state", "")
    saved_state = request.session.pop("google_oauth_state", None)
    nonce = request.session.pop("google_oauth_nonce", None)
    verifier = request.session.pop("google_oauth_verifier", None)
    code = request.GET.get("code")
    if not all([state, saved_state, nonce, verifier, code]) or not secrets.compare_digest(state, saved_state):
        request.session.flush()
        return _frontend_redirect("google_error")
    try:
        token_response = requests.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
                "code_verifier": verifier,
            },
            timeout=10,
        )
        token_response.raise_for_status()
        token_data = token_response.json()
        raw_id_token = token_data.get("id_token")
        if not raw_id_token:
            raise ValueError("Missing ID token")
        claims = id_token.verify_oauth2_token(raw_id_token, google_requests.Request(), settings.GOOGLE_CLIENT_ID)
        if claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
            raise ValueError("Invalid issuer")
        if not secrets.compare_digest(str(claims.get("nonce", "")), nonce):
            raise ValueError("Invalid nonce")
        if not claims.get("email") or not claims.get("email_verified"):
            raise ValueError("Google email is not verified")
        google_sub = claims["sub"]
        email = claims["email"].strip().lower()
        identity = GoogleIdentity.objects.select_related("user").filter(google_sub=google_sub).first()
        if identity:
            user = identity.user
            if user.email.lower() != email:
                user.email = email
                user.save(update_fields=["email"])
            identity.email = email
            identity.save(update_fields=["email"])
        else:
            User = get_user_model()
            existing_user = User.objects.filter(email__iexact=email).first()
            if existing_user:
                return _frontend_redirect("account_link_required")
            base_username = email.split("@", 1)[0][:120] or "fuse_user"
            username = base_username
            while User.objects.filter(username__iexact=username).exists():
                username = f"{base_username[:105]}_{secrets.token_hex(4)}"
            user = User.objects.create_user(username=username, email=email, password=None)
            user.set_unusable_password()
            user.save(update_fields=["password"])
            GoogleIdentity.objects.create(user=user, google_sub=google_sub, email=email)
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return HttpResponseRedirect("/app/")
    except (requests.RequestException, GoogleAuthError, ValueError, KeyError, TypeError):
        request.session.flush()
        return _frontend_redirect("google_error")


@require_GET
def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False}, status=401)
    return JsonResponse({"authenticated": True, "user": _user_payload(request.user)})


@require_POST
def logout_view(request):
    logout(request)
    return JsonResponse({"ok": True})


# --- FUSE messenger API -----------------------------------------------------
import json
import re
import secrets
from django.db import transaction
from django.utils import timezone
from django.views.decorators.http import require_http_methods
from .models import (Conversation, ConversationMember, Message, Server, ServerMember,
                     Channel, ChannelMessage, UserSettings)


def _body(request):
    try:
        data = json.loads(request.body or "{}")
        return data if isinstance(data, dict) else None
    except (TypeError, ValueError):
        return None


def _member_conversation(user, conversation_id):
    return Conversation.objects.filter(pk=conversation_id, memberships__user=user).first()


def _image_data_valid(value, max_length):
    return isinstance(value, str) and len(value) <= max_length and bool(re.fullmatch(r"data:image/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}", value))


def _public_user_payload(user):
    profile, _ = UserSettings.objects.get_or_create(user=user)
    return {
        "id": user.pk, "username": user.get_username(),
        "display_name": profile.display_name, "bio": profile.bio,
        "status_text": profile.status_text, "avatar_data": profile.avatar_data,
        "banner_data": profile.banner_data,
    }


@login_required(login_url="/")
@require_GET
def api_conversations(request):
    rows = Conversation.objects.filter(memberships__user=request.user).prefetch_related("memberships__user").order_by("-updated_at")
    data = []
    for c in rows:
        peers = [m.user for m in c.memberships.all() if m.user_id != request.user.id]
        title = c.title or (peers[0].get_username() if peers else "گفتگوی جدید")
        last = c.messages.select_related("sender").last()
        data.append({"id": c.pk, "kind": c.kind, "title": title,
                     "members": [{"id": u.pk, "username": u.get_username()} for u in peers],
                     "last_message": ({"content": last.content, "sender": last.sender.get_username(), "created_at": last.created_at.isoformat()} if last else None)})
    return JsonResponse({"conversations": data})


@login_required(login_url="/")
@require_POST
def api_conversation_create(request):
    data = _body(request)
    if data is None: return _json_error("invalid_request")
    kind = str(data.get("kind", "direct"))
    title = str(data.get("title", "")).strip()[:80]
    usernames = data.get("usernames", [])
    if kind not in ("direct", "group") or not isinstance(usernames, list) or len(usernames) > 49 or any(not isinstance(x, str) or not x.strip() for x in usernames):
        return _json_error("invalid_conversation")
    User = get_user_model()
    peers = list(User.objects.filter(username__in=[str(x)[:150] for x in usernames]).exclude(pk=request.user.pk))
    if len(peers) != len(set(usernames)): return _json_error("user_not_found", 404)
    if kind == "direct" and len(peers) != 1: return _json_error("direct_requires_one_user")
    if kind == "group" and not title: return _json_error("group_title_required")
    if kind == "direct":
        recipient_settings, _ = UserSettings.objects.get_or_create(user=peers[0])
        if not recipient_settings.allow_direct_messages:
            return _json_error("direct_messages_disabled", 403)
        existing = Conversation.objects.filter(kind="direct", memberships__user=request.user).filter(memberships__user=peers[0]).first()
        if existing: return JsonResponse({"id": existing.pk, "existing": True})
    with transaction.atomic():
        c = Conversation.objects.create(kind=kind, title=title, created_by=request.user)
        ConversationMember.objects.create(conversation=c, user=request.user, role="owner")
        ConversationMember.objects.bulk_create([ConversationMember(conversation=c, user=u) for u in peers])
    return JsonResponse({"id": c.pk, "kind": c.kind, "title": c.title}, status=201)


@login_required(login_url="/")
@require_GET
def api_messages(request, conversation_id):
    c = _member_conversation(request.user, conversation_id)
    if not c: return _json_error("conversation_not_found", 404)
    try: before = int(request.GET.get("before", "0"))
    except ValueError: return _json_error("invalid_cursor")
    qs = c.messages.select_related("sender").order_by("-created_at", "-id")
    if before: qs = qs.filter(pk__lt=before)
    items = list(qs[:60])
    ConversationMember.objects.filter(conversation=c, user=request.user).update(last_read_at=timezone.now())
    return JsonResponse({"messages": [{"id": m.pk, "content": m.content, "created_at": m.created_at.isoformat(), "edited_at": m.edited_at.isoformat() if m.edited_at else None,
        "sender": {**_public_user_payload(m.sender)}, "is_mine": m.sender_id == request.user.id}
        for m in reversed(items)]})


@login_required(login_url="/")
@require_POST
def api_send_message(request, conversation_id):
    c = _member_conversation(request.user, conversation_id)
    if not c: return _json_error("conversation_not_found", 404)
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if not content: return _json_error("empty_message")
    if len(content) > 4000: return _json_error("message_too_long")
    m = Message.objects.create(conversation=c, sender=request.user, content=content)
    Conversation.objects.filter(pk=c.pk).update(updated_at=timezone.now())
    return JsonResponse({"message": {"id": m.pk, "content": m.content, "created_at": m.created_at.isoformat(),
        "sender": {**_public_user_payload(request.user)}, "is_mine": True}}, status=201)


@login_required(login_url="/")
@require_http_methods(["PATCH", "DELETE"])
def api_message_action(request, conversation_id, message_id):
    conversation = _member_conversation(request.user, conversation_id)
    if not conversation: return _json_error("conversation_not_found", 404)
    message = Message.objects.filter(pk=message_id, conversation=conversation, sender=request.user).first()
    if not message: return _json_error("message_not_found", 404)
    if request.method == "DELETE":
        message.delete()
        return JsonResponse({"ok": True})
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if not content: return _json_error("empty_message")
    if len(content) > 4000: return _json_error("message_too_long")
    message.content = content
    message.edited_at = timezone.now()
    message.save(update_fields=["content", "edited_at"])
    return JsonResponse({"ok": True, "message": {"id": message.pk, "content": message.content, "edited_at": message.edited_at.isoformat()}})


@login_required(login_url="/")
@require_GET
def api_servers(request):
    qs = Server.objects.filter(memberships__user=request.user).prefetch_related("channels")
    return JsonResponse({"servers": [{"id": s.pk, "name": s.name, "description": s.description,
        "member_count": s.memberships.count(), "invite_code": s.invite_code, "image_data": s.image_data, "channels": [{"id": c.pk, "name": c.name, "topic": c.topic} for c in s.channels.all()]}
        for s in qs]})


@login_required(login_url="/")
@require_POST
def api_server_create(request):
    data = _body(request)
    name = str((data or {}).get("name", "")).strip()
    description = str((data or {}).get("description", "")).strip()
    if not 2 <= len(name) <= 80: return _json_error("invalid_server_name")
    image_data = str((data or {}).get("image_data", ""))
    if image_data and not _image_data_valid(image_data, 600000): return _json_error("invalid_server_image")
    with transaction.atomic():
        server = Server.objects.create(name=name, description=description[:240], image_data=image_data, owner=request.user, invite_code=secrets.token_urlsafe(12))
        ServerMember.objects.create(server=server, user=request.user, role="owner")
        channel_name = re.sub(r"[^a-z0-9-]", "-", str((data or {}).get("channel_name", "general")).lower()).strip("-")[:60] or "general"
        channel_topic = str((data or {}).get("channel_topic", "General")).strip()[:180]
        Channel.objects.create(server=server, name=channel_name, topic=channel_topic)
    return JsonResponse({"id": server.pk, "name": server.name, "invite_code": server.invite_code}, status=201)


@login_required(login_url="/")
@require_POST
def api_server_join(request):
    data = _body(request)
    code = str((data or {}).get("invite_code", "")).strip()
    server = Server.objects.filter(invite_code=code).first()
    if not server: return _json_error("invite_not_found", 404)
    ServerMember.objects.get_or_create(server=server, user=request.user)
    return JsonResponse({"id": server.pk, "name": server.name})


@login_required(login_url="/")
@require_POST
def api_channel_create(request, server_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    if not ServerMember.objects.filter(server=server, user=request.user, role__in=["owner","admin"]).exists():
        return _json_error("permission_denied", 403)
    data = _body(request)
    name = re.sub(r"[^a-z0-9-]", "-", str((data or {}).get("name", "")).lower()).strip("-")[:60]
    if not name: return _json_error("invalid_channel_name")
    topic = str((data or {}).get("topic", "General")).strip()[:180]
    channel, created = Channel.objects.get_or_create(server=server, name=name, defaults={"topic": topic})
    if not created and topic:
        channel.topic = topic
        channel.save(update_fields=["topic"])
    return JsonResponse({"id": channel.pk, "name": channel.name, "topic": channel.topic}, status=201 if created else 200)


def _member_channel(user, channel_id):
    return Channel.objects.filter(pk=channel_id, server__memberships__user=user).first()


@login_required(login_url="/")
@require_GET
def api_channel_messages(request, channel_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    items = channel.messages.select_related("sender").order_by("-created_at", "-id")[:60]
    return JsonResponse({"messages": [{"id": m.pk, "content": m.content, "created_at": m.created_at.isoformat(), "edited_at": m.edited_at.isoformat() if m.edited_at else None,
        "sender": {"id": m.sender_id, "username": m.sender.get_username()}, "is_mine": m.sender_id == request.user.id}
        for m in reversed(list(items))]})


@login_required(login_url="/")
@require_POST
def api_channel_send(request, channel_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if not content: return _json_error("empty_message")
    if len(content) > 4000: return _json_error("message_too_long")
    m = ChannelMessage.objects.create(channel=channel, sender=request.user, content=content)
    return JsonResponse({"message": {"id": m.pk, "content": m.content, "created_at": m.created_at.isoformat(),
        "sender": {"id": request.user.pk, "username": request.user.get_username()}, "is_mine": True}}, status=201)


@login_required(login_url="/")
@require_http_methods(["PATCH", "DELETE"])
def api_channel_message_action(request, channel_id, message_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    message = ChannelMessage.objects.filter(pk=message_id, channel=channel, sender=request.user).first()
    if not message: return _json_error("message_not_found", 404)
    if request.method == "DELETE":
        message.delete()
        return JsonResponse({"ok": True})
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if not content: return _json_error("empty_message")
    if len(content) > 4000: return _json_error("message_too_long")
    message.content = content
    message.edited_at = timezone.now()
    message.save(update_fields=["content", "edited_at"])
    return JsonResponse({"ok": True, "message": {"id": message.pk, "content": message.content, "edited_at": message.edited_at.isoformat()}})


@login_required(login_url="/")
@require_GET
def api_user_profile(request, user_id):
    User = get_user_model()
    user = User.objects.filter(pk=user_id).first()
    if not user: return _json_error("user_not_found", 404)
    profile, _ = UserSettings.objects.get_or_create(user=user)
    online = bool(profile.show_online_status) if user.pk != request.user.pk else True
    return JsonResponse({"profile": {**_public_user_payload(user), "online": online}})


@login_required(login_url="/")
@require_http_methods(["GET", "PATCH"])
def api_profile(request):
    profile, _ = UserSettings.objects.get_or_create(user=request.user)
    if request.method == "GET":
        return JsonResponse({"profile": {"username": request.user.get_username(), "email": request.user.email,
            "display_name": profile.display_name, "bio": profile.bio, "status_text": profile.status_text,
            "theme": profile.theme, "avatar_data": profile.avatar_data, "banner_data": profile.banner_data, "allow_direct_messages": profile.allow_direct_messages,
            "show_online_status": profile.show_online_status}})
    data = _body(request)
    if data is None: return _json_error("invalid_request")
    if "username" in data:
        username = str(data["username"]).strip()
        if not re.fullmatch(r"[\w.@+-]{3,30}", username): return _json_error("invalid_username")
        User = get_user_model()
        if User.objects.exclude(pk=request.user.pk).filter(username__iexact=username).exists(): return _json_error("username_taken", 409)
        request.user.username = username
        request.user.save(update_fields=["username"])
    for key, limit in (("display_name",40),("bio",180),("status_text",80)):
        if key in data: setattr(profile, key, str(data[key]).strip()[:limit])
    if "theme" in data:
        if data["theme"] not in ("fuse","nebula","abyss","aurora","ember","sakura","cyber","lagoon","royal","solar","mono","candy","forest"): return _json_error("invalid_theme")
        profile.theme = data["theme"]
    if "avatar_data" in data:
        avatar = str(data["avatar_data"] or "")
        if avatar and not _image_data_valid(avatar, 400000): return _json_error("invalid_avatar")
        profile.avatar_data = avatar
    if "banner_data" in data:
        banner = str(data["banner_data"] or "")
        if banner and not _image_data_valid(banner, 800000): return _json_error("invalid_banner")
        profile.banner_data = banner
    for key in ("allow_direct_messages","show_online_status"):
        if key in data:
            if not isinstance(data[key], bool): return _json_error("invalid_setting")
            setattr(profile, key, data[key])
    profile.save()
    return JsonResponse({"ok": True})
