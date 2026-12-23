ARG CLN_VERSION=v26.12.1

# Shared base with common dependencies
FROM debian:bookworm-slim AS base
RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends \
    build-essential \
    git \
    pkg-config \
    curl && \
    rm -rf /var/lib/apt/lists/*

# clboss builder
FROM base AS clboss
RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends \
    autoconf-archive \
    automake \
    libcurl4-gnutls-dev \
    libev-dev \
    libsqlite3-dev \
    libtool \
    libunwind-dev && \
    rm -rf /var/lib/apt/lists/*

COPY clboss/. /tmp/clboss
WORKDIR /tmp/clboss
RUN autoreconf -i && \
    ./configure && \
    ./generate_commit_hash.sh && \
    make -j$(nproc) && \
    make install && \
    strip /usr/local/bin/clboss

# sling - download prebuilt binary
FROM base AS sling
ARG TARGETARCH
ARG SLING_VERSION=v4.3.4
ARG SLING_SHA256_AMD64=f889943d30d1aa559af15d589556a04895a9d0ed26304ac6a0696e8560666bfa
ARG SLING_SHA256_ARM64=edb12c8464a657a34cccb3bcf4a785ef0b551826230f2b5aea6c339931cd9f1a
RUN apt-get update -qq && apt-get install -qq -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) SLING_ARCH=x86_64; SHA="$SLING_SHA256_AMD64" ;; \
      arm64) SLING_ARCH=aarch64; SHA="$SLING_SHA256_ARM64" ;; \
      *) echo "unsupported TARGETARCH: $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    TARBALL="sling-${SLING_VERSION}-${SLING_ARCH}-linux-gnu.tar.gz"; \
    curl -fsSLO "https://github.com/daywalker90/sling/releases/download/${SLING_VERSION}/${TARBALL}"; \
    echo "${SHA}  ${TARBALL}" | sha256sum -c -; \
    tar --no-same-owner -xzf "$TARBALL" -C /usr/local/bin/; \
    rm "$TARBALL"

# Rust toolchain, shared by rust-teos, xrebalance and the lightningd source build
FROM base AS rust-base
ENV RUST_PROFILE=release \
    PATH="/root/.cargo/bin:/root/.local/bin:$PATH" \
    PROTOBUF_VERSION=21.12 \
    PROTOC=/usr/bin/protoc \
    PROTOC_INCLUDE=/usr/local/include

RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends \
    autoconf automake ca-certificates dirmngr gettext \
    gnupg jq libpq-dev libtool libffi-dev libssl-dev \
    protobuf-compiler libev-dev libevent-dev \
    qemu-user-static wget unzip tclsh && \
    rm -rf /var/lib/apt/lists/* && \
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y && \
    rustup toolchain install stable --component rustfmt --allow-downgrade && \
    curl -fsSLO --retry 3 https://github.com/protocolbuffers/protobuf/releases/download/v${PROTOBUF_VERSION}/protobuf-all-${PROTOBUF_VERSION}.tar.gz && \
    tar --no-same-owner -xzf protobuf-all-${PROTOBUF_VERSION}.tar.gz && \
    cp -r protobuf-${PROTOBUF_VERSION}/src/google /usr/local/include/ && \
    rm -rf protobuf*

# rust-teos builder
FROM rust-base AS builder-rust
COPY ./rust-teos /tmp/rust-teos
WORKDIR /tmp/rust-teos
# patches/README.md says what retires each; --forward --fuzz=0 fails the build once one is absorbed or stale
COPY ./patches /tmp/patches
RUN set -e; for p in /tmp/patches/*.patch; do patch -p1 --forward --fuzz=0 <"$p"; done
RUN cargo install --locked --path teos && \
    cargo install --locked --path watchtower-plugin
# xrebalance: the rebalance executor CLBOSS 0.17+ drives; loaded only alongside CLBOSS.
# Its own WORKDIR matters: rustup picks the toolchain from the working directory, and
# rust-teos's rust-toolchain.toml pins 1.81, too old for xrebalance's edition-2024 deps.
COPY ./xrebalance /tmp/xrebalance
WORKDIR /tmp/xrebalance
RUN cargo install --locked --path .

# lightningd from the signed release tarballs. These hashes come from
# SHA256SUMS-v26.12.1, GPG-verified against maintainer key
# 4E4A142F8BD3C38A56B362ED578CAC08472545C5.
FROM base AS lightningd-tarball
ARG TARGETARCH
ARG CLN_VERSION
ARG CLN_SHA256_AMD64=127482f4594190bb2ba5665d9d5aa261689e942cd58c104e0522c7ee118328e5
ARG CLN_SHA256_ARM64=dcfd251bcc13aa22448eaa7bc5fc7d773494ee1018721fa04a1f4a1c6d1b0e39
RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends ca-certificates xz-utils && \
    rm -rf /var/lib/apt/lists/*
# Statically linked, so it needs no runtime libraries from the final stage.
RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) SHA="$CLN_SHA256_AMD64" ;; \
      arm64) SHA="$CLN_SHA256_ARM64" ;; \
      *) echo "unsupported TARGETARCH: $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    TARBALL="clightning-${CLN_VERSION}-static-${TARGETARCH}.tar.xz"; \
    curl -fsSLO "https://github.com/ElementsProject/lightning/releases/download/${CLN_VERSION}/${TARBALL}"; \
    echo "${SHA}  ${TARBALL}" | sha256sum -c -; \
    mkdir -p /dist/usr/local; \
    tar --no-same-owner -xf "$TARBALL" -C /dist/usr/local --strip-components=2

# The source zip is pinned by the same signed SHA256SUMS as the tarballs.
FROM rust-base AS lightningd-source
ARG CLN_VERSION
ARG CLN_SRC_SHA256=3e6e5b140a00dcdfe8f9665501d5bb1104d1e3b8d702837b5ee899ee4f786830
RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends \
    libsodium-dev libsqlite3-dev zlib1g-dev python3-mako lowdown unzip && \
    rm -rf /var/lib/apt/lists/*
COPY patches/lightningd/0001-keep-watchman-callbacks-local.patch /tmp/
WORKDIR /tmp
RUN set -eu; \
    ZIP="clightning-${CLN_VERSION}.zip"; \
    curl -fsSLO --retry 3 "https://github.com/ElementsProject/lightning/releases/download/${CLN_VERSION}/${ZIP}"; \
    echo "${CLN_SRC_SHA256}  ${ZIP}" | sha256sum -c -; \
    unzip -q "$ZIP"; \
    cd "clightning-${CLN_VERSION}"; \
    patch -p1 --forward --fuzz=0 </tmp/0001-keep-watchman-callbacks-local.patch; \
    ./configure --prefix=/usr/local --disable-valgrind; \
    make -j"$(nproc)" install-program DESTDIR=/dist RUST_PROFILE=release VERSION="${CLN_VERSION}"

# Both architectures need the rune authorization patch until upstream ships it.
FROM lightningd-source AS lightningd-dist-amd64
FROM lightningd-source AS lightningd-dist-arm64
FROM lightningd-dist-${TARGETARCH} AS lightningd-dist

# bitcoin-cli, which CLN's own plugin-bcli and our check-synced health check
# both exec; without it lightningd dies at startup with "The Bitcoin backend
# died". Checksums are from bitcoincore.org's SHA256SUMS.
FROM base AS bitcoin-cli
ARG TARGETARCH
ARG BITCOIN_VERSION=32.1
ARG BITCOIN_SHA256_AMD64=61545c17c3120fb7412f896d248b11993af04ec8817aad3649c55b2afb044963
ARG BITCOIN_SHA256_ARM64=7ed37c7373eb6aa3e3f72842596a1afeba1b223717033cade9842b25773e1922
RUN apt-get update -qq && \
    apt-get install -qq -y --no-install-recommends ca-certificates && \
    rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) SHA="$BITCOIN_SHA256_AMD64"; ARCH=x86_64 ;; \
      arm64) SHA="$BITCOIN_SHA256_ARM64"; ARCH=aarch64 ;; \
      *) echo "unsupported TARGETARCH: $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    TARBALL="bitcoin-${BITCOIN_VERSION}-${ARCH}-linux-gnu.tar.gz"; \
    curl -fsSLO "https://bitcoincore.org/bin/bitcoin-core-${BITCOIN_VERSION}/${TARBALL}"; \
    echo "${SHA}  ${TARBALL}" | sha256sum -c -; \
    tar --no-same-owner -xf "$TARBALL" "bitcoin-${BITCOIN_VERSION}/bin/bitcoin-cli"; \
    install -m 755 "bitcoin-${BITCOIN_VERSION}/bin/bitcoin-cli" /usr/bin/bitcoin-cli

# Final stage - simplified
#
# `ca-certificates` is load-bearing: the slim base carries no CA store, and none
# of the -dev packages below pull one in. Without it watchtower-client cannot
# build an HTTPS client, so no tower ever registers (see README.md).
#
# `libpq5` and `libsodium23` are runtime deps of a `lightningd-source` build;
# the release tarballs are static.
FROM debian:bookworm-slim AS final
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ca-certificates libev-dev libcurl4-gnutls-dev libsqlite3-dev libunwind-dev \
    libpq5 libsodium23 wireguard-tools iptables iproute2 procps && \
    rm -rf /var/lib/apt/lists/*

COPY --from=bitcoin-cli /usr/bin/bitcoin-cli /usr/bin/bitcoin-cli
COPY --from=lightningd-dist /dist/usr/local /usr/local
COPY --from=clboss /usr/local/bin/clboss /usr/local/libexec/c-lightning/plugins/
COPY --from=builder-rust /root/.cargo/bin/xrebalance /usr/local/libexec/c-lightning/plugins/
COPY --from=builder-rust /root/.cargo/bin/teos* /usr/local/bin/
COPY --from=builder-rust /root/.cargo/bin/watchtower-client /usr/local/libexec/c-lightning/plugins/
COPY --from=sling /usr/local/bin/sling /usr/local/libexec/c-lightning/plugins/
