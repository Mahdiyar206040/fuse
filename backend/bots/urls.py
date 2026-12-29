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
]
