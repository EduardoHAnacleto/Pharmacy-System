using System.Net.Http.Headers;
using System.Net.Http.Json;
using Storefront.Api.DTOs.Analytics;
using Storefront.Api.DTOs.ItemPromotion;

namespace Storefront.Api.Tests.Integration;

/// <summary>
/// Builders for the rows the newer suites need, through the public API.
/// </summary>
internal static class TestData
{
    /// <summary>A PNG signature plus an IHDR tag: enough for ImageValidator.</summary>
    public static readonly byte[] TinyPng =
    [
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
    ];

    /// <summary>
    /// Bytes no other test has uploaded, so MediaAssetService cannot reuse an
    /// existing asset for them.
    /// </summary>
    public static byte[] UniquePng()
    {
        var bytes = new byte[TinyPng.Length + 16];
        TinyPng.CopyTo(bytes, 0);
        Guid.NewGuid().ToByteArray().CopyTo(bytes, TinyPng.Length);
        return bytes;
    }

    public static async Task<ItemPromotionResponseDto> CreatePromotionAsync(
        HttpClient admin,
        string name,
        string dateStart = "2026-01-01T00:00:00Z",
        string dateEnd = "2099-12-31T00:00:00Z",
        bool publish = true,
        byte[]? image = null)
    {
        var png = new ByteArrayContent(image ?? TinyPng);
        png.Headers.ContentType = new MediaTypeHeaderValue("image/png");

        using var form = new MultipartFormDataContent
        {
            { new StringContent(name), "Name" },
            { new StringContent("9.90"), "Price" },
            { new StringContent("19.90"), "PriceBefore" },
            { new StringContent(dateStart), "DateStart" },
            { new StringContent(dateEnd), "DateEnd" },
            { new StringContent(publish ? "true" : "false"), "Publish" },
            { new StringContent("1"), "CategoryId" },
            { new StringContent("default"), "ProductType" },
        };

        form.Add(png, "Image", "promo.png");

        var response = await admin.PostAsync("/api/v1/item-promotions", form);

        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync();
            throw new InvalidOperationException(
                $"Creating '{name}' failed with {(int)response.StatusCode}: {body}");
        }

        return (await response.Content.ReadFromJsonAsync<ItemPromotionResponseDto>())!;
    }

    public static async Task<OrderCreatedDto> PlaceOrderAsync(
        HttpClient client, int? promotionId, string name, string? deliveryCity = null)
    {
        var response = await client.PostAsJsonAsync("/api/v1/orders", new
        {
            fulfillmentType = deliveryCity == null ? "pickup" : "delivery",
            paymentMethod = "pix",
            deliveryCity,
            deliveryFee = deliveryCity == null ? 0m : 8m,
            items = new[] { new { promotionId, name, unitPrice = 9.90m, quantity = 2 } },
        });

        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<OrderCreatedDto>())!;
    }

    public static async Task<HttpClient> AdminClientAsync(ApiFixture fixture)
    {
        var client = fixture.CreateClient();
        var token = await LoginHelper.GetAccessTokenAsync(client);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    public static string Unique(string prefix) => $"{prefix} {Guid.NewGuid():N}"[..Math.Min(60, prefix.Length + 33)];
}
