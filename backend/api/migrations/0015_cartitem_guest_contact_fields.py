from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0014_merge_duplicate_addons"),
    ]

    operations = [
        migrations.AddField(
            model_name="cartitem",
            name="guest_email",
            field=models.CharField(blank=True, max_length=120, null=True),
        ),
        migrations.AddField(
            model_name="cartitem",
            name="guest_full_name",
            field=models.CharField(blank=True, max_length=120, null=True),
        ),
        migrations.AddField(
            model_name="cartitem",
            name="guest_phone",
            field=models.CharField(blank=True, max_length=20, null=True),
        ),
    ]
