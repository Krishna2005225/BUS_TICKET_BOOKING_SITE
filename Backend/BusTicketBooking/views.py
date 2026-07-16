from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
from bson import ObjectId
from .db import get_db


def json_serializer(obj):
    if isinstance(obj, ObjectId):
        return str(obj)
    raise TypeError(f"Type {type(obj)} not serializable")


def serialize(doc):
    if doc is None:
        return None
    doc['_id'] = str(doc['_id'])
    return doc


def serialize_list(docs):
    return [serialize(d) for d in docs]


# ========== PASSENGER MODULE ==========

@csrf_exempt
@require_http_methods(["POST"])
def add_passenger(request):
    try:
        data = json.loads(request.body)
        required = ['passenger_id', 'full_name', 'email', 'phone', 'gender', 'address', 'password']
        for field in required:
            if field not in data:
                return JsonResponse({'error': f'{field} is required'}, status=400)
        db = get_db()
        existing = db.passengers.find_one({'email': data['email']})
        if existing:
            return JsonResponse({'error': 'Email already registered'}, status=400)
        result = db.passengers.insert_one(data)
        data['_id'] = str(result.inserted_id)
        return JsonResponse({'message': 'Passenger registered successfully', 'passenger': data}, status=201)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def get_passengers(request):
    db = get_db()
    passengers = list(db.passengers.find())
    return JsonResponse({'passengers': serialize_list(passengers)}, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_passenger(request, id):
    try:
        data = json.loads(request.body)
        db = get_db()
        result = db.passengers.update_one({'_id': ObjectId(id)}, {'$set': data})
        if result.matched_count == 0:
            return JsonResponse({'error': 'Passenger not found'}, status=404)
        return JsonResponse({'message': 'Passenger updated successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_passenger(request, id):
    try:
        db = get_db()
        result = db.passengers.delete_one({'_id': ObjectId(id)})
        if result.deleted_count == 0:
            return JsonResponse({'error': 'Passenger not found'}, status=404)
        return JsonResponse({'message': 'Passenger deleted successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def login_passenger(request):
    try:
        data = json.loads(request.body)
        email = data.get('email')
        password = data.get('password')
        if not email or not password:
            return JsonResponse({'error': 'Email and password are required'}, status=400)
        db = get_db()
        passenger = db.passengers.find_one({'email': email, 'password': password})
        if not passenger:
            return JsonResponse({'error': 'Invalid credentials'}, status=401)
        return JsonResponse({'message': 'Login successful', 'passenger': serialize(passenger)})
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


# ========== BUS MODULE ==========

@csrf_exempt
@require_http_methods(["POST"])
def add_bus(request):
    try:
        data = json.loads(request.body)
        required = ['bus_id', 'bus_name', 'bus_number', 'bus_type', 'total_seats', 'operator_name']
        for field in required:
            if field not in data:
                return JsonResponse({'error': f'{field} is required'}, status=400)
        valid_types = ['AC Sleeper', 'Non-AC Sleeper', 'AC Seater', 'Non-AC Seater', 'Luxury']
        if data['bus_type'] not in valid_types:
            return JsonResponse({'error': f'bus_type must be one of {valid_types}'}, status=400)
        db = get_db()
        result = db.buses.insert_one(data)
        data['_id'] = str(result.inserted_id)
        return JsonResponse({'message': 'Bus added successfully', 'bus': data}, status=201)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def get_buses(request):
    db = get_db()
    buses = list(db.buses.find())
    return JsonResponse({'buses': serialize_list(buses)}, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_bus(request, id):
    try:
        data = json.loads(request.body)
        db = get_db()
        result = db.buses.update_one({'_id': ObjectId(id)}, {'$set': data})
        if result.matched_count == 0:
            return JsonResponse({'error': 'Bus not found'}, status=404)
        return JsonResponse({'message': 'Bus updated successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_bus(request, id):
    try:
        db = get_db()
        result = db.buses.delete_one({'_id': ObjectId(id)})
        if result.deleted_count == 0:
            return JsonResponse({'error': 'Bus not found'}, status=404)
        return JsonResponse({'message': 'Bus deleted successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


# ========== ROUTE MODULE ==========

@csrf_exempt
@require_http_methods(["POST"])
def add_route(request):
    try:
        data = json.loads(request.body)
        required = ['route_id', 'bus_name', 'source', 'destination', 'departure_time', 'arrival_time', 'fare']
        for field in required:
            if field not in data:
                return JsonResponse({'error': f'{field} is required'}, status=400)
        db = get_db()
        result = db.routes.insert_one(data)
        data['_id'] = str(result.inserted_id)
        return JsonResponse({'message': 'Route added successfully', 'route': data}, status=201)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def get_routes(request):
    db = get_db()
    source = request.GET.get('source')
    destination = request.GET.get('destination')
    query = {}
    if source:
        query['source'] = {'$regex': source, '$options': 'i'}
    if destination:
        query['destination'] = {'$regex': destination, '$options': 'i'}
    routes = list(db.routes.find(query))
    return JsonResponse({'routes': serialize_list(routes)}, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_route(request, id):
    try:
        data = json.loads(request.body)
        db = get_db()
        result = db.routes.update_one({'_id': ObjectId(id)}, {'$set': data})
        if result.matched_count == 0:
            return JsonResponse({'error': 'Route not found'}, status=404)
        return JsonResponse({'message': 'Route updated successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_route(request, id):
    try:
        db = get_db()
        result = db.routes.delete_one({'_id': ObjectId(id)})
        if result.deleted_count == 0:
            return JsonResponse({'error': 'Route not found'}, status=404)
        return JsonResponse({'message': 'Route deleted successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


# ========== BOOKING MODULE ==========

@csrf_exempt
@require_http_methods(["POST"])
def add_booking(request):
    try:
        data = json.loads(request.body)
        required = ['booking_id', 'passenger_name', 'bus_name', 'source', 'destination', 'journey_date', 'seat_number', 'ticket_price', 'booking_status']
        for field in required:
            if field not in data:
                return JsonResponse({'error': f'{field} is required'}, status=400)
        valid_statuses = ['Confirmed', 'Cancelled', 'Pending']
        if data['booking_status'] not in valid_statuses:
            return JsonResponse({'error': f'booking_status must be one of {valid_statuses}'}, status=400)
        db = get_db()
        result = db.bookings.insert_one(data)
        data['_id'] = str(result.inserted_id)
        return JsonResponse({'message': 'Booking created successfully', 'booking': data}, status=201)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def get_bookings(request):
    db = get_db()
    passenger_name = request.GET.get('passenger_name')
    query = {}
    if passenger_name:
        query['passenger_name'] = {'$regex': passenger_name, '$options': 'i'}
    bookings = list(db.bookings.find(query))
    return JsonResponse({'bookings': serialize_list(bookings)}, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_booking(request, id):
    try:
        data = json.loads(request.body)
        db = get_db()
        result = db.bookings.update_one({'_id': ObjectId(id)}, {'$set': data})
        if result.matched_count == 0:
            return JsonResponse({'error': 'Booking not found'}, status=404)
        return JsonResponse({'message': 'Booking updated successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_booking(request, id):
    try:
        db = get_db()
        result = db.bookings.delete_one({'_id': ObjectId(id)})
        if result.deleted_count == 0:
            return JsonResponse({'error': 'Booking not found'}, status=404)
        return JsonResponse({'message': 'Booking deleted successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


# ========== PAYMENT MODULE ==========

@csrf_exempt
@require_http_methods(["POST"])
def add_payment(request):
    try:
        data = json.loads(request.body)
        required = ['payment_id', 'booking_id', 'passenger_name', 'amount', 'payment_method', 'payment_status', 'transaction_id']
        for field in required:
            if field not in data:
                return JsonResponse({'error': f'{field} is required'}, status=400)
        valid_methods = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallet']
        if data['payment_method'] not in valid_methods:
            return JsonResponse({'error': f'payment_method must be one of {valid_methods}'}, status=400)
        valid_statuses = ['Success', 'Pending', 'Failed']
        if data['payment_status'] not in valid_statuses:
            return JsonResponse({'error': f'payment_status must be one of {valid_statuses}'}, status=400)
        db = get_db()
        result = db.payments.insert_one(data)
        data['_id'] = str(result.inserted_id)
        return JsonResponse({'message': 'Payment processed successfully', 'payment': data}, status=201)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def get_payments(request):
    db = get_db()
    passenger_name = request.GET.get('passenger_name')
    query = {}
    if passenger_name:
        query['passenger_name'] = {'$regex': passenger_name, '$options': 'i'}
    payments = list(db.payments.find(query))
    return JsonResponse({'payments': serialize_list(payments)}, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_payment(request, id):
    try:
        data = json.loads(request.body)
        db = get_db()
        result = db.payments.update_one({'_id': ObjectId(id)}, {'$set': data})
        if result.matched_count == 0:
            return JsonResponse({'error': 'Payment not found'}, status=404)
        return JsonResponse({'message': 'Payment updated successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_payment(request, id):
    try:
        db = get_db()
        result = db.payments.delete_one({'_id': ObjectId(id)})
        if result.deleted_count == 0:
            return JsonResponse({'error': 'Payment not found'}, status=404)
        return JsonResponse({'message': 'Payment deleted successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


# ========== SEED DATA ==========

@csrf_exempt
@require_http_methods(["POST"])
def seed_data(request):
    try:
        db = get_db()

        passengers = [
            {"passenger_id": 101, "full_name": "Rahul Sharma", "email": "rahul@gmail.com", "phone": "9876543210", "gender": "Male", "address": "Hyderabad", "password": "rahul123"},
            {"passenger_id": 102, "full_name": "Priya Singh", "email": "priya@gmail.com", "phone": "9123456780", "gender": "Female", "address": "Bangalore", "password": "priya123"},
            {"passenger_id": 103, "full_name": "Amit Kumar", "email": "amit@gmail.com", "phone": "9988776655", "gender": "Male", "address": "Chennai", "password": "amit123"},
        ]

        buses = [
            {"bus_id": 201, "bus_name": "Orange Travels", "bus_number": "TS09AB1234", "bus_type": "AC Sleeper", "total_seats": 40, "operator_name": "Orange Travels"},
            {"bus_id": 202, "bus_name": "KSRTC Express", "bus_number": "KA01CD5678", "bus_type": "Non-AC Seater", "total_seats": 45, "operator_name": "KSRTC"},
            {"bus_id": 203, "bus_name": "SRS Travels", "bus_number": "TN02EF9012", "bus_type": "AC Seater", "total_seats": 36, "operator_name": "SRS Travels"},
            {"bus_id": 204, "bus_name": "VRL Travels", "bus_number": "AP03GH3456", "bus_type": "Luxury", "total_seats": 30, "operator_name": "VRL Group"},
            {"bus_id": 205, "bus_name": "Meghna Travels", "bus_number": "MH04IJ7890", "bus_type": "Non-AC Sleeper", "total_seats": 42, "operator_name": "Meghna Group"},
        ]

        routes = [
            {"route_id": 301, "bus_name": "Orange Travels", "source": "Hyderabad", "destination": "Bangalore", "departure_time": "21:00", "arrival_time": "06:00", "fare": 1200},
            {"route_id": 302, "bus_name": "KSRTC Express", "source": "Bangalore", "destination": "Chennai", "departure_time": "22:30", "arrival_time": "06:30", "fare": 900},
            {"route_id": 303, "bus_name": "SRS Travels", "source": "Chennai", "destination": "Hyderabad", "departure_time": "20:00", "arrival_time": "05:00", "fare": 1100},
            {"route_id": 304, "bus_name": "VRL Travels", "source": "Hyderabad", "destination": "Mumbai", "departure_time": "18:00", "arrival_time": "08:00", "fare": 1800},
            {"route_id": 305, "bus_name": "Meghna Travels", "source": "Mumbai", "destination": "Pune", "departure_time": "06:00", "arrival_time": "10:00", "fare": 500},
            {"route_id": 306, "bus_name": "Orange Travels", "source": "Bangalore", "destination": "Hyderabad", "departure_time": "22:00", "arrival_time": "07:00", "fare": 1200},
            {"route_id": 307, "bus_name": "SRS Travels", "source": "Hyderabad", "destination": "Chennai", "departure_time": "19:30", "arrival_time": "05:30", "fare": 1100},
            {"route_id": 308, "bus_name": "KSRTC Express", "source": "Chennai", "destination": "Bangalore", "departure_time": "21:00", "arrival_time": "05:00", "fare": 850},
        ]

        bookings = [
            {"booking_id": 401, "passenger_name": "Rahul Sharma", "bus_name": "Orange Travels", "source": "Hyderabad", "destination": "Bangalore", "journey_date": "2026-08-15", "seat_number": "A12", "ticket_price": 1200, "booking_status": "Confirmed"},
            {"booking_id": 402, "passenger_name": "Priya Singh", "bus_name": "KSRTC Express", "source": "Bangalore", "destination": "Chennai", "journey_date": "2026-08-10", "seat_number": "B05", "ticket_price": 900, "booking_status": "Confirmed"},
            {"booking_id": 403, "passenger_name": "Amit Kumar", "bus_name": "SRS Travels", "source": "Chennai", "destination": "Hyderabad", "journey_date": "2026-07-20", "seat_number": "C08", "ticket_price": 1100, "booking_status": "Cancelled"},
        ]

        payments = [
            {"payment_id": 501, "booking_id": 401, "passenger_name": "Rahul Sharma", "amount": 1200, "payment_method": "UPI", "payment_status": "Success", "transaction_id": "TXN987654321"},
            {"payment_id": 502, "booking_id": 402, "passenger_name": "Priya Singh", "amount": 900, "payment_method": "Credit Card", "payment_status": "Success", "transaction_id": "TXN987654322"},
            {"payment_id": 503, "booking_id": 403, "passenger_name": "Amit Kumar", "amount": 1100, "payment_method": "Debit Card", "payment_status": "Failed", "transaction_id": "TXN987654323"},
        ]

        for coll_name, data_list in [('passengers', passengers), ('buses', buses), ('routes', routes), ('bookings', bookings), ('payments', payments)]:
            db[coll_name].drop()
            db[coll_name].insert_many(data_list)

        return JsonResponse({'message': 'Sample data seeded successfully'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
