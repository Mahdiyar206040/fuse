from django.urls import path
from accounts import views

urlpatterns = [
    path("health/", views.health, name="health"),
    path("auth/google/", views.google_login, name="google_login"),
    path("auth/google/callback/", views.google_callback, name="google_callback"),
    path("api/auth/me/", views.current_user, name="current_user"),
    path("api/auth/logout/", views.logout_view, name="logout"),
]
