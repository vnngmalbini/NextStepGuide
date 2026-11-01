"""Email the NextStepGuide team when someone submits the "Become a partner" form.

Follows the same rules as helpcentre.notifications: the recipient comes from
settings only, mail is sent from NextStepGuide's own address with the applicant as
Reply-To, and failures are logged rather than raised because the
application is already saved.
"""

import logging
from html import escape

from django.conf import settings
from django.core.mail import EmailMultiAlternatives

from helpcentre.notifications import _format_time, _send

from .models import PartnerType

logger = logging.getLogger(__name__)

PARTNERSHIP_SUBJECT = 'New partnership request from the NextStepGuide website'


def notify_team_of_partnership_application(application, admin_url=''):
    recipient = settings.CONTACT_NOTIFICATION_EMAIL
    if not recipient:
        logger.error('CONTACT_NOTIFICATION_EMAIL is not set; partnership application %s was saved but not emailed.',
                     application.pk)
        return False

    rows = [('Partner type', application.get_partner_type_display())]
    # Only NGOs have an organisation; individuals and families skip the row.
    if application.partner_type == PartnerType.NGO:
        rows.append(('Organisation', application.organisation_name))
    rows += [
        ('Name', application.full_name),
        ('Email', application.email),
        ('Phone', application.phone),
        ('Submitted', _format_time(application.submitted_at)),
    ]

    text_lines = ['New "Become a partner" request from the NextStepGuide website.', '']
    text_lines += [f'{label}: {value}' for label, value in rows]
    if application.message:
        text_lines += ['', 'Message:', application.message]
    text_lines += ['', f'Reply to this email to contact {application.full_name} directly.']
    if admin_url:
        text_lines.append(f'View in NextStepGuide admin: {admin_url}')

    table_rows = ''.join(
        f'<tr><td style="padding:4px 16px 4px 0;color:#42493a;white-space:nowrap;vertical-align:top">{escape(label)}</td>'
        f'<td style="padding:4px 0;color:#2b1611"><strong>{escape(value)}</strong></td></tr>'
        for label, value in rows
    )
    message_block = (
        '<div style="color:#42493a;margin-bottom:6px">Message</div>'
        '<div style="white-space:pre-wrap;background:#fff0ed;padding:14px;border-radius:6px">'
        f'{escape(application.message)}</div>'
        if application.message else ''
    )
    admin_link = (
        f'<p style="margin:16px 0 0"><a href="{escape(admin_url)}" style="color:#366800">View in NextStepGuide admin</a></p>'
        if admin_url else ''
    )
    html = (
        '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#2b1611;max-width:600px">'
        '<div style="background:#366800;color:#ffffff;padding:14px 20px;border-radius:8px 8px 0 0;font-weight:bold">'
        f'{escape(PARTNERSHIP_SUBJECT)}</div>'
        '<div style="border:1px solid #c2c9b6;border-top:0;padding:20px;border-radius:0 0 8px 8px">'
        f'<table style="border-collapse:collapse;margin-bottom:16px">{table_rows}</table>'
        f'{message_block}{admin_link}</div></div>'
    )

    email = EmailMultiAlternatives(
        subject=PARTNERSHIP_SUBJECT,
        body='\n'.join(text_lines),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient],
        reply_to=[application.email],
    )
    email.attach_alternative(html, 'text/html')
    return _send(email, 'partnership notification')
