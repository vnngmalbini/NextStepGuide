from django.db import migrations, models


def clear_retired_pathways(apps, schema_editor):
    YouthProfile = apps.get_model('accounts', 'YouthProfile')
    YouthProfile.objects.using(schema_editor.connection.alias).filter(
        education_level__in=['dropout_re_entry', 'teen_mother_program'],
    ).update(education_level=None)


class Migration(migrations.Migration):
    dependencies = [('accounts', '0011_institution_admissions_email_and_more')]

    operations = [
        migrations.RunPython(clear_retired_pathways, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='youthprofile',
            name='education_level',
            field=models.CharField(blank=True, null=True, max_length=30, choices=[
                ('primary', 'Primary'), ('jhs', 'JHS'), ('shs', 'SHS'),
                ('shs_graduate', 'SHS Graduate'), ('tertiary', 'Tertiary'),
            ]),
        ),
    ]
