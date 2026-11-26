using System.Collections.Concurrent;
using System.Linq.Expressions;
using Storefront.Api.DTOs.ItemPromotion;
using Storefront.Api.Models;

namespace Storefront.Api.Mapping
{
    /// <summary>
    /// The single definition of how a promotion becomes a response.
    /// </summary>
    /// <remarks>
    /// This projection used to be copy-pasted into six controller actions, and
    /// they had already drifted: the one in the create action was the only one
    /// that did not prefix the image URL, so a POST returned a differently shaped
    /// ImageUrl than every GET.
    /// <para>
    /// It is an <see cref="Expression"/> rather than a method because EF Core has
    /// to translate it into SQL. <see cref="ToDto"/> exposes the same mapping,
    /// compiled, for entities already in memory — so both paths cannot diverge.
    /// </para>
    /// <para>
    /// Parameterised by the storage's public origin (see
    /// <see cref="Options.StorageOptions.PublicBaseUrl"/>). The URL is joined by
    /// <see cref="PublicImageUrl.Build"/> in the final projection, which EF Core
    /// evaluates on the client, so SQL and memory run the same C#.
    /// </para>
    /// </remarks>
    public static class ItemPromotionMapping
    {
        public static Expression<Func<ItemPromotion, ItemPromotionResponseDto>> ToResponseDto(
            string imageBaseUrl) =>
            p => new ItemPromotionResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Price = p.Price,
                PriceBefore = p.PriceBefore,
                ImageUrl = PublicImageUrl.Build(imageBaseUrl, p.ImagePath),

                DateStart = p.DateStart,
                DateEnd = p.DateEnd,
                RequiresPrescription = p.RequiresPrescription,

                Status = p.Status,
                ArchivedAt = p.ArchivedAt,
                ImageMissing = p.MediaAsset != null && p.MediaAsset.IsMissing,
                SourcePromotionId = p.SourcePromotionId,

                CategoryId = p.CategoryId,
                ProductType = p.ProductType,
                CreatedByUserId = p.CreatedByUserId,
                CreatedByUserName = p.CreatedByUserName,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt,
            };

        // One base URL per process in practice; compiling the expression on every
        // write would be needless work.
        private static readonly ConcurrentDictionary<string, Func<ItemPromotion, ItemPromotionResponseDto>> Compiled =
            new(StringComparer.Ordinal);

        public static ItemPromotionResponseDto ToDto(this ItemPromotion promotion, string imageBaseUrl) =>
            Compiled.GetOrAdd(imageBaseUrl, baseUrl => ToResponseDto(baseUrl).Compile())(promotion);
    }

    /// <summary>
    /// Turns a stored image path into the URL a browser fetches.
    /// </summary>
    public static class PublicImageUrl
    {
        /// <param name="publicBaseUrl">The storage's public origin, or empty for relative URLs.</param>
        /// <param name="storedPath">A stored path such as <c>/images/promotions/abc.webp</c>.</param>
        public static string Build(string publicBaseUrl, string storedPath)
        {
            if (string.IsNullOrEmpty(storedPath) || string.IsNullOrEmpty(publicBaseUrl))
                return storedPath;

            // Rows from before media assets may hold a full URL already; joining
            // another origin onto those would produce a URL that points nowhere.
            if (storedPath.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
                || storedPath.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                return storedPath;

            return $"{publicBaseUrl.TrimEnd('/')}/{storedPath.TrimStart('/')}";
        }
    }
}
