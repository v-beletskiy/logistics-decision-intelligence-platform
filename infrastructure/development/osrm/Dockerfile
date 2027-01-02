# syntax=docker/dockerfile:1

# The same version as the osrm service, which can only read its own map format.
FROM ghcr.io/project-osrm/osrm-backend@sha256:3ac496ff8fd7e1af53846179d73d06a97f719c8ad2217d008ed868942398665c

RUN apt-get update \
    && apt-get install --yes --no-install-recommends \
        ca-certificates curl osmium-tool \
    && rm -rf /var/lib/apt/lists/*

COPY prepare-map.sh /usr/local/bin/prepare-map.sh

CMD ["bash", "/usr/local/bin/prepare-map.sh"]
