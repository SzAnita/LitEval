from django.urls import include, path
from .views import ArticleViewSet, GoogleLogin, SearchSessionViewSet, StartSearchAPIView

urlpatterns = [
    path('search/start/', StartSearchAPIView.as_view(), name='start-search'),
    path('articles/', ArticleViewSet.as_view({'get': 'list'}), name='article-list'),
    path('article/<int:pk>/', ArticleViewSet.as_view({'get': 'retrieve', 'put': 'evaluate', 'delete': 'destroy', 'patch': 'partial_update','post': 'fetch_related'}), name='article-detail'),
    path('search-sessions/', SearchSessionViewSet.as_view({'get': 'list'}), name='search-sessions'),
    path('search-sessions/<int:pk>/', SearchSessionViewSet.as_view({'get': 'retrieve', 'patch':'partial_update'}), name='search-session-detail'),
    path('auth/', include('dj_rest_auth.urls')),
    path('registration/', include('dj_rest_auth.registration.urls')),
    path('auth/google/', GoogleLogin.as_view(), name='google_login'),
]
