namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>
/// What something is about: a thing of one module. Two modules never mean the same thing by it, and the same two values are
/// always the same thing.
/// </summary>
/// <param name="Module">The module that owns the thing, by the same name everywhere, without a colon; at most 50 characters.</param>
/// <param name="Id">The module's own id of the thing, with its kind when the module has several (<c>visit:12</c>). At most 149 characters. Never a name, a phone or a text.</param>
public sealed record Subject(string Module, string Id);
