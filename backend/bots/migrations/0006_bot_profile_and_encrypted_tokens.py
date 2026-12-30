from django.conf import settings
from django.db import migrations, models


def normalize_bot_usernames(apps, schema_editor):
    Bot = apps.get_model("bots", "Bot")
    User = apps.get_model(*settings.AUTH_USER_MODEL.split("."))
    db = schema_editor.connection.alias
    for bot in Bot.objects.using(db).all().iterator():
        user = User.objects.using(db).get(pk=bot.bot_user_id)
        current = str(user.username or "")
        if current.lower().endswith("bot") and len(current) <= 24:
            continue
        base = f"fuse_{bot.pk}"
        candidate = (base[:21] + "bot")[:24]
        suffix = 1
        while User.objects.using(db).filter(username__iexact=candidate).exclude(pk=user.pk).exists():
            tail = f"_{suffix}bot"
            candidate = base[:24-len(tail)] + tail
            suffix += 1
        user.username = candidate
        user.save(update_fields=["username"], using=db)


class Migration(migrations.Migration):
    dependencies = [("bots", "0005_developer_username_fuse_identity")]
    operations = [
        migrations.AddField(
            model_name="bot",
            name="token_encrypted",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
        migrations.RunPython(normalize_bot_usernames, migrations.RunPython.noop),
    ]
