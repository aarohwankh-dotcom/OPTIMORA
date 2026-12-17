# Stage 1: Build React + Vite frontend
FROM node:20-alpine AS frontend-build
WORKDIR /app/optimora-frontend
COPY optimora-frontend/package*.json ./
RUN npm ci
COPY optimora-frontend/ ./
RUN npm run build

# Stage 2: Compile Java 17 backend and serve frontend + /api on one port
FROM eclipse-temurin:17-jdk-alpine
WORKDIR /app
COPY optimora-backend/src /app/src
RUN mkdir -p /app/out && javac -d /app/out $(find /app/src -name "*.java")
COPY --from=frontend-build /app/optimora-frontend/dist /app/static

ENV STATIC_DIR=/app/static
ENV PORT=10000
EXPOSE 10000

CMD ["java", "-cp", "/app/out", "com.optimora.OptimoraApplication"]
