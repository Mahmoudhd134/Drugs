using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Infrastructure.Database;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>Amounts of money are exact wherever they are kept: the real tables and types, then an example with one fault of each kind.</summary>
[Trait("Area", "access")]
[Trait("Case", "CLIN-036")]
public class MoneyColumnsTests
{
    private static DbContextOptions<TContext> Options<TContext>() where TContext : DbContext =>
        new DbContextOptionsBuilder<TContext>().UseNpgsql("Host=nowhere").Options;

    [Fact]
    public void Every_stored_amount_is_a_decimal_in_a_numeric_column()
    {
        using var db = new AppDbContext(Options<AppDbContext>(), new ClinicContext());

        db.Model.GetEntityTypes().ShouldNotBeEmpty("the check sees the tables");
        MoneyColumns.InTables(db.Model).ShouldBeEmpty();
    }

    [Fact]
    public void No_amount_in_the_application_is_floating_point()
    {
        ActDeclarationsTests.ApplicationTypes.ShouldNotBeEmpty();
        MoneyColumns.FloatingIn(ActDeclarationsTests.ApplicationTypes).ShouldBeEmpty();
    }

    private sealed class ExampleBill
    {
        public int Id { get; set; }
        public decimal Price { get; set; }
        public decimal? DiscountAmount { get; set; }
        public double Paid { get; set; }
        public float? RefundNow { get; set; }
        public decimal Cost { get; set; }
        public int Fee { get; set; }
        // No amounts
        public int PriceId { get; set; }
        public DateTime PaidAt { get; set; }
        public double DoseAmount { get; set; }
        public double WidthMm { get; set; }
    }

    private sealed class ExampleBills(DbContextOptions<ExampleBills> options) : DbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder modelBuilder) =>
            modelBuilder.Entity<ExampleBill>(bill =>
            {
                bill.Property(x => x.Price).HasPrecision(12, 2);
                bill.Property(x => x.Cost).HasColumnType("money");
            });
    }

    [Fact]
    public void One_kept_in_another_way_is_found_and_named()
    {
        using var db = new ExampleBills(Options<ExampleBills>());

        MoneyColumns.InTables(db.Model).ShouldBe(
        [
            "ExampleBill.Cost: its column is money, not numeric",
            "ExampleBill.Fee: Int32, not Decimal", "ExampleBill.Fee: its column is integer, not numeric",
            "ExampleBill.Paid: Double, not Decimal", "ExampleBill.Paid: its column is double precision, not numeric",
            "ExampleBill.RefundNow: Single, not Decimal", "ExampleBill.RefundNow: its column is real, not numeric",
        ], ignoreOrder: true);
        MoneyColumns.FloatingIn([typeof(ExampleBill)]).ShouldBe(["ExampleBill.Paid: Double", "ExampleBill.RefundNow: Single"], ignoreOrder: true);
    }
}
