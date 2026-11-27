from rest_framework import serializers

from careers.models import CareerPath
from careers.serializers import CareerPathSerializer, CareerPathRefSerializer

from .models import Story


class StorySerializer(serializers.ModelSerializer):
    career_path = CareerPathSerializer(read_only=True)
    career_path_id = serializers.PrimaryKeyRelatedField(
        queryset=CareerPath.objects.all(), source='career_path', write_only=True, required=False, allow_null=True
    )

    def validate_youtube_url(self, value):
        from urllib.parse import urlparse
        if value:
            parsed = urlparse(value)
            if parsed.scheme != 'https' or parsed.hostname not in ('youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com') or not parsed.path.strip('/'):
                raise serializers.ValidationError('Enter an HTTPS YouTube video link.')
        return value

    class Meta:
        model = Story
        fields = [
            'id', 'title', 'speaker_name', 'narrative', 'photo', 'region', 'career_path', 'career_path_id',
            'consent_status', 'youtube_url', 'invitation',
        ]

class StoryCardSerializer(StorySerializer):
    # Lightweight opt-in for cards; retain the original detailed API for other clients.
    career_path = CareerPathRefSerializer(read_only=True)
