import base64
import hashlib
import secrets
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout, update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import PasswordResetForm
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.http import JsonResponse, HttpResponseRedirect
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST, require_http_methods
from django.core.validators import validate_email
from django.core.mail import send_mail
from django.core import signing
from django.urls import reverse
from django.utils import timezone
from datetime import timedelta
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from google.auth.exceptions import GoogleAuthError

from .models import (GoogleIdentity, EmailVerificationChallenge, Server, ServerMember, UserSettings)
from .models import (ROLE_PERMS, Role, Channel, ChannelGroup, ChannelMessage, Conversation,
                     ConversationMember, Message, Reaction, PollVote, StageChunk, ServerBan, WalletTransaction)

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
@ensure_csrf_cookie
def messenger_home(request):
    from django.shortcuts import render
    if GoogleIdentity.objects.filter(user=request.user, profile_complete=False).exists():
        return HttpResponseRedirect("/?auth=google_profile")
    profile, _ = UserSettings.objects.get_or_create(user=request.user)
    return render(request, "messenger.html", {"initial_profile": profile})


def _json_error(message, status=400):
    return JsonResponse({"ok": False, "error": message}, status=status)


@require_GET
def health(request):
    return JsonResponse({"status": "ok", "service": "fuse-backend"})


@require_POST
def auth_email_step(request):
    data = _body(request) if "_body" in globals() else None
    if data is None:
        try:
            data = json.loads(request.body or "{}")
        except (TypeError, ValueError):
            return _json_error("invalid_request")
    email = str(data.get("email", "")).strip().lower()
    try:
        validate_email(email)
    except ValidationError:
        return _json_error("invalid_email")
    User = get_user_model()
    if User.objects.filter(email__iexact=email).exists():
        request.session.pop("fuse_signup_email", None)
        request.session.pop("fuse_signup_verified", None)
        return JsonResponse({"ok": True, "step": "password"})
    now = timezone.now()
    previous = EmailVerificationChallenge.objects.filter(email=email, verified_at__isnull=True).first()
    if previous and previous.created_at > now - timedelta(seconds=60):
        request.session["fuse_signup_email"] = email
        request.session["fuse_signup_verified"] = False
        return _json_error("email_rate_limited", 429)
    code = f"{secrets.randbelow(1000000):06d}"
    challenge = EmailVerificationChallenge.objects.create(
        email=email,
        code_hash=hashlib.sha256((settings.SECRET_KEY + code).encode()).hexdigest(),
        expires_at=now + timedelta(minutes=10),
    )
    try:
        sent = send_mail(
            "کد تأیید ایمیل FUSE",
            f"کد تأیید شما: {code}\nاین کد تا ۱۰ دقیقه معتبر است.",
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=False,
        )
        if sent != 1:
            raise RuntimeError("Email was not accepted by the configured backend")
    except Exception:
        challenge.delete()
        return _json_error("email_delivery_unavailable", 503)
    request.session["fuse_signup_email"] = email
    request.session["fuse_signup_verified"] = False
    return JsonResponse({"ok": True, "step": "verify_email"})


@require_POST
def auth_verify_email(request):
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    email = str(data.get("email", "")).strip().lower()
    code = str(data.get("code", "")).strip()
    if email != request.session.get("fuse_signup_email") or not re.fullmatch(r"\d{6}", code):
        return _json_error("invalid_verification_code", 400)
    challenge = EmailVerificationChallenge.objects.filter(email=email, verified_at__isnull=True).first()
    if not challenge or challenge.expires_at <= timezone.now():
        return _json_error("verification_expired", 400)
    if challenge.attempts >= 5:
        return _json_error("verification_locked", 429)
    challenge.attempts += 1
    expected = hashlib.sha256((settings.SECRET_KEY + code).encode()).hexdigest()
    if not secrets.compare_digest(challenge.code_hash, expected):
        challenge.save(update_fields=["attempts"])
        return _json_error("invalid_verification_code", 400)
    challenge.verified_at = timezone.now()
    challenge.save(update_fields=["attempts", "verified_at"])
    request.session["fuse_signup_verified"] = True
    return JsonResponse({"ok": True, "verified": True})


@require_POST
def register(request):
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    email = str(data.get("email", "")).strip().lower()
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    verified_challenge = EmailVerificationChallenge.objects.filter(email=email, verified_at__isnull=False).first()
    if (
        email != request.session.get("fuse_signup_email")
        or not request.session.get("fuse_signup_verified")
        or not verified_challenge
        or verified_challenge.verified_at < timezone.now() - timedelta(minutes=30)
    ):
        return _json_error("email_not_verified", 403)
    try:
        validate_email(email)
    except ValidationError:
        return _json_error("invalid_email")
    if not re.fullmatch(r"[A-Za-z0-9_]{4,24}", username):
        return _json_error("invalid_username")
    User = get_user_model()
    if User.objects.filter(username__iexact=username).exists():
        return _json_error("username_taken", 409)
    if User.objects.filter(email__iexact=email).exists():
        return _json_error("email_taken", 409)
    if len(password) > 128 or len(password) < 10 or not (
        re.search(r"[a-z]", password) and re.search(r"[A-Z]", password)
        and re.search(r"\d", password) and re.search(r"[^A-Za-z0-9]", password)
    ):
        return _json_error("weak_password")
    try:
        validate_password(password)
    except ValidationError:
        return _json_error("weak_password")
    user = User.objects.create_user(username=username, email=email, password=password)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    EmailVerificationChallenge.objects.filter(email=email).delete()
    request.session.pop("fuse_signup_email", None)
    request.session.pop("fuse_signup_verified", None)
    return JsonResponse({"ok": True, "authenticated": True, "user": _user_payload(user)}, status=201)


def _user_payload(user):
    identity = GoogleIdentity.objects.filter(user=user).first()
    google_verified = identity is not None
    return {
        "id": user.pk,
        "username": user.get_username(),
        "email": user.email,
        "email_verified": identity.email_activated if identity else True,
        "auth_provider": "google" if google_verified else "password",
        "profile_complete": identity.profile_complete if identity else True,
        "email_activated": identity.email_activated if identity else True,
    }


@require_POST
def password_login(request):
    import json
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    identifier = str(data.get("email", data.get("identifier", ""))).strip()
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


@login_required(login_url="/")
@require_POST
def google_complete_profile(request):
    try:
        data = json.loads(request.body or "{}")
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    identity = GoogleIdentity.objects.filter(user=request.user).first()
    if not identity:
        return _json_error("google_account_required", 403)
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    if not re.fullmatch(r"[A-Za-z0-9_]{4,24}", username):
        return _json_error("invalid_username")
    if len(password) > 128 or len(password) < 10 or not (
        re.search(r"[a-z]", password) and re.search(r"[A-Z]", password)
        and re.search(r"\d", password) and re.search(r"[^A-Za-z0-9]", password)
    ):
        return _json_error("weak_password")
    try:
        validate_password(password, user=request.user)
    except ValidationError:
        return _json_error("weak_password")
    User = get_user_model()
    if User.objects.exclude(pk=request.user.pk).filter(username__iexact=username).exists():
        return _json_error("username_taken", 409)
    request.user.username = username
    request.user.set_password(password)
    request.user.save(update_fields=["username", "password"])
    update_session_auth_hash(request, request.user)
    identity.profile_complete = True
    identity.save(update_fields=["profile_complete"])
    return JsonResponse({"ok": True, "authenticated": True, "user": _user_payload(request.user)})


@login_required(login_url="/")
@require_POST
def request_google_activation(request):
    identity = GoogleIdentity.objects.filter(user=request.user).first()
    if not identity:
        return _json_error("google_account_required", 403)
    if identity.email_activated:
        return JsonResponse({"ok": True, "already_activated": True})
    token = signing.dumps(request.user.pk, salt="fuse-google-email-activation")
    activation_url = request.build_absolute_uri(reverse("google_activate", kwargs={"token": token}))
    try:
        sent = send_mail(
            "فعال‌سازی حساب FUSE",
            f"برای فعال‌سازی ایمیل حساب FUSE خود، این پیوند را باز کن:\n{activation_url}\nاین پیوند تا ۲۴ ساعت معتبر است.",
            settings.DEFAULT_FROM_EMAIL,
            [identity.email],
            fail_silently=False,
        )
        if sent != 1:
            raise RuntimeError("Email was not accepted")
    except Exception:
        return _json_error("email_delivery_unavailable", 503)
    return JsonResponse({"ok": True, "sent": True})


@require_GET
def activate_google_email(request, token):
    try:
        user_id = signing.loads(token, salt="fuse-google-email-activation", max_age=86400)
    except signing.BadSignature:
        return HttpResponseRedirect("/?auth=activation_error")
    identity = GoogleIdentity.objects.filter(user_id=user_id).first()
    if not identity:
        return HttpResponseRedirect("/?auth=activation_error")
    identity.email_activated = True
    identity.save(update_fields=["email_activated"])
    return HttpResponseRedirect("/?auth=google_activated")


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
    requested_next = request.GET.get("next", "")
    if requested_next.startswith("/") and not requested_next.startswith("//") and "\\" not in requested_next:
        request.session["google_oauth_next"] = requested_next
    else:
        request.session["google_oauth_next"] = "/app/"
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
    next_path = request.session.pop("google_oauth_next", "/app/")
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
            username = f"fuse_{secrets.token_hex(5)}"
            user = User.objects.create_user(username=username, email=email, password=None)
            user.set_unusable_password()
            user.save(update_fields=["password"])
            GoogleIdentity.objects.create(user=user, google_sub=google_sub, email=email, profile_complete=False, email_activated=False)
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        identity = GoogleIdentity.objects.filter(user=user).first()
        if not identity or identity.profile_complete:
            return HttpResponseRedirect(next_path)
        return HttpResponseRedirect("/?" + urlencode({"auth": "google_profile", "next": next_path}))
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
import random
import re
import secrets
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from django.views.decorators.http import require_http_methods

BADGE_CATALOG = [
    {"id": "founder", "label": "بنیان‌گذار FUSE", "desc": "سازنده و تیم اصلی FUSE", "from": "#f6d365", "to": "#fda085"},
    {"id": "verified", "label": "حساب تأییدشده", "desc": "ایمیل این حساب با Google تأیید شده است", "from": "#4facfe", "to": "#00f2fe"},
    {"id": "pioneer", "label": "پیشگام", "desc": "از نخستین روزهای FUSE همراه ما بوده", "from": "#a18cd1", "to": "#fbc2eb"},
    {"id": "architect", "label": "معمار کامیونیتی", "desc": "حداقل یک سرور ساخته است", "from": "#43e97b", "to": "#38f9d7"},
    {"id": "moderator", "label": "مدیر صحنه", "desc": "مدیر دست‌کم یک سرور است", "from": "#fa709a", "to": "#fee140"},
    {"id": "gamer", "label": "گیمر", "desc": "بخشی از دنیای گیمینگ FUSE", "from": "#7c5cff", "to": "#38bdf8"},
]
BADGES = {b["id"]: b for b in BADGE_CATALOG}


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
    from bots.models import Bot
    bot_profile = Bot.objects.filter(bot_user=user).only("name").first()
    return {
        "id": user.pk, "username": user.get_username(),
        "display_name": profile.display_name, "bio": profile.bio,
        "status_text": profile.status_text, "avatar_data": profile.avatar_data,
        "banner_data": profile.banner_data,
        "is_bot": bot_profile is not None,
        "bot_name": bot_profile.name if bot_profile else "",
    }


ATTACH_LIMITS = {"image": 900000, "audio": 1400000, "file": 900000}


def _attachment_valid(kind, data_url):
    if kind not in ATTACH_LIMITS or not isinstance(data_url, str):
        return False
    if len(data_url) > ATTACH_LIMITS[kind]:
        return False
    if kind == "image":
        return bool(re.fullmatch(r"data:image/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}", data_url))
    if kind == "audio":
        return bool(re.fullmatch(r"data:audio/(?:webm|ogg|mpeg|mp4|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}", data_url))
    return bool(re.fullmatch(r"data:(?:application|file|text)/[A-Za-z0-9.+-]+;base64,[A-Za-z0-9+/]+={0,2}", data_url))


def _reaction_summary(obj, user_id):
    summary = {}
    for reaction in obj.reactions.select_related("user"):
        entry = summary.setdefault(reaction.emoji, {"emoji": reaction.emoji, "count": 0, "mine": False})
        entry["count"] += 1
        if reaction.user_id == user_id:
            entry["mine"] = True
    return list(summary.values())


def _extra_payload(m, user_id):
    """Rich-content payload: polls, raffles, location and music cards."""
    extra = m.extra_data if isinstance(m.extra_data, dict) else {}
    if not extra:
        return None
    out = dict(extra)
    field = "channel_message" if isinstance(m, ChannelMessage) else "message"
    if extra.get("type") == "poll":
        options = list(extra.get("options") or [])
        counts = [0] * len(options)
        my = None
        votes = PollVote.objects.filter(**{field: m})
        total = 0
        for vote in votes:
            if 0 <= vote.choice < len(options):
                counts[vote.choice] += 1
                total += 1
                if vote.user_id == user_id:
                    my = vote.choice
        out.update({"counts": counts, "total": total, "my_vote": my})
    elif extra.get("type") == "raffle":
        joined = PollVote.objects.filter(**{field: m}).count()
        mine = PollVote.objects.filter(**{field: m}, user_id=user_id).exists()
        out.update({"joined": joined, "i_joined": mine})
    return out


def _message_dict(m, request):
    reply = m.reply_to
    reply_payload = None
    if reply is not None:
        author_profile = UserSettings.objects.filter(user=reply.sender).first()
        reply_payload = {"id": reply.pk,
                         "author": (author_profile.display_name if author_profile and author_profile.display_name else reply.sender.get_username()),
                         "content": (reply.attachment_name if not reply.content and reply.attachment_kind else reply.content)[:140],
                         "has_attachment": bool(reply.attachment_kind)}
    return {"id": m.pk, "content": m.content,
            "created_at": m.created_at.isoformat(),
            "edited_at": m.edited_at.isoformat() if m.edited_at else None,
            "sender": {**_public_user_payload(m.sender)},
            "is_mine": m.sender_id == request.user.id,
            "attachment": ({"kind": m.attachment_kind, "data": m.attachment_data, "name": m.attachment_name} if m.attachment_kind else None),
            "reply_to": reply_payload,
            "extra": _extra_payload(m, request.user.id),
            "reactions": _reaction_summary(m, request.user.id)}


def _badges_for(user):
    earned = []
    if user.pk == 1:
        earned.append("founder")
    if GoogleIdentity.objects.filter(user=user).exists():
        earned.append("verified")
    if getattr(user, "date_joined", None) and user.date_joined.year <= 2026:
        earned.append("pioneer")
    if Server.objects.filter(owner=user).exists():
        earned.append("architect")
    if ServerMember.objects.filter(user=user, role="admin").exists() or ServerMember.objects.filter(user=user, roles__is_admin=True).exists() or ServerMember.objects.filter(user=user, role_ref__is_admin=True).exists():
        earned.append("moderator")
    earned.append("gamer")
    return [{"id": key, **BADGES[key]} for key in earned]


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
                     "members": [_public_user_payload(u) for u in peers],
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
    qs = c.messages.select_related("sender", "reply_to__sender").order_by("-created_at", "-id")
    if before: qs = qs.filter(pk__lt=before)
    items = list(qs[:60])
    ConversationMember.objects.filter(conversation=c, user=request.user).update(last_read_at=timezone.now())
    return JsonResponse({"messages": [_message_dict(m, request) for m in reversed(items)]})


@login_required(login_url="/")
@require_POST
def api_send_message(request, conversation_id):
    c = _member_conversation(request.user, conversation_id)
    if not c: return _json_error("conversation_not_found", 404)
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if len(content) > 4000: return _json_error("message_too_long")
    attachment = (data or {}).get("attachment")
    attach_kind = attach_data = attach_name = ""
    if isinstance(attachment, dict) and attachment.get("data"):
        attach_kind = str(attachment.get("kind", "")).lower()
        attach_data = str(attachment.get("data", ""))
        attach_name = str(attachment.get("name", "")).strip()[:120]
        if not _attachment_valid(attach_kind, attach_data): return _json_error("invalid_attachment")
    extra = _clean_extra(data)
    if extra is None: return _json_error("invalid_extra")
    if extra.get("type") == "music" and attach_kind != "audio": return _json_error("invalid_attachment")
    if not content and not attach_data and not extra: return _json_error("empty_message")
    reply_to = None
    reply_id = (data or {}).get("reply_to")
    if reply_id:
        reply_to = Message.objects.filter(pk=reply_id, conversation=c).first()
        if not reply_to: return _json_error("reply_not_found", 404)
    m = Message.objects.create(conversation=c, sender=request.user, content=content,
                               reply_to=reply_to, attachment_data=attach_data,
                               attachment_kind=attach_kind, attachment_name=attach_name,
                               extra_data=extra)
    Conversation.objects.filter(pk=c.pk).update(updated_at=timezone.now())
    return JsonResponse({"message": _message_dict(m, request)}, status=201)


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


TOPIC_KINDS = ("text", "news", "stage")
HEX_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")


def _member_roles(member):
    if not member:
        return []
    roles = list(member.roles.all())
    if member.role_ref_id and all(role.pk != member.role_ref_id for role in roles):
        legacy = Role.objects.filter(pk=member.role_ref_id).first()
        if legacy:
            roles.append(legacy)
    return roles


def _member_has_perm(member, perm):
    return any(_role_has_perm(role, perm) for role in _member_roles(member))


def _server_admin(user, server):
    member = ServerMember.objects.filter(server=server, user=user).first()
    if not member:
        return False, member
    role_admin = any(role.is_admin for role in _member_roles(member))
    return member.role in ("owner", "admin") or role_admin, member


def _server_can(user, server, perm=None):
    """Granular permission check: owner/legacy-admin pass everything; otherwise
    role.is_admin or a specific role permission flag (manage_channels, manage_roles,
    manage_members, manage_stage, post_news, manage_reactions)."""
    allowed, member = _server_admin(user, server)
    if allowed:
        return True, member
    if member and perm and _member_has_perm(member, perm):
        return True, member
    return False, member


def _role_has_perm(role, perm):
    return bool(role and (role.is_admin or (role.perms or {}).get(perm)))


def _clean_perms(value):
    if not isinstance(value, dict):
        return None
    out = {}
    for key, val in value.items():
        if key in ROLE_PERMS and isinstance(val, bool):
            out[key] = val
    return out


def _member_can_view_channel(channel, member):
    if member is None:
        return False
    if member.role in ("owner", "admin") or _member_has_perm(member, "manage_channels"):
        return True
    overrides = [(channel.perm_overrides or {}).get(str(role.pk), {}) for role in _member_roles(member)]
    if any(item.get("view") is False for item in overrides):
        return False
    return True


def _member_can_send_channel(channel, member):
    if member is None:
        return False
    if member.role in ("owner", "admin") or _member_has_perm(member, "manage_channels"):
        return True
    overrides = [(channel.perm_overrides or {}).get(str(role.pk), {}) for role in _member_roles(member)]
    if any(item.get("send") is False for item in overrides):
        return False
    return True


def _role_payload(role):
    return {"id": role.pk, "name": role.name, "color": role.color,
            "is_admin": role.is_admin, "perms": role.perms or {}, "position": role.position}


@login_required(login_url="/")
@require_GET
def api_servers(request):
    qs = Server.objects.filter(memberships__user=request.user).prefetch_related("channels", "roles")
    now = timezone.now()
    servers = []
    for server in qs:
        memberships = list(server.memberships.select_related("user", "role_ref").prefetch_related("roles"))
        members = []
        online_count = 0
        for membership in memberships:
            profile = UserSettings.objects.filter(user=membership.user).first()
            online = bool(profile and profile.show_online_status and membership.last_seen_at and membership.last_seen_at >= now - timedelta(seconds=90))
            if online:
                online_count += 1
            member_roles = _member_roles(membership)
            role_admin = any(role.is_admin for role in member_roles)
            members.append({"id": membership.user_id, "membership_id": membership.pk,
                "username": membership.user.get_username(),
                "display_name": (profile.display_name if profile and profile.display_name else membership.user.get_username()),
                "avatar_data": profile.avatar_data if profile else "",
                "role": membership.role,
                "membership_role": membership.role,
                "role_id": membership.role_ref_id,
                "role_ids": [role.pk for role in member_roles],
                "role_names": [role.name for role in member_roles],
                "role_colors": [role.color for role in member_roles],
                "role_name": " · ".join(role.name for role in member_roles),
                "role_color": (member_roles[0].color if member_roles else ""),
                "is_admin": membership.role in ("owner", "admin") or role_admin,
                "online": online})
        members.sort(key=lambda m: (not m["online"], 0 if m["role"] == "owner" else (1 if m["is_admin"] else 2), m["display_name"].lower()))
        my_membership = next((mm for mm in memberships if mm.user_id == request.user.id), None)
        can_manage_channels = my_membership is not None and (my_membership.role in ("owner", "admin") or _member_has_perm(my_membership, "manage_channels"))
        channels = []
        for channel in server.channels.all():
            if not can_manage_channels and not _member_can_view_channel(channel, my_membership):
                continue
            channels.append({"id": channel.pk, "name": channel.name, "topic": channel.topic, "kind": channel.kind,
                             "group_id": channel.group_id, "position": channel.position,
                             "perm_overrides": channel.perm_overrides or {}})
        bans = []
        if my_membership is not None and (my_membership.role == "owner" or _member_has_perm(my_membership, "manage_members")):
            bans = [{"id": ban.pk, "user_id": ban.user_id, "username": ban.user.get_username(),
                     "reason": ban.reason, "created_at": ban.created_at.isoformat()} for ban in server.bans.select_related("user")]
        my_perms = {"manage_channels": False, "manage_roles": False, "manage_members": False,
                    "manage_stage": False, "post_news": False, "manage_reactions": False}
        if my_membership is not None:
            for perm in my_perms:
                allowed, _ = _server_can(request.user, server, perm)
                my_perms[perm] = allowed
        servers.append({"id": server.pk, "name": server.name, "description": server.description,
            "member_count": len(memberships), "online_count": online_count, "is_owner": server.owner_id == request.user.id,
            "invite_code": server.invite_code, "image_data": server.image_data, "members": members,
            "allowed_reactions": server.allowed_reactions or [], "bans": bans, "my_perms": my_perms,
            "roles": [_role_payload(role) for role in server.roles.all()],
            "groups": [{"id": group.pk, "name": group.name, "position": group.position} for group in server.channel_groups.all()],
            "channels": channels})
    return JsonResponse({"servers": servers})


@login_required(login_url="/")
@require_POST
def api_presence_heartbeat(request):
    ServerMember.objects.filter(user=request.user).update(last_seen_at=timezone.now())
    return JsonResponse({"ok": True})


@login_required(login_url="/")
@require_http_methods(["PATCH"])
def api_server_update(request, server_id):
    server = Server.objects.filter(pk=server_id, owner=request.user).first()
    if not server:
        return _json_error("server_not_found", 404)
    data = _body(request) or {}
    if "name" in data:
        name = str(data["name"]).strip()
        if not 2 <= len(name) <= 80:
            return _json_error("invalid_server_name")
        server.name = name
    if "description" in data:
        server.description = str(data["description"]).strip()[:240]
    if "image_data" in data:
        image_data = str(data["image_data"] or "")
        if image_data and not _image_data_valid(image_data, 600000):
            return _json_error("invalid_server_image")
        server.image_data = image_data
    server.save()
    return JsonResponse({"ok": True, "name": server.name, "description": server.description, "image_data": server.image_data})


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
    if ServerBan.objects.filter(server=server, user=request.user).exists():
        return _json_error("banned_from_server", 403)
    ServerMember.objects.get_or_create(server=server, user=request.user)
    return JsonResponse({"id": server.pk, "name": server.name})


@login_required(login_url="/")
@require_POST
def api_channel_create(request, server_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    is_admin, _membership = _server_can(request.user, server, "manage_channels")
    if not is_admin:
        return _json_error("permission_denied", 403)
    data = _body(request)
    name = re.sub(r"\s+", " ", str((data or {}).get("name", ""))).strip()[:80]
    if not name: return _json_error("invalid_channel_name")
    topic = str((data or {}).get("topic", "")).strip()[:180]
    kind = str((data or {}).get("kind", "text")).lower()
    if kind not in TOPIC_KINDS: return _json_error("invalid_topic_kind")
    group = None
    group_id = (data or {}).get("group_id")
    if group_id:
        group = ChannelGroup.objects.filter(pk=group_id, server=server).first()
        if not group: return _json_error("group_not_found", 404)
    position = int((data or {}).get("position", 0) or 0)
    if Channel.objects.filter(server=server, name__iexact=name).exists():
        return _json_error("channel_name_taken", 409)
    channel = Channel.objects.create(server=server, name=name, topic=topic, kind=kind, group=group, position=position)
    return JsonResponse({"id": channel.pk, "name": channel.name, "topic": channel.topic, "kind": channel.kind, "group_id": channel.group_id}, status=201)


@login_required(login_url="/")
@require_http_methods(["PATCH", "DELETE"])
def api_channel_update(request, server_id, channel_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    is_admin, _membership = _server_can(request.user, server, "manage_channels")
    if not is_admin:
        return _json_error("permission_denied", 403)
    channel = Channel.objects.filter(pk=channel_id, server=server).first()
    if not channel: return _json_error("channel_not_found", 404)
    if request.method == "DELETE":
        channel.delete()
        return JsonResponse({"ok": True})
    data = _body(request) or {}
    if "name" in data:
        name = re.sub(r"\s+", " ", str(data["name"])).strip()[:80]
        if not name: return _json_error("invalid_channel_name")
        if Channel.objects.filter(server=server, name__iexact=name).exclude(pk=channel.pk).exists():
            return _json_error("channel_name_taken", 409)
        channel.name = name
    if "topic" in data:
        channel.topic = str(data["topic"]).strip()[:180]
    if "kind" in data:
        kind = str(data["kind"]).lower()
        if kind not in TOPIC_KINDS: return _json_error("invalid_topic_kind")
        channel.kind = kind
    if "perm_overrides" in data:
        raw = data["perm_overrides"]
        if not isinstance(raw, dict): return _json_error("invalid_override")
        role_ids = {str(role.pk) for role in server.roles.all()}
        clean = {}
        for role_key, value in raw.items():
            if str(role_key) not in role_ids: return _json_error("invalid_override")
            if not isinstance(value, dict): return _json_error("invalid_override")
            entry = {}
            if "view" in value and not isinstance(value["view"], bool): return _json_error("invalid_override")
            if "send" in value and not isinstance(value["send"], bool): return _json_error("invalid_override")
            if "view" in value: entry["view"] = value["view"]
            if "send" in value: entry["send"] = value["send"]
            if entry: clean[str(role_key)] = entry
        channel.perm_overrides = clean
    if "group_id" in data:
        group_id = data["group_id"]
        if group_id in (None, "", 0):
            channel.group = None
        else:
            group = ChannelGroup.objects.filter(pk=group_id, server=server).first()
            if not group: return _json_error("group_not_found", 404)
            channel.group = group
    if "position" in data:
        channel.position = max(0, int(data["position"] or 0))
    channel.save()
    return JsonResponse({"ok": True, "channel": {"id": channel.pk, "name": channel.name, "topic": channel.topic,
                                                  "kind": channel.kind, "group_id": channel.group_id, "position": channel.position,
                                                  "perm_overrides": channel.perm_overrides or {}}})


@login_required(login_url="/")
@require_POST
def api_server_groups(request, server_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    is_admin, _membership = _server_can(request.user, server, "manage_channels")
    if not is_admin:
        return _json_error("permission_denied", 403)
    data = _body(request)
    name = str((data or {}).get("name", "")).strip()[:60]
    if not name: return _json_error("invalid_group_name")
    if ChannelGroup.objects.filter(server=server, name__iexact=name).exists():
        return _json_error("group_name_taken", 409)
    position = int((data or {}).get("position", 0) or 0)
    group = ChannelGroup.objects.create(server=server, name=name, position=position)
    return JsonResponse({"group": {"id": group.pk, "name": group.name, "position": group.position}}, status=201)


@login_required(login_url="/")
@require_http_methods(["PATCH", "DELETE"])
def api_server_group_action(request, server_id, group_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    is_admin, _membership = _server_can(request.user, server, "manage_channels")
    if not is_admin:
        return _json_error("permission_denied", 403)
    group = ChannelGroup.objects.filter(pk=group_id, server=server).first()
    if not group: return _json_error("group_not_found", 404)
    if request.method == "DELETE":
        group.delete()
        return JsonResponse({"ok": True})
    data = _body(request) or {}
    if "name" in data:
        name = str(data["name"]).strip()[:60]
        if not name: return _json_error("invalid_group_name")
        if ChannelGroup.objects.filter(server=server, name__iexact=name).exclude(pk=group.pk).exists():
            return _json_error("group_name_taken", 409)
        group.name = name
    if "position" in data:
        group.position = max(0, int(data["position"] or 0))
    group.save()
    return JsonResponse({"ok": True, "group": {"id": group.pk, "name": group.name, "position": group.position}})


@login_required(login_url="/")
@require_POST
def api_invite_regenerate(request, server_id):
    server = Server.objects.filter(pk=server_id, owner=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    server.invite_code = secrets.token_urlsafe(12)
    server.save(update_fields=["invite_code"])
    return JsonResponse({"ok": True, "invite_code": server.invite_code})


def _member_channel(user, channel_id):
    return Channel.objects.filter(pk=channel_id, server__memberships__user=user).first()


def _touch_stage_viewer(channel, user):
    now = timezone.now().timestamp()
    viewers = dict(channel.stage_viewers or {})
    key = str(user.pk)
    previous = viewers.get(key, 0)
    try:
        previous = float(previous)
    except (TypeError, ValueError):
        previous = 0
    if now - previous < 8:
        return
    viewers = {
        str(uid): seen for uid, seen in viewers.items()
        if str(uid).isdigit() and now - float(seen) <= 45
    }
    viewers[key] = now
    channel.stage_viewers = viewers
    channel.save(update_fields=["stage_viewers"])


def _stage_payload(channel, request):
    server = channel.server
    member = ServerMember.objects.filter(server=server, user=request.user).first()
    speaker_ids = [int(pk) for pk in (channel.stage_speakers or [])]
    hand_ids = [int(pk) for pk in (channel.stage_hands or [])]
    muted_ids = [int(pk) for pk in (channel.stage_muted or [])]
    speaker_users = {u.pk: u for u in get_user_model().objects.filter(pk__in=set(speaker_ids) | set(hand_ids))}
    uid = request.user.id
    can_manage = member is not None and (member.role in ("owner", "admin") or _member_has_perm(member, "manage_stage"))
    am_speaker = uid in speaker_ids
    camera_user = None
    if channel.stage_camera_user and channel.stage_camera_user in speaker_users:
        cam = speaker_users[channel.stage_camera_user]
        profile = UserSettings.objects.filter(user=cam).first()
        camera_user = {"id": cam.pk, "username": cam.get_username(),
                       "display_name": (profile.display_name if profile and profile.display_name else cam.get_username())}
    speakers = []
    for pk in speaker_ids:
        if pk not in speaker_users:
            continue
        payload = _public_user_payload(speaker_users[pk])
        payload["muted"] = pk in muted_ids
        speakers.append(payload)
    hands = [_public_user_payload(speaker_users[pk]) for pk in hand_ids if pk in speaker_users]
    now = timezone.now().timestamp()
    active_viewer_ids = []
    for raw_id, seen in (channel.stage_viewers or {}).items():
        try:
            if now - float(seen) <= 45:
                active_viewer_ids.append(int(raw_id))
        except (TypeError, ValueError):
            continue
    audience_ids = set(active_viewer_ids) - set(speaker_ids)
    audience_users = get_user_model().objects.filter(
        pk__in=audience_ids,
        server_memberships__server=server,
    ).distinct()
    audience = []
    for viewer in audience_users:
        payload = _public_user_payload(viewer)
        payload["online"] = True
        audience.append(payload)
    audience.sort(key=lambda item: (item["display_name"] or item["username"]).lower())
    return {"speakers": speakers,
            "hands": hands,
            "audience": audience,
            "am_on_stage": am_speaker,
            "am_muted": uid in muted_ids,
            "chat_locked": bool(channel.stage_chat_locked),
            "camera_user": camera_user,
            "frame": None,
            "my_hand": uid in hand_ids,
            "can_join": can_manage,
            "can_manage": can_manage,
            "can_speak_text": can_manage or not channel.stage_chat_locked}


def _latest_stage_frame(channel):
    latest = channel.stage_chunks.filter(kind="frame").order_by("-id").first()
    if not latest:
        return None
    return {"user_id": latest.user_id, "data": latest.data}


@login_required(login_url="/")
@require_GET
def api_channel_messages(request, channel_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    member = ServerMember.objects.filter(server=channel.server, user=request.user).first()
    if not _member_can_view_channel(channel, member):
        return _json_error("topic_no_access", 403)
    try: stream_after = int(request.GET.get("stream_after", "0"))
    except ValueError: stream_after = 0
    items = channel.messages.select_related("sender", "reply_to__sender").order_by("-created_at", "-id")[:60]
    stage = None
    if channel.kind == "stage":
        _touch_stage_viewer(channel, request.user)
        stage = _stage_payload(channel, request)
        chunks = channel.stage_chunks.filter(kind="audio", id__gt=stream_after).order_by("-id")[:6]
        stage["stream"] = [{"seq": chunk.pk, "user_id": chunk.user_id, "data": chunk.data} for chunk in reversed(chunks)]
        stage["frame"] = _latest_stage_frame(channel)
    return JsonResponse({"messages": [_message_dict(m, request) for m in reversed(list(items))], "stage": stage})


@login_required(login_url="/")
@require_POST
def api_channel_stage(request, channel_id):
    channel = _member_channel(request.user, channel_id)
    if not channel or channel.kind != "stage": return _json_error("channel_not_found", 404)
    data = _body(request) or {}
    action = str(data.get("action", ""))
    can_manage, _membership = _server_can(request.user, channel.server, "manage_stage")
    speakers = [int(pk) for pk in (channel.stage_speakers or [])]
    hands = [int(pk) for pk in (channel.stage_hands or [])]
    muted = [int(pk) for pk in (channel.stage_muted or [])]
    uid = request.user.id
    if action == "join":
        if not can_manage: return _json_error("stage_speakers_admin_only", 403)
        if uid not in speakers: speakers.append(uid)
        hands = [pk for pk in hands if pk != uid]
        muted = [pk for pk in muted if pk != uid]
    elif action == "leave":
        speakers = [pk for pk in speakers if pk != uid]
        if channel.stage_camera_user == uid:
            channel.stage_camera_user = None
    elif action == "hand_up":
        if uid not in hands: hands.append(uid)
    elif action == "hand_down":
        hands = [pk for pk in hands if pk != uid]
    elif action == "invite_speaker":
        if not can_manage: return _json_error("permission_denied", 403)
        target = int(data.get("user_id", 0) or 0)
        if target and target not in speakers: speakers.append(target)
        hands = [pk for pk in hands if pk != target]
        muted = [pk for pk in muted if pk != target]
    elif action == "remove_speaker":
        if not can_manage: return _json_error("permission_denied", 403)
        target = int(data.get("user_id", 0) or 0)
        speakers = [pk for pk in speakers if pk != target]
        if channel.stage_camera_user == target:
            channel.stage_camera_user = None
    elif action == "mute":
        if not can_manage: return _json_error("permission_denied", 403)
        target = int(data.get("user_id", 0) or 0)
        if target and target not in muted: muted.append(target)
    elif action == "unmute":
        if not can_manage: return _json_error("permission_denied", 403)
        target = int(data.get("user_id", 0) or 0)
        muted = [pk for pk in muted if pk != target]
    elif action == "lock_chat":
        if not can_manage: return _json_error("permission_denied", 403)
        channel.stage_chat_locked = True
    elif action == "unlock_chat":
        if not can_manage: return _json_error("permission_denied", 403)
        channel.stage_chat_locked = False
    elif action == "camera_on":
        if uid not in speakers: return _json_error("permission_denied", 403)
        channel.stage_camera_user = uid
    elif action == "camera_off":
        if not can_manage and channel.stage_camera_user != uid: return _json_error("permission_denied", 403)
        channel.stage_camera_user = None
    else:
        return _json_error("invalid_stage_action")
    channel.stage_speakers = speakers
    channel.stage_hands = hands
    channel.stage_muted = muted
    channel.save(update_fields=["stage_speakers", "stage_hands", "stage_muted",
                                "stage_chat_locked", "stage_camera_user"])
    return JsonResponse({"ok": True})


@login_required(login_url="/")
@require_POST
def api_channel_stage_stream(request, channel_id):
    """Stage live-audio chunks: speakers push ~2s webm chunks, listeners pull by seq."""
    channel = _member_channel(request.user, channel_id)
    if not channel or channel.kind != "stage": return _json_error("channel_not_found", 404)
    data = _body(request) or {}
    kind = str(data.get("kind", "audio")).lower()
    payload = str(data.get("data", ""))
    uid = request.user.id
    speakers = [int(pk) for pk in (channel.stage_speakers or [])]
    muted = [int(pk) for pk in (channel.stage_muted or [])]
    if kind == "audio":
        if uid not in speakers or uid in muted: return _json_error("permission_denied", 403)
        if not re.fullmatch(r"data:audio/(?:webm|ogg|mpeg|mp4|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}", payload) or len(payload) > 220000:
            return _json_error("invalid_attachment")
    elif kind == "frame":
        if channel.stage_camera_user != uid: return _json_error("permission_denied", 403)
        if not re.fullmatch(r"data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}", payload) or len(payload) > 160000:
            return _json_error("invalid_attachment")
    else:
        return _json_error("invalid_stage_action")
    chunk = StageChunk.objects.create(channel=channel, user=request.user, kind=kind, data=payload)
    keep = list(channel.stage_chunks.filter(kind=kind).order_by("-id")[:24])
    channel.stage_chunks.exclude(pk__in=[k.pk for k in keep]).filter(kind=kind).delete()
    return JsonResponse({"ok": True, "seq": chunk.pk})


def _clean_extra(data, is_admin=False):
    """Validate rich-content payloads (poll / raffle / location / music)."""
    extra = (data or {}).get("extra")
    if extra in (None, {}, ""):
        return {}
    if not isinstance(extra, dict):
        return None
    kind = str(extra.get("type", ""))
    if kind == "poll":
        question = str(extra.get("question", "")).strip()[:180]
        options = [str(o).strip()[:80] for o in (extra.get("options") or []) if str(o).strip()][:10]
        if not question or len(options) < 2:
            return None
        return {"type": "poll", "question": question, "options": options}
    if kind == "raffle":
        prize = str(extra.get("prize", "")).strip()[:140]
        winners = extra.get("winners_count", 1)
        try:
            winners = max(1, min(10, int(winners)))
        except (TypeError, ValueError):
            return None
        if not prize:
            return None
        return {"type": "raffle", "prize": prize, "winners_count": winners}
    if kind == "location":
        try:
            lat = round(float(extra.get("lat")), 6)
            lng = round(float(extra.get("lng")), 6)
        except (TypeError, ValueError):
            return None
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            return None
        label = str(extra.get("label", "")).strip()[:120]
        return {"type": "location", "lat": lat, "lng": lng, "label": label}
    if kind == "music":
        title = str(extra.get("title", "")).strip()[:120]
        artist = str(extra.get("artist", "")).strip()[:120]
        if not title:
            return None
        return {"type": "music", "title": title, "artist": artist}
    return None


@login_required(login_url="/")
@require_POST
def api_channel_send(request, channel_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    member = ServerMember.objects.filter(server=channel.server, user=request.user).first()
    if channel.kind == "news":
        allowed, _m = _server_can(request.user, channel.server, "post_news")
        if not allowed or not _member_can_send_channel(channel, member):
            return _json_error("topic_post_restricted", 403)
    elif channel.kind == "stage":
        can_manage, _m = _server_can(request.user, channel.server, "manage_stage")
        chat_allowed = can_manage or not channel.stage_chat_locked
        if not chat_allowed or not _member_can_send_channel(channel, member):
            return _json_error("topic_post_restricted", 403)
    else:
        if not _member_can_send_channel(channel, member):
            return _json_error("topic_post_restricted", 403)
    data = _body(request)
    content = str((data or {}).get("content", "")).strip()
    if len(content) > 4000: return _json_error("message_too_long")
    attachment = (data or {}).get("attachment")
    attach_kind = attach_data = attach_name = ""
    if isinstance(attachment, dict) and attachment.get("data"):
        attach_kind = str(attachment.get("kind", "")).lower()
        attach_data = str(attachment.get("data", ""))
        attach_name = str(attachment.get("name", "")).strip()[:120]
        if not _attachment_valid(attach_kind, attach_data): return _json_error("invalid_attachment")
    extra = _clean_extra(data)
    if extra is None: return _json_error("invalid_extra")
    if not content and not attach_data and not extra: return _json_error("empty_message")
    if extra.get("type") == "music" and attach_kind != "audio":
        return _json_error("invalid_attachment")
    reply_to = None
    reply_id = (data or {}).get("reply_to")
    if reply_id:
        reply_to = ChannelMessage.objects.filter(pk=reply_id, channel=channel).first()
        if not reply_to: return _json_error("reply_not_found", 404)
    m = ChannelMessage.objects.create(channel=channel, sender=request.user, content=content,
                                      reply_to=reply_to, attachment_data=attach_data,
                                      attachment_kind=attach_kind, attachment_name=attach_name,
                                      extra_data=extra)
    return JsonResponse({"message": _message_dict(m, request)}, status=201)


@login_required(login_url="/")
@require_POST
def api_channel_react(request, channel_id, message_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    message = ChannelMessage.objects.filter(pk=message_id, channel=channel).first()
    if not message: return _json_error("message_not_found", 404)
    return _toggle_reaction(request, message)


@login_required(login_url="/")
@require_POST
def api_message_react(request, conversation_id, message_id):
    conversation = _member_conversation(request.user, conversation_id)
    if not conversation: return _json_error("conversation_not_found", 404)
    message = Message.objects.filter(pk=message_id, conversation=conversation).first()
    if not message: return _json_error("message_not_found", 404)
    return _toggle_reaction(request, message)


def _toggle_reaction(request, message):
    data = _body(request)
    emoji = str((data or {}).get("emoji", "")).strip()
    if not emoji or len(emoji) > 16: return _json_error("invalid_emoji")
    if isinstance(message, ChannelMessage):
        allowed = message.channel.server.allowed_reactions or []
        if allowed and emoji not in allowed:
            return _json_error("reaction_not_allowed", 403)
    field = "channel_message" if isinstance(message, ChannelMessage) else "message"
    existing = Reaction.objects.filter(**{field: message, "user": request.user, "emoji": emoji}).first()
    if existing:
        existing.delete()
    else:
        Reaction.objects.create(**{field: message, "user": request.user, "emoji": emoji})
    return JsonResponse({"ok": True, "reactions": _reaction_summary(message, request.user.id)})


def _vote_payload(m, request):
    return JsonResponse({"ok": True, "extra": _extra_payload(m, request.user.id)})


def _do_vote(request, m):
    data = _body(request) or {}
    extra = m.extra_data if isinstance(m.extra_data, dict) else {}
    field = "channel_message" if isinstance(m, ChannelMessage) else "message"
    if extra.get("type") == "poll":
        options = extra.get("options") or []
        try:
            choice = int(data.get("choice", -1))
        except (TypeError, ValueError):
            return _json_error("invalid_request")
        if not 0 <= choice < len(options): return _json_error("invalid_request")
        existing = PollVote.objects.filter(**{field: m, "user": request.user}).first()
        if existing and existing.choice == choice:
            existing.delete()
        elif existing:
            existing.choice = choice
            existing.save(update_fields=["choice"])
        else:
            PollVote.objects.create(**{field: m, "user": request.user, "choice": choice})
        return _vote_payload(m, request)
    if extra.get("type") == "raffle":
        existing = PollVote.objects.filter(**{field: m, "user": request.user}).first()
        if existing:
            existing.delete()
        else:
            PollVote.objects.create(**{field: m, "user": request.user, "choice": 0})
        return _vote_payload(m, request)
    return _json_error("invalid_request")


def _do_draw(request, m):
    extra = m.extra_data if isinstance(m.extra_data, dict) else {}
    if extra.get("type") != "raffle": return _json_error("invalid_request")
    if m.extra_data.get("winners"): return _json_error("raffle_already_drawn", 409)
    can_manage = False
    if isinstance(m, ChannelMessage):
        can_manage = m.sender_id == request.user.id or _server_can(request.user, m.channel.server, "manage_members")[0]
    else:
        can_manage = m.sender_id == request.user.id
    if not can_manage: return _json_error("permission_denied", 403)
    field = "channel_message" if isinstance(m, ChannelMessage) else "message"
    entries = list(PollVote.objects.filter(**{field: m}).select_related("user"))
    if len(entries) < 1: return _json_error("raffle_no_entries", 409)
    count = max(1, min(int(extra.get("winners_count", 1)), len(entries)))
    winners = random.sample(entries, count)
    User = get_user_model()
    users = {u.pk: u for u in User.objects.filter(pk__in=[w.user_id for w in winners])}
    payload = []
    for w in winners:
        u = users.get(w.user_id)
        if not u: continue
        profile = UserSettings.objects.filter(user=u).first()
        payload.append({"id": u.pk, "username": u.get_username(),
                        "display_name": (profile.display_name if profile and profile.display_name else u.get_username()),
                        "avatar_data": profile.avatar_data if profile else ""})
    m.extra_data = {**extra, "winners": payload, "drawn_at": timezone.now().isoformat()}
    m.save(update_fields=["extra_data"])
    return _vote_payload(m, request)


@login_required(login_url="/")
@require_POST
def api_channel_message_vote(request, channel_id, message_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    member = ServerMember.objects.filter(server=channel.server, user=request.user).first()
    if not _member_can_view_channel(channel, member): return _json_error("topic_no_access", 403)
    m = ChannelMessage.objects.filter(pk=message_id, channel=channel).first()
    if not m: return _json_error("message_not_found", 404)
    return _do_vote(request, m)


@login_required(login_url="/")
@require_POST
def api_channel_message_draw(request, channel_id, message_id):
    channel = _member_channel(request.user, channel_id)
    if not channel: return _json_error("channel_not_found", 404)
    m = ChannelMessage.objects.filter(pk=message_id, channel=channel).first()
    if not m: return _json_error("message_not_found", 404)
    return _do_draw(request, m)


@login_required(login_url="/")
@require_POST
def api_message_vote(request, conversation_id, message_id):
    conversation = _member_conversation(request.user, conversation_id)
    if not conversation: return _json_error("conversation_not_found", 404)
    m = Message.objects.filter(pk=message_id, conversation=conversation).first()
    if not m: return _json_error("message_not_found", 404)
    return _do_vote(request, m)


@login_required(login_url="/")
@require_POST
def api_message_draw(request, conversation_id, message_id):
    conversation = _member_conversation(request.user, conversation_id)
    if not conversation: return _json_error("conversation_not_found", 404)
    m = Message.objects.filter(pk=message_id, conversation=conversation).first()
    if not m: return _json_error("message_not_found", 404)
    return _do_draw(request, m)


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
@require_http_methods(["GET", "POST"])
def api_server_roles(request, server_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    if request.method == "GET":
        return JsonResponse({"roles": [_role_payload(role) for role in server.roles.all()]})
    allowed, _membership = _server_can(request.user, server, "manage_roles")
    if not allowed:
        return _json_error("permission_denied", 403)
    data = _body(request)
    if data is None: return _json_error("invalid_request")
    name = str(data.get("name", "")).strip()
    if not 2 <= len(name) <= 40: return _json_error("invalid_role_name")
    color = str(data.get("color", "#7c5cff")).strip()
    if not HEX_COLOR.fullmatch(color): return _json_error("invalid_role_color")
    is_admin = bool(data.get("is_admin", False))
    perms = _clean_perms(data.get("perms"))
    if data.get("perms") is not None and perms is None: return _json_error("invalid_setting")
    if Role.objects.filter(server=server, name__iexact=name).exists(): return _json_error("role_name_taken", 409)
    position = int(data.get("position", 0) or 0)
    role = Role.objects.create(server=server, name=name, color=color, is_admin=is_admin, perms=perms or {}, position=position)
    return JsonResponse({"role": _role_payload(role)}, status=201)


@login_required(login_url="/")
@require_http_methods(["PATCH", "DELETE"])
def api_server_role_action(request, server_id, role_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _membership = _server_can(request.user, server, "manage_roles")
    if not allowed:
        return _json_error("permission_denied", 403)
    role = Role.objects.filter(pk=role_id, server=server).first()
    if not role: return _json_error("role_not_found", 404)
    if request.method == "DELETE":
        role.delete()
        return JsonResponse({"ok": True})
    data = _body(request) or {}
    if "name" in data:
        name = str(data["name"]).strip()
        if not 2 <= len(name) <= 40: return _json_error("invalid_role_name")
        if Role.objects.filter(server=server, name__iexact=name).exclude(pk=role.pk).exists(): return _json_error("role_name_taken", 409)
        role.name = name
    if "color" in data:
        color = str(data["color"]).strip()
        if not HEX_COLOR.fullmatch(color): return _json_error("invalid_role_color")
        role.color = color
    if "is_admin" in data:
        if not isinstance(data["is_admin"], bool): return _json_error("invalid_setting")
        role.is_admin = data["is_admin"]
    if "perms" in data:
        perms = _clean_perms(data["perms"])
        if perms is None: return _json_error("invalid_setting")
        role.perms = perms
    if "position" in data:
        role.position = max(0, int(data["position"] or 0))
    role.save()
    return JsonResponse({"ok": True, "role": _role_payload(role)})


@login_required(login_url="/")
@require_http_methods(["PATCH"])
def api_server_member_role(request, server_id, member_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _actor = _server_can(request.user, server, "manage_members")
    if not allowed: return _json_error("permission_denied", 403)
    membership = ServerMember.objects.filter(pk=member_id, server=server).first()
    if not membership: return _json_error("member_not_found", 404)
    if membership.user_id == server.owner_id: return _json_error("owner_role_locked", 403)
    data = _body(request) or {}
    role_ids = data.get("role_ids")
    if role_ids is None:
        legacy_id = data.get("role_id")
        role_ids = [] if legacy_id in (None, "", 0) else [legacy_id]
    if not isinstance(role_ids, list) or len(role_ids) > 30:
        return _json_error("invalid_role_assignment")
    try:
        normalized_ids = list(dict.fromkeys(int(value) for value in role_ids))
    except (TypeError, ValueError):
        return _json_error("invalid_role_assignment")
    roles = list(Role.objects.filter(server=server, pk__in=normalized_ids))
    if len(roles) != len(normalized_ids):
        return _json_error("role_not_found", 404)
    membership.roles.set(roles)
    # Keep the first role mirrored for older clients and data consumers.
    membership.role_ref = roles[0] if roles else None
    membership.save(update_fields=["role_ref"])
    return JsonResponse({"ok": True, "role_id": roles[0].pk if roles else None,
                         "role_ids": [role.pk for role in roles],
                         "role": _role_payload(roles[0]) if roles else None,
                         "roles": [_role_payload(role) for role in roles]})


@login_required(login_url="/")
@require_POST
def api_server_member_kick(request, server_id, member_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _actor = _server_can(request.user, server, "manage_members")
    if not allowed: return _json_error("permission_denied", 403)
    membership = ServerMember.objects.filter(pk=member_id, server=server).first()
    if not membership: return _json_error("member_not_found", 404)
    if membership.user_id == server.owner_id or membership.user_id == request.user.id:
        return _json_error("permission_denied", 403)
    membership.delete()
    return JsonResponse({"ok": True})


@login_required(login_url="/")
@require_POST
def api_server_member_ban(request, server_id, member_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _actor = _server_can(request.user, server, "manage_members")
    if not allowed: return _json_error("permission_denied", 403)
    membership = ServerMember.objects.select_related("user").filter(pk=member_id, server=server).first()
    if not membership: return _json_error("member_not_found", 404)
    if membership.user_id == server.owner_id or membership.user_id == request.user.id:
        return _json_error("permission_denied", 403)
    data = _body(request) or {}
    reason = str(data.get("reason", "")).strip()[:180]
    ban, _created = ServerBan.objects.get_or_create(server=server, user=membership.user,
                                                   defaults={"reason": reason})
    membership.delete()
    return JsonResponse({"ok": True, "ban_id": ban.pk})


@login_required(login_url="/")
@require_POST
def api_server_unban(request, server_id, ban_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _actor = _server_can(request.user, server, "manage_members")
    if not allowed: return _json_error("permission_denied", 403)
    deleted, _ = ServerBan.objects.filter(pk=ban_id, server=server).delete()
    if not deleted: return _json_error("ban_not_found", 404)
    return JsonResponse({"ok": True})


@login_required(login_url="/")
@require_http_methods(["PATCH"])
def api_server_reactions(request, server_id):
    server = Server.objects.filter(pk=server_id, memberships__user=request.user).first()
    if not server: return _json_error("server_not_found", 404)
    allowed, _membership = _server_can(request.user, server, "manage_reactions")
    if not allowed: return _json_error("permission_denied", 403)
    data = _body(request) or {}
    reactions = data.get("allowed", [])
    if not isinstance(reactions, list) or len(reactions) > 40:
        return _json_error("invalid_setting")
    cleaned = []
    for emoji in reactions:
        emoji = str(emoji).strip()
        if not emoji or len(emoji) > 16: return _json_error("invalid_setting")
        if emoji not in cleaned: cleaned.append(emoji)
    server.allowed_reactions = cleaned
    server.save(update_fields=["allowed_reactions"])
    return JsonResponse({"ok": True, "allowed_reactions": cleaned})


WALLET_TOPUPS = (50000, 100000, 250000, 500000, 1000000)


@login_required(login_url="/")
@require_GET
def api_wallet(request):
    profile, _ = UserSettings.objects.get_or_create(user=request.user)
    rows = WalletTransaction.objects.filter(user=request.user)[:30]
    return JsonResponse({"balance": profile.wallet_balance,
                         "transactions": [{"id": row.pk, "amount": row.amount, "kind": row.kind,
                                           "note": row.note, "created_at": row.created_at.isoformat()} for row in rows]})


@login_required(login_url="/")
@require_POST
def api_wallet_topup(request):
    data = _body(request) or {}
    try:
        amount = int(data.get("amount", 0))
    except (TypeError, ValueError):
        return _json_error("invalid_request")
    if amount not in WALLET_TOPUPS:
        return _json_error("invalid_request")
    with transaction.atomic():
        profile, _ = UserSettings.objects.select_for_update().get_or_create(user=request.user)
        profile.wallet_balance += amount
        profile.save(update_fields=["wallet_balance"])
        WalletTransaction.objects.create(user=request.user, amount=amount, kind="topup", note="شارژ کیف پول")
    return JsonResponse({"ok": True, "balance": profile.wallet_balance})


@login_required(login_url="/")
@require_POST
def api_account_password(request):
    data = _body(request)
    if data is None: return _json_error("invalid_request")
    user = request.user
    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))
    if user.has_usable_password() and not user.check_password(current_password):
        return _json_error("wrong_current_password", 403)
    if len(new_password) < 8: return _json_error("weak_password")
    try:
        validate_password(new_password, user)
    except ValidationError:
        return _json_error("weak_password")
    user.set_password(new_password)
    user.save(update_fields=["password"])
    update_session_auth_hash(request, user)
    return JsonResponse({"ok": True})


@login_required(login_url="/")
@require_GET
def api_user_profile(request, user_id):
    User = get_user_model()
    user = User.objects.filter(pk=user_id).first()
    if not user: return _json_error("user_not_found", 404)
    profile, _ = UserSettings.objects.get_or_create(user=user)
    online = bool(profile.show_online_status) if user.pk != request.user.pk else True
    return JsonResponse({"profile": {**_public_user_payload(user), "online": online, "badges": _badges_for(user),
                                     "badge_catalog": BADGE_CATALOG}})


@login_required(login_url="/")
@require_http_methods(["GET", "PATCH"])
def api_profile(request):
    profile, _ = UserSettings.objects.get_or_create(user=request.user)
    if request.method == "GET":
        return JsonResponse({"profile": {"id": request.user.pk, "username": request.user.get_username(), "email": request.user.email,
            "display_name": profile.display_name, "bio": profile.bio, "status_text": profile.status_text,
            "theme": profile.theme, "avatar_data": profile.avatar_data, "banner_data": profile.banner_data, "allow_direct_messages": profile.allow_direct_messages,
            "show_online_status": profile.show_online_status,
            "auth_provider": "google" if GoogleIdentity.objects.filter(user=request.user).exists() else "password",
            "email_activated": (GoogleIdentity.objects.filter(user=request.user).values_list("email_activated", flat=True).first() if GoogleIdentity.objects.filter(user=request.user).exists() else True),
            "badges": _badges_for(request.user),
            "badge_catalog": BADGE_CATALOG,
            "wallet_balance": profile.wallet_balance}})
    data = _body(request)
    if data is None: return _json_error("invalid_request")
    if "username" in data:
        username = str(data["username"]).strip()
        if username != request.user.get_username() and not re.fullmatch(r"[A-Za-z0-9_]{4,24}", username): return _json_error("invalid_username")
        User = get_user_model()
        if User.objects.exclude(pk=request.user.pk).filter(username__iexact=username).exists(): return _json_error("username_taken", 409)
        request.user.username = username
        request.user.save(update_fields=["username"])
        # Keep the optional Developer profile handle identical to the FUSE identity.
        from bots.models import DeveloperAccount
        DeveloperAccount.objects.filter(fuse_user=request.user).update(username=username)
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
