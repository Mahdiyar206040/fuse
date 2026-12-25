from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("accounts", "0001_initial"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name="Conversation", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("kind", models.CharField(choices=[("direct","Direct"),("group","Group")], max_length=12)),
            ("title", models.CharField(blank=True, max_length=80)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("updated_at", models.DateTimeField(auto_now=True)),
            ("created_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="created_conversations", to=settings.AUTH_USER_MODEL)),
        ]),
        migrations.CreateModel(name="ConversationMember", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("role", models.CharField(default="member", max_length=12)),
            ("joined_at", models.DateTimeField(auto_now_add=True)),
            ("last_read_at", models.DateTimeField(blank=True, null=True)),
            ("conversation", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="memberships", to="accounts.conversation")),
            ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="conversation_memberships", to=settings.AUTH_USER_MODEL)),
        ]),
        migrations.AddConstraint(model_name="conversationmember", constraint=models.UniqueConstraint(fields=("conversation","user"), name="uniq_conversation_member")),
        migrations.CreateModel(name="Message", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("content", models.TextField(max_length=4000)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("edited_at", models.DateTimeField(blank=True, null=True)),
            ("conversation", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="messages", to="accounts.conversation")),
            ("sender", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sent_messages", to=settings.AUTH_USER_MODEL)),
        ], options={"ordering":["created_at","id"]}),
        migrations.AddIndex(model_name="message", index=models.Index(fields=["conversation","created_at"], name="accounts_m_convers_1f2c7d_idx")),
        migrations.CreateModel(name="Server", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("name", models.CharField(max_length=80)),
            ("description", models.CharField(blank=True, max_length=240)),
            ("invite_code", models.CharField(max_length=24, unique=True)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="owned_servers", to=settings.AUTH_USER_MODEL)),
        ]),
        migrations.CreateModel(name="ServerMember", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("role", models.CharField(default="member", max_length=12)),
            ("joined_at", models.DateTimeField(auto_now_add=True)),
            ("server", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="memberships", to="accounts.server")),
            ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="server_memberships", to=settings.AUTH_USER_MODEL)),
        ]),
        migrations.AddConstraint(model_name="servermember", constraint=models.UniqueConstraint(fields=("server","user"), name="uniq_server_member")),
        migrations.CreateModel(name="Channel", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("name", models.SlugField(max_length=60)),
            ("topic", models.CharField(blank=True, max_length=180)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("server", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="channels", to="accounts.server")),
        ]),
        migrations.AddConstraint(model_name="channel", constraint=models.UniqueConstraint(fields=("server","name"), name="uniq_server_channel")),
        migrations.CreateModel(name="ChannelMessage", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("content", models.TextField(max_length=4000)),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("channel", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="messages", to="accounts.channel")),
            ("sender", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="server_messages", to=settings.AUTH_USER_MODEL)),
        ], options={"ordering":["created_at","id"]}),
        migrations.AddIndex(model_name="channelmessage", index=models.Index(fields=["channel","created_at"], name="accounts_c_channel_7c9a1d_idx")),
        migrations.CreateModel(name="UserSettings", fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("display_name", models.CharField(blank=True, max_length=40)),
            ("bio", models.CharField(blank=True, max_length=180)),
            ("status_text", models.CharField(blank=True, max_length=80)),
            ("theme", models.CharField(choices=[("violet","Violet"),("blue","Blue"),("mint","Mint"),("pink","Pink")], default="violet", max_length=16)),
            ("allow_direct_messages", models.BooleanField(default=True)),
            ("show_online_status", models.BooleanField(default=True)),
            ("updated_at", models.DateTimeField(auto_now=True)),
            ("user", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="fuse_settings", to=settings.AUTH_USER_MODEL)),
        ]),
    ]
