from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0011_seasonalpricing"),
    ]

    operations = [
        migrations.RunSQL(
            sql=[
                """
                CREATE INDEX IF NOT EXISTS idx_bookings_created_id
                ON bookings(created_at DESC, id DESC)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_bookings_status_created_id
                ON bookings(status, created_at DESC, id DESC)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_bookings_user_created_id
                ON bookings(user_id, created_at DESC, id DESC)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_bookings_room_type_created_id
                ON bookings(room_type_id, created_at DESC, id DESC)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_users_role_status_user_id
                ON users(role, status, user_id)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_users_full_name_user_id
                ON users(full_name, user_id)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_addons_active_created_id
                ON addons(is_active, created_at DESC, id DESC)
                """,
                """
                CREATE INDEX IF NOT EXISTS idx_addons_active_name_id
                ON addons(is_active, name, id)
                """,
            ],
            reverse_sql=[
                "DROP INDEX IF EXISTS idx_bookings_created_id",
                "DROP INDEX IF EXISTS idx_bookings_status_created_id",
                "DROP INDEX IF EXISTS idx_bookings_user_created_id",
                "DROP INDEX IF EXISTS idx_bookings_room_type_created_id",
                "DROP INDEX IF EXISTS idx_users_role_status_user_id",
                "DROP INDEX IF EXISTS idx_users_full_name_user_id",
                "DROP INDEX IF EXISTS idx_addons_active_created_id",
                "DROP INDEX IF EXISTS idx_addons_active_name_id",
            ],
        ),
    ]
