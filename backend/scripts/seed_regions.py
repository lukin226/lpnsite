from database import SessionLocal
from models.region import Region

def seed_regions():
    db = SessionLocal()
    regions_data = [
        {
            "code": "nl",
            "name": "Netherlands",
            "endpoint": "nl.example.com:51820",
            "server_public_key": "CHANGE_ME_NL_PUBLIC_KEY",
            "dns": "1.1.1.1",
            "subnet_base": "10.8.0",
            "sort_order": 1,
        },
        {
            "code": "de",
            "name": "Germany",
            "endpoint": "de.example.com:51820",
            "server_public_key": "CHANGE_ME_DE_PUBLIC_KEY",
            "dns": "1.1.1.1",
            "subnet_base": "10.9.0",
            "sort_order": 2,
        },
    ]

    for item in regions_data:
        existing = db.query(Region).filter(Region.code == item["code"]).first()
        if existing:
            continue
        region = Region(**item)
        db.add(region)
    
    db.commit()
    db.close()

if __name__ == "__main__":
    seed_regions()
