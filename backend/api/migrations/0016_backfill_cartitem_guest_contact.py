from django.db import migrations


def backfill_cartitem_guest_contact(apps, schema_editor):
    CartItem = apps.get_model("api", "CartItem")
    UserProfile = apps.get_model("api", "UserProfile")
    User = apps.get_model("auth", "User")

    profile_map = {
        row["user_id"]: {
            "full_name": (row.get("full_name") or "").strip(),
            "phone": (row.get("phone") or "").strip(),
        }
        for row in UserProfile.objects.values("user_id", "full_name", "phone")
        if row.get("user_id")
    }
    user_map = {
        row["id"]: {
            "email": (row.get("email") or "").strip(),
            "username": (row.get("username") or "").strip(),
            "full_name": f"{(row.get('first_name') or '').strip()} {(row.get('last_name') or '').strip()}".strip(),
        }
        for row in User.objects.values("id", "email", "username", "first_name", "last_name")
    }

    for item in CartItem.objects.all().iterator():
        user_data = user_map.get(item.user_id, {})
        profile_data = profile_map.get(item.user_id, {})

        current_full_name = (item.guest_full_name or "").strip()
        current_email = (item.guest_email or "").strip()
        current_phone = (item.guest_phone or "").strip()

        next_full_name = current_full_name or profile_data.get("full_name") or user_data.get("full_name") or user_data.get("username") or ""
        next_email = current_email or user_data.get("email") or ""
        next_phone = current_phone or profile_data.get("phone") or ""

        update_fields = []
        if next_full_name != (item.guest_full_name or ""):
            item.guest_full_name = next_full_name
            update_fields.append("guest_full_name")
        if next_email != (item.guest_email or ""):
            item.guest_email = next_email
            update_fields.append("guest_email")
        if next_phone != (item.guest_phone or ""):
            item.guest_phone = next_phone
            update_fields.append("guest_phone")

        if update_fields:
            item.save(update_fields=update_fields)


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0015_cartitem_guest_contact_fields"),
    ]

    operations = [
        migrations.RunPython(backfill_cartitem_guest_contact, migrations.RunPython.noop),
    ]
