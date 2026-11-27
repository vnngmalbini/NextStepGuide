from django.db.models.signals import post_save
from django.dispatch import receiver
from .services import record

@receiver(post_save)
def activity_history(sender, instance, created, raw=False, **kwargs):
    if raw: return
    if sender._meta.label_lower == 'workflows.activity' and created:
        from accounts.models import User, Notification
        for user in User.objects.filter(role='admin', is_active=True):
            Notification.objects.create(user=user, category='workflow', title=instance.summary,
                link='/dashboard/admin/activity', related_object_id=instance.id)
        return
    tracked = {'accounts.user': ('registration', 'Account registration'),
        'helpcentre.helprequest': ('help', 'Anonymous Help Centre request'),
        'helpcentre.contactmessage': ('contact', 'Contact request'),
        'careers.quizresponse': ('quiz', 'Career quiz participation'),
        'marketplace.formorder': ('form_purchase', 'Form order activity'),
        'marketplace.payment': ('payment', 'Form payment status updated')}
    item = tracked.get(sender._meta.label_lower)
    if item and (created or sender._meta.label_lower in ('marketplace.formorder', 'marketplace.payment')):
        record(*item, instance)
