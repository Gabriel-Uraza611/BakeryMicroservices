FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace
COPY users-service/.mvn/ .mvn/
COPY users-service/mvnw ./mvnw
COPY users-service/pom.xml ./pom.xml
COPY users-service/src ./src
RUN --mount=type=cache,id=users-maven-cache,target=/root/.m2 \
    chmod +x mvnw && ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/users-service-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
