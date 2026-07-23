import os
from dotenv import load_dotenv
import requests
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from .models import Article, SearchSession
from .serializers import ArticleSerializer, SearchSessionSerializer, StartSearchSerializer
import ollama
from pydantic import BaseModel, Field
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
load_dotenv()  

class RelevanceAssessment(BaseModel):
    relevant: bool = Field(description="True if the paper matches the query logic, False otherwise.")
    score: float = Field(ge=0.0, 
                         le=1.0,
                         description="A relevance confidence score between 0.0 (completely irrelevant) and 1.0 (perfect match)."
                         )
    reason: str = Field(description="A concise 1-2 sentence explanation justifying the relevance decision.")


def process_and_save_articles(search_session, results, add_related=False):
    json_articles = []
    for work in results:
        openalex_id = work.get("id", "") or ""
        if add_related and Article.objects.filter(search_session__id=search_session.id, openalex_id=openalex_id).exists():
                continue
        fwci = work.get("fwci") or 0.0
        reference_count = work.get("cited_by_count", 0) or 0
        referenced_works = work.get("referenced_works", []) or []
        domain = work.get("primary_topic", {}).get("domain", {}).get("display_name") or "Unknown Domain"
        field = work.get("primary_topic", {}).get("field", {}).get("display_name") or "Unknown Field"
        subfield = work.get("primary_topic", {}).get("subfield", {}).get("display_name") or "Unknown Subfield"
        topic = work.get("primary_topic", {}).get("display_name") or "Unknown Topic"
        topic_score = work.get("primary_topic", {}).get("score") or 0.0
        source_name = ((work.get("primary_location") or {}).get("source") or {}).get("display_name")
        if source_name is None:
            source_name = ((work.get("primary_location") or {}).get("source") or {}).get("display_name") or work.get("primary_location", {}).get("raw_source_name") or "Unknown Source"
        related_works = work.get("related_works") or [] 
        publication_date = work.get("publication_date") or work.get("publication_year") or 'Unknown Date'
        title = work.get("title") or "Untitled"
        authorships = work.get("authorships") or []
        authors_list = [(a.get("author") or {}).get("display_name", "") for a in authorships if a.get("author")]
        authors = ", ".join(authors_list) if authors_list else "Unknown Authors"
        link = work.get("doi") or (work.get("primary_location") or {}).get("landing_page_url") or work.get("id", "")
        inv_index = work.get("abstract_inverted_index") or "Missing Abstract"
        if inv_index and inv_index != "Missing Abstract":
                # OpenAlex stores abstracts as word -> [positions] to save bandwidth.
                # This standard snippet reassembles them into plain text:
                word_index = []
                for word, positions in inv_index.items():
                    for pos in positions:
                        word_index.append((pos, word))
                word_index.sort()
                full_abstract = " ".join([word for pos, word in word_index])
        else:
                full_abstract = "No abstract available."  
        keywords = work.get("keywords") or [] 
        article_keywords = [(kw.get("display_name") or "") for kw in keywords if isinstance(kw, dict) and "display_name" in kw]
            
        article = Article.objects.create(
                search_session=search_session,
                title=title,
                authors=authors,
                link=link,
                abstract=full_abstract,
                openalex_id=openalex_id,
                fwci=fwci,
                reference_count=reference_count,
                referenced_works=referenced_works,
                domain=domain,
                field=field,
                subfield=subfield,
                topic=topic,
                topic_score=topic_score,
                source_name=source_name,
                related_works=related_works,
                article_keywords=article_keywords,
                publication_date=publication_date
            )
 
        json_articles.append({
                    "id": article.id,
                    "title": article.title,
                    "authors": article.authors,
                    "link": article.link,
                    "abstract": article.abstract,
                    "openalex_id": openalex_id,
                    "fwci": fwci,
                    "reference_count": reference_count,
                    "referenced_works": referenced_works,
                    "domain": domain,
                    "field": field,
                    "subfield": subfield,
                    "topic": topic,
                    "topic_score": topic_score,
                    "source_name": source_name,
                    "related_works": related_works,
                    "article_keywords": article_keywords,
                    "publication_date": publication_date
        })
    return json_articles


class GoogleLogin(SocialLoginView):
    adapter_class = GoogleOAuth2Adapter
    client_class = OAuth2Client
    callback_url = 'http://localhost:5173'

class StartSearchAPIView(APIView):

    def post(self, request):
        serializer = StartSearchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        keywords = serializer.validated_data['keywords']
        main_concept = serializer.validated_data.get('main_concept', None)
        if main_concept == "-":
            main_concept = None
        if not keywords:
            return Response({"error": "Keywords are required"}, status=status.HTTP_400_BAD_REQUEST)
        
        user = None
        if self.request.user.is_authenticated:
            user = self.request.user
        if not request.session.session_key:
            request.session.create()
        session_key = request.session.session_key

        if user:
            SearchSession.objects.filter(user=user, is_active=True).update(is_active=False)
        else:
            SearchSession.objects.filter(django_session_key=session_key).delete()

        
        search_session = SearchSession.objects.create(keywords=keywords, user=user, django_session_key=session_key, main_concept=main_concept)

        url = "https://api.openalex.org/works"
        params = {
            "search": keywords,
            "per-page": 20  
        }

        response = requests.get(url, params=params, timeout=10).json()
        results = response.get("results", []) or [] 
        print(f'{len(results)} articles fetched')
        json_articles = process_and_save_articles(search_session, results)
        print(f'{len(json_articles)} articles processed')
    
        articles = Article.objects.filter(search_session=search_session)
            

        return Response({
            "session_id": search_session.id,  
            "session_key": search_session.django_session_key,
            "message": "Search completed and articles saved.",
            "articles": json_articles
        }, status=status.HTTP_200_OK)

class SearchSessionViewSet(ModelViewSet):
   serializer_class = SearchSessionSerializer
   queryset = SearchSession.objects.prefetch_related('articles').all()
   permission_classes = [IsAuthenticated]

   def get_queryset(self):
        print(f'Queryset0 element count: {self.queryset.count()}')
        queryset = super().get_queryset()
        print(f'Queryset1 element count: {queryset.count()}')
        queryset = queryset.filter(user=self.request.user)
        print(f'Queryset2 element count: {queryset.count()}')
        return super().get_queryset().filter(user=self.request.user)

class ArticleViewSet(ModelViewSet):
    queryset = Article.objects.all()#, search_session__is_active=True)
    serializer_class = ArticleSerializer
    permission_classes = [AllowAny] 
    def get_queryset(self):
        queryset = super().get_queryset()
        status = self.request.query_params.get('status', 'All')
        if status != 'All':
            queryset = queryset.filter(approval_status=status)
        if self.request.user.is_authenticated:
            return queryset.filter(search_session__user=self.request.user)
        session_key = self.request.session.session_key
        if not session_key:
            return Article.objects.none()
        search_session_id = SearchSession.objects.filter(django_session_key=session_key, is_active=True).values_list('id', flat=True).first()
        if not search_session_id:
            return Article.objects.none()
        queryset = queryset.filter(search_session=search_session_id)
        return queryset

    @action(detail=True, methods=['post'], url_path='fetch-related')
    def fetch_related(self, request, pk=None):
        """
        POST /api/articles/<int:pk>/
        Takes an existing approved article, reads its 'related_works' OpenAlex IDs,
        fetches their abstracts/metadata from OpenAlex, saves them as UNPROCESSED,
        and returns them to React to run through the AI screening conveyor belt.
        """
        target_article = self.get_object()
        session = target_article.search_session
        related_ids_urls = target_article.related_works 
        if not related_ids_urls:
            return Response(
                {"error": "No related works found stored for this article."}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        clean_ids = [url.split("/")[-1] for url in related_ids_urls]
        id_filter_string = "|".join(clean_ids)
        openalex_url = "https://api.openalex.org/works"
        params = {
            "filter": f"openalex:{id_filter_string}",
            "per-page": 50
        }
        
        try:
            response = requests.get(openalex_url, params=params, timeout=10)
            response.raise_for_status()
            results = response.json().get("results", [])
        except Exception as e:
            return Response(
                {"error": f"Failed to fetch related works from OpenAlex: {str(e)}"}, 
                status=status.HTTP_502_BAD_GATEWAY
            )
            
        newly_created_articles = process_and_save_articles(session, results, True)
        
        return Response({
            "message": f"Successfully injected {len(newly_created_articles)} related papers into the queue.",
            "new_articles": newly_created_articles
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['put'], url_path='evaluate')
    def evaluate(self, request, pk=None):
        article = self.get_object()
        mandatory_phrase = SearchSession.objects.get(id=article.search_session.id).main_concept
        keywords = article.search_session.keywords

        system_prompt = (
            "You are a strict, logical academic screening assistant. "
            "Your task is to check if an academic abstract satisfies the user's Boolean query logic. Follow these parsing criteria:\n"
            "- Spaces / AND: Both concepts must exist or be heavily implied.\n"
            "- OR: At least one of the option groups must match.\n"
            "- NOT / Minus (-): If a term has a minus sign or NOT prefix, "
            "and that topic appears in the text, you MUST fail the paper."
            "CRITICAL SCORING RUBRIC (Scale 0.0 to 1.0 ONLY):\n"
            "- 0.0 to 0.3 (REJECT - False): The abstract misses key required terms or violates a NOT (-) rule. "
            "Even if the general field is related, missing the specific methodology means an automatic fail.\n"
            "- 0.4 to 0.6 (BORDERLINE - False): Concepts are vaguely implied but not explicitly stated.\n"
            "- 0.7 to 1.0 (APPROVE - True): The abstract explicitly contains or heavily demonstrates all required Boolean concepts.\n\n"
        )
        phrase_rule = (
            f"\n- MANDATORY CONCEPT: The core concept of '{mandatory_phrase}' MUST be central to the paper. "
            f"You MUST accept acronyms, alternate spellings, and standard academic synonyms (e.g., if the user asks for "
            f"'Pretrained Language Models', you must accept 'PLMs', 'Pre-trained LMs', or 'Foundation Models'). "
            f"However, if the underlying concept is genuinely absent from both the title and abstract, set relevant=False."
            if mandatory_phrase !="-" else ""
        )
        user_prompt = f"""
            Target Search Query: {keywords}
            Paper Title: {article.title}
            Paper Abstract: {article.abstract}
        """

        try:
            response = ollama.chat(
                model='llama3:latest',
                messages=[
                    {'role': 'system', 'content': system_prompt+phrase_rule},
                    {'role': 'user', 'content': user_prompt}
                ],
                format=RelevanceAssessment.model_json_schema(),
                options={'temperature': 0.0}
            )
            
            ai_output = RelevanceAssessment.model_validate_json(response.message.content)
            
            article.approval_status = "PENDING" if ai_output.relevant else "REJECTED"
            article.relevance_score = ai_output.score
            article.relevance_reason = ai_output.reason
            article.save()

            return Response({
                "id": article.id,
                "title": article.title,
                "authors": article.authors,
                "link": article.link,
                "abstract": article.abstract,
                "approval_status": article.approval_status,
                "relevance_score": article.relevance_score,
                "relevance_reason": article.relevance_reason,
                "relevant": ai_output.relevant,
                "fwci": article.fwci,
                "reference_count": article.reference_count,
                "referenced_works": article.referenced_works,
                "domain": article.domain,
                "field": article.field,
                "subfield": article.subfield,
                "topic": article.topic,
                "topic_score": article.topic_score,
                "source_name": article.source_name,
                "related_works": article.referenced_works,
                "article_keywords": article.article_keywords,
                "publication_date": article.publication_date
            }, status=status.HTTP_200_OK)

        except Exception as e:
            article.approval_status = "REJECTED"
            article.relevance_reason = f"Ollama Parsing error: {str(e)}"
            article.save()
            return Response({"relevant": False, "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
