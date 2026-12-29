from django.db.models.signals import post_save
from django.dispatch import receiver

from accounts.models import ChannelMessage, ServerMember, UserSettings
from .models import BotInstallation, BotUpdate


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
        BotUpdate(installation=item, payload=payload) for item in active_installations
    ])
