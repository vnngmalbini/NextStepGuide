from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0009_alter_institution_type'),
    ]

    operations = [
        migrations.AddField(
            model_name='institution',
            name='logo_url',
            field=models.CharField(blank=True, default='', max_length=500),
        ),
    ]
