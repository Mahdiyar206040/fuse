# Developer usernames mirror FUSE usernames; they are not independent handles.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("bots", "0004_developer_terms_acceptance"),
    ]

    operations = [
        migrations.AlterField(
            model_name="developeraccount",
            name="username",
            field=models.CharField(db_index=True, max_length=32),
        ),
    ]
