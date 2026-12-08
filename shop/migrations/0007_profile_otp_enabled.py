
from django.db import migrations, models


def enable_existing_otp(apps, schema_editor):
    Profile = apps.get_model('shop', 'Profile')

    Profile.objects.filter(
        otp_key__gt=''
    ).update(otp_enabled=True)


class Migration(migrations.Migration):

    dependencies = [
        ('shop', '0006_alter_order_user'),
    ]

    operations = [
        migrations.AddField(
            model_name='profile',
            name='otp_enabled',
            field=models.BooleanField(default=False, verbose_name='OTP включён'),
        ),
        migrations.RunPython(enable_existing_otp, migrations.RunPython.noop),
    ]
