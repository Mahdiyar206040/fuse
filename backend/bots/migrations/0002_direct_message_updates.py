from django.db import migrations, models
import django.db.models.deletion


def backfill_bot_reference(apps, schema_editor):
    BotUpdate = apps.get_model("bots", "BotUpdate")
    for update in BotUpdate.objects.select_related("installation").all().iterator():
        if update.installation_id:
            update.bot_id = update.installation.bot_id
            update.save(update_fields=["bot"])


class Migration(migrations.Migration):
    dependencies = [("bots", "0001_initial")]

    operations = [
        migrations.AlterField(
            model_name="botupdate",
            name="installation",
            field=models.ForeignKey(
                blank=True, null=True, on_delete=django.db.models.deletion.CASCADE,
                related_name="updates", to="bots.botinstallation",
            ),
        ),
        migrations.AddField(
            model_name="botupdate",
            name="bot",
            field=models.ForeignKey(
                blank=True, null=True, on_delete=django.db.models.deletion.CASCADE,
                related_name="updates", to="bots.bot",
            ),
        ),
        migrations.RunPython(backfill_bot_reference, migrations.RunPython.noop),
        migrations.AddIndex(
            model_name="botupdate",
            index=models.Index(fields=["bot", "id"], name="fuse_bot_direct_update_idx"),
        ),
    ]
