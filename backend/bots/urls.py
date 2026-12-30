from django.urls import path
from django.views.generic import TemplateView
from django.views.decorators.csrf import ensure_csrf_cookie
from . import dm, views

urlpatterns = [
    path("developers/", ensure_csrf_cookie(TemplateView.as_view(template_name="developers.html")), name="developers_portal"),
    path("developers/dashboard/", views.developer_dashboard, name="developer_dashboard"),
    path("api/developer/register/", views.developer_register, name="developer_register"),
    path("api/developer/login/", views.developer_login, name="developer_login"),
    path("api/developer/logout/", views.developer_logout, name="developer_logout"),
    path("api/developer/me/", views.developer_me, name="developer_me"),
    path("api/developer/bots/", views.developer_bots, name="developer_bots"),
    path("api/developer/bots/create/", views.developer_bot_create, name="developer_bot_create"),
    path("api/developer/bots/<int:bot_id>/", views.developer_bot_detail, name="developer_bot_detail"),
    path("api/developer/bots/<int:bot_id>/token/current/", views.developer_bot_current_token, name="developer_bot_current_token"),
    path("api/developer/bots/<int:bot_id>/token/", views.developer_bot_regenerate_token, name="developer_bot_regenerate_token"),
    path("api/developer/bots/<int:bot_id>/status/", views.developer_bot_toggle, name="developer_bot_toggle"),
    path("api/bots/", views.bot_list, name="bot_list"),
    path("api/bots/create/", views.bot_create, name="bot_create"),
    path("api/bots/<int:bot_id>/token/", views.bot_regenerate_token, name="bot_regenerate_token"),
    path("api/bots/<int:bot_id>/install/", views.bot_install, name="bot_install"),
    path("api/bot/getMe/", views.bot_get_me, name="bot_get_me"),
    path("api/bot/getUpdates/", dm.bot_get_updates_all, name="bot_get_updates"),
    path("api/bot/sendMessage/", views.bot_send_message, name="bot_send_message"),
    path("api/bot/getServers/", views.bot_get_servers, name="bot_get_servers"),
    path("api/bot/getChannels/", views.bot_get_channels, name="bot_get_channels"),
    path("api/bot/getMessages/", views.bot_get_messages, name="bot_get_messages"),
    path("api/bot/getDMs/", dm.bot_get_dms, name="bot_get_dms"),
    path("api/bot/getDMMessages/<int:conversation_id>/", dm.bot_get_dm_messages, name="bot_get_dm_messages"),
    path("api/bot/sendDM/", dm.bot_send_dm, name="bot_send_dm"),
    path("api/bot/dms/<int:conversation_id>/messages/<int:message_id>/", dm.bot_dm_message_action, name="bot_dm_message_action"),
    path("api/bot/dms/<int:conversation_id>/messages/<int:message_id>/react/", dm.bot_dm_react, name="bot_dm_react"),
    path("api/bot/dms/<int:conversation_id>/messages/<int:message_id>/vote/", dm.bot_dm_vote, name="bot_dm_vote"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/", views.bot_message_action, name="bot_message_action"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/react/", views.bot_react, name="bot_react"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/vote/", views.bot_vote, name="bot_vote"),
    path("api/bot/channels/<int:channel_id>/messages/<int:message_id>/draw/", views.bot_draw_raffle, name="bot_draw_raffle"),
]
