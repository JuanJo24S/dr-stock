# --- Compilación -------------------------------------------------------------
FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /app

# Dependencias primero: se cachean mientras pom.xml no cambie.
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src ./src
# Las pruebas corren en CI y en local (mvn test); la imagen solo empaqueta.
RUN ./mvnw -B -q package -Dmaven.test.skip=true

# --- Ejecución ---------------------------------------------------------------
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Sin privilegios de root dentro del contenedor.
RUN addgroup -S drstock && adduser -S drstock -G drstock
COPY --from=build --chown=drstock:drstock /app/target/drstock-api.jar app.jar
USER drstock

# Usa la memoria que le asigne la plataforma y se reinicia limpio si se agota.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT:-8080}/api/health" > /dev/null || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
