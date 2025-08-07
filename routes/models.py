from django.db import models
from datetime import datetime, timedelta
import json

class Route(models.Model):
    current_location = models.CharField(max_length=255)
    pickup_location = models.CharField(max_length=255)
    dropoff_location = models.CharField(max_length=255)
    current_cycle_used = models.FloatField(default=0.0)  # Hours already used in current cycle
    total_distance = models.FloatField(default=0.0)  # Total distance in miles
    estimated_drive_time = models.FloatField(default=0.0)  # Total driving time in hours
    route_data = models.JSONField(default=dict)  # Store route coordinates and details
    fuel_stops = models.JSONField(default=list)  # Store fuel stop locations
    rest_stops = models.JSONField(default=list)  # Store required rest stops
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Route: {self.pickup_location} to {self.dropoff_location}"

class ELDLog(models.Model):
    DUTY_STATUS_CHOICES = [
        ('off_duty', 'Off Duty'),
        ('sleeper_berth', 'Sleeper Berth'),
        ('driving', 'Driving'),
        ('on_duty_not_driving', 'On Duty (Not Driving)'),
    ]
    
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name='eld_logs')
    log_date = models.DateField()
    driver_name = models.CharField(max_length=100, default="Driver")
    carrier_name = models.CharField(max_length=100, default="Carrier")
    truck_number = models.CharField(max_length=50, default="")
    trailer_number = models.CharField(max_length=50, default="")
    total_miles = models.FloatField(default=0.0)
    
    # Time tracking for each duty status (in hours)
    off_duty_hours = models.FloatField(default=0.0)
    sleeper_berth_hours = models.FloatField(default=0.0)
    driving_hours = models.FloatField(default=0.0)
    on_duty_not_driving_hours = models.FloatField(default=0.0)
    
    # Log entries for the 24-hour period
    log_entries = models.JSONField(default=list)  # List of time periods and duty status
    remarks = models.TextField(blank=True)
    shipping_docs = models.CharField(max_length=200, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"ELD Log - {self.log_date} - {self.driver_name}"
    
    @property
    def total_hours(self):
        return self.off_duty_hours + self.sleeper_berth_hours + self.driving_hours + self.on_duty_not_driving_hours
    
    def is_hos_compliant(self):
        """Check if the log is compliant with HOS regulations"""
        # 11-hour driving limit
        if self.driving_hours > 11:
            return False, "Exceeded 11-hour driving limit"
        
        # 14-hour driving window (simplified check)
        driving_and_on_duty = self.driving_hours + self.on_duty_not_driving_hours
        if driving_and_on_duty > 14:
            return False, "Exceeded 14-hour driving window"
        
        # Must have at least 10 hours off duty (off duty + sleeper berth)
        rest_hours = self.off_duty_hours + self.sleeper_berth_hours
        if rest_hours < 10:
            return False, "Insufficient rest time (minimum 10 hours required)"
        
        return True, "Compliant with HOS regulations"

class HOSViolation(models.Model):
    VIOLATION_TYPES = [
        ('driving_limit', '11-Hour Driving Limit Exceeded'),
        ('duty_window', '14-Hour Duty Window Exceeded'),
        ('rest_break', '30-Minute Rest Break Required'),
        ('weekly_limit', '60/70-Hour Weekly Limit Exceeded'),
        ('daily_rest', 'Insufficient Daily Rest'),
    ]
    
    eld_log = models.ForeignKey(ELDLog, on_delete=models.CASCADE, related_name='violations')
    violation_type = models.CharField(max_length=20, choices=VIOLATION_TYPES)
    description = models.TextField()
    severity = models.CharField(max_length=10, choices=[('warning', 'Warning'), ('violation', 'Violation')])
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.get_violation_type_display()} - {self.severity}"
