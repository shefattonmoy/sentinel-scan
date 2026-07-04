from django.urls import path
from apps.scans.consumers import ScanConsumer
websocket_urlpatterns = [
    path('ws/scans/<str:scan_id>/', ScanConsumer.as_asgi()),
]
