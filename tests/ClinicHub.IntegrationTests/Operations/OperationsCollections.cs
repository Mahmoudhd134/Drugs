using ClinicHub.IntegrationTests.Operations.TestHost;

namespace ClinicHub.IntegrationTests.Operations;

// The operations tests' parallel groups: each collection has its own database copy and app

/// <summary>Sending, attempts, outcomes, erasing.</summary>
[CollectionDefinition(Name)]
public sealed class OperationsCollection : ICollectionFixture<OperationsAppFixture>
{
    public const string Name = "operations";
}

/// <summary>Timed work, after a commit.</summary>
[CollectionDefinition(Name)]
public sealed class OperationsCollection2 : ICollectionFixture<OperationsAppFixture>
{
    public const string Name = "operations-2";
}

/// <summary>The self-check and what the browser is told of the copy: the app without the example module.</summary>
[CollectionDefinition(Name)]
public sealed class OperationsCollection3 : ICollectionFixture<SelfCheckAppFixture>
{
    public const string Name = "operations-3";
}
