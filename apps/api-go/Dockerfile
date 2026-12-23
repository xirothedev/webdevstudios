# syntax=docker/dockerfile:1
# Build context = repo root: docker build -f apps/api-go/Dockerfile .
# Base image minor version matches go.mod (go 1.27.0) so the toolchain is
# already in the image: no GOTOOLCHAIN download at build time.

FROM golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS builder
ENV CGO_ENABLED=0 GOTOOLCHAIN=local
WORKDIR /src
COPY apps/api-go/go.mod apps/api-go/go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download
COPY apps/api-go/ .
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot@sha256:afa5c872c891853ca7fcf1f12c3edb23f7eeef36189728842dd51042ff57f7ab
COPY --from=builder /out/server /server
ENV PORT=4000
EXPOSE 4000
USER nonroot
ENTRYPOINT ["/server"]
