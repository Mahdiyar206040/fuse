from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_messenger")]
    operations = [
        migrations.AlterField(
            model_name="usersettings",
            name="theme",
            field=models.CharField(
                choices=[("fuse", "FUSE"), ("nebula", "Nebula"), ("abyss", "Abyss"), ("aurora", "Aurora"), ("ember", "Ember"), ("sakura", "Sakura"), ("cyber", "Cyber"), ("lagoon", "Lagoon"), ("royal", "Royal"), ("solar", "Solar"), ("mono", "Mono"), ("candy", "Candy"), ("forest", "Forest")],
                default="fuse",
                max_length=16,
            ),
        ),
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
