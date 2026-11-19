
from slowapi import Limiter
from slowapi.util import get_remote_address


# Apply limits using the client's IP address.
# No global limit: only explicitly decorated routes are limited.
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[],
)
