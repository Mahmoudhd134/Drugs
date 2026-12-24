using ClinicHub.Application.Common.Results;
using MediatR;

namespace ClinicHub.Application.Common.Messaging;

/// <summary>Marker for every command (with or without data), so behaviors can target commands only.</summary>
public interface ICommandBase;

/// <summary>A use case that changes state and returns no data. Runs in one transaction.</summary>
public interface ICommand : IRequest<Result>, ICommandBase;

/// <summary>A use case that changes state and returns <typeparamref name="TData"/>. Runs in one transaction.</summary>
public interface ICommand<TData> : IRequest<Result<TData>>, ICommandBase;

/// <summary>
/// Opt-in for a command whose failures must keep what it wrote (e.g. a wrong login code counts as an
/// attempt): the transaction commits whatever the <c>Result</c>. An exception still rolls back. Only for
/// commands that need it; each one says why.
/// </summary>
public interface ICommitOnFailure : ICommandBase;

/// <summary>
/// A use case that only reads: it changes nothing, and no transaction is opened around it. The one thing it writes: when its act opens patient
/// data, the access line (<c>IAccessLog</c>, Foundation), before it reads.
/// </summary>
public interface IQuery<TData> : IRequest<Result<TData>>;
