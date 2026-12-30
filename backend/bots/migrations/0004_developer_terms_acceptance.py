# Add acceptance state for the current Developer Program terms.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("bots", "0003_developeraccount"),
    ]

    operations = [
        migrations.AddField(
            model_name="developeraccount",
            name="terms_version",
            field=models.CharField(blank=True, default="", max_length=20),
        ),
        migrations.AddField(
            model_name="developeraccount",
            name="terms_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
