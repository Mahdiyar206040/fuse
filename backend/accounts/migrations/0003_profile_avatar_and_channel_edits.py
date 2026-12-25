from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_messenger")]
    operations = [
        migrations.AddField(
            model_name="usersettings",
            name="avatar_data",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="channelmessage",
            name="edited_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
