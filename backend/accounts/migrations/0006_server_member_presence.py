from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [("accounts", "0005_email_verification_and_google_activation")]
    operations = [
        migrations.AddField(
            model_name="servermember",
            name="last_seen_at",
            field=models.DateTimeField(blank=True, db_index=True, null=True),
        ),
    ]
