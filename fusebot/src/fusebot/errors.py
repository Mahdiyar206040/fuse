class FuseAPIError(Exception):
    """An error returned by the FUSE Bot API."""

    def __init__(self, message, status_code=None, payload=None):
        super().__init__(message)
        self.status_code = status_code
        self.payload = payload or {}
