FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Cache NuGet restore layer
COPY DeliveryPro.slnx ./
COPY DeliveryPro.Domain/DeliveryPro.Domain.csproj DeliveryPro.Domain/
COPY DeliveryPro.Application/DeliveryPro.Application.csproj DeliveryPro.Application/
COPY DeliveryPro.Infrastructure/DeliveryPro.Infrastructure.csproj DeliveryPro.Infrastructure/
COPY DeliveryPro.API/DeliveryPro.API.csproj DeliveryPro.API/
COPY DeliveryPro.Tests/DeliveryPro.Tests.csproj DeliveryPro.Tests/
RUN dotnet restore DeliveryPro.API/DeliveryPro.API.csproj

COPY . .
RUN dotnet publish DeliveryPro.API/DeliveryPro.API.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

RUN adduser --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

COPY --from=build /app/publish .
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://localhost:${PORT:-8080}/health || exit 1
ENTRYPOINT ["dotnet", "DeliveryPro.API.dll"]
