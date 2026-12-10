# syntax=docker/dockerfile:1

FROM ghcr.io/project-osrm/osrm-backend@sha256:3ac496ff8fd7e1af53846179d73d06a97f719c8ad2217d008ed868942398665c

WORKDIR /data

ADD --checksum=sha256:2c0debd7676c0d0d80ec534251cb004a6797441d14512cb83d01fe1ad81363bf \
    https://download.geofabrik.de/europe/monaco/monaco-260101.osm.pbf monaco.osm.pbf

RUN osrm-extract -p /opt/car.lua monaco.osm.pbf \
    && osrm-partition monaco.osrm \
    && osrm-customize monaco.osrm

CMD ["osrm-routed", "--algorithm", "mld", "/data/monaco.osrm"]
