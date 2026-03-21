from django.db import migrations, models
import django.db.models.deletion


def backfill_cartitem_booking_ref(apps, schema_editor):
    CartItem = apps.get_model("api", "CartItem")
    Booking = apps.get_model("api", "Booking")

    for item in CartItem.objects.filter(booking_ref__isnull=True).iterator():
        qs = Booking.objects.filter(
            user_id=item.user_id,
            room_type_id=item.room_type_id,
            check_in_date=item.check_in_date,
            check_out_date=item.check_out_date,
        )
        if item.room_id:
            qs = qs.filter(room_id=item.room_id)
        booking = qs.order_by("-created_at", "-id").first()
        if booking:
            item.booking_ref_id = booking.pk
            item.save(update_fields=["booking_ref"])


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0016_backfill_cartitem_guest_contact"),
    ]

    operations = [
        migrations.AddField(
            model_name="cartitem",
            name="booking_ref",
            field=models.ForeignKey(
                blank=True,
                db_column="booking_ref_id",
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="cart_items",
                to="api.booking",
            ),
        ),
        migrations.RunPython(backfill_cartitem_booking_ref, migrations.RunPython.noop),
    ]
