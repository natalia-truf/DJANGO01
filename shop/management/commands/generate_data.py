import random
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.contrib.auth.models import User
from faker import Faker

from shop.models import (
    Category,
    Supplier,
    PointOfSale,
    Product,
    Order,
)


class Command(BaseCommand):
    help = 'Генерация тестовых данных интернет-магазина'

    def handle(self, *args, **options):
        random.seed(42)
        Faker.seed(42)
        fake = Faker('ru_RU')

        models_to_check = [
            Category,
            Supplier,
            PointOfSale,
            Product,
            Order,
        ]

        for model in models_to_check:
            if model.objects.exists():
                raise CommandError(
                    f'Таблица {model.__name__} уже содержит данные. '
                    'Генератор рассчитан на пустую базу данных.'
                )

        self.stdout.write('Начало генерации данных...')

        with transaction.atomic():

            category_names = [
                'Футболки',
                'Джинсы',
                'Платья',
                'Верхняя одежда',
                'Аксессуары',
                'Обувь',
                'Спортивная одежда',
            ]

            categories = [
                Category.objects.create(name=name)
                for name in category_names
            ]

            self.stdout.write('Создано 7 категорий')

            supplier_names = [
                'ООО "Текстиль-Пром"',
                'Компания "Сезон"',
                'ТД "Одежда Плюс"',
                'ООО "Швейпром"',
                'ООО "Стиль Групп"',
                'ООО "Мода-Опт"',
                'ООО "Легпром"',
                'ООО "Фэшн Логистик"',
                'ООО "Деним-Трейд"',
                'ИП Иванов (Швейный цех)',
            ]

            suppliers = []

            for i in range(1000):
                name = (
                    f'{random.choice(supplier_names)} {i + 1}'
                )
                supplier = Supplier.objects.create(
                    name=name,
                    phone=fake.phone_number()
                )
                suppliers.append(supplier)

            self.stdout.write('Создано 1000 поставщиков')

            cities = [
                'Москва',
                'Санкт-Петербург',
                'Новосибирск',
                'Казань',
                'Самара',
                'Екатеринбург',
                'Нижний Новгород',
            ]

            streets = [
                'Ленина',
                'Пушкина',
                'Советская',
                'Мира',
                'Тверская',
                'Садовая',
                'Центральная',
                'Гагарина',
            ]

            points = []

            for i in range(1000):
                street = random.choice(streets)
                city = random.choice(cities)

                point = PointOfSale.objects.create(
                    name=f'Магазин на {street}',
                    address=(
                        f'г. {city}, ул. {street}, '
                        f'д. {random.randint(1, 150)}'
                    )
                )
                points.append(point)

            self.stdout.write('Создано 1000 точек продаж')

            products_by_category = {
                'Футболки': [
                    'футболка', 'поло', 'лонгслив'
                ],
                'Джинсы': [
                    'джинсы', 'джинсы багги', 'джинсы клеш'
                ],
                'Платья': [
                    'платье', 'сарафан', 'вечернее платье'
                ],
                'Верхняя одежда': [
                    'куртка', 'пальто', 'плащ'
                ],
                'Аксессуары': [
                    'сумка', 'ремень', 'шарф'
                ],
                'Обувь': [
                    'кроссовки', 'ботинки', 'туфли'
                ],
                'Спортивная одежда': [
                    'спортивный костюм', 'легинсы', 'толстовка'
                ],
            }

            colors = [
                'Белая', 'Черная', 'Синяя', 'Красная',
                'Зеленая', 'Серая', 'Коричневая',
                'Розовая', 'Бежевая'
            ]

            materials = [
                'хлопка', 'шерсти', 'полиэстера',
                'льна', 'кожи'
            ]

            purposes = [
                'Повседневная носка',
                'Деловой стиль',
                'Спорт и фитнес',
                'Вечерний выход',
                'Отдых',
            ]

            products = []

            for _ in range(1000):
                category = random.choice(categories)

                product_options = products_by_category[category.name]
                product_name = random.choice(product_options)
                color = random.choice(colors)

                name = f'{color} {product_name}'

                description = (
                    f'{product_name.capitalize()} из '
                    f'{random.choice(materials)}. '
                    f'Назначение: {random.choice(purposes)}.'
                )

                product = Product.objects.create(
                    name=name,
                    price=Decimal(
                        str(round(random.uniform(1500, 15000), 2))
                    ),
                    category=category,
                    supplier=random.choice(suppliers),
                    description=description,
                )

                products.append(product)

            self.stdout.write('Создано 1000 товаров')

            users = list(User.objects.all())

            for _ in range(1000):
                Order.objects.create(
                    user=random.choice(users) if users else None,
                    product=random.choice(products),
                    point=random.choice(points),
                    quantity=random.randint(1, 5),
                )

            self.stdout.write('Создано 1000 заказов')

        self.stdout.write(
            self.style.SUCCESS(
                'Генерация успешно завершена!'
            )
        )
