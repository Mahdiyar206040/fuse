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
    path("api/conversations/", views.api_conversations, name="api_conversations"),
    path("api/conversations/create/", views.api_conversation_create, name="api_conversation_create"),
    path("api/conversations/<int:conversation_id>/messages/", views.api_messages, name="api_messages"),
    path("api/conversations/<int:conversation_id>/send/", views.api_send_message, name="api_send_message"),
    path("api/conversations/<int:conversation_id>/messages/<int:message_id>/", views.api_message_action, name="api_message_action"),
    path("api/servers/", views.api_servers, name="api_servers"),
    path("api/servers/create/", views.api_server_create, name="api_server_create"),
    path("api/servers/join/", views.api_server_join, name="api_server_join"),
    path("api/servers/<int:server_id>/channels/create/", views.api_channel_create, name="api_channel_create"),
    path("api/channels/<int:channel_id>/messages/", views.api_channel_messages, name="api_channel_messages"),
    path("api/channels/<int:channel_id>/send/", views.api_channel_send, name="api_channel_send"),
    path("api/channels/<int:channel_id>/messages/<int:message_id>/", views.api_channel_message_action, name="api_channel_message_action"),
    path("api/profile/", views.api_profile, name="api_profile"),
    path("api/users/<int:user_id>/profile/", views.api_user_profile, name="api_user_profile"),
]
