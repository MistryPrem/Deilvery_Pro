using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DeliveryPro.Application.Interfaces;
using DeliveryPro.Domain.Exceptions;
using Microsoft.Extensions.Configuration;

namespace DeliveryPro.Infrastructure.Services;

public class CloudinaryStorageService : IFileStorageService
{
    private const long MaxBytes = 5 * 1024 * 1024;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;

    public CloudinaryStorageService(IConfiguration config, IHttpClientFactory httpClientFactory)
    {
        _config = config;
        _httpClientFactory = httpClientFactory;
    }

    public async Task<string> UploadProofImageAsync(Stream fileStream, string fileName, string folder, CancellationToken ct = default)
    {
        using var ms = new MemoryStream();
        await fileStream.CopyToAsync(ms, ct);
        var bytes = ms.ToArray();

        if (bytes.Length == 0 || bytes.Length > MaxBytes)
            throw new DomainException("Uploaded image must be between 1 byte and 5 MB.", 400);

        if (!IsSupportedImageSignature(bytes))
            throw new DomainException("Unsupported image format. Only JPEG, PNG, and WebP images are permitted.", 400);

        var cloudName = _config["Cloudinary:CloudName"];
        var apiKey = _config["Cloudinary:ApiKey"];
        var apiSecret = _config["Cloudinary:ApiSecret"];

        if (string.IsNullOrWhiteSpace(cloudName) || string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(apiSecret))
            throw new DomainException("Cloudinary credentials are not configured on the server.", 503);

        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
        var cleanFolder = string.IsNullOrWhiteSpace(folder) ? "deliverypro/pod" : folder.Trim();
        var toSign = $"folder={cleanFolder}&timestamp={timestamp}{apiSecret}";
        var signature = Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(toSign))).ToLowerInvariant();

        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(bytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        content.Add(fileContent, "file", Path.GetFileName(fileName));
        content.Add(new StringContent(apiKey), "api_key");
        content.Add(new StringContent(timestamp), "timestamp");
        content.Add(new StringContent(cleanFolder), "folder");
        content.Add(new StringContent(signature), "signature");

        var client = _httpClientFactory.CreateClient();
        var resp = await client.PostAsync($"https://api.cloudinary.com/v1_1/{cloudName}/image/upload", content, ct);
        var body = await resp.Content.ReadAsStringAsync(ct);

        if (!resp.IsSuccessStatusCode)
            throw new DomainException($"Image storage upload failed ({(int)resp.StatusCode}).", 502);

        using var doc = JsonDocument.Parse(body);
        return doc.RootElement.GetProperty("secure_url").GetString()
            ?? throw new DomainException("Invalid response from image storage provider.", 502);
    }

    private static bool IsSupportedImageSignature(byte[] bytes)
    {
        // JPEG: FF D8 FF
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
            return true;
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (bytes.Length >= 8 && bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47)
            return true;
        // WebP: RIFF....WEBP
        if (bytes.Length >= 12 && bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46
            && bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50)
            return true;
        return false;
    }
}
