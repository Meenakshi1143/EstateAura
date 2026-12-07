"""Set up and seed the EstateAura database.

    python seed.py                   create tables (if missing) and add the demo accounts
    python seed.py --samples         also add the 24 sample listings (marked "Sample listing")
    python seed.py --remove-samples  delete only the sample listings

Seeding only adds what is missing. It never resets the database or touches
real listings.
"""
import argparse

from app import create_app
from app.models import db
from app.services.sample_listings import add_sample_listings, remove_sample_listings
from app.services.seed_service import seed_database

app = create_app()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--samples', action='store_true', help='add the 24 sample listings')
    parser.add_argument('--remove-samples', action='store_true', help='delete the sample listings only')
    args = parser.parse_args()

    with app.app_context():
        if args.remove_samples:
            print('Removed sample listings:', remove_sample_listings())
            return
        db.create_all()
        summary = seed_database()
        if args.samples:
            summary['sample_listings_added'] = add_sample_listings()
        print('EstateAura database initialized & seeded:', summary)


if __name__ == '__main__':
    main()
