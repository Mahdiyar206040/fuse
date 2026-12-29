from django.urls import path
from . import views

urlpatterns = [
    path("api/bots/", views.bot_list, name="bot_list"),
    path("api/bots/create/", views.bot_create, name="bot_create"),
    path("api/bots/<int:bot_id>/token/", views.bot_regenerate_token, name="bot_regenerate_token"),
    path("api/bots/<int:bot_id>/install/", views.bot_install, name="bot_install"),
    path("api/bot/getMe/", views.bot_get_me, name="bot_get_me"),
    path("api/bot/getUpdates/", views.bot_get_updates, name="bot_get_updates"),
    path("api/bot/sendMessage/", views.bot_send_message, name="bot_send_message"),
    path("api/bot/getServers/", views.bot_get_servers, name="bot_get_servers"),
    path("api/bot/getChannels/", views.bot_get_channels, name="bot_get_channels"),
    path("api/bot/getMessages/", views.bot_get_messages, name="bot_get_messages"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/", views.bot_message_action, name="bot_message_action"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/react/", views.bot_react, name="bot_react"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/vote/", views.bot_vote, name="bot_vote"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/draw/", views.bot_draw_raffle, name="bot_draw_raffle"),
]
