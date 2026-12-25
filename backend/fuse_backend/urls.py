from django.urls import path
from django.shortcuts import render
from accounts import views

urlpatterns = [
    path("", lambda request: render(request, "index.html"), name="home"),
    path("health/", views.health, name="health"),
    path("auth/google/", views.google_login, name="google_login"),
    path("auth/google/callback/", views.google_callback, name="google_callback"),
    path("api/auth/register/", views.register, name="register"),
    path("api/auth/login/", views.password_login, name="password_login"),
    path("api/auth/password-reset/", views.password_reset_request, name="password_reset_request"),
    path("api/auth/me/", views.current_user, name="current_user"),
    path("api/auth/logout/", views.logout_view, name="logout"),
]
