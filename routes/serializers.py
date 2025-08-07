from rest_framework import serializers
from .models import Route, ELDLog, HOSViolation

class RouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Route
        fields = '__all__'
        read_only_fields = ('created_at',)

class ELDLogSerializer(serializers.ModelSerializer):
    is_compliant = serializers.SerializerMethodField()
    compliance_message = serializers.SerializerMethodField()
    
    class Meta:
        model = ELDLog
        fields = '__all__'
        read_only_fields = ('created_at',)
    
    def get_is_compliant(self, obj):
        compliant, _ = obj.is_hos_compliant()
        return compliant
    
    def get_compliance_message(self, obj):
        _, message = obj.is_hos_compliant()
        return message

class HOSViolationSerializer(serializers.ModelSerializer):
    class Meta:
        model = HOSViolation
        fields = '__all__'
        read_only_fields = ('created_at',)

class RouteRequestSerializer(serializers.Serializer):
    current_location = serializers.CharField(max_length=255)
    pickup_location = serializers.CharField(max_length=255)
    dropoff_location = serializers.CharField(max_length=255)
    current_cycle_used = serializers.FloatField(min_value=0, max_value=70)
    driver_name = serializers.CharField(max_length=100, required=False, default="Driver")
    carrier_name = serializers.CharField(max_length=100, required=False, default="Carrier")
    truck_number = serializers.CharField(max_length=50, required=False, default="")
    trailer_number = serializers.CharField(max_length=50, required=False, default="")
