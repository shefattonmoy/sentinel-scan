#!/bin/bash
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py migrate --noinput
python manage.py shell -c "
from apps.authentication.models import User
if not User.objects.filter(email='shefathossain7@gmail.com').exists():
    User.objects.create_superuser('admin', 'shefathossain7@gmail.com', 'Admin@2026')
    print('Superuser created')
else:
    print('Superuser already exists')
"