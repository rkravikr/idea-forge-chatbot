# Multi-stage Dockerfile for deploying Spur's Rust backend (`spur-web-server`)
# to Render, Railway, or Fly.io alongside a Vercel-hosted Vite SPA.

FROM rust:1-bookworm AS builder
WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY core-rust ./core-rust
COPY web-server ./web-server
COPY src-tauri/Cargo.toml ./src-tauri/Cargo.toml

# Provide minimal src-tauri stub so Cargo workspace manifests resolve cleanly
RUN mkdir -p src-tauri/src && echo "pub fn run() {}" > src-tauri/src/lib.rs && echo "fn main() {}" > src-tauri/src/main.rs
RUN cargo build --release -p spur-web-server

FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 10001 spur && mkdir -p /data && chown spur:spur /data

WORKDIR /app
COPY --from=builder /app/target/release/spur-web-server /usr/local/bin/spur-web-server

ENV APP_ENV=production \
    PORT=3001 \
    DATABASE_URL=sqlite:///data/spur.db

EXPOSE 3001
# Ensure mounted persistent disks at /data are owned by UID 10001 before dropping privileges
CMD ["sh", "-c", "mkdir -p /data && chown -R spur:spur /data && exec setpriv --reuid=10001 --regid=10001 --clear-groups /usr/local/bin/spur-web-server"]
