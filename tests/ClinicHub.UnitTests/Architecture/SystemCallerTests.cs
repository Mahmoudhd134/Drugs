using System.Reflection;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Infrastructure.Database;
using Shouldly;

namespace ClinicHub.UnitTests.Architecture;

/// <summary>Who becomes the system (foundation tech § Acts): only what runs with nobody pressing, never what serves a request. Read in the compiled code.</summary>
[Trait("Area", "access")]
public class SystemCallerTests
{
    private const BindingFlags Own = BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;
    private const byte Call = 0x28, CallVirtual = 0x6F;

    private static bool Calls(MethodBase method, MethodInfo called)
    {
        var code = method.GetMethodBody()?.GetILAsByteArray() ?? [];
        var ofType = method.DeclaringType!.IsGenericType ? method.DeclaringType.GetGenericArguments() : null;
        var ofMethod = method.IsGenericMethod ? method.GetGenericArguments() : null;
        for (var i = 0; i + 4 < code.Length; i++)
        {
            if (code[i] is not (Call or CallVirtual))
                continue;
            try
            {
                if (method.Module.ResolveMethod(BitConverter.ToInt32(code, i + 1), ofType, ofMethod) is { } one && one.Name == called.Name && one.DeclaringType == called.DeclaringType)
                    return true;
            }
            catch (ArgumentException)
            {
                // Not an instruction: a byte of another one's value
            }
        }
        return false;
    }

    /// <summary>The class as it is written, for what the compiler makes of its async methods and lambdas.</summary>
    private static Type Written(Type type) => type.IsNested ? Written(type.DeclaringType!) : type;

    private static List<string> CallersOf(MethodInfo called) =>
        new[] { typeof(BackgroundLogs).Assembly, typeof(ISystemCaller).Assembly, typeof(AppDbContext).Assembly }
            .SelectMany(assembly => assembly.GetTypes())
            .Where(type => type.GetMethods(Own).Cast<MethodBase>().Concat(type.GetConstructors(Own)).Any(method => Calls(method, called)))
            .Select(type => Written(type).Name).Distinct().Order(StringComparer.Ordinal).ToList();

    [Fact]
    [Trait("Case", "ACT-068")]
    public void Only_the_background_rounds_and_the_timed_work_become_the_system() =>
        CallersOf(typeof(ISystemCaller).GetMethod(nameof(ISystemCaller.Enter))!).ShouldBe(["BackgroundWorkService", "TimedWorkRound"]);
}
