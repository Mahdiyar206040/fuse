from django.conf import settings
from django.db import models


class Bot(models.Model):
    name = models.CharField(max_length=40)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="fuse_bots")
    bot_user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="fuse_bot_profile")
    token_hash = models.CharField(max_length=64, unique=True)
    token_prefix = models.CharField(max_length=12, db_index=True)
    token_encrypted = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class BotInstallation(models.Model):
    bot = models.ForeignKey(Bot, on_delete=models.CASCADE, related_name="installations")
    server_id = models.PositiveBigIntegerField(db_index=True)
    installed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["bot", "server_id"], name="uniq_fuse_bot_server")]


class BotUpdate(models.Model):
    installation = models.ForeignKey(
        BotInstallation, on_delete=models.CASCADE, related_name="updates",
        null=True, blank=True,
    )
    bot = models.ForeignKey(
        Bot, on_delete=models.CASCADE, related_name="updates",
        null=True, blank=True,
    )
    payload = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["id"]
        indexes = [
            models.Index(fields=["installation", "id"], name="fuse_bot_update_idx"),
            models.Index(fields=["bot", "id"], name="fuse_bot_direct_update_idx"),
        ]


class DeveloperAccount(models.Model):
    """Optional developer profile attached to a single FUSE identity."""
    fuse_user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="developer_account",
    )
    username = models.CharField(max_length=32, db_index=True)
    password = models.CharField(max_length=128)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(null=True, blank=True)
    terms_version = models.CharField(max_length=20, blank=True, default="")
    terms_accepted_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.username
