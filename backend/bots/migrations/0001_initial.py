from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(
            name="Bot",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=40)),
                ("token_hash", models.CharField(max_length=64, unique=True)),
                ("token_prefix", models.CharField(db_index=True, max_length=12)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("bot_user", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="fuse_bot_profile", to=settings.AUTH_USER_MODEL)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="fuse_bots", to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name="BotInstallation",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("server_id", models.PositiveBigIntegerField(db_index=True)),
                ("installed_at", models.DateTimeField(auto_now_add=True)),
                ("bot", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="installations", to="bots.bot")),
            ],
            options={"constraints": [models.UniqueConstraint(fields=("bot", "server_id"), name="uniq_fuse_bot_server")]},
        ),
        migrations.CreateModel(
            name="BotUpdate",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("payload", models.JSONField(default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("installation", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="updates", to="bots.botinstallation")),
            ],
            options={"ordering": ["id"], "indexes": [models.Index(fields=["installation", "id"], name="fuse_bot_update_idx")]},
        ),
    ]
