from django.contrib import admin
from shop.models import (
    Category,
    Supplier,
    PointOfSale,
    Product,
    Order,
    ProductImage,
    Profile
)


class SuperuserOnlyAdminSite(admin.AdminSite):

    site_header = "Администрирование магазина"
    site_title = "Администрирование"
    index_title = "Управление магазином"

    def has_permission(self, request):
        return (
            request.user.is_active
            and request.user.is_superuser
        )


admin_site = SuperuserOnlyAdminSite(name='admin')


@admin.register(Category, site=admin_site)
class CategoryAdmin(admin.ModelAdmin):
    pass


@admin.register(Supplier, site=admin_site)
class SupplierAdmin(admin.ModelAdmin):
    pass


@admin.register(PointOfSale, site=admin_site)
class PointOfSaleAdmin(admin.ModelAdmin):
    pass


@admin.register(Product, site=admin_site)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'price', 'category', 'supplier']


@admin.register(Order, site=admin_site)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'product', 'point', 'quantity', 'created_at']
    list_filter = ['user']
    search_fields = ['user__username']


@admin.register(ProductImage, site=admin_site)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ['id', 'product']


@admin.register(Profile, site=admin_site)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'role']
    list_filter = ['role']
