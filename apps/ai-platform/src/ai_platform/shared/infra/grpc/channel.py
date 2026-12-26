from pathlib import Path

import grpc


def create_core_channel(
    target: str, *, insecure: bool, ca_path: Path | None = None
) -> grpc.aio.Channel:
    """Open a gRPC channel to Core; TLS unless local development allows otherwise."""
    if insecure:
        return grpc.aio.insecure_channel(target)
    root_certificates = ca_path.read_bytes() if ca_path else None
    return grpc.aio.secure_channel(
        target, grpc.ssl_channel_credentials(root_certificates)
    )
