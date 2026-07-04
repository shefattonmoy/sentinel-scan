# backend/apps/scans/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from django.core.cache import cache
import logging

logger = logging.getLogger(__name__)

class ScanConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.scan_id = self.scope['url_route']['kwargs']['scan_id']
        self.group_name = f'scan_{self.scan_id}'
        
        # Get user from scope (set by TokenAuthMiddleware)
        self.user = self.scope.get('user')
        
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return
        
        # Join scan group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Send current progress if exists
        progress = cache.get(f'scan_progress:{self.scan_id}')
        if progress:
            await self.send(text_data=json.dumps({
                'type': 'progress',
                'progress': progress,
                'message': 'Reconnected - scan in progress'
            }))
        
        logger.info(f"WebSocket connected for scan {self.scan_id}")
    
    async def disconnect(self, close_code):
        # Leave scan group
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )
        logger.info(f"WebSocket disconnected for scan {self.scan_id}")
    
    async def scan_message(self, event):
        """Receive message from group and send to WebSocket"""
        message = event['message']
        await self.send(text_data=json.dumps(message))
    
    async def receive(self, text_data):
        """Handle incoming WebSocket messages"""
        try:
            data = json.loads(text_data)
            
            if data.get('action') == 'ping':
                await self.send(text_data=json.dumps({
                    'type': 'pong',
                    'timestamp': data.get('timestamp')
                }))
                
        except json.JSONDecodeError:
            pass