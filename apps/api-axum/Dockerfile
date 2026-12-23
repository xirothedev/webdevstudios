# syntax=docker/dockerfile:1
# Build context = repo root: docker build -f apps/api-axum/Dockerfile .

FROM rust:1-slim-bookworm@sha256:47145dcd375f5f2a29b245a79009b5a341c6001cf42e9bff5f5e5ab9f4abf16a AS builder
WORKDIR /src
COPY apps/api-axum/Cargo.toml apps/api-axum/Cargo.lock ./
COPY apps/api-axum/src ./src
COPY apps/api-axum/templates ./templates
# Registry and target caches survive layer invalidation, so a retry or a
# dependency-only change does not recompile every crate. The binary is copied
# out of the cache mount inside the same RUN because mounts are not layered.
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/target \
    cargo build --release --locked \
 && strip target/release/api-axum \
 && cp target/release/api-axum /out-api-axum

# cc (not static): the binary links glibc, libm and libgcc_s.
# Templates are embedded with include_str!, so nothing else ships.
FROM gcr.io/distroless/cc-debian12:nonroot@sha256:9dac0a79194e45a7da0158a9c6da57b217585af0786db3845d1f0ec1a0dd182f
COPY --from=builder /out-api-axum /usr/local/bin/api-axum
ENV PORT=4000
EXPOSE 4000
USER nonroot
ENTRYPOINT ["api-axum"]
