#!/usr/bin/env bash
# Downloads the French regions that the demo data uses, and prepares their roads
# for OSRM. A failed run can be started again and keeps finished downloads.
set -euo pipefail

# All regions need the same date, or roads at their borders do not match.
map_date=260101
regions=(
  bourgogne
  centre
  champagne-ardenne
  haute-normandie
  ile-de-france
  nord-pas-de-calais
  pays-de-la-loire
  picardie
)

# Without service roads and tracks, OSRM needs less than Docker's usual 8 GB.
roads=motorway,motorway_link,trunk,trunk_link,primary,primary_link
roads+=,secondary,secondary_link,tertiary,tertiary_link
roads+=,unclassified,residential,living_street

mkdir -p /data/build
cd /data/build

downloads=()
for region in "${regions[@]}"; do
  file="$region-$map_date.osm.pbf"
  url="https://download.geofabrik.de/europe/france/$file"
  downloads+=("$file")
  curl --fail --silent --show-error --location --output "$file.md5" "$url.md5"
  if ! md5sum --check --status "$file.md5" 2>/dev/null; then
    echo "Downloading $region"
    curl --fail --silent --show-error --location --retry 3 \
      --output "$file" "$url"
    md5sum --check "$file.md5"
  fi
done

osmium merge --no-progress --overwrite --output merged.osm.pbf \
  "${downloads[@]}"
osmium tags-filter --no-progress --overwrite --output northern-france.osm.pbf \
  merged.osm.pbf "w/highway=$roads" r/type=restriction
osrm-extract --profile /opt/car.lua northern-france.osm.pbf
osrm-partition northern-france.osrm
osrm-customize northern-france.osrm

mv northern-france.osrm.* /data/
cd /data
rm -r /data/build
echo "The map is ready."
