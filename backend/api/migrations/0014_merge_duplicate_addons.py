from django.db import migrations


MERGE_PAIRS = [
    (6, 1),   # Bữa sáng buffet -> Bữa sáng
    (7, 3),   # Đón tiễn sân bay -> Đưa đón sân bay
    (8, 5),   # Spa thư giãn cao cấp -> Spa thư giãn
    (10, 4),  # Trả phòng muộn linh hoạt -> Trả phòng muộn
]


def merge_duplicate_addons(apps, schema_editor):
    Addon = apps.get_model("api", "Addon")
    BookingAddon = apps.get_model("api", "BookingAddon")
    RoomTypeAddon = apps.get_model("api", "RoomTypeAddon")
    AddonHold = apps.get_model("api", "AddonHold")
    AddonEvent = apps.get_model("api", "AddonEvent")

    canonical_names = {
        1: "Bữa sáng",
        3: "Đưa đón sân bay",
        4: "Trả phòng muộn",
        5: "Spa thư giãn",
    }

    for duplicate_id, canonical_id in MERGE_PAIRS:
        # Merge room type mappings while respecting unique (room_type, addon).
        for dup_mapping in RoomTypeAddon.objects.filter(addon_id=duplicate_id):
            target = RoomTypeAddon.objects.filter(
                room_type_id=dup_mapping.room_type_id,
                addon_id=canonical_id,
            ).first()
            if target:
                if not target.is_active and dup_mapping.is_active:
                    target.is_active = True
                    target.save(update_fields=["is_active"])
                dup_mapping.delete()
            else:
                dup_mapping.addon_id = canonical_id
                dup_mapping.save(update_fields=["addon"])

        # Merge temporary holds while respecting unique (session, addon).
        for dup_hold in AddonHold.objects.filter(addon_id=duplicate_id):
            target = AddonHold.objects.filter(
                session_id=dup_hold.session_id,
                addon_id=canonical_id,
            ).first()
            if target:
                target.qty = (target.qty or 0) + (dup_hold.qty or 0)
                if dup_hold.expires_at and (not target.expires_at or dup_hold.expires_at > target.expires_at):
                    target.expires_at = dup_hold.expires_at
                target.save(update_fields=["qty", "expires_at"])
                dup_hold.delete()
            else:
                dup_hold.addon_id = canonical_id
                dup_hold.save(update_fields=["addon"])

        BookingAddon.objects.filter(addon_id=duplicate_id).update(addon_id=canonical_id)
        AddonEvent.objects.filter(addon_id=duplicate_id).update(addon_id=canonical_id)
        Addon.objects.filter(pk=duplicate_id).update(is_active=False)

    for canonical_id, canonical_name in canonical_names.items():
        Addon.objects.filter(pk=canonical_id).update(name=canonical_name, is_active=True)


def reverse_merge_duplicate_addons(apps, schema_editor):
    Addon = apps.get_model("api", "Addon")
    reverse_names = {
        6: "Bữa sáng buffet",
        7: "Đón tiễn sân bay",
        8: "Spa thư giãn cao cấp",
        10: "Trả phòng muộn linh hoạt",
    }
    for duplicate_id, duplicate_name in reverse_names.items():
        Addon.objects.filter(pk=duplicate_id).update(name=duplicate_name, is_active=True)


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0013_standardize_addon_names"),
    ]

    operations = [
        migrations.RunPython(merge_duplicate_addons, reverse_merge_duplicate_addons),
    ]
