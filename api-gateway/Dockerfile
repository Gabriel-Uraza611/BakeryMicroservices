FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace
COPY api-gateway/.mvn/ .mvn/
COPY api-gateway/mvnw ./mvnw
COPY api-gateway/pom.xml ./pom.xml
COPY api-gateway/src ./src
RUN --mount=type=cache,id=gateway-maven-cache,target=/root/.m2 \
    chmod +x mvnw && ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/api-gateway-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
