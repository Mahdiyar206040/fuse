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
