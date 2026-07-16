from django.contrib import admin
from django.urls import path
from . import views

urlpatterns = [
    path('admin/', admin.site.urls),

    # Passenger APIs
    path('passengers/add/', views.add_passenger, name='add_passenger'),
    path('passengers/', views.get_passengers, name='get_passengers'),
    path('passengers/update/<str:id>/', views.update_passenger, name='update_passenger'),
    path('passengers/delete/<str:id>/', views.delete_passenger, name='delete_passenger'),
    path('passengers/login/', views.login_passenger, name='login_passenger'),

    # Bus APIs
    path('buses/add/', views.add_bus, name='add_bus'),
    path('buses/', views.get_buses, name='get_buses'),
    path('buses/update/<str:id>/', views.update_bus, name='update_bus'),
    path('buses/delete/<str:id>/', views.delete_bus, name='delete_bus'),

    # Route APIs
    path('routes/add/', views.add_route, name='add_route'),
    path('routes/', views.get_routes, name='get_routes'),
    path('routes/update/<str:id>/', views.update_route, name='update_route'),
    path('routes/delete/<str:id>/', views.delete_route, name='delete_route'),

    # Booking APIs
    path('bookings/add/', views.add_booking, name='add_booking'),
    path('bookings/', views.get_bookings, name='get_bookings'),
    path('bookings/update/<str:id>/', views.update_booking, name='update_booking'),
    path('bookings/delete/<str:id>/', views.delete_booking, name='delete_booking'),

    # Payment APIs
    path('payments/add/', views.add_payment, name='add_payment'),
    path('payments/', views.get_payments, name='get_payments'),
    path('payments/update/<str:id>/', views.update_payment, name='update_payment'),
    path('payments/delete/<str:id>/', views.delete_payment, name='delete_payment'),

    # Seed Data
    path('seed/', views.seed_data, name='seed_data'),
]
