from django.conf.urls.static import static
from shop.admin import admin_site
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from django.conf import settings
from rest_framework_simplejwt.views import TokenRefreshView
from django.urls import path

from shop.api import (
    CategoryViewSet, SupplierViewSet, PointOfSaleViewSet,
    ProductViewSet, ProductImageViewSet, OrderViewSet, UserProfileViewSet
)

router = DefaultRouter()
router.register('categories', CategoryViewSet, 'categories')
router.register('suppliers', SupplierViewSet, 'suppliers')
router.register('points', PointOfSaleViewSet, 'points')
router.register('products', ProductViewSet, 'products')
router.register('productimages', ProductImageViewSet, 'productimages')
router.register('orders', OrderViewSet, 'orders')
router.register('profile', UserProfileViewSet, 'profile')

urlpatterns = [
    path('api/', include(router.urls)),
    path('admin/', admin_site.urls),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT) \
  + static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)