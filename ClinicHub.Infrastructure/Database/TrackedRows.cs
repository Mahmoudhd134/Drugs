using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;

namespace ClinicHub.Infrastructure.Database;

/// <summary>
/// The rows a context tracked at one moment, to go back to when what came after it is rolled back: a row met since then is forgotten, and one
/// that was there has its values of that moment again, also when it was changed and saved, or deleted. The objects stay the same ones. A row
/// that waited to be saved at that moment is left as it is.
/// </summary>
internal sealed class TrackedRows
{
    private readonly ChangeTracker tracker;
    /// <summary>By the object; no values for a row that waited to be saved.</summary>
    private readonly Dictionary<object, (EntityEntry Entry, PropertyValues Values)> before = new(ReferenceEqualityComparer.Instance);

    public TrackedRows(DbContext db)
    {
        tracker = db.ChangeTracker;
        foreach (var entry in tracker.Entries())
            before.Add(entry.Entity, (entry, entry.State == EntityState.Unchanged ? entry.OriginalValues.Clone() : null));
    }

    public void PutBack()
    {
        var now = tracker.Entries().ToList();
        var detects = tracker.AutoDetectChangesEnabled;
        tracker.AutoDetectChangesEnabled = false;
        try
        {
            foreach (var entry in now.Where(e => !before.ContainsKey(e.Entity)))
                Forget(entry);

            var tracked = now.Select(e => e.Entity).ToHashSet(ReferenceEqualityComparer.Instance);
            var changed = before.Values.Where(row => row.Values is not null && (tracked.Contains(row.Entry.Entity)
                // Not tracked and not detached either: the whole tracker was emptied since
                ? IsChanged(row.Entry, row.Values) : row.Entry.State == EntityState.Detached)).ToList();
            foreach (var (entry, values) in changed)
            {
                Forget(entry);
                // Else the row it points to now would win over the key it had
                foreach (var reference in entry.References.Where(r => r.Metadata is INavigation { IsOnDependent: true }))
                    reference.CurrentValue = null;
                entry.CurrentValues.SetValues(values);
                entry.OriginalValues.SetValues(values);
            }
            // Tracked anew, so that the lists and references between them are filled again
            foreach (var (entry, _) in changed)
                entry.State = EntityState.Unchanged;
        }
        finally
        {
            tracker.AutoDetectChangesEnabled = detects;
        }
    }

    /// <summary>Only a row that was being added also leaves the lists of the others, where the next save would find it again.</summary>
    private static void Forget(EntityEntry entry)
    {
        if (entry.State == EntityState.Detached)
            return;
        entry.State = EntityState.Added;
        entry.State = EntityState.Detached;
    }

    private static bool IsChanged(EntityEntry entry, PropertyValues values) =>
        entry.State != EntityState.Unchanged
        || values.Properties.Any(p => !p.GetValueComparer().Equals(entry.OriginalValues[p], values[p]));
}
