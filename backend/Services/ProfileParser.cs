using MembershipManager.API.Models.DTOs;
using System.Text;

namespace MembershipManager.API.Services;

public class ProfileParser
{
    /// <summary>
    /// Parses the PropertyNames and PropertyValuesString blobs from aspnet_Profile table
    /// </summary>
    public static Dictionary<string, ProfileProperty> ParseProfile(string propertyNames, string propertyValuesString)
    {
        var properties = new Dictionary<string, ProfileProperty>();

        if (string.IsNullOrEmpty(propertyNames) || string.IsNullOrEmpty(propertyValuesString))
        {
            return properties;
        }

        try
        {
            // PropertyNames format: "Name:Type:StartPos:Length:Name:Type:StartPos:Length..."
            var nameSegments = propertyNames.Split(':');
            
            for (int i = 0; i < nameSegments.Length; i += 4)
            {
                if (i + 3 >= nameSegments.Length)
                    break;

                var name = nameSegments[i];
                var type = nameSegments[i + 1];
                var startPos = int.Parse(nameSegments[i + 2]);
                var length = int.Parse(nameSegments[i + 3]);

                // Extract value from PropertyValuesString
                if (startPos + length <= propertyValuesString.Length)
                {
                    var valueString = propertyValuesString.Substring(startPos, length);
                    var value = ParseValue(valueString, type);

                    properties[name] = new ProfileProperty
                    {
                        Name = name,
                        Type = type,
                        Value = value
                    };
                }
            }
        }
        catch (Exception ex)
        {
            // Log error but return partial results
            Console.WriteLine($"Error parsing profile: {ex.Message}");
        }

        return properties;
    }

    /// <summary>
    /// Serializes profile properties back to PropertyNames and PropertyValuesString format
    /// </summary>
    public static (string PropertyNames, string PropertyValuesString) SerializeProfile(Dictionary<string, ProfileProperty> properties)
    {
        if (properties == null || properties.Count == 0)
        {
            return (string.Empty, string.Empty);
        }

        var namesBuilder = new StringBuilder();
        var valuesBuilder = new StringBuilder();
        var currentPos = 0;

        foreach (var prop in properties)
        {
            var valueString = prop.Value.Value?.ToString() ?? string.Empty;
            var length = valueString.Length;

            // Build PropertyNames: Name:Type:StartPos:Length
            if (namesBuilder.Length > 0)
                namesBuilder.Append(':');
            
            namesBuilder.Append($"{prop.Key}:{prop.Value.Type}:{currentPos}:{length}");
            
            // Build PropertyValuesString
            valuesBuilder.Append(valueString);
            
            currentPos += length;
        }

        return (namesBuilder.ToString(), valuesBuilder.ToString());
    }

    private static object? ParseValue(string valueString, string type)
    {
        if (string.IsNullOrEmpty(valueString))
            return null;

        try
        {
            return type switch
            {
                "System.String" => valueString,
                "System.Int32" => int.Parse(valueString),
                "System.Boolean" => bool.Parse(valueString),
                "System.DateTime" => DateTime.Parse(valueString),
                "System.Decimal" => decimal.Parse(valueString),
                "System.Double" => double.Parse(valueString),
                _ => valueString
            };
        }
        catch
        {
            return valueString;
        }
    }
}
