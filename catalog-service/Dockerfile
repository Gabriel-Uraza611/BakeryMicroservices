FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace
COPY catalog-service/.mvn/ .mvn/
COPY catalog-service/mvnw ./mvnw
COPY catalog-service/pom.xml ./pom.xml
COPY catalog-service/src ./src
RUN --mount=type=cache,id=catalog-maven-cache,target=/root/.m2 \
    chmod +x mvnw && ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/catalog-service-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
