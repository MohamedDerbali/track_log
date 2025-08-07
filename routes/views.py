from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json

from .models import Route, ELDLog, HOSViolation
from .serializers import RouteSerializer, ELDLogSerializer, RouteRequestSerializer
from .services import RouteCalculatorService, HOSCalculatorService, ELDLogGeneratorService

@api_view(['POST'])
def calculate_route(request):
    """Calculate route and generate ELD logs"""
    serializer = RouteRequestSerializer(data=request.data)
    
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    data = serializer.validated_data
    
    try:
        # Initialize services
        route_service = RouteCalculatorService()
        hos_service = HOSCalculatorService()
        eld_service = ELDLogGeneratorService()
        
        # Calculate route data
        route_data = route_service.get_route_data(
            data['current_location'],
            data['pickup_location'], 
            data['dropoff_location']
        )
        
        if not route_data:
            return Response(
                {'error': 'Could not calculate route. Please check location names.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create route record
        route = Route.objects.create(
            current_location=data['current_location'],
            pickup_location=data['pickup_location'],
            dropoff_location=data['dropoff_location'],
            current_cycle_used=data['current_cycle_used'],
            total_distance=route_data['total_distance'],
            estimated_drive_time=route_data['total_driving_time'],
            route_data=route_data,
            fuel_stops=route_data['fuel_stops']
        )
        
        # Calculate HOS schedule
        schedule, required_breaks = hos_service.estimate_trip_schedule(
            route_data, 
            data['current_cycle_used']
        )
        
        # Generate ELD logs
        eld_logs = eld_service.generate_eld_logs(route, schedule)
        
        # Save ELD logs
        saved_logs = []
        for log in eld_logs:
            log.driver_name = data.get('driver_name', 'Driver')
            log.carrier_name = data.get('carrier_name', 'Carrier') 
            log.truck_number = data.get('truck_number', '')
            log.trailer_number = data.get('trailer_number', '')
            log.save()
            saved_logs.append(log)
        
        # Prepare response
        route_serializer = RouteSerializer(route)
        log_serializers = ELDLogSerializer(saved_logs, many=True)
        
        response_data = {
            'route': route_serializer.data,
            'schedule': schedule,
            'required_breaks': required_breaks,
            'eld_logs': log_serializers.data,
            'map_data': {
                'coordinates': route_data['coordinates'],
                'route_segments': route_data['segments'],
                'fuel_stops': route_data['fuel_stops']
            }
        }
        
        return Response(response_data, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {'error': f'An error occurred: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
def get_routes(request):
    """Get all routes"""
    routes = Route.objects.all().order_by('-created_at')
    serializer = RouteSerializer(routes, many=True)
    return Response(serializer.data)

@api_view(['GET'])
def get_route(request, route_id):
    """Get specific route with ELD logs"""
    try:
        route = Route.objects.get(id=route_id)
        eld_logs = route.eld_logs.all()
        
        route_serializer = RouteSerializer(route)
        log_serializer = ELDLogSerializer(eld_logs, many=True)
        
        response_data = {
            'route': route_serializer.data,
            'eld_logs': log_serializer.data
        }
        
        return Response(response_data)
        
    except Route.DoesNotExist:
        return Response(
            {'error': 'Route not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['GET'])
def get_eld_logs(request):
    """Get all ELD logs"""
    logs = ELDLog.objects.all().order_by('-log_date', '-created_at')
    serializer = ELDLogSerializer(logs, many=True)
    return Response(serializer.data)

@api_view(['GET'])
def get_eld_log(request, log_id):
    """Get specific ELD log"""
    try:
        log = ELDLog.objects.get(id=log_id)
        serializer = ELDLogSerializer(log)
        return Response(serializer.data)
        
    except ELDLog.DoesNotExist:
        return Response(
            {'error': 'ELD log not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['POST'])
def validate_hos_compliance(request):
    """Validate HOS compliance for given parameters"""
    driving_hours = request.data.get('driving_hours', 0)
    on_duty_hours = request.data.get('on_duty_hours', 0) 
    rest_hours = request.data.get('rest_hours', 0)
    weekly_hours = request.data.get('weekly_hours', 0)
    
    violations = []
    
    # Check 11-hour driving limit
    if driving_hours > 11:
        violations.append({
            'type': 'driving_limit',
            'message': f'Exceeded 11-hour driving limit ({driving_hours} hours)'
        })
    
    # Check 14-hour duty window
    if on_duty_hours + driving_hours > 14:
        violations.append({
            'type': 'duty_window', 
            'message': f'Exceeded 14-hour duty window ({on_duty_hours + driving_hours} hours)'
        })
    
    # Check daily rest requirement
    if rest_hours < 10:
        violations.append({
            'type': 'daily_rest',
            'message': f'Insufficient daily rest ({rest_hours} hours, minimum 10 required)'
        })
    
    # Check weekly limit
    if weekly_hours > 70:
        violations.append({
            'type': 'weekly_limit',
            'message': f'Exceeded 70-hour weekly limit ({weekly_hours} hours)'
        })
    
    return Response({
        'is_compliant': len(violations) == 0,
        'violations': violations
    })

@api_view(['GET'])
def health_check(request):
    """Health check endpoint"""
    return Response({
        'status': 'healthy',
        'message': 'Truck Route Planner API is running'
    })
