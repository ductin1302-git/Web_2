FROM eclipse-temurin:21-jre
WORKDIR /app
COPY target/*.jar app.jar
EXPOSE 8815
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
