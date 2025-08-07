from django.urls import path
from . import views

urlpatterns = [
    path('calculate/', views.calculate_route, name='calculate_route'),
    path('routes/', views.get_routes, name='get_routes'),
    path('routes/<int:route_id>/', views.get_route, name='get_route'),
    path('logs/', views.get_eld_logs, name='get_eld_logs'),
    path('logs/<int:log_id>/', views.get_eld_log, name='get_eld_log'),
    path('validate-hos/', views.validate_hos_compliance, name='validate_hos'),
    path('health/', views.health_check, name='health_check'),
]
