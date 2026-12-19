# =====================================================================
# FAMORA Backend — Multi-stage Production Dockerfile for Render
# =====================================================================

# Stage 1: Build Spring Boot JAR with Maven + Eclipse Temurin JDK 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

# Cache dependencies first for faster rebuilds
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

# Copy source and build production JAR
COPY src ./src
RUN mvn -B -DskipTests clean package

# Stage 2: Minimal JRE 21 Runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Create non-root user and upload directory
RUN addgroup -S famora && adduser -S famora -G famora \
    && mkdir -p /var/data/famora-uploads \
    && chown -R famora:famora /app /var/data/famora-uploads

COPY --from=build --chown=famora:famora /app/target/*.jar app.jar

USER famora

ENV SPRING_PROFILES_ACTIVE=prod \
    PORT=8080 \
    UPLOAD_DIR=/var/data/famora-uploads \
    JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
