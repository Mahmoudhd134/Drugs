using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;

namespace ClinicHub.Infrastructure.Database;

/// <summary>
/// The rows a context tracked at one moment, to go back to when what came after it is rolled back: a row met since then is forgotten, and one
/// that was there has its values of that moment again, also when it was changed and saved, or deleted. The objects stay the same ones. A row
/// that waited to be saved at that moment is left as it is. When it pointed to a row met since then it is cut from that, and can't be saved.
/// </summary>
/// <remarks>
/// A row that is still tracked gets its values back in place. Taken out and put in again, what hangs on it (an owned value, the lines of a
/// list) would be cut off, and the next save would delete that. Only a deleted row goes that way, with all that was deleted with it.
/// </remarks>
internal sealed class TrackedRows
{
    private readonly ChangeTracker tracker;
    private readonly List<Row> before = [];

    public TrackedRows(DbContext db)
    {
        tracker = db.ChangeTracker;
        foreach (var entry in tracker.Entries())
            before.Add(new Row(entry));
    }

    /// <summary>True: all is as it was. Otherwise what is tracked can't be trusted, and must not be saved.</summary>
    /// <param name="mayBeEmptied">What came after may have been a whole command that failed: it empties the tracker, and says so.</param>
    public bool TryPutBack(bool mayBeEmptied)
    {
        try
        {
            // Looks for changes too, so what was changed and never saved is known from here on
            var now = tracker.Entries().ToDictionary(KeyOf);
            // Neither tracked nor taken out: the whole tracker was emptied
            if (before.Any(row => row.Values is not null && row.Entry.State != EntityState.Detached && !now.ContainsKey(KeyOf(row.Entry))))
            {
                tracker.Clear();
                return mayBeEmptied;
            }

            var (detects, orphans, cascades) = (tracker.AutoDetectChangesEnabled, tracker.DeleteOrphansTiming, tracker.CascadeDeleteTiming);
            tracker.AutoDetectChangesEnabled = false;
            // A row whose principal goes for a moment is neither deleted nor refused: it has its key again before this is over
            (tracker.DeleteOrphansTiming, tracker.CascadeDeleteTiming) = (CascadeTiming.Never, CascadeTiming.Never);
            try
            {
                PutBack(now);
                // EF only marks a row cut from what it points to, and leaves it out of the save without a word: carried out here, it shows below
                if (before.Any(row => row.Values is null))
                    tracker.CascadeChanges();
            }
            finally
            {
                (tracker.AutoDetectChangesEnabled, tracker.DeleteOrphansTiming, tracker.CascadeDeleteTiming) = (detects, orphans, cascades);
            }
            return IsAsBefore();
        }
        catch (Exception)
        {
            // EF refuses it: a key that was changed, or two objects for one row. The failure that brought us here is the one to tell
            return false;
        }
    }

    private void PutBack(Dictionary<(object, ITypeBase), EntityEntry> now)
    {
        var known = before.Select(row => KeyOf(row.Entry)).ToHashSet();
        foreach (var (key, entry) in now)
            if (!known.Contains(key))
                TakeOut(entry);

        var settled = before.Where(row => row.Values is not null).ToList();
        var deleted = settled.Where(row => row.Entry.State is EntityState.Deleted or EntityState.Detached).ToList();
        foreach (var row in deleted)
        {
            TakeOut(row.Entry);
            row.LetGo();
        }
        foreach (var row in settled)
            row.WriteBack();
        // EF ties each to what is there already, and leaves out a row that stayed while the one it points to was taken out
        Settle();
        foreach (var row in settled)
            row.PointAgain();
        Settle();

        void Settle()
        {
            foreach (var row in settled)
                if (row.Entry.State != EntityState.Unchanged)
                    row.Entry.State = EntityState.Unchanged;
        }
    }

    /// <summary>Would a save now write nothing of these rows, and does each still hold what hung on it?</summary>
    private bool IsAsBefore()
    {
        var now = tracker.Entries().Select(KeyOf).ToHashSet();
        var known = before.Select(row => KeyOf(row.Entry)).ToHashSet();
        return now.IsSubsetOf(known) && before.All(row => now.Contains(KeyOf(row.Entry)) && row.IsAsBefore());
    }

    /// <summary>One object can be held by two rows, as a value owned by each.</summary>
    private static (object, ITypeBase) KeyOf(EntityEntry entry) => (new Same(entry.Entity), entry.Metadata);

    /// <summary>Equal to the same object only, whatever that object says of itself.</summary>
    private readonly struct Same(object of) : IEquatable<Same>
    {
        private readonly object of = of;
        public bool Equals(Same other) => ReferenceEquals(of, other.of);
        public override bool Equals(object obj) => obj is Same other && Equals(other);
        public override int GetHashCode() => System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(of);
    }

    /// <summary>Only a row that was being added also leaves the lists of the others, where the next save would find it again.</summary>
    private static void TakeOut(EntityEntry entry)
    {
        if (entry.State == EntityState.Detached)
            return;
        entry.State = EntityState.Added;
        entry.State = EntityState.Detached;
    }

    private sealed class Row
    {
        public EntityEntry Entry { get; }
        /// <summary>None for a row that waited to be saved.</summary>
        public Dictionary<IProperty, object> Values { get; }
        private readonly List<(NavigationEntry Entry, object[] Held)> held = [];
        private readonly EntityState state;
        /// <summary>Of a row that waited: the keys of what it points to.</summary>
        private readonly Dictionary<IProperty, object> pointed = [];

        public Row(EntityEntry entry)
        {
            Entry = entry;
            state = entry.State;
            if (state != EntityState.Unchanged)
            {
                pointed = entry.Metadata.GetForeignKeys().SelectMany(key => key.Properties).Distinct().ToDictionary(p => p, p => CopyOf(p, entry.CurrentValues[p]));
                return;
            }
            Values = entry.Metadata.GetProperties().ToDictionary(p => p, p => CopyOf(p, entry.OriginalValues[p]));
            held = entry.Navigations.Select(navigation => (navigation, HeldBy(navigation))).ToList();
        }

        /// <summary>Of a row that is taken out: what it points to or holds now would win over the keys. EF fills these again.</summary>
        public void LetGo()
        {
            foreach (var reference in Entry.References)
                reference.CurrentValue = null;
            foreach (var many in Entry.Collections)
                foreach (var one in HeldBy(many))
                    many.Metadata.GetCollectionAccessor()!.Remove(Entry.Entity, one);
        }

        public void PointAgain()
        {
            foreach (var (navigation, was) in held)
                if (navigation is ReferenceEntry && was.Length == 1 && !ReferenceEquals(navigation.CurrentValue, was[0]))
                    navigation.CurrentValue = was[0];
        }

        public void WriteBack()
        {
            foreach (var (property, value) in Values)
            {
                // Each gets a copy of its own: a list may be changed in place later, and this one may be needed again
                if (!IsEqual(property, Entry.CurrentValues[property], value))
                    Entry.CurrentValues[property] = CopyOf(property, value);
                if (!IsEqual(property, Entry.OriginalValues[property], value))
                    Entry.OriginalValues[property] = CopyOf(property, value);
            }
        }

        public bool IsAsBefore() => Values is null
            ? Entry.State == state && pointed.All(key => IsEqual(key.Key, Entry.CurrentValues[key.Key], key.Value))
            : Entry.State == EntityState.Unchanged
                && Values.All(value => IsEqual(value.Key, Entry.CurrentValues[value.Key], value.Value) && IsEqual(value.Key, Entry.OriginalValues[value.Key], value.Value))
                && held.All(one => HeldBy(one.Entry).ToHashSet(ReferenceEqualityComparer.Instance).SetEquals(one.Held));

        private static object[] HeldBy(NavigationEntry navigation) => navigation.CurrentValue switch
        {
            null => [],
            IEnumerable<object> many when navigation.Metadata.IsCollection => many.ToArray(),
            var one => [one],
        };

        private static bool IsEqual(IProperty property, object one, object other) => property.GetValueComparer().Equals(one, other);
        private static object CopyOf(IProperty property, object value) => value is null ? null : property.GetValueComparer().Snapshot(value);
    }
}
