from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0010_servermember_multiple_roles")]

    operations = [
        migrations.AddField(
            model_name="channel",
            name="stage_viewers",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
