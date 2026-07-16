from pymongo import MongoClient
from django.conf import settings

client = None
db = None

def get_db():
    global client, db
    if db is None:
        client = MongoClient(settings.MONGO_URI)
        db = client[settings.MONGO_DB_NAME]
    return db
