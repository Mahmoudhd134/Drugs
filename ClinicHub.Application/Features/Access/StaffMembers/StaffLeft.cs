using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Text;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>What is missing in the staff before the clinic is handed over: nobody sees patients (blocks), or someone never entered (does not).</summary>
internal sealed class StaffLeft(IAppDbContext db, ISeesPatients seesPatients) : ISetupLeft
{
    /// <summary>The staff's page.</summary>
    public const string Page = "/staff";

    public static readonly Sentence NobodySeesPatients = new("staffing.line.nobodySeesPatients");

    public async Task<IReadOnlyList<SetupLeft>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        var left = new List<SetupLeft>();
        if ((await seesPatients.ListAsync(cancellationToken)).Data.Count == 0)
            left.Add(new SetupLeft(NobodySeesPatients, Page, BlocksHandover: true));

        var neverEntered = (await db.Staff.AsNoTracking().Where(s => s.IsActive && s.FirstEnteredAt == null)
            .Select(s => new { s.Id, s.FullName }).ToListAsync(cancellationToken)).InNameOrder(s => s.FullName, s => s.Id);
        if (neverEntered.Count > 0)
            // One text for readers of both languages, so a sign that is the same in both stands between the names
            left.Add(new SetupLeft(new Sentence("staffing.line.neverEntered", new Dictionary<string, object> { ["names"] = string.Join(" · ", neverEntered.Select(s => s.FullName)) }),
                Page, BlocksHandover: false));
        return left;
    }
}
