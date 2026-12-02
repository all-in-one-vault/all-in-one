using System.Net;
using System.Net.Http.Json;
using Api.Features.Items;

namespace Api.Tests;

public sealed class ItemsEndpointTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;   // xUnit v3

    [Fact]
    public async Task Create_Then_Get_Works()
    {
        HttpClient alice = factory.ClientFor("alice");

        HttpResponseMessage created = await alice.PostAsJsonAsync("/v1/items", new { title = "Buy milk" }, Ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        ItemResponse item = (await created.Content.ReadFromJsonAsync<ItemResponse>(Ct))!;

        ItemResponse fetched = (await alice.GetFromJsonAsync<ItemResponse>($"/v1/items/{item.Id}", Ct))!;
        Assert.Equal("Buy milk", fetched.Title);
    }

    [Fact]
    public async Task OtherUsersItems_Are404()
    {
        HttpClient alice = factory.ClientFor("alice");
        HttpClient bob = factory.ClientFor("bob");
        ItemResponse item = (await (await alice.PostAsJsonAsync("/v1/items", new { title = "Secret" }, Ct))
            .Content.ReadFromJsonAsync<ItemResponse>(Ct))!;

        HttpResponseMessage res = await bob.GetAsync($"/v1/items/{item.Id}", Ct);
        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
    }

    [Fact]
    public async Task NoToken_Is401()
    {
        HttpResponseMessage res = await factory.CreateClient().GetAsync("/v1/items", Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task EmptyTitle_Is400ProblemDetails()
    {
        HttpResponseMessage res = await factory.ClientFor("alice").PostAsJsonAsync("/v1/items", new { title = "" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        Assert.Equal("application/problem+json", res.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task StaleVersion_Is409()
    {
        HttpClient alice = factory.ClientFor("alice");
        ItemResponse item = (await (await alice.PostAsJsonAsync("/v1/items", new { title = "v1" }, Ct))
            .Content.ReadFromJsonAsync<ItemResponse>(Ct))!;

        HttpResponseMessage first = await alice.PutAsJsonAsync($"/v1/items/{item.Id}",
            new { title = "v2", done = false, version = item.Version }, Ct);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        HttpResponseMessage stale = await alice.PutAsJsonAsync($"/v1/items/{item.Id}",
            new { title = "v3", done = true, version = item.Version }, Ct);   // old version
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
    }

    [Fact]
    public async Task Ready_HealthCheck_IsHealthy()
    {
        HttpResponseMessage res = await factory.CreateClient().GetAsync("/health/ready", Ct);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }
}
