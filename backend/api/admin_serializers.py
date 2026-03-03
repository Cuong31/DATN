from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Room, RoomType, RoomMeta, UserProfile

class AdminRoomSerializer(serializers.ModelSerializer):
    """Serializer for admin room management (full CRUD)"""
    id = serializers.IntegerField(source='room_id', read_only=True)
    room_type_name = serializers.CharField(source='room_type.name', read_only=True)
    room_type_id = serializers.IntegerField()
    
    # Meta fields
    feature = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    location = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    view = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    price_delta = serializers.DecimalField(max_digits=6, decimal_places=2, required=False, default=0)
    image = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    
    class Meta:
        model = Room
        fields = [
            'id', 'room_id', 'room_type_id', 'room_type_name', 'room_number', 
            'floor', 'status', 'feature', 'location', 'view', 'price_delta', 'image'
        ]
    
    def create(self, validated_data):
        # Extract meta fields
        meta_data = {
            'feature': validated_data.pop('feature', None),
            'location': validated_data.pop('location', None),
            'view': validated_data.pop('view', None),
            'price_delta': validated_data.pop('price_delta', 0),
            'image': validated_data.pop('image', None),
        }
        
        # Create room
        room = Room.objects.create(**validated_data)
        
        # Create meta if any meta data provided
        if any(meta_data.values()):
            RoomMeta.objects.create(room=room, **{k: v for k, v in meta_data.items() if v is not None})
        
        return room
    
    def update(self, instance, validated_data):
        # Extract meta fields
        meta_data = {
            'feature': validated_data.pop('feature', None),
            'location': validated_data.pop('location', None),
            'view': validated_data.pop('view', None),
            'price_delta': validated_data.pop('price_delta', None),
            'image': validated_data.pop('image', None),
        }
        
        # Update room
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update or create meta
        meta, created = RoomMeta.objects.get_or_create(room=instance)
        for key, value in meta_data.items():
            if value is not None:
                setattr(meta, key, value)
        meta.save()
        
        return instance

class AdminUserSerializer(serializers.ModelSerializer):
    """Serializer for admin user/customer management"""
    full_name = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'full_name', 'phone', 'role', 'status', 'is_active', 'date_joined'
        ]
        read_only_fields = ['id', 'date_joined']
    
    def _profile(self, obj):
        return getattr(obj, 'profile', None) or UserProfile.objects.filter(user_id=obj.id).first()
    
    def get_full_name(self, obj):
        profile = self._profile(obj)
        if profile and profile.full_name:
            return profile.full_name
        return obj.get_full_name() or obj.username
    
    def get_phone(self, obj):
        profile = self._profile(obj)
        return profile.phone if profile else None
    
    def get_role(self, obj):
        profile = self._profile(obj)
        return profile.role if profile else 'customer'
    
    def get_status(self, obj):
        profile = self._profile(obj)
        return profile.status if profile else 'active'
    
    def update(self, instance, validated_data):
        # Update user fields
        for attr, value in validated_data.items():
            if attr not in ['full_name', 'phone', 'role', 'status']:
                setattr(instance, attr, value)
        instance.save()
        
        # Update profile
        profile = self._profile(instance)
        profile_data = {}
        if 'full_name' in validated_data:
            profile_data['full_name'] = validated_data['full_name']
        if 'phone' in validated_data:
            profile_data['phone'] = validated_data.get('phone')
        if 'role' in validated_data:
            profile_data['role'] = validated_data.get('role')
        if 'status' in validated_data:
            profile_data['status'] = validated_data.get('status')
        
        if profile_data:
            if not profile:
                profile = UserProfile.objects.create(user=instance, **profile_data)
            else:
                for key, value in profile_data.items():
                    setattr(profile, key, value)
                profile.save()
        
        return instance

