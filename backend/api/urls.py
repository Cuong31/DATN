from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

router = DefaultRouter()
router.register(r'rooms', views.RoomTypeViewSet, basename='room')  # Changed to RoomType
router.register(r'bookings', views.BookingViewSet, basename='booking')
router.register(r'reviews', views.ReviewViewSet, basename='review')
router.register(r'amenities', views.AmenityViewSet, basename='amenity')
router.register(r'addons', views.AddonViewSet, basename='addon')
router.register(r'room-type-addons', views.RoomTypeAddonViewSet, basename='room-type-addon')
router.register(r'booking-sessions', views.BookingSessionViewSet, basename='booking-session')
router.register(r'addon-events', views.AddonEventViewSet, basename='addon-event')
router.register(r'room-items', views.RoomViewSet, basename='room-item')
router.register(r'seasonal-pricing', views.SeasonalPricingViewSet, basename='seasonal-pricing')
router.register(r'cart-items', views.CartItemViewSet, basename='cart-item')
router.register(r'hotels', views.HotelViewSet, basename='hotel')
router.register(r'user-profiles', views.UserAdminViewSet, basename='user-profile')
router.register(r'staff-housekeeping', views.RoomHousekeepingViewSet, basename='staff-housekeeping')
router.register(r'staff-payments', views.StaffPaymentViewSet, basename='staff-payment')
router.register(r'staff-services', views.ServiceChargeViewSet, basename='staff-service')
router.register(r'staff-guest-info', views.GuestIdentityViewSet, basename='staff-guest-info')
router.register(r'admin-payment-methods', views.PaymentMethodViewSet, basename='admin-payment-method')
router.register(r'admin-invoices', views.InvoiceViewSet, basename='admin-invoice')
router.register(r'admin-refunds', views.RefundViewSet, basename='admin-refund')
router.register(r'admin-vouchers', views.VoucherViewSet, basename='admin-voucher')
router.register(r'admin-promotions', views.PromotionViewSet, basename='admin-promotion')
router.register(r'admin-cancellation-policies', views.CancellationPolicyViewSet, basename='admin-cancel-policy')
router.register(r'admin-system-config', views.SystemConfigViewSet, basename='admin-system-config')
router.register(r'admin-reports', views.AdminReportViewSet, basename='admin-report')
router.register(r'admin-audit-logs', views.AuditLogViewSet, basename='admin-audit-log')

urlpatterns = [
    path('', include(router.urls)),
    path('auth/register/', views.register, name='register'),
    path('auth/login/', views.login_view, name='login'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('auth/me/', views.me, name='me'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
