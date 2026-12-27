using Microsoft.EntityFrameworkCore;

record TakeRequest(string? ServiceLetter, string? CustomerName);
record NowServing(string Number, int? Counter);
record TicketView(
    Guid Id, string Number, string ServiceName, string? CustomerName, TicketStatus Status, int? Counter,
    int Ahead, string[] AheadNumbers, int WaitMinutes, string? CurrentNumber);

static class TicketEndpoints
{
    static DateOnly Today => DateOnly.FromDateTime(DateTime.Now);

    public static void MapTickets(this WebApplication app)
    {
        app.MapGet("/api/now", GetNow);
        app.MapPost("/api/tickets", Take);
        app.MapGet("/api/tickets/{id:guid}", Follow);
        app.MapPost("/api/tickets/{id:guid}/leave", Leave);
    }

    static async Task<IResult> GetNow(DoriDb db)
    {
        var today = Today;
        var ticket = await db.Tickets
            .Where(t => t.Day == today && t.Status == TicketStatus.Serving)
            .OrderByDescending(t => t.RecalledAt ?? t.CalledAt)
            .FirstOrDefaultAsync();
        return Results.Json(ticket is null ? null : new NowServing(ticket.Number, ticket.Counter));
    }

    static async Task<IResult> Take(TakeRequest request, DoriDb db)
    {
        var name = request.CustomerName?.Trim();
        if (name?.Length > 40)
            return Results.BadRequest();
        if (!await db.Services.AnyAsync(s => s.Letter == request.ServiceLetter))
            return Results.BadRequest();

        // SQLite takes the write lock here, so requests are numbered one after another.
        await using var transaction = await db.Database.BeginTransactionAsync();
        var today = Today;
        var last = await db.Tickets
            .Where(t => t.Day == today && t.ServiceLetter == request.ServiceLetter)
            .MaxAsync(t => (int?)t.Count) ?? 0;

        var ticket = new Ticket
        {
            Id = Guid.NewGuid(),
            Day = today,
            ServiceLetter = request.ServiceLetter!,
            Count = last + 1,
            CustomerName = string.IsNullOrEmpty(name) ? null : name,
            Status = TicketStatus.Waiting,
            TakenAt = DateTime.UtcNow,
        };
        db.Tickets.Add(ticket);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Results.Ok(await GetView(ticket.Id, db));
    }

    static async Task<IResult> Follow(Guid id, DoriDb db) =>
        await GetView(id, db) is { } view ? Results.Ok(view) : Results.NotFound();

    static async Task<IResult> Leave(Guid id, DoriDb db)
    {
        var today = Today;
        var changed = await db.Tickets
            .Where(t => t.Id == id && t.Day == today && t.Status == TicketStatus.Waiting)
            .ExecuteUpdateAsync(set => set.SetProperty(t => t.Status, TicketStatus.Left));
        return changed == 0 ? Results.Conflict() : Results.Ok(await GetView(id, db));
    }

    static async Task<TicketView?> GetView(Guid id, DoriDb db)
    {
        var today = Today;
        var ticket = await db.Tickets.AsNoTracking().Include(t => t.Service)
            .FirstOrDefaultAsync(t => t.Id == id && t.Day == today);
        if (ticket is null)
            return null;

        var sameService = db.Tickets.AsNoTracking()
            .Where(t => t.Day == today && t.ServiceLetter == ticket.ServiceLetter);
        var ahead = ticket.Status == TicketStatus.Waiting
            ? await sameService
                .Where(t => t.Status == TicketStatus.Waiting && t.Count < ticket.Count)
                .OrderBy(t => t.Count)
                .ToListAsync()
            : [];
        var current = await sameService
            .Where(t => t.CalledAt != null)
            .OrderByDescending(t => t.CalledAt)
            .FirstOrDefaultAsync();

        return new TicketView(
            ticket.Id, ticket.Number, ticket.Service!.Name, ticket.CustomerName, ticket.Status, ticket.Counter,
            ahead.Count, ahead.TakeLast(3).Select(t => t.Number).ToArray(),
            ahead.Count * ticket.Service.Minutes, current?.Number);
    }
}
