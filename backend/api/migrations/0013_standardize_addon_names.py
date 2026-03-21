from django.db import migrations


FORWARD_NAME_MAP = {
    4: "Trả phòng muộn",
    6: "Bữa sáng buffet",
    7: "Đón tiễn sân bay",
    8: "Spa thư giãn cao cấp",
    9: "Giặt ủi nhanh",
    10: "Trả phòng muộn linh hoạt",
    11: "Dọn phòng ưu tiên",
    13: "Set ăn tối",
    14: "Xe đưa đón nội thành",
    15: "Trang trí sinh nhật",
}

REVERSE_NAME_MAP = {
    4: "Late checkout",
    6: "Bua sang buffet",
    7: "Don tien san bay",
    8: "Spa thu gian",
    9: "Giat ui nhanh",
    10: "Late check-out",
    11: "Don phong uu tien",
    13: "Set dinner",
    14: "Xe dua don noi thanh",
    15: "Trang tri sinh nhat",
}


def apply_forward(apps, schema_editor):
    Addon = apps.get_model("api", "Addon")
    for addon_id, new_name in FORWARD_NAME_MAP.items():
        Addon.objects.filter(pk=addon_id).update(name=new_name)


def apply_reverse(apps, schema_editor):
    Addon = apps.get_model("api", "Addon")
    for addon_id, old_name in REVERSE_NAME_MAP.items():
        Addon.objects.filter(pk=addon_id).update(name=old_name)


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0012_sqlite_performance_indexes"),
    ]

    operations = [
        migrations.RunPython(apply_forward, apply_reverse),
    ]
