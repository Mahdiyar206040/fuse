# Generated for the independent FUSE Developer account.
from django.db import migrations, models
import django.db.models.deletion\nfrom django.conf import settings


class Migration(migrations.Migration):
    dependencies = [
        ("bots", "0002_direct_message_updates"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="DeveloperAccount",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("username", models.CharField(max_length=32, unique=True)),
                ("password", models.CharField(max_length=128)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("last_login", models.DateTimeField(blank=True, null=True)),
                ("fuse_user", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="developer_account", to=settings.AUTH_USER_MODEL)),
            ],
        ),
    ]
