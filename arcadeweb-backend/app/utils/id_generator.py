import secrets
import string


def generate(exclude_id):
  excluded_set = set(exclude_id)
  alphabet = string.ascii_letters + string.digits

  while True:
    candidate = ''.join(secrets.choice(alphabet) for _ in range(30))

    if candidate not in exclude_id:
      return candidate




# new_id=rd.generate(list)
