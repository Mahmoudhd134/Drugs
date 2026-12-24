namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// A sentence a module says on a shared screen or in a history. The key is in the module's own texts of the SPA, which
/// says it in the reader's language; the values fill its places ("8 services").
/// </summary>
/// <param name="Values">
/// Numbers, days and the clinic's own words for its settings. Never a patient's name, phone or anything written about them: a
/// sentence is kept in rows and shown to people who may not open the patient.
/// </param>
public sealed record Sentence(string Key, IReadOnlyDictionary<string, object> Values = null);
