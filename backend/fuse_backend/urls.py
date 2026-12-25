from django.urls import path, reverse_lazy
from django.contrib.auth.views import PasswordResetConfirmView, PasswordResetCompleteView
from accounts import views

urlpatterns = [
    path("", views.home, name="home"),
    path("app/", views.messenger_home, name="messenger_home"),
    path("health/", views.health, name="health"),
    path("auth/google/", views.google_login, name="google_login"),
    path("auth/google/callback/", views.google_callback, name="google_callback"),
    path("api/auth/register/", views.register, name="register"),
    path("api/auth/login/", views.password_login, name="password_login"),
    path("api/auth/password-reset/", views.password_reset_request, name="password_reset_request"),
    path("auth/password-reset/<uidb64>/<token>/", PasswordResetConfirmView.as_view(success_url=reverse_lazy("password_reset_complete")), name="password_reset_confirm"),
    path("auth/password-reset/complete/", PasswordResetCompleteView.as_view(), name="password_reset_complete"),
    path("api/auth/me/", views.current_user, name="current_user"),
    path("api/auth/logout/", views.logout_view, name="logout"),
]
