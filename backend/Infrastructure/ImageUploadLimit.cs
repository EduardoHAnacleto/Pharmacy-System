using System.Globalization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using Storefront.Api.Options;

namespace Storefront.Api.Infrastructure
{
    /// <summary>
    /// Refuses an image over <see cref="UploadOptions.MaxFileSizeBytes"/>, with
    /// the reason, before the action - or model binding - ever runs.
    /// </summary>
    /// <remarks>
    /// A resource filter, so it sees the request first. A body that declares
    /// itself too big is refused unread; otherwise the form is read here, once,
    /// and model binding reuses it. The answer is 413 with a sentence the admin
    /// screen can show as it is, in the same plain-text shape as every other
    /// refusal from these endpoints. Kestrel's own limit, derived from the same
    /// option, would also stop the request, but with a generic error that
    /// names no size.
    /// </remarks>
    [AttributeUsage(AttributeTargets.Method)]
    public sealed class ImageUploadLimitAttribute : Attribute, IAsyncResourceFilter
    {
        private const double BytesPerMegabyte = 1024 * 1024;

        private static readonly CultureInfo Portuguese = CultureInfo.GetCultureInfo("pt-BR");

        public async Task OnResourceExecutionAsync(
            ResourceExecutingContext context, ResourceExecutionDelegate next)
        {
            var http = context.HttpContext;
            var limits = http.RequestServices.GetRequiredService<IOptions<UploadOptions>>().Value;

            if (http.Request.ContentLength > limits.MaxRequestBytes)
            {
                context.Result = TooLarge(limits, fileBytes: null);
                return;
            }

            // A chunked upload declares no length: the server stops reading at the
            // same bound instead, and that surfaces below as a 413.
            if (http.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } bodySize)
                bodySize.MaxRequestBodySize = limits.MaxRequestBytes;

            if (http.Request.HasFormContentType)
            {
                IFormCollection form;

                try
                {
                    form = await http.Request.ReadFormAsync(http.RequestAborted);
                }
                catch (BadHttpRequestException ex) when (ex.StatusCode == StatusCodes.Status413PayloadTooLarge)
                {
                    context.Result = TooLarge(limits, fileBytes: null);
                    return;
                }
                catch (Exception ex) when (ex is InvalidDataException or IOException)
                {
                    // A malformed or truncated form. Model binding, which read it
                    // before this filter existed, answers these two with a 400;
                    // reading it first must not turn them into a 500.
                    context.Result = new BadRequestObjectResult("O formulário enviado não pôde ser lido.");
                    return;
                }

                var oversized = form.Files.FirstOrDefault(f => f.Length > limits.MaxFileSizeBytes);
                if (oversized != null)
                {
                    context.Result = TooLarge(limits, oversized.Length);
                    return;
                }
            }

            await next();
        }

        private static ObjectResult TooLarge(UploadOptions limits, long? fileBytes)
        {
            var limit = (limits.MaxFileSizeBytes / BytesPerMegabyte).ToString("0.#", Portuguese);

            // Rounded up: a file one byte over 5 MB must not be reported as "5 MB".
            var message = fileBytes is long bytes
                ? $"A imagem tem {(Math.Ceiling(bytes * 10 / BytesPerMegabyte) / 10).ToString("0.#", Portuguese)} MB; o limite é {limit} MB."
                : $"O envio passa do limite de {limit} MB por imagem.";

            return new ObjectResult(message) { StatusCode = StatusCodes.Status413PayloadTooLarge };
        }
    }
}
