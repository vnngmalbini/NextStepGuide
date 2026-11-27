from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('programme_imports', '0002_workerheartbeat_importattempt')]
    operations = [
        migrations.AddField(model_name='programmerecord', name='publication_status', field=models.CharField(choices=[('published', 'Published'), ('awaiting_review', 'Awaiting review')], default='awaiting_review', max_length=20)),
        migrations.AddField(model_name='programmerecord', name='created_by_import', field=models.BooleanField(default=False)),
    ]
