from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0003_profile_avatar_and_channel_edits")]
    operations = [
        migrations.AddField(model_name="usersettings", name="banner_data", field=models.TextField(blank=True, default="")),
        migrations.AddField(model_name="server", name="image_data", field=models.TextField(blank=True, default="")),
    ]
