using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<DoriDb>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Dori")));
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<DoriDb>().Database.Migrate();
}

app.MapGet("/api/services", (DoriDb db) =>
    db.Services.OrderBy(service => service.Letter).ToListAsync());

app.MapTickets();
app.MapStaff();

app.Run("http://localhost:5000");
