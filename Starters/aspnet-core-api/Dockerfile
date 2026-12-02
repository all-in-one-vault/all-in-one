# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore first (cached until project files change)
# .editorconfig, BannedSymbols.txt and Directory.Build.targets too: without them the analyzers run at default severity and the Release publish fails
COPY global.json Directory.Build.props Directory.Build.targets Directory.Packages.props nuget.config .editorconfig BannedSymbols.txt ./
COPY .config/dotnet-tools.json .config/
COPY src/Api/Api.csproj src/Api/packages.lock.json src/Api/
RUN dotnet restore src/Api/Api.csproj && dotnet tool restore

COPY src/ src/
RUN dotnet publish src/Api/Api.csproj -c Release -o /app/publish --no-restore -p:UseAppHost=false
# Migration bundle: a single executable that applies pending migrations
RUN dotnet ef migrations bundle --project src/Api/Api.csproj --configuration Release -o /app/efbundle --force

# ---- one-shot migration container ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS migrator
WORKDIR /app
COPY --from=build /app/efbundle ./efbundle
USER $APP_UID
ENTRYPOINT ["./efbundle"]

# ---- the API ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
# Non-root user built into the .NET 8+ images (Dockerfile comments must be on their own line)
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Api.dll"]
