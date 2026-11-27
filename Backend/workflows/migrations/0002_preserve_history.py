from django.db import migrations

def preserve_history(apps, schema_editor):
    Activity = apps.get_model('workflows', 'Activity')
    targets = [('accounts', 'User', 'registration', 'Account registration', 'created_at'),
        ('helpcentre', 'HelpRequest', 'help', 'Anonymous Help Centre request', 'submitted_at'),
        ('helpcentre', 'ContactMessage', 'contact', 'Contact request', 'submitted_at'),
        ('marketplace', 'FormOrder', 'form_purchase', 'Existing form order', 'created_at'),
        ('careers', 'QuizResponse', 'quiz', 'Career quiz participation', 'submitted_at')]
    for app, name, category, summary, date_field in targets:
        model = apps.get_model(app, name)
        fields = {f.name for f in model._meta.fields}
        for obj in model.objects.all().iterator():
            event = Activity.objects.create(category=category, summary=summary, object_id=str(obj.pk))
            if date_field in fields:
                Activity.objects.filter(pk=event.pk).update(created_at=getattr(obj, date_field))
    Order = apps.get_model('marketplace', 'FormOrder')
    Request = apps.get_model('workflows', 'FormSponsorship')
    for order in Order.objects.filter(order_type='sponsorship_request', status='pending').select_related('youth__user').order_by('created_at'):
        Request.objects.get_or_create(applicant_id=order.youth.user_id, form_id=order.form_id, status='pending', defaults={
            'legacy_order_id': order.pk, 'supporting_information': 'Existing request: supporting information needs to be confirmed with the applicant.',
            'contact_details': order.youth.user.email})

class Migration(migrations.Migration):
    dependencies = [('workflows', '0001_initial'), ('accounts', '0013_alter_notification_category'),
        ('helpcentre', '0002_contactmessage'), ('careers', '0001_initial')]
    operations = [migrations.RunPython(preserve_history, migrations.RunPython.noop)]
