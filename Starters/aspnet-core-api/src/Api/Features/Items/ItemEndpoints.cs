using System.Security.Claims;
using Api.Data;
using Api.Infrastructure;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace Api.Features.Items;

public static class ItemEndpoints
{
    public static RouteGroupBuilder MapItemEndpoints(this RouteGroupBuilder group)
    {
        group.MapGet("/", ListAsync).WithName("ListItems").WithSummary("List your items, newest last");
        group.MapGet("/{id:guid}", GetAsync).WithName("GetItem");
        group.MapPost("/", CreateAsync).WithName("CreateItem");
        group.MapPut("/{id:guid}", UpdateAsync).WithName("UpdateItem")
             .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapDelete("/{id:guid}", DeleteAsync).WithName("DeleteItem");
        return group;
    }

    private static async Task<Ok<PagedResult<ItemResponse>>> ListAsync(
        [AsParameters] ListItemsQuery query, ClaimsPrincipal user, AppDbContext db, CancellationToken ct)
    {
        string owner = user.GetUserId();
        int limit = query.Limit ?? 25;

        IQueryable<Item> q = db.Items.AsNoTracking().Where(i => i.OwnerId == owner);
        if (query.After is Guid after) q = q.Where(i => i.Id.CompareTo(after) > 0);

        List<ItemResponse> page = await q.OrderBy(i => i.Id)
            .Take(limit + 1)                                            // one extra tells us if there's more
            .Select(i => new ItemResponse(i.Id, i.Title, i.Done, i.CreatedAt, i.UpdatedAt, i.Version))
            .ToListAsync(ct);

        Guid? next = page.Count > limit ? page[limit - 1].Id : null;
        if (page.Count > limit) page.RemoveAt(limit);
        return TypedResults.Ok(new PagedResult<ItemResponse>(page, next));
    }

    private static async Task<Results<Ok<ItemResponse>, NotFound>> GetAsync(
        Guid id, ClaimsPrincipal user, AppDbContext db, CancellationToken ct)
    {
        string owner = user.GetUserId();
        Item? item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id && i.OwnerId == owner, ct);
        return item is null ? TypedResults.NotFound() : TypedResults.Ok(ItemResponse.From(item));   // 404 for "not yours" too
    }

    private static async Task<Created<ItemResponse>> CreateAsync(
        CreateItemRequest request, ClaimsPrincipal user, AppDbContext db, TimeProvider clock, CancellationToken ct)
    {
        DateTimeOffset now = clock.GetUtcNow();
        var item = new Item
        {
            OwnerId = user.GetUserId(),
            Title = request.Title.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Items.Add(item);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/v1/items/{item.Id}", ItemResponse.From(item));
    }

    private static async Task<Results<Ok<ItemResponse>, NotFound>> UpdateAsync(
        Guid id, UpdateItemRequest request, ClaimsPrincipal user, AppDbContext db, TimeProvider clock, CancellationToken ct)
    {
        string owner = user.GetUserId();
        Item? item = await db.Items.FirstOrDefaultAsync(i => i.Id == id && i.OwnerId == owner, ct);
        if (item is null) return TypedResults.NotFound();

        // Tell EF which version the client saw; SaveChanges throws DbUpdateConcurrencyException if it moved on.
        db.Entry(item).Property(i => i.Version).OriginalValue = request.Version;
        item.Title = request.Title.Trim();
        item.Done = request.Done;
        item.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);                                  // 409 via ConflictExceptionHandler
        return TypedResults.Ok(ItemResponse.From(item));
    }

    private static async Task<Results<NoContent, NotFound>> DeleteAsync(
        Guid id, ClaimsPrincipal user, AppDbContext db, CancellationToken ct)
    {
        string owner = user.GetUserId();
        int deleted = await db.Items.Where(i => i.Id == id && i.OwnerId == owner).ExecuteDeleteAsync(ct);
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }
}
