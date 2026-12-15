
using Microsoft.EntityFrameworkCore;
using PersonalExpenseTracker.Api.Application.Interfaces;
using PersonalExpenseTracker.Api.Application.Services;
using PersonalExpenseTracker.Api.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Database
builder.Services.AddDbContext<ExpenseDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Application Services
builder.Services.AddScoped<IExpenseTrackerService, ExpenseTrackerService>();

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("LocalClient", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// CORS
app.UseCors("LocalClient");

// Authorization
app.UseAuthorization();

// Controllers
app.MapControllers();

app.Run();
