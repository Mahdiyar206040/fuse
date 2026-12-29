from django.db.models.signals import post_save
from django.dispatch import receiver

from accounts.models import ChannelMessage, Conversation, ConversationMember, Message, ServerMember, UserSettings
from .models import Bot, BotInstallation, BotUpdate


@receiver(post_save, sender=ChannelMessage)
def publish_channel_message_to_bots(sender, instance, created, **kwargs):
    if not created:
        return
    profile = UserSettings.objects.filter(user_id=instance.sender_id).only("display_name").first()
    sender_name = profile.display_name if profile and profile.display_name else instance.sender.get_username()
    payload = {
        "type": "message",
        "message": {
            "id": instance.pk,
            "channel_id": instance.channel_id,
            "server_id": instance.channel.server_id,
            "text": instance.content,
            "sender": {
                "id": instance.sender_id,
                "username": instance.sender.get_username(),
                "display_name": sender_name,
            },
            "created_at": instance.created_at.isoformat(),
            "attachment": (
                {"kind": instance.attachment_kind, "data": instance.attachment_data,
                 "name": instance.attachment_name}
                if instance.attachment_kind else None
            ),
            "extra": instance.extra_data or {},
            "reply_to": instance.reply_to_id,
        },
    }
    if instance.channel.kind != "text":
        return
    installations = BotInstallation.objects.select_related("bot").filter(
        server_id=instance.channel.server_id,
        bot__is_active=True,
    ).exclude(bot__bot_user_id=instance.sender_id)
    active_installations = [
        item for item in installations
        if ServerMember.objects.filter(
            server_id=instance.channel.server_id, user_id=item.bot.bot_user_id
        ).exists()
    ]
    BotUpdate.objects.bulk_create([
        BotUpdate(installation=item, bot=item.bot, payload=payload)
        for item in active_installations
    ])


@receiver(post_save, sender=Message)
def publish_direct_message_to_bots(sender, instance, created, **kwargs):
    if not created or instance.conversation.kind != Conversation.DIRECT:
        return
    bots = Bot.objects.filter(
        is_active=True,
        bot_user__conversation_memberships__conversation=instance.conversation,
    ).exclude(bot_user_id=instance.sender_id).distinct()
    if not bots.exists():
        return

    profile = UserSettings.objects.filter(user_id=instance.sender_id).only("display_name").first()
    sender_name = profile.display_name if profile and profile.display_name else instance.sender.get_username()
    payload = {
        "type": "message",
        "message": {
            "id": instance.pk,
            "conversation_id": instance.conversation_id,
            "channel_id": 0,
            "server_id": 0,
            "text": instance.content,
            "sender": {
                "id": instance.sender_id,
                "username": instance.sender.get_username(),
                "display_name": sender_name,
            },
            "created_at": instance.created_at.isoformat(),
            "attachment": (
                {"kind": instance.attachment_kind, "data": instance.attachment_data,
                 "name": instance.attachment_name}
                if instance.attachment_kind else None
            ),
            "extra": instance.extra_data or {},
            "reply_to": instance.reply_to_id,
        },
    }
    BotUpdate.objects.bulk_create([
        BotUpdate(bot=bot, payload=payload) for bot in bots
    ])
