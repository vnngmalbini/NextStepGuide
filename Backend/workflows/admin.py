from django.contrib import admin
from .models import ExpertPresence, Conversation, Message, FormSponsorship, Activity, PurchaseEvidenceArchive
admin.site.register([ExpertPresence, Conversation, Message, FormSponsorship, Activity, PurchaseEvidenceArchive])
