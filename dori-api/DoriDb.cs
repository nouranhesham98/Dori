using Microsoft.EntityFrameworkCore;

class DoriDb(DbContextOptions<DoriDb> options) : DbContext(options)
{
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Ticket> Tickets => Set<Ticket>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Service>().HasData(
            new Service { Letter = "A", Name = "كشف", Minutes = 15 },
            new Service { Letter = "B", Name = "متابعة", Minutes = 8 },
            new Service { Letter = "C", Name = "تحاليل", Minutes = 5 });

        model.Entity<Ticket>().Property(t => t.Status).HasConversion<string>();
        model.Entity<Ticket>().HasIndex(t => new { t.Day, t.ServiceLetter, t.Count }).IsUnique();
    }
}
