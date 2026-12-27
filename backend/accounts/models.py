from django.conf import settings
from django.db import models


class GoogleIdentity(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="google_identities")
    google_sub = models.CharField(max_length=255, unique=True)
    email = models.EmailField()
    profile_complete = models.BooleanField(default=True)
    email_activated = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email


class Conversation(models.Model):
    DIRECT = "direct"
    GROUP = "group"
    KIND_CHOICES = [(DIRECT, "Direct"), (GROUP, "Group")]
    kind = models.CharField(max_length=12, choices=KIND_CHOICES)
    title = models.CharField(max_length=80, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_conversations")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class ConversationMember(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="conversation_memberships")
    role = models.CharField(max_length=12, default="member")
    joined_at = models.DateTimeField(auto_now_add=True)
    last_read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["conversation", "user"], name="uniq_conversation_member")]


class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages")
    content = models.TextField(max_length=4000)
    reply_to = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="replies")
    attachment_data = models.TextField(blank=True, default="")
    attachment_kind = models.CharField(max_length=12, blank=True, default="")
    attachment_name = models.CharField(max_length=120, blank=True, default="")
    extra_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    edited_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at", "id"]
        indexes = [models.Index(fields=["conversation", "created_at"], name="accounts_m_convers_1f2c7d_idx")]


class Server(models.Model):
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=240, blank=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="owned_servers")
    invite_code = models.CharField(max_length=24, unique=True)
    image_data = models.TextField(blank=True, default="")
    allowed_reactions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class ServerBan(models.Model):
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name="bans")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="server_bans")
    reason = models.CharField(max_length=180, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["server", "user"], name="uniq_server_ban")]


class WalletTransaction(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wallet_transactions")
    amount = models.IntegerField()
    kind = models.CharField(max_length=16, default="topup")
    note = models.CharField(max_length=120, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class ServerMember(models.Model):
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="server_memberships")
    role = models.CharField(max_length=12, default="member")
    role_ref = models.ForeignKey("Role", null=True, blank=True, on_delete=models.SET_NULL, related_name="members")
    roles = models.ManyToManyField("Role", blank=True, related_name="multi_memberships")
    joined_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["server", "user"], name="uniq_server_member")]


ROLE_PERMS = ("manage_channels", "manage_roles", "manage_members", "manage_stage", "post_news", "manage_reactions")


class Role(models.Model):
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name="roles")
    name = models.CharField(max_length=40)
    color = models.CharField(max_length=7, default="#7c5cff")
    is_admin = models.BooleanField(default=False)
    perms = models.JSONField(default=dict, blank=True)
    position = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-position", "id"]
        constraints = [models.UniqueConstraint(fields=["server", "name"], name="uniq_server_role")]

    def __str__(self):
        return f"{self.server.name} · {self.name}"


class ChannelGroup(models.Model):
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name="channel_groups")
    name = models.CharField(max_length=60)
    position = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position", "id"]
        constraints = [models.UniqueConstraint(fields=["server", "name"], name="uniq_server_group")]

    def __str__(self):
        return f"{self.server.name} · {self.name}"


class Channel(models.Model):
    TEXT = "text"
    NEWS = "news"
    STAGE = "stage"
    KIND_CHOICES = [(TEXT, "Text"), (NEWS, "News"), (STAGE, "Stage")]
    server = models.ForeignKey(Server, on_delete=models.CASCADE, related_name="channels")
    name = models.CharField(max_length=80)
    topic = models.CharField(max_length=180, blank=True)
    kind = models.CharField(max_length=12, choices=KIND_CHOICES, default=TEXT)
    group = models.ForeignKey(ChannelGroup, null=True, blank=True, on_delete=models.SET_NULL, related_name="channels")
    position = models.PositiveIntegerField(default=0)
    perm_overrides = models.JSONField(default=dict, blank=True)
    stage_speakers = models.JSONField(default=list, blank=True)
    stage_hands = models.JSONField(default=list, blank=True)
    stage_chat_locked = models.BooleanField(default=False)
    stage_muted = models.JSONField(default=list, blank=True)
    stage_camera_user = models.IntegerField(null=True, blank=True)
    stage_viewers = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position", "id"]
        constraints = [models.UniqueConstraint(fields=["server", "name"], name="uniq_server_channel")]


class ChannelMessage(models.Model):
    channel = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="server_messages")
    content = models.TextField(max_length=4000)
    reply_to = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="replies")
    attachment_data = models.TextField(blank=True, default="")
    attachment_kind = models.CharField(max_length=12, blank=True, default="")
    attachment_name = models.CharField(max_length=120, blank=True, default="")
    extra_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    edited_at = models.DateTimeField(null=True, blank=True)
    class Meta:
        ordering = ["created_at", "id"]
        indexes = [models.Index(fields=["channel", "created_at"], name="accounts_c_channel_7c9a1d_idx")]


class PollVote(models.Model):
    message = models.ForeignKey(Message, null=True, blank=True, on_delete=models.CASCADE, related_name="poll_votes")
    channel_message = models.ForeignKey(ChannelMessage, null=True, blank=True, on_delete=models.CASCADE, related_name="poll_votes")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="poll_votes")
    choice = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["message", "user"], name="uniq_pollvote_message"),
            models.UniqueConstraint(fields=["channel_message", "user"], name="uniq_pollvote_channel_message"),
        ]


class StageChunk(models.Model):
    channel = models.ForeignKey(Channel, on_delete=models.CASCADE, related_name="stage_chunks")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="stage_chunks")
    kind = models.CharField(max_length=8, default="audio")
    data = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
        indexes = [models.Index(fields=["channel", "id"], name="accounts_stage_chunk_idx")]


class Reaction(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reactions")
    message = models.ForeignKey(Message, null=True, blank=True, on_delete=models.CASCADE, related_name="reactions")
    channel_message = models.ForeignKey(ChannelMessage, null=True, blank=True, on_delete=models.CASCADE, related_name="reactions")
    emoji = models.CharField(max_length=16)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["message", "user", "emoji"], name="uniq_reaction_message"),
            models.UniqueConstraint(fields=["channel_message", "user", "emoji"], name="uniq_reaction_channel_message"),
        ]


class UserSettings(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="fuse_settings")
    display_name = models.CharField(max_length=40, blank=True)
    bio = models.CharField(max_length=180, blank=True)
    status_text = models.CharField(max_length=80, blank=True)
    theme = models.CharField(max_length=16, default="fuse", choices=[("fuse","FUSE"),("nebula","Nebula"),("abyss","Abyss"),("aurora","Aurora"),("ember","Ember"),("sakura","Sakura"),("cyber","Cyber"),("lagoon","Lagoon"),("royal","Royal"),("solar","Solar"),("mono","Mono"),("candy","Candy"),("forest","Forest")])
    avatar_data = models.TextField(blank=True, default="")
    banner_data = models.TextField(blank=True, default="")
    allow_direct_messages = models.BooleanField(default=True)
    show_online_status = models.BooleanField(default=True)
    wallet_balance = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)


class EmailVerificationChallenge(models.Model):
    email = models.EmailField(db_index=True)
    code_hash = models.CharField(max_length=64)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
