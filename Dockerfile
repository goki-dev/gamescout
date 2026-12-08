# GameScout: one container that serves the API and the React website on the same origin.
#
#   docker build -t gamescout .
#   docker run -p 8080:8080 -e DATABASE_URL=postgres://user:pass@host:5432/gamescout gamescout
#
# Settings come from environment variables (see README "Deploying"); none are baked into the image.

# 1. Build the website (static files in GameScout.Web/dist).
FROM node:24-alpine AS web
WORKDIR /src/GameScout.Web
COPY GameScout.Web/package.json GameScout.Web/package-lock.json ./
RUN npm ci
COPY GameScout.Web/ ./
RUN npm run build

# 2. Publish the API.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY GameScout.Api/GameScout.Api.csproj GameScout.Api/
RUN dotnet restore GameScout.Api/GameScout.Api.csproj
COPY GameScout.Api/ GameScout.Api/
RUN dotnet publish GameScout.Api/GameScout.Api.csproj -c Release -o /app --no-restore -p:UseAppHost=false

# 3. Runtime image: the published API with the website in its wwwroot.
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=api /app ./
COPY --from=web /src/GameScout.Web/dist ./wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
# Run as the image's built-in non-root user.
USER $APP_UID
ENTRYPOINT ["dotnet", "GameScout.Api.dll"]
