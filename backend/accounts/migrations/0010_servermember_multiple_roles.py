from django.db import migrations, models


def copy_legacy_roles(apps, schema_editor):
    ServerMember = apps.get_model("accounts", "ServerMember")
    for member in ServerMember.objects.exclude(role_ref_id=None).iterator():
        member.roles.add(member.role_ref_id)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0009_channel_perm_overrides_channel_stage_camera_user_and_more")]

    operations = [
        migrations.AddField(
            model_name="servermember",
            name="roles",
            field=models.ManyToManyField(blank=True, related_name="multi_memberships", to="accounts.role"),
        ),
        migrations.RunPython(copy_legacy_roles, migrations.RunPython.noop),
    ]
