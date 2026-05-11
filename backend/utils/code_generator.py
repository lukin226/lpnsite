import secrets
import string

ALPHABET = string.ascii_uppercase + string.digits
def generate_link_code(lenght: int = 8) -> str:
    return "".join(secrets.choice(ALPHABET) for i in range(lenght))
