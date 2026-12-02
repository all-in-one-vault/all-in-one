# IssueBoard — Blazor Web App (.NET 10)

## Commands
- `dotnet build -warnaserror` · `dotnet test` · `dotnet run --project src/IssueBoard`

## Rules
- Pages are static SSR unless they need clicks; opt in per page with `@rendermode InteractiveServer`.
  Never set a global interactive render mode.
- Components inherit render mode from their page; don't put `@rendermode` on reusable components.
- Data access only via services in `Data/` using `IDbContextFactory<AppDbContext>`; one DbContext per
  operation (`await using`). Never inject AppDbContext into components.
- Forms bind to form models (`IssueForm`), not entities. Validate with DataAnnotations; re-check in the service.
- Time via `TimeProvider` (tests use FakeTimeProvider). Store UTC.
- Package versions: stay on 10.0.x for Microsoft.* packages while targeting net10.0 (11.x needs net11.0).
- Every service method gets an xUnit test on in-memory SQLite; components with logic get a bUnit test.
- Schema changes: EF migrations (`dotnet ef migrations add <Name>`), not EnsureCreated.
- Authorisation: `[Authorize]` on pages + checks in services; never rely on hiding buttons.
