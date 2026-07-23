from django.db import models
from django.conf import settings
from django.contrib.auth.models import AbstractUser

class CustomUser(AbstractUser):
    avatar_file = models.ImageField(upload_to='avatars/', null=True, blank=True)
    avatar_icon = models.CharField(max_length=50, default='default_user')

class SearchSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sessions', null=True, blank=True)
    keywords = models.TextField()
    main_concept = models.TextField(blank=True, null=True)
    title = models.TextField(blank=True, null=True)
    django_session_key = models.CharField(max_length=40, null=False, blank=False, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.keywords} ({self.created_at:%Y-%m-%d %H:%M})"


class Article(models.Model):
    class ApprovalStatus(models.TextChoices):
        PENDING = 'Pending'
        APPROVED = 'Approved'
        REJECTED = 'Rejected'
        UNPROCESSED = 'Unprocessed'

    search_session = models.ForeignKey(
        SearchSession,
        on_delete=models.CASCADE,
        related_name='articles',
    )
    title = models.CharField(max_length=500)
    authors = models.TextField(blank=True)
    author_names = models.JSONField(default=list, blank=True)
    link = models.URLField(max_length=1000)
    publication_date = models.DateField(null=True, blank=True)
    abstract = models.TextField(blank=True)
    article_keywords = models.JSONField(default=list, blank=True)
    relevance_score = models.FloatField(null=True, blank=True)
    relevance_reason = models.TextField(blank=True, null=True)
    approval_status = models.CharField(
        max_length=11,
        choices=ApprovalStatus.choices,
        default=ApprovalStatus.UNPROCESSED,
    )
    openalex_id = models.CharField(max_length=255, blank=True)
    fwci = models.FloatField(null=True, blank=True)
    reference_count = models.IntegerField(default=0)
    referenced_works = models.JSONField(default=list, blank=True)
    domain = models.CharField(max_length=255, blank=True)
    field = models.CharField(max_length=255, blank=True)
    subfield = models.CharField(max_length=255, blank=True)
    topic = models.CharField(max_length=255, blank=True)
    topic_score = models.FloatField(null=True, blank=True)
    source_name = models.CharField(max_length=255, blank=True)
    related_works = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.title
