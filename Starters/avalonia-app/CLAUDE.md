# HabitTracker — Avalonia 12 desktop app (.NET 10)

## Commands
- Build: `dotnet build` (Release: `dotnet build -c Release`, warnings are errors)
- Test: `dotnet test --solution HabitTracker.slnx`
- Run: `dotnet run --project src/HabitTracker.App`
- Publish: `dotnet publish src/HabitTracker.App -c Release -r <rid> --self-contained -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true`

## Rules
- Avalonia 12 only. Do not paste WPF or Avalonia 11 APIs (e.g. Watermark -> PlaceholderText, Visibility -> IsVisible).
- Package versions only in Directory.Packages.props; all Avalonia packages share $(AvaloniaVersion).
- HabitTracker.Core has no UI references. ViewModels use no Avalonia types.
- Every view and DataTemplate sets x:DataType; bindings are compiled. No ReflectionBinding.
- CommunityToolkit.Mvvm partial properties ([ObservableProperty] public partial T X { get; set; }) and [RelayCommand].
- File writes are atomic (temp file + File.Move overwrite). Dates via injected TimeProvider.
- UI tests use Avalonia.Headless.XUnit with xunit.v3 3.2.x (4.x breaks discovery until Avalonia updates).
- No Windows-only APIs in shared code; guard with OperatingSystem.IsWindows() behind an interface.
