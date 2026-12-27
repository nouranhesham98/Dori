using Microsoft.EntityFrameworkCore;

record StaffTicket(Guid Id, string Number, string ServiceName, string? CustomerName);
record StaffView(
    StaffTicket? Current, StaffTicket[] Waiting, StaffTicket[] Skipped, int Done, int? AverageMinutes);

static class StaffEndpoints
{
    static DateOnly Today => DateOnly.FromDateTime(DateTime.Now);

    public static void MapStaff(this WebApplication app)
    {
        var staff = app.MapGroup("/api/staff/{counter:int:range(1,2)}");
        staff.MapGet("/", GetView);
        staff.MapPost("/next", Next);
        staff.MapPost("/recall", Recall);
        staff.MapPost("/finish", Finish);
        staff.MapPost("/no-show", NoShow);
        staff.MapPost("/put-back/{id:guid}", PutBack);
    }

    static IQueryable<Ticket> AtCounter(DoriDb db, int counter)
    {
        var today = Today;
        return db.Tickets.Where(t =>
            t.Day == today && t.Status == TicketStatus.Serving && t.Counter == counter);
    }

    static async Task<StaffView> GetView(int counter, DoriDb db)
    {
        var today = Today;
        var tickets = await db.Tickets.AsNoTracking().Include(t => t.Service)
            .Where(t => t.Day == today)
            .OrderBy(t => t.TakenAt)
            .ToListAsync();

        static StaffTicket Map(Ticket t) => new(t.Id, t.Number, t.Service!.Name, t.CustomerName);

        var current = tickets.FirstOrDefault(t => t.Status == TicketStatus.Serving && t.Counter == counter);
        var done = tickets.Where(t => t.Status == TicketStatus.Done).ToList();
        var minutes = done
            .Where(t => t.CalledAt != null && t.DoneAt != null)
            .Select(t => (t.DoneAt!.Value - t.CalledAt!.Value).TotalMinutes)
            .ToList();

        return new StaffView(
            current is null ? null : Map(current),
            tickets.Where(t => t.Status == TicketStatus.Waiting).Select(Map).ToArray(),
            tickets.Where(t => t.Status == TicketStatus.Skipped).Select(Map).ToArray(),
            done.Count,
            minutes.Count == 0 ? null : (int)Math.Round(minutes.Average()));
    }

    static async Task<StaffView> Next(int counter, DoriDb db)
    {
        // The transaction holds the write lock, so two counters cannot pick the same ticket.
        await using var transaction = await db.Database.BeginTransactionAsync();
        var today = Today;

        await AtCounter(db, counter).ExecuteUpdateAsync(set => set
            .SetProperty(t => t.Status, TicketStatus.Done)
            .SetProperty(t => t.DoneAt, DateTime.UtcNow));

        var next = await db.Tickets
            .Where(t => t.Day == today && t.Status == TicketStatus.Waiting)
            .OrderBy(t => t.TakenAt)
            .FirstOrDefaultAsync();
        if (next is not null)
        {
            next.Status = TicketStatus.Serving;
            next.Counter = counter;
            next.CalledAt = DateTime.UtcNow;
            next.RecalledAt = null;
            await db.SaveChangesAsync();
        }

        await transaction.CommitAsync();
        return await GetView(counter, db);
    }

    static async Task<StaffView> Recall(int counter, DoriDb db)
    {
        await AtCounter(db, counter).ExecuteUpdateAsync(set => set
            .SetProperty(t => t.RecalledAt, DateTime.UtcNow));
        return await GetView(counter, db);
    }

    static async Task<StaffView> Finish(int counter, DoriDb db)
    {
        await AtCounter(db, counter).ExecuteUpdateAsync(set => set
            .SetProperty(t => t.Status, TicketStatus.Done)
            .SetProperty(t => t.DoneAt, DateTime.UtcNow));
        return await GetView(counter, db);
    }

    static async Task<StaffView> NoShow(int counter, DoriDb db)
    {
        await AtCounter(db, counter).ExecuteUpdateAsync(set => set
            .SetProperty(t => t.Status, TicketStatus.Skipped));
        return await GetView(counter, db);
    }

    static async Task<StaffView> PutBack(int counter, Guid id, DoriDb db)
    {
        var today = Today;
        await db.Tickets
            .Where(t => t.Id == id && t.Day == today
                && (t.Status == TicketStatus.Skipped
                    || (t.Status == TicketStatus.Serving && t.Counter == counter)))
            .ExecuteUpdateAsync(set => set
                .SetProperty(t => t.Status, TicketStatus.Waiting)
                .SetProperty(t => t.Counter, (int?)null)
                .SetProperty(t => t.CalledAt, (DateTime?)null)
                .SetProperty(t => t.RecalledAt, (DateTime?)null));
        return await GetView(counter, db);
    }
}