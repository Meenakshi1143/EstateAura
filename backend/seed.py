from app import create_app
from app.models import db
from app.services.seed_service import seed_database

app = create_app()


def main():
    with app.app_context():
        db.create_all()
        summary = seed_database()
        print('EstateAura database initialized & seeded:', summary)


if __name__ == '__main__':
    main()
