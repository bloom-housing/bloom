# To update, find the latest stable version from:
# https://hub.docker.com/r/amazon/aws-otel-collector/tags
#
# Explicitly pin the version tag and image sha.
FROM docker.io/amazon/aws-otel-collector:v0.51.0@sha256:955e240b27d7fd3c7995fd937db4b963975948eb553f656d8c37a564e5b5e07d

COPY --chown=aoc:aoc *.yaml /etc/
