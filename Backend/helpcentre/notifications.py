"""Email notifications for messages people send to the NextStepGuide team.

The recipient is always taken from server settings (CONTACT_NOTIFICATION_EMAIL),
never from the request. Mail is sent *from* NextStepGuide's own authenticated account
(DEFAULT_FROM_EMAIL) with the visitor's address as Reply-To: using the
visitor's address as the sender would fail SPF/DKIM checks and land in spam.

Both functions return True/False instead of raising, because the message is
already saved by the time they run, a mail outage must never lose an
enquiry or show the visitor an error for something that did go through.
"""

import logging
from html import escape
from smtplib import SMTPException

from django.conf import settings
from django.core.mail import BadHeaderError, EmailMultiAlternatives
from django.utils import timezone

logger = logging.getLogger(__name__)

CONTACT_ENQUIRY_TYPE = 'Contact Us (general enquiry)'
CONTACT_SUBJECT = 'New contact message from the NextStepGuide website'
CONFIRMATION_SUBJECT = 'NextStepGuide: we received your message'


def _format_time(value):
    # Ghana is on GMT all year, so UTC is also local time for the team.
    return timezone.localtime(value, timezone.get_fixed_timezone(0)).strftime('%d %b %Y, %H:%M GMT')


def _send(email, description):
    try:
        email.send(fail_silently=False)
        return True
    except (SMTPException, OSError, BadHeaderError) as exc:
        # Log the failure type only: SMTP errors can echo server responses,
        # and nothing about credentials or message content belongs in logs.
        logger.error('Could not send %s email (%s).', description, type(exc).__name__)
        return False


def notify_team_of_contact_message(contact_message, admin_url=''):
    """Email the NextStepGuide team about a new Contact Us submission."""
    recipient = settings.CONTACT_NOTIFICATION_EMAIL
    if not recipient:
        logger.error('CONTACT_NOTIFICATION_EMAIL is not set; contact message %s was saved but not emailed.',
                     contact_message.pk)
        return False

    submitted = _format_time(contact_message.submitted_at)
    rows = [
        ('Enquiry type', CONTACT_ENQUIRY_TYPE),
        ('Name', contact_message.name),
        ('Email', contact_message.email),
        ('Submitted', submitted),
    ]

    text_lines = ['New message from the NextStepGuide website contact form.', '']
    text_lines += [f'{label}: {value}' for label, value in rows]
    text_lines += ['', 'Message:', contact_message.message, '']
    text_lines.append(f'Reply to this email to answer {contact_message.name} directly.')
    if admin_url:
        text_lines.append(f'View or mark as resolved in NextStepGuide admin: {admin_url}')

    table_rows = ''.join(
        f'<tr><td style="padding:4px 16px 4px 0;color:#42493a;white-space:nowrap;vertical-align:top">{escape(label)}</td>'
        f'<td style="padding:4px 0;color:#2b1611"><strong>{escape(value)}</strong></td></tr>'
        for label, value in rows
    )
    admin_link = (
        f'<p style="margin:16px 0 0"><a href="{escape(admin_url)}" style="color:#366800">'
        f'View or mark as resolved in NextStepGuide admin</a></p>'
        if admin_url else ''
    )
    html = (
        '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#2b1611;max-width:600px">'
        '<div style="background:#366800;color:#ffffff;padding:14px 20px;border-radius:8px 8px 0 0;font-weight:bold">'
        'New contact message from the NextStepGuide website</div>'
        '<div style="border:1px solid #c2c9b6;border-top:0;padding:20px;border-radius:0 0 8px 8px">'
        f'<table style="border-collapse:collapse;margin-bottom:16px">{table_rows}</table>'
        '<div style="color:#42493a;margin-bottom:6px">Message</div>'
        '<div style="white-space:pre-wrap;background:#fff0ed;padding:14px;border-radius:6px">'
        f'{escape(contact_message.message)}</div>'
        f'<p style="margin:16px 0 0;color:#42493a">Reply to this email to answer {escape(contact_message.name)} '
        'directly.</p>'
        f'{admin_link}</div></div>'
    )

    email = EmailMultiAlternatives(
        subject=CONTACT_SUBJECT,
        body='\n'.join(text_lines),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient],
        reply_to=[contact_message.email],
    )
    email.attach_alternative(html, 'text/html')
    return _send(email, 'contact notification')


def send_contact_confirmation(contact_message):
    """Short acknowledgement to the visitor. Transactional only, no
    marketing, no list sign-up."""
    if not settings.CONTACT_SEND_CONFIRMATION:
        return False

    first_name = contact_message.name.split()[0] if contact_message.name.split() else 'there'
    body = (
        f'Hi {first_name},\n\n'
        'Thank you for contacting NextStepGuide. We have received your message and will respond as soon as possible.\n\n'
        'For your records, here is what you sent:\n\n'
        f'{contact_message.message}\n\n'
        'The NextStepGuide Team\n\n'
        "You're receiving this one-off email because you used the contact form on the NextStepGuide website."
    )
    email = EmailMultiAlternatives(
        subject=CONFIRMATION_SUBJECT,
        body=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[contact_message.email],
        # Replies to the confirmation should reach the team, not a no-reply box.
        reply_to=[settings.CONTACT_NOTIFICATION_EMAIL] if settings.CONTACT_NOTIFICATION_EMAIL else None,
    )
    return _send(email, 'contact confirmation')
