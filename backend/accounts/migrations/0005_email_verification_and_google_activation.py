from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("accounts", "0004_server_images_profile_banner")]

    operations = [
        migrations.AddField(
            model_name="googleidentity",
            name="profile_complete",
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name="googleidentity",
            name="email_activated",
            field=models.BooleanField(default=False),
        ),
        migrations.CreateModel(
            name="EmailVerificationChallenge",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("email", models.EmailField(db_index=True, max_length=254)),
                ("code_hash", models.CharField(max_length=64)),
                ("expires_at", models.DateTimeField()),
                ("attempts", models.PositiveSmallIntegerField(default=0)),
                ("verified_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"ordering": ["-created_at"]},
        ),
    ]
