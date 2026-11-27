from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('careers', '0008_course_additional_requirements_and_more')]
    operations = [
        migrations.AddField(model_name='course', name='cutoff_source_name', field=models.CharField(blank=True, default='', max_length=255)),
        migrations.AddField(model_name='course', name='cutoff_source_url', field=models.URLField(blank=True, default='', max_length=500)),
        migrations.AddField(model_name='course', name='cutoff_source_kind', field=models.CharField(choices=[('unrecorded', 'Source not recorded'), ('document', 'Supplied document'), ('publisher', 'Publisher website')], default='unrecorded', max_length=20)),
    ]
