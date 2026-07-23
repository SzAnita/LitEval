from rest_framework import serializers
from dj_rest_auth.serializers import UserDetailsSerializer
from django.contrib.auth import get_user_model
from .models import Article, SearchSession
from django.db.models import Q

User = get_user_model()

class CustomUserDetailsSerializer(UserDetailsSerializer):
    avatar_file = serializers.ImageField(required=False, allow_null=True)
    avatar_icon = serializers.CharField(required=False)
    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=True)

    class Meta(UserDetailsSerializer.Meta):
        model = User
        fields = ('pk', 'username', 'email', 'first_name', 'last_name', 'avatar_file', 'avatar_icon')
        read_only_fields = ('pk',)

    def validate_email(self, value):
        user = self.context['request'].user
        if User.objects.exclude(pk=user.pk).filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def validate_username(self, value):
        if value:
            user = self.context['request'].user
            if User.objects.exclude(pk=user.pk).filter(username__iexact=value).exists():
                raise serializers.ValidationError("A user with that username already exists.")
        return value



class StartSearchSerializer(serializers.Serializer):
    keywords = serializers.CharField(max_length=200)
    main_concept = serializers.CharField(max_length=200, required=False)
    


class ArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = [
            'id', 'openalex_id', 'search_session',
            'title', 'authors', 'author_names', 'link', 'publication_date', 'source_name',
            'abstract', 'article_keywords', 'related_works', 'referenced_works',
            'relevance_score', 'relevance_reason',
            'approval_status',
            'fwci', 'reference_count',
            'domain', 'field', 'subfield', 'topic', 'topic_score',
        ]

class SearchSessionSerializer(serializers.ModelSerializer):
    articles = serializers.SerializerMethodField()
    class Meta:
        model = SearchSession
        fields = [
            'id', 'django_session_key', 'user',
            'keywords', 'main_concept', 'articles', 'title',
            'created_at', 'is_active',
        ]

    def get_articles(self, obj):
        articles = obj.articles.filter(Q(approval_status__iexact='APPROVED') | Q(approval_status__iexact='PENDING'))
        return ArticleSerializer(articles, many=True).data
