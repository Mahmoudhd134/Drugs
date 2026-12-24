using ClinicHub.Domain.Common;

namespace ClinicHub.Domain.Foundation;

/// <summary>
/// One saved change of one piece of a thing. The last number of a piece is what a person had open; the operation is the id of
/// the press that saved it. Rows are only added.
/// </summary>
public class SavedChange : IClinicOwned
{
    public long Id { get; set; }
    public int ClinicId { get; set; }
    /// <summary><c>module:id</c>.</summary>
    public string Subject { get; set; }
    public string Piece { get; set; }
    /// <summary>1 for the first change of the piece, then one more each time.</summary>
    public int Number { get; set; }
    public Guid Operation { get; set; }
    /// <summary>Null for the system and for the platform team.</summary>
    public int? StaffId { get; set; }
    public DateTime At { get; set; }
}
