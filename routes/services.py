import requests
import math
from datetime import datetime, timedelta, time
from geopy.geocoders import Nominatim
from geopy.distance import geodesic
from .models import Route, ELDLog, HOSViolation

class RouteCalculatorService:
    def __init__(self):
        self.geolocator = Nominatim(user_agent="truck_route_planner")
    
    def geocode_location(self, location_string):
        """Convert location string to coordinates"""
        try:
            location = self.geolocator.geocode(location_string)
            if location:
                return location.latitude, location.longitude
            return None, None
        except:
            return None, None
    
    def calculate_distance_and_time(self, origin, destination):
        """Calculate distance and estimated driving time between two points"""
        origin_coords = self.geocode_location(origin)
        dest_coords = self.geocode_location(destination)
        
        if not origin_coords[0] or not dest_coords[0]:
            return None, None
        
        # Calculate straight-line distance (in reality, would use routing API)
        distance = geodesic(origin_coords, dest_coords).miles
        
        # Add 20% for routing overhead
        road_distance = distance * 1.2
        
        # Estimate driving time (assuming average 55 mph for trucks)
        driving_time = road_distance / 55.0
        
        return road_distance, driving_time
    
    def calculate_fuel_stops(self, total_distance, origin, destination):
        """Calculate fuel stops every 1000 miles"""
        fuel_stops = []
        if total_distance <= 1000:
            return fuel_stops
        
        num_stops = int(total_distance // 1000)
        
        # Simple calculation - place fuel stops evenly along route
        for i in range(1, num_stops + 1):
            stop_distance = i * 1000
            percentage = stop_distance / total_distance
            fuel_stops.append({
                'distance_from_start': stop_distance,
                'location': f"Fuel Stop {i} ({stop_distance:.0f} miles)",
                'estimated_time': percentage * self.calculate_distance_and_time(origin, destination)[1]
            })
        
        return fuel_stops
    
    def get_route_data(self, current_location, pickup_location, dropoff_location):
        """Get complete route data including all segments"""
        
        # Calculate current to pickup
        current_to_pickup_dist, current_to_pickup_time = self.calculate_distance_and_time(
            current_location, pickup_location)
        
        # Calculate pickup to dropoff  
        pickup_to_dropoff_dist, pickup_to_dropoff_time = self.calculate_distance_and_time(
            pickup_location, dropoff_location)
        
        if not current_to_pickup_dist or not pickup_to_dropoff_dist:
            return None
        
        total_distance = current_to_pickup_dist + pickup_to_dropoff_dist
        total_time = current_to_pickup_time + pickup_to_dropoff_time + 2  # Add 2 hours for pickup/dropoff
        
        # Calculate fuel stops for the entire journey
        fuel_stops = self.calculate_fuel_stops(total_distance, current_location, dropoff_location)
        
        route_data = {
            'segments': [
                {
                    'from': current_location,
                    'to': pickup_location,
                    'distance': current_to_pickup_dist,
                    'time': current_to_pickup_time,
                    'type': 'to_pickup'
                },
                {
                    'from': pickup_location,
                    'to': dropoff_location,
                    'distance': pickup_to_dropoff_dist,
                    'time': pickup_to_dropoff_time,
                    'type': 'loaded'
                }
            ],
            'total_distance': total_distance,
            'total_driving_time': total_time,
            'fuel_stops': fuel_stops,
            'coordinates': {
                'current': self.geocode_location(current_location),
                'pickup': self.geocode_location(pickup_location),
                'dropoff': self.geocode_location(dropoff_location)
            }
        }
        
        return route_data

class HOSCalculatorService:
    """Service for calculating Hours of Service compliance and rest requirements"""
    
    def __init__(self):
        self.max_driving_hours = 11
        self.max_duty_window = 14
        self.required_rest_break = 0.5  # 30 minutes after 8 hours driving
        self.required_daily_rest = 10
        self.max_weekly_hours = 70  # 70 hours in 8 days
        
    def calculate_required_breaks(self, total_driving_time, current_cycle_used):
        """Calculate required rest breaks for compliance"""
        breaks = []
        
        # 30-minute break after 8 hours of driving
        if total_driving_time > 8:
            breaks.append({
                'type': '30_minute_break',
                'duration': 0.5,
                'reason': '30-minute break required after 8 hours of driving',
                'timing': '8 hours into driving'
            })
        
        # Daily rest periods (every 11 hours driving or 14-hour window)
        driving_periods = math.ceil(total_driving_time / self.max_driving_hours)
        
        for i in range(driving_periods):
            if i > 0:  # First period doesn't need a break before it
                breaks.append({
                    'type': 'daily_rest',
                    'duration': 10,
                    'reason': '10-hour rest period required between driving periods',
                    'timing': f'After {i * self.max_driving_hours} hours of driving'
                })
        
        # Weekly rest if approaching 70-hour limit
        remaining_weekly_hours = self.max_weekly_hours - current_cycle_used
        if total_driving_time + (len(breaks) * 1) > remaining_weekly_hours:  # Rough estimate including on-duty time
            breaks.append({
                'type': '34_hour_restart',
                'duration': 34,
                'reason': '34-hour restart required to reset weekly hours',
                'timing': f'Before exceeding {self.max_weekly_hours}-hour weekly limit'
            })
        
        return breaks
    
    def estimate_trip_schedule(self, route_data, current_cycle_used):
        """Estimate the trip schedule with required breaks"""
        total_driving_time = route_data['total_driving_time']
        required_breaks = self.calculate_required_breaks(total_driving_time, current_cycle_used)
        
        schedule = []
        current_time = 0
        remaining_drive_time = total_driving_time
        
        # Add segments with breaks
        for segment in route_data['segments']:
            segment_time = segment['time']
            
            # Check if we need a break during this segment
            if remaining_drive_time > 8 and current_time + segment_time > 8:
                # Drive to 8-hour mark
                drive_to_break = 8 - current_time
                schedule.append({
                    'type': 'driving',
                    'duration': drive_to_break,
                    'location': f"En route from {segment['from']} to {segment['to']}",
                    'cumulative_drive_time': current_time + drive_to_break
                })
                
                # Add 30-minute break
                schedule.append({
                    'type': '30_minute_break',
                    'duration': 0.5,
                    'location': 'Rest area/truck stop',
                    'cumulative_drive_time': current_time + drive_to_break
                })
                
                # Continue with remaining segment time
                remaining_segment_time = segment_time - drive_to_break
                current_time += drive_to_break + 0.5
                
                if remaining_segment_time > 0:
                    schedule.append({
                        'type': 'driving',
                        'duration': remaining_segment_time,
                        'location': f"Continue from break to {segment['to']}",
                        'cumulative_drive_time': current_time + remaining_segment_time
                    })
                    current_time += remaining_segment_time
            else:
                # Drive the full segment
                schedule.append({
                    'type': 'driving',
                    'duration': segment_time,
                    'location': f"{segment['from']} to {segment['to']}",
                    'cumulative_drive_time': current_time + segment_time
                })
                current_time += segment_time
            
            # Check if we need a daily rest break
            if current_time >= self.max_driving_hours:
                schedule.append({
                    'type': 'daily_rest',
                    'duration': 10,
                    'location': segment['to'],
                    'cumulative_drive_time': current_time
                })
                current_time = 0  # Reset for new day
            
            remaining_drive_time -= segment_time
        
        return schedule, required_breaks

class ELDLogGeneratorService:
    """Service for generating ELD logs based on route and HOS calculations"""
    
    def __init__(self):
        self.hos_calculator = HOSCalculatorService()
    
    def generate_log_entries(self, schedule):
        """Generate 24-hour log entries from trip schedule"""
        log_entries = []
        current_hour = 6  # Assume starting at 6 AM
        
        for activity in schedule:
            duration = activity['duration']
            activity_type = activity['type']
            
            # Map activity types to duty status
            if activity_type == 'driving':
                duty_status = 'driving'
            elif activity_type in ['30_minute_break', 'daily_rest']:
                duty_status = 'off_duty' if activity['type'] == 'daily_rest' else 'on_duty_not_driving'
            else:
                duty_status = 'on_duty_not_driving'
            
            # Create log entry
            start_time = current_hour
            end_time = current_hour + duration
            
            log_entries.append({
                'start_time': start_time,
                'end_time': end_time,
                'duty_status': duty_status,
                'location': activity.get('location', ''),
                'duration': duration,
                'remarks': f"{activity_type.replace('_', ' ').title()}"
            })
            
            current_hour = end_time
            
            # If we exceed 24 hours, this would be for multi-day trips
            if current_hour >= 24:
                current_hour = current_hour - 24
        
        return log_entries
    
    def calculate_duty_hours(self, log_entries):
        """Calculate total hours for each duty status"""
        duty_hours = {
            'off_duty': 0,
            'sleeper_berth': 0,
            'driving': 0,
            'on_duty_not_driving': 0
        }
        
        for entry in log_entries:
            status = entry['duty_status']
            duration = entry['duration']
            duty_hours[status] += duration
        
        # Ensure total equals 24 hours - fill remaining with off_duty
        total_hours = sum(duty_hours.values())
        if total_hours < 24:
            duty_hours['off_duty'] += (24 - total_hours)
        
        return duty_hours
    
    def generate_eld_logs(self, route, schedule):
        """Generate ELD logs for the entire trip"""
        logs = []
        current_date = datetime.now().date()
        
        # For multi-day trips, we might need multiple logs
        # For now, generate one log per day needed
        
        daily_schedule = []
        current_day_hours = 0
        
        for activity in schedule:
            if current_day_hours + activity['duration'] > 14:  # Max duty window
                # Create log for current day
                if daily_schedule:
                    log_entries = self.generate_log_entries(daily_schedule)
                    duty_hours = self.calculate_duty_hours(log_entries)
                    
                    eld_log = ELDLog(
                        route=route,
                        log_date=current_date,
                        driver_name=getattr(route, 'driver_name', 'Driver'),
                        carrier_name=getattr(route, 'carrier_name', 'Carrier'),
                        truck_number=getattr(route, 'truck_number', ''),
                        trailer_number=getattr(route, 'trailer_number', ''),
                        total_miles=route.total_distance / len(schedule) * len(daily_schedule),  # Approximate
                        off_duty_hours=duty_hours['off_duty'],
                        sleeper_berth_hours=duty_hours['sleeper_berth'],
                        driving_hours=duty_hours['driving'],
                        on_duty_not_driving_hours=duty_hours['on_duty_not_driving'],
                        log_entries=log_entries,
                        remarks=f"Trip day {len(logs) + 1}",
                        shipping_docs="Generated from route plan"
                    )
                    logs.append(eld_log)
                
                # Start new day
                daily_schedule = [activity]
                current_day_hours = activity['duration']
                current_date += timedelta(days=1)
            else:
                daily_schedule.append(activity)
                current_day_hours += activity['duration']
        
        # Handle remaining activities
        if daily_schedule:
            log_entries = self.generate_log_entries(daily_schedule)
            duty_hours = self.calculate_duty_hours(log_entries)
            
            eld_log = ELDLog(
                route=route,
                log_date=current_date,
                driver_name=getattr(route, 'driver_name', 'Driver'),
                carrier_name=getattr(route, 'carrier_name', 'Carrier'),
                truck_number=getattr(route, 'truck_number', ''),
                trailer_number=getattr(route, 'trailer_number', ''),
                total_miles=route.total_distance / len(schedule) * len(daily_schedule),  # Approximate
                off_duty_hours=duty_hours['off_duty'],
                sleeper_berth_hours=duty_hours['sleeper_berth'], 
                driving_hours=duty_hours['driving'],
                on_duty_not_driving_hours=duty_hours['on_duty_not_driving'],
                log_entries=log_entries,
                remarks=f"Final trip day",
                shipping_docs="Generated from route plan"
            )
            logs.append(eld_log)
        
        return logs
