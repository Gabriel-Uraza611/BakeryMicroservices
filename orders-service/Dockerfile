FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace
COPY orders-service/.mvn/ .mvn/
COPY orders-service/mvnw ./mvnw
COPY orders-service/pom.xml ./pom.xml
COPY orders-service/src ./src
RUN --mount=type=cache,id=orders-maven-cache,target=/root/.m2 \
    chmod +x mvnw && ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/orders-service-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
