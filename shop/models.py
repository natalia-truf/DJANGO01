from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver


class Profile(models.Model):
    ROLE_CHOICES = [
        ('buyer', 'Покупатель'),
        ('seller', 'Продавец'),
        ('admin', 'Администратор'),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, verbose_name="Пользователь")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='buyer', verbose_name="Роль")
    otp_key = models.CharField(max_length=32, blank=True, default='', verbose_name="OTP ключ")
    otp_enabled = models.BooleanField(default=False, verbose_name="OTP включён")

    class Meta:
        verbose_name = "Профиль"
        verbose_name_plural = "Профили"

    def __str__(self):
        return f"{self.user.username} ({self.get_role_display()})"


@receiver(post_save, sender=User)
def create_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)


class Category(models.Model):
    name = models.TextField("Название")
    picture = models.ImageField("Изображение", null=True, upload_to="categories")

    class Meta:
        verbose_name = "Категория"
        verbose_name_plural = "Категории"

    def __str__(self):
        return self.name


class Supplier(models.Model):
    name = models.TextField("Название")
    phone = models.TextField("Телефон")

    class Meta:
        verbose_name = "Поставщик"
        verbose_name_plural = "Поставщики"

    def __str__(self):
        return self.name


class PointOfSale(models.Model):
    name = models.TextField("Название")
    address = models.TextField("Адрес")

    class Meta:
        verbose_name = "Точка продажи"
        verbose_name_plural = "Точки продажи"

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.TextField("Название")
    price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Цена")
    category = models.ForeignKey(Category, on_delete=models.CASCADE, verbose_name="Категория")
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE, verbose_name="Поставщик")
    description = models.TextField("Описание", blank=True)
    picture = models.ImageField("Изображение", null=True, upload_to="products")

    class Meta:
        verbose_name = "Товар"
        verbose_name_plural = "Товары"

    def __str__(self):
        return self.name


class Order(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, verbose_name="Пользователь")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, verbose_name="Товар")
    point = models.ForeignKey(PointOfSale, on_delete=models.CASCADE, verbose_name="Точка продажи")
    quantity = models.IntegerField(default=1, verbose_name="Количество")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата заказа")

    class Meta:
        verbose_name = "Заказ"
        verbose_name_plural = "Заказы"

    def __str__(self):
        return f"Заказ #{self.id}"

    @property
    def total_price(self):
        return self.product.price * self.quantity


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE,
                                 related_name='images', verbose_name="Товар")
    picture = models.ImageField("Изображение", upload_to="products")

    class Meta:
        verbose_name = "Фото товара"
        verbose_name_plural = "Фото товаров"

    def __str__(self):
        return f"Фото #{self.id} для {self.product.name}"