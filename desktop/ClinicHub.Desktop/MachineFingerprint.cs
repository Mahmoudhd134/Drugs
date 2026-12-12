using System.Management;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Win32;

namespace ClinicHub.Desktop;

/// <summary>
/// Ties the install to one PC. The installer (activate.ps1) writes an HMAC of this PC's machine ID with the activation secret;
/// the launcher computes it again at every start and starts nothing when the two differ, so a copied program folder does not run
/// elsewhere. The machine ID is read exactly as activate.ps1 reads it: keep the two in step.
/// </summary>
internal static class MachineFingerprint
{
    private static readonly string[] SerialPlaceholders =
    [
        "TO BE FILLED BY O.E.M.", "DEFAULT STRING", "NONE", "N/A", "NOT APPLICABLE", "NOT SPECIFIED",
        "SYSTEM SERIAL NUMBER", "BASE BOARD SERIAL NUMBER", "BASEBOARD SERIAL NUMBER", "SERIAL NUMBER", "123456789",
    ];

    public static bool IsActivated(DesktopLayout layout)
    {
        var secret = typeof(MachineFingerprint).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>()
            .FirstOrDefault(a => a.Key == "ActivationSecret")?.Value;
        if (string.IsNullOrWhiteSpace(secret) || !File.Exists(layout.ActivationFile))
            return false;

        var expected = Compute(FromBase32(secret), MachineId());
        var stored = File.ReadAllText(layout.ActivationFile).Trim();
        return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(stored));
    }

    private static string Compute(byte[] key, string machineId) =>
        Convert.ToHexStringLower(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes("ClinicHub-machine:" + machineId)));

    /// <summary>The motherboard's UUID, else its serial number, else Windows' installation ID.</summary>
    private static string MachineId()
    {
        var uuid = ReadWmi("Win32_ComputerSystemProduct", "UUID");
        if (IsRealUuid(uuid))
            return "uuid:" + uuid;
        var serial = ReadWmi("Win32_BaseBoard", "SerialNumber");
        if (IsRealSerial(serial))
            return "board:" + serial;
        using var key = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64)
            .OpenSubKey(@"SOFTWARE\Microsoft\Cryptography");
        return "guid:" + (key?.GetValue("MachineGuid") as string ?? "").Trim().ToUpperInvariant();
    }

    private static string ReadWmi(string wmiClass, string property)
    {
        using var searcher = new ManagementObjectSearcher($"SELECT {property} FROM {wmiClass}");
        using var results = searcher.Get();
        foreach (var item in results)
        {
            using (item)
                return (item[property]?.ToString() ?? "").Trim().ToUpperInvariant();
        }
        return "";
    }

    private static bool IsRealUuid(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;
        var hex = value.Replace("-", "");
        if (hex.All(c => c == '0') || hex.All(c => c == 'F'))
            return false;
        return value != "03000200-0400-0500-0006-000700080009";
    }

    private static bool IsRealSerial(string value) =>
        !string.IsNullOrWhiteSpace(value)
        && !SerialPlaceholders.Contains(value)
        && !value.All(c => c is '0' or '.' or '-' || char.IsWhiteSpace(c));

    private static byte[] FromBase32(string text)
    {
        const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        var bytes = new List<byte>();
        int buffer = 0, bits = 0;
        foreach (var c in text.ToUpperInvariant().Replace("=", "").Replace(" ", ""))
        {
            var value = alphabet.IndexOf(c);
            if (value < 0)
                throw new FormatException("The activation secret is not base32.");
            buffer = (buffer << 5) | value;
            bits += 5;
            if (bits >= 8)
            {
                bits -= 8;
                bytes.Add((byte)((buffer >> bits) & 0xFF));
            }
        }
        return [.. bytes];
    }
}
