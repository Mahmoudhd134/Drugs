using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Foundation.Contract;
using Microsoft.EntityFrameworkCore;

namespace ClinicHub.Application.Features.Access.StaffMembers;

/// <summary>What the staff say on their line of the setup page: how many are active, and that nobody sees patients when it is so.</summary>
internal sealed class StaffLine(IAppDbContext db, ISeesPatients seesPatients) : ISetupLine
{
    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        // By this name the texts choose the words of a number
        var active = new Dictionary<string, object> { ["count"] = await db.Staff.CountAsync(s => s.IsActive, cancellationToken) };
        var isMissing = (await seesPatients.ListAsync(cancellationToken)).Data.Count == 0;
        return [new SetupLineState(new Sentence("staffing.line.staff", active), isMissing ? StaffLeft.NobodySeesPatients : null)];
    }
}
